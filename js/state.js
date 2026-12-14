// Estado da app em memória + gravação no IndexedDB.
import { db } from './db.js';
import { BUILTIN } from './exercises.js';

export const S = {
  settings: { effort: 'rir', weeklyTarget: 4, rest: 120, sound: true },
  routines: [], sessions: [], body: [], custom: [],
  favs: new Set(), exMap: new Map(),
  active: null, push: null,
  nav: [{ v: 'home', p: {} }],
  sheet: null,
  ui: { lib: { q: '', m: '', eq: '', fav: false, sel: [] }, card: { map: true, power: true, transparent: false }, layout: 'canto', prog: { m: 'peito' }, body: { range: 30 }, cardio: { tab: 'maquina', machine: 'c-passadeira', outdoor: 'c-corrida', imode: 'tabata', cmode: 'emom', form: {} } }
};

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = o => JSON.parse(JSON.stringify(o));
export const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };

export function rebuildExMap() {
  S.exMap = new Map();
  for (const e of BUILTIN) S.exMap.set(e.id, e);
  for (const e of S.custom) S.exMap.set(e.id, { ...e, builtin: false });
}
export const ex = id => S.exMap.get(id) || { id, n: 'Exercício removido', eq: 'outro', p: [], s: [], t: 'forca' };
export const finished = () => S.sessions.filter(s => s.end).sort((a, b) => a.start - b.start);

export async function loadAll() {
  S.settings = { ...S.settings, ...(await db.getKV('settings', {})) };
  const [r, s, b, c] = await Promise.all(['routines', 'sessions', 'body', 'exercises'].map(x => db.all(x)));
  S.routines = r.sort((a, b2) => (a.order ?? a.created ?? 0) - (b2.order ?? b2.created ?? 0));
  S.sessions = s; S.body = b; S.custom = c;
  S.favs = new Set(await db.getKV('favs', []));
  S.active = await db.getKV('active', null);
  S.push = await db.getKV('push', null);
  rebuildExMap();
}

export const save = {
  settings: () => db.setKV('settings', S.settings),
  favs: () => db.setKV('favs', [...S.favs]),
  routine: r => db.put('routines', r),
  delRoutine: id => db.del('routines', id),
  session: s => db.put('sessions', s),
  delSession: id => db.del('sessions', id),
  body: b => db.put('body', b),
  delBody: id => db.del('body', id),
  custom: e => db.put('exercises', e),
  delCustom: id => db.del('exercises', id)
};

let activeTimer = null;
export function saveActive(now = false) {
  clearTimeout(activeTimer);
  const doit = () => db.setKV('active', S.active);
  if (now) return doit();
  activeTimer = setTimeout(doit, 400);
}
