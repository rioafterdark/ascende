// Cálculos: 1RM estimado, recordes, XP, níveis, nível de poder, conquistas.
import { POWER_PATTERNS } from './exercises.js';

export const DAY = 86400000;

export const LEVELS = [
  { n: 'Base', short: 'Base', xp: 0, color: '#8A8A96' },
  { n: 'Kaioken', short: 'Kaioken', xp: 300, color: '#C8453B' },
  { n: 'Super Saiyan', short: 'SSJ', xp: 900, color: '#D9AE4A' },
  { n: 'Super Saiyan 2', short: 'SSJ 2', xp: 2000, color: '#E6C878' },
  { n: 'Super Saiyan 3', short: 'SSJ 3', xp: 3500, color: '#B8862B' },
  { n: 'Super Saiyan God', short: 'God', xp: 5500, color: '#C2416A' },
  { n: 'Super Saiyan Blue', short: 'Blue', xp: 8000, color: '#4FB3D9' },
  { n: 'Ultra Instinct', short: 'UI', xp: 12000, color: '#C7CDD8' }
];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export const XP_RULES = { treino: 40, recorde: 25, maxRecordes: 5, semana: 60 };

// Fórmula de Epley. Acima de 12 reps a estimativa perde rigor, por isso é limitada.
export function e1rm(kg, reps) {
  kg = +kg || 0; reps = +reps || 0;
  if (kg <= 0 || reps <= 0) return 0;
  if (reps === 1) return kg;
  return kg * (1 + Math.min(reps, 12) / 30);
}
export const round1 = x => Math.round(x * 10) / 10;

export function doneSets(item) { return (item.sets || []).filter(s => s.done); }

export function sessionStats(sess) {
  let sets = 0, vol = 0, prs = 0, exCount = 0;
  for (const it of sess.items || []) {
    if (it.kind === 'ex') {
      const d = doneSets(it);
      if (d.length) exCount++;
      sets += d.length;
      for (const s of d) { vol += (+s.kg || 0) * (+s.reps || 0); if (s.pr) prs++; }
    } else if (it.kind === 'cardio' && it.done) exCount++;
  }
  return { sets, vol, prs, exCount };
}

// Melhor desempenho anterior num exercício (só sessões terminadas antes de `before`).
export function bestBefore(sessions, exId, before = Infinity) {
  let maxKg = 0, maxE = 0, maxReps = 0, count = 0;
  for (const s of sessions) {
    if (!s.end || s.start >= before) continue;
    for (const it of s.items || []) {
      if (it.kind !== 'ex' || it.exId !== exId) continue;
      for (const st of doneSets(it)) {
        count++;
        maxKg = Math.max(maxKg, +st.kg || 0);
        maxE = Math.max(maxE, e1rm(st.kg, st.reps));
        maxReps = Math.max(maxReps, +st.reps || 0);
      }
    }
  }
  return { maxKg, maxE, maxReps, count };
}

// Devolve o tipo de recorde de uma série, ou null.
export function prType(set, best, exType) {
  if (!best || best.count === 0) return null;
  const kg = +set.kg || 0, reps = +set.reps || 0;
  if (exType === 'corpo' && kg === 0) return reps > best.maxReps && best.maxReps > 0 ? 'reps' : null;
  if (kg <= 0 || reps <= 0) return null;
  if (kg > best.maxKg) return 'peso';
  if (e1rm(kg, reps) > best.maxE + 0.05) return '1rm';
  return null;
}

export function lastPerformance(sessions, exId) {
  const sorted = sessions.filter(s => s.end).sort((a, b) => b.start - a.start);
  for (const s of sorted) {
    const it = (s.items || []).find(i => i.kind === 'ex' && i.exId === exId && doneSets(i).length);
    if (it) return { date: s.start, sets: doneSets(it) };
  }
  return null;
}

export function exerciseHistory(sessions, exId) {
  const out = [];
  for (const s of sessions) {
    if (!s.end) continue;
    for (const it of s.items || []) {
      if (it.kind === 'ex' && it.exId === exId) {
        const d = doneSets(it);
        if (d.length) out.push({ date: s.start, sets: d, sid: s.id });
      }
    }
  }
  return out.sort((a, b) => b.date - a.date);
}

// Semanas começam à segunda-feira.
export function weekStart(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

export function workoutsInWeek(sessions, ws) {
  return sessions.filter(s => s.end && s.start >= ws && s.start < ws + 7 * DAY);
}

export function streakWeeks(sessions, target, now = Date.now()) {
  let ws = weekStart(now), streak = 0;
  if (workoutsInWeek(sessions, ws).length >= target) streak++;
  ws -= 7 * DAY;
  for (let i = 0; i < 520; i++, ws -= 7 * DAY) {
    if (workoutsInWeek(sessions, ws).length >= target) streak++; else break;
  }
  return streak;
}

// Séries por músculo (principal conta 1, secundário ½).
export function muscleSets(sessions, exMap, from = 0, to = Infinity) {
  const out = {};
  for (const s of sessions) {
    if (!s.end || s.start < from || s.start >= to) continue;
    addSessionMuscles(s, exMap, out);
  }
  return out;
}
export function addSessionMuscles(s, exMap, out = {}) {
  for (const it of s.items || []) {
    if (it.kind !== 'ex') continue;
    const ex = exMap.get(it.exId); if (!ex) continue;
    const n = doneSets(it).length; if (!n) continue;
    for (const m of ex.p) out[m] = (out[m] || 0) + n;
    for (const m of ex.s) out[m] = (out[m] || 0) + n / 2;
  }
  return out;
}

export function sessionXP(sess, sessionsBefore, weeklyTarget) {
  const parts = [{ label: 'Treino', xp: XP_RULES.treino }];
  const st = sessionStats(sess);
  const prs = Math.min(st.prs, XP_RULES.maxRecordes);
  if (prs) parts.push({ label: prs === 1 ? '1 recorde' : `${prs} recordes`, xp: prs * XP_RULES.recorde });
  const ws = weekStart(sess.start);
  const before = workoutsInWeek(sessionsBefore, ws).length;
  if (before + 1 === weeklyTarget) parts.push({ label: 'Semana cumprida', xp: XP_RULES.semana });
  return { xp: parts.reduce((a, p) => a + p.xp, 0), parts };
}

export const totalXP = sessions => sessions.reduce((a, s) => a + (s.end ? (s.xp || 0) : 0), 0);

export function levelFor(xp) {
  let i = 0;
  for (let k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k].xp) i = k;
  const cur = LEVELS[i], next = LEVELS[i + 1] || null;
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { i, cur, next, progress, remaining: next ? next.xp - xp : 0 };
}

// Nível de poder: melhor 1RM estimado em 5 padrões ÷ peso corporal × 100.
export function powerLevel(sessions, bodyweight, before = Infinity) {
  const best = {};
  for (const s of sessions) {
    if (!s.end || s.start >= before) continue;
    for (const it of s.items || []) {
      if (it.kind !== 'ex') continue;
      for (const st of doneSets(it)) {
        const v = e1rm(st.kg, st.reps);
        if (v > (best[it.exId] || 0)) best[it.exId] = v;
      }
    }
  }
  const parts = [];
  let sum = 0;
  for (const [pattern, ids] of Object.entries(POWER_PATTERNS)) {
    let top = 0, topId = null;
    for (const id of ids) if ((best[id] || 0) > top) { top = best[id]; topId = id; }
    parts.push({ pattern, exId: topId, e1rm: round1(top) });
    sum += top;
  }
  const value = bodyweight > 0 ? Math.round(sum / bodyweight * 100) : null;
  return { value, sum: round1(sum), parts };
}

export function latestWeight(body, before = Infinity) {
  const rows = body.filter(b => b.weight > 0 && b.date < before).sort((a, b) => b.date - a.date);
  return rows.length ? rows[0].weight : null;
}

export function achievementContext(sessions, body, settings) {
  const done = sessions.filter(s => s.end);
  let maxVol = 0, prCount = 0, cardioCount = 0, dist = 0, early = 0;
  for (const s of done) {
    const st = sessionStats(s);
    maxVol = Math.max(maxVol, st.vol); prCount += st.prs;
    if (s.kind === 'cardio') cardioCount++;
    for (const it of s.items || []) if (it.kind === 'cardio' && it.done) dist += +it.dist || 0;
    if (new Date(s.start).getHours() < 7) early++;
  }
  const bw = latestWeight(body);
  const pw = powerLevel(done, bw).value || 0;
  return { total: done.length, streak: streakWeeks(done, settings.weeklyTarget), maxVol, prCount, cardioCount, dist, early, power: pw };
}

const A = (id, n, d, key, goal) => ({ id, n, d, key, goal });
export const ACHIEVEMENTS = [
  A('t1', 'Primeiro treino', 'Termina o primeiro treino', 'total', 1),
  A('t10', '10 treinos', 'Termina 10 treinos', 'total', 10),
  A('t25', '25 treinos', 'Termina 25 treinos', 'total', 25),
  A('t50', '50 treinos', 'Termina 50 treinos', 'total', 50),
  A('t100', '100 treinos', 'Termina 100 treinos', 'total', 100),
  A('t250', '250 treinos', 'Termina 250 treinos', 'total', 250),
  A('s4', 'Série de 4 semanas', '4 semanas seguidas a cumprir o objetivo', 'streak', 4),
  A('s12', 'Série de 12 semanas', '12 semanas seguidas', 'streak', 12),
  A('s26', 'Meio ano', '26 semanas seguidas', 'streak', 26),
  A('s52', 'Um ano inteiro', '52 semanas seguidas', 'streak', 52),
  A('v5', '5 t numa sessão', 'Volume de 5 000 kg num treino', 'maxVol', 5000),
  A('v10', '10 t numa sessão', 'Volume de 10 000 kg num treino', 'maxVol', 10000),
  A('v20', '20 t numa sessão', 'Volume de 20 000 kg num treino', 'maxVol', 20000),
  A('r10', '10 recordes', 'Bate 10 recordes', 'prCount', 10),
  A('r50', '50 recordes', 'Bate 50 recordes', 'prCount', 50),
  A('r100', '100 recordes', 'Bate 100 recordes', 'prCount', 100),
  A('c10', 'Pulmões I', '10 sessões de cardio', 'cardioCount', 10),
  A('c50', 'Pulmões II', '50 sessões de cardio', 'cardioCount', 50),
  A('d50', '50 km', '50 km de cardio registados', 'dist', 50),
  A('d250', '250 km', '250 km de cardio registados', 'dist', 250),
  A('p500', 'Poder 500', 'Nível de poder 500', 'power', 500),
  A('p750', 'Poder 750', 'Nível de poder 750', 'power', 750),
  A('p1000', 'Mais de mil', 'Nível de poder 1000', 'power', 1000),
  A('early', 'Hora dourada', 'Começa um treino antes das 7h', 'early', 1)
];

export function achievementStatus(ctx) {
  return ACHIEVEMENTS.map(a => ({ ...a, cur: ctx[a.key] || 0, done: (ctx[a.key] || 0) >= a.goal }));
}

export function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
export function fmtNum(x, d = 1) {
  if (x == null || isNaN(x)) return '–';
  return Number(x).toLocaleString('pt-PT', { maximumFractionDigits: d });
}
export function fmtKg(x) {
  if (x >= 1000) return fmtNum(x / 1000, 1) + ' t';
  return fmtNum(x, 1) + ' kg';
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const fmtDate = ts => { const d = new Date(ts); return `${d.getDate()} ${MESES[d.getMonth()]}`; };
export const fmtDateLong = ts => { const d = new Date(ts); return `${DIAS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`; };
export const fmtDateCard = ts => { const d = new Date(ts); return `${d.getDate()} ${MESES[d.getMonth()].toUpperCase()} ${d.getFullYear()}`; };
export const monthShort = m => MESES[m];
export function relDays(ts) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(ts); b.setHours(0, 0, 0, 0);
  const d = Math.round((a - b) / DAY);
  if (d <= 0) return 'hoje';
  if (d === 1) return 'ontem';
  return `há ${d} dias`;
}
