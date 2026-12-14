// ASCENDE — servidor de notificações (Cloudflare Worker + Durable Object com alarmes).
// A app pede "avisa-me daqui a N segundos"; quando o alarme dispara, enviamos um Web Push
// sem conteúdo para o iPhone. O service worker da app mostra a notificação.
import { DurableObject } from 'cloudflare:workers';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

const enc = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = s => b64url(enc.encode(s));

export async function vapidJWT(endpoint, privateJwk, subject) {
  const aud = new URL(endpoint).origin;
  const head = b64urlStr(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64urlStr(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${body}`)));
  return `${head}.${body}.${b64url(sig)}`;
}

export async function newVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const publicKey = b64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  return { privateJwk, publicKey };
}

async function sendPush(subscription, keys, subject) {
  const jwt = await vapidJWT(subscription.endpoint, keys.privateJwk, subject);
  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: { TTL: '60', Urgency: 'high', Authorization: `vapid t=${jwt}, k=${keys.publicKey}`, 'Content-Length': '0' }
  });
  return res.status;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url);
    const keyStore = () => env.TIMER.get(env.TIMER.idFromName('vapid-keys'));
    try {
      if (url.pathname === '/vapid') return json({ publicKey: (await keyStore().keys()).publicKey });
      if (url.pathname === '/schedule' && req.method === 'POST') {
        const { subscription, delay } = await req.json();
        if (!subscription || !subscription.endpoint) return json({ error: 'subscription em falta' }, 400);
        const secs = Math.min(3600, Math.max(1, Math.round(+delay || 60)));
        await env.TIMER.get(env.TIMER.idFromName(subscription.endpoint)).schedule(subscription, secs, env.SUBJECT || 'mailto:ascende@users.noreply.github.com');
        return json({ ok: true, in: secs });
      }
      if (url.pathname === '/cancel' && req.method === 'POST') {
        const { endpoint } = await req.json();
        if (endpoint) await env.TIMER.get(env.TIMER.idFromName(endpoint)).cancel();
        return json({ ok: true });
      }
      if (url.pathname === '/') return new Response('ASCENDE push: ok', { headers: CORS });
      return json({ error: 'não encontrado' }, 404);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  }
};

// Um objeto por iPhone (guarda o próximo aviso) + um objeto que guarda as chaves VAPID.
export class RestTimer extends DurableObject {
  async keys() {
    let k = await this.ctx.storage.get('vapid');
    if (!k) { k = await newVapidKeys(); await this.ctx.storage.put('vapid', k); }
    return k;
  }
  async schedule(subscription, secs, subject) {
    await this.ctx.storage.put('job', { subscription, subject });
    await this.ctx.storage.setAlarm(Date.now() + secs * 1000);
  }
  async cancel() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.delete('job');
  }
  async alarm() {
    const job = await this.ctx.storage.get('job');
    if (!job) return;
    await this.ctx.storage.delete('job');
    const keys = await this.env.TIMER.get(this.env.TIMER.idFromName('vapid-keys')).keys();
    await sendPush(job.subscription, keys, job.subject);
  }
}
