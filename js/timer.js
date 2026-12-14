// Som, vibração, ecrã sempre ligado, notificações push e temporizador de intervalos.
import { db } from './db.js';

// ── Som (Web Audio). O iPhone só deixa tocar depois de um toque no ecrã. ──
let ctx = null;
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
    s.buffer = b; s.connect(ctx.destination); s.start(0);
  } catch (e) { /* sem som */ }
}
export function beep(freq = 880, dur = 0.14, when = 0, vol = 0.35) {
  if (!ctx) return;
  try {
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* ignora */ }
}
export function alarm() {
  beep(988, 0.16, 0); beep(988, 0.16, 0.22); beep(1318, 0.32, 0.44);
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* ignora */ }
}

// ── Ecrã sempre ligado durante o temporizador ──
let lock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch (e) { lock = null; }
}

// ── Notificações push (servidor opcional na Cloudflare) ──
function b64ToBytes(b64) {
  const pad = '='.repeat((4 - b64.length % 4) % 4);
  const s = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...s].map(c => c.charCodeAt(0)));
}
const cleanUrl = u => (u || '').trim().replace(/\/+$/, '');

export const push = {
  supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  },
  standalone() {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  },
  async enable(serverUrl) {
    const url = cleanUrl(serverUrl);
    if (!url) throw new Error('Falta o endereço do servidor.');
    if (!this.supported()) throw new Error(this.standalone() ? 'Este iPhone não suporta notificações (precisa de iOS 16.4 ou mais recente).' : 'Abre a app a partir do ecrã principal para ativar as notificações.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Notificações não autorizadas. Ativa-as em Definições › Notificações › ASCENDE.');
    const res = await fetch(url + '/vapid');
    if (!res.ok) throw new Error('O servidor não respondeu (' + res.status + ').');
    const { publicKey } = await res.json();
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub) { try { await sub.unsubscribe(); } catch (e) { /* ignora */ } }
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
    await db.setKV('push', { url, sub: sub.toJSON() });
    return true;
  },
  async disable() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch (e) { /* ignora */ }
    await db.setKV('push', null);
  },
  async config() { return db.getKV('push', null); },
  async schedule(delaySec, title, body) {
    await db.setKV('pendingNotice', { title, body, at: Date.now() + delaySec * 1000 });
    const cfg = await this.config();
    if (!cfg || !cfg.sub) return false;
    try {
      await fetch(cfg.url + '/schedule', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: cfg.sub, delay: Math.max(1, Math.round(delaySec)) }),
        keepalive: true
      });
      return true;
    } catch (e) { return false; }
  },
  async cancel() {
    const cfg = await this.config();
    if (!cfg || !cfg.sub) return;
    try {
      await fetch(cfg.url + '/cancel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: cfg.sub.endpoint }), keepalive: true
      });
    } catch (e) { /* ignora */ }
  }
};

// ── Temporizador de intervalos ──
// mode: 'hiit' | 'tabata' | 'emom' | 'amrap' | 'fortime'
export function buildPhases(cfg) {
  const ph = [{ type: 'prep', dur: 10, round: 0 }];
  const rounds = Math.max(1, +cfg.rounds || 1);
  if (cfg.mode === 'hiit' || cfg.mode === 'tabata') {
    for (let r = 1; r <= rounds; r++) {
      ph.push({ type: 'work', dur: +cfg.work, round: r });
      if (r < rounds && +cfg.rest > 0) ph.push({ type: 'rest', dur: +cfg.rest, round: r });
    }
  } else if (cfg.mode === 'emom') {
    for (let r = 1; r <= rounds; r++) ph.push({ type: 'work', dur: +cfg.work || 60, round: r });
  } else if (cfg.mode === 'amrap') {
    ph.push({ type: 'work', dur: (+cfg.cap || 12) * 60, round: 1 });
  } else if (cfg.mode === 'fortime') {
    ph.push({ type: 'work', dur: (+cfg.cap || 20) * 60, round: 1, countUp: true });
  }
  return ph;
}

export class IntervalTimer {
  constructor(cfg, onTick, onDone) {
    this.cfg = cfg; this.phases = buildPhases(cfg);
    this.onTick = onTick; this.onDone = onDone;
    this.i = 0; this.running = false; this.paused = false;
    this.phaseEnd = 0; this.remainingAtPause = 0; this.startedAt = 0;
    this.amrapRounds = 0; this.lastBeep = -1; this.elapsedWork = 0; this.h = null;
  }
  start() {
    unlockAudio(); keepAwake(true);
    this.running = true; this.startedAt = Date.now();
    this.enter(0);
    this.h = setInterval(() => this.tick(), 200);
  }
  enter(i) {
    this.i = i; this.lastBeep = -1;
    const p = this.phases[i];
    this.phaseEnd = Date.now() + p.dur * 1000;
    if (i > 0) beep(p.type === 'work' ? 1318 : 660, 0.35);
    this.tick();
  }
  remaining() {
    if (this.paused) return this.remainingAtPause;
    return Math.max(0, (this.phaseEnd - Date.now()) / 1000);
  }
  tick() {
    if (!this.running) return;
    const rem = this.remaining();
    const s = Math.ceil(rem);
    if (!this.paused && s <= 3 && s >= 1 && s !== this.lastBeep && this.phases[this.i].dur > 4) { this.lastBeep = s; beep(880, 0.12); }
    if (!this.paused && rem <= 0) {
      if (this.i < this.phases.length - 1) this.enter(this.i + 1);
      else return this.finish();
    }
    this.onTick && this.onTick(this.view());
  }
  view() {
    const p = this.phases[this.i];
    const rem = this.remaining();
    const workRounds = this.phases.filter(x => x.type === 'work').length;
    return {
      phase: p.type, round: p.round, rounds: this.cfg.mode === 'amrap' || this.cfg.mode === 'fortime' ? null : workRounds,
      remaining: rem, shown: p.countUp ? p.dur - rem : rem, frac: p.dur ? rem / p.dur : 0,
      paused: this.paused, amrapRounds: this.amrapRounds, mode: this.cfg.mode
    };
  }
  togglePause() {
    if (!this.running) return;
    if (this.paused) { this.phaseEnd = Date.now() + this.remainingAtPause * 1000; this.paused = false; }
    else { this.remainingAtPause = this.remaining(); this.paused = true; }
    this.tick();
  }
  skip() { if (this.i < this.phases.length - 1) this.enter(this.i + 1); else this.finish(); }
  back() { this.enter(Math.max(0, this.i - 1)); }
  addRound() { this.amrapRounds++; beep(1046, 0.08); this.tick(); }
  finish() {
    if (!this.running) return;
    this.running = false; clearInterval(this.h); keepAwake(false);
    alarm();
    const totalSec = Math.round((Date.now() - this.startedAt) / 1000) - 10;
    this.onDone && this.onDone({ totalSec: Math.max(0, totalSec), rounds: this.cfg.mode === 'amrap' ? this.amrapRounds : this.phases.filter(x => x.type === 'work').length });
  }
  stop() { this.running = false; clearInterval(this.h); keepAwake(false); }
}
