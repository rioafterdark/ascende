// Ecrãs da app (HTML gerado). As ações estão em app.js (data-a / data-in).
import { S, esc, ex, finished, num } from './state.js';
import * as L from './logic.js';
import { MUSCLES, MUSCLE_FILTERS, EQUIPMENT, BUILTIN, CARDIO_MACHINES, CARDIO_OUTDOOR } from './exercises.js';
import { bodySVG, levelsFromSets, WEEK_STEPS, SESSION_STEPS } from './body.js';
import { markSVG } from './card.js';
import { buildPhases } from './timer.js';

// ── Ícones ──
const sv = (d, s = 20, w = 1.9) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I = {
  back: sv('<path d="M15 6l-6 6 6 6"/>'), close: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>',
  dots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  check: sv('<path d="M5 12l5 5 9-10"/>', 18, 3), chev: sv('<path d="M9 6l6 6-6 6"/>', 16, 2.2),
  star: sv('<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>'),
  starOn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#D9AE4A" aria-hidden="true"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/></svg>',
  camera: sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 16, 2),
  share: sv('<path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/>', 22, 2), down: sv('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', 20, 2.2),
  bell: sv('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>', 16, 1.8),
  gallery: sv('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', 22, 1.8),
  flip: sv('<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4"/>', 22, 1.8),
  pause: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  resume: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>',
  prev: sv('<path d="M18 6L9 12l9 6zM6 6v12"/>', 22, 2), next: sv('<path d="M6 6l9 6-9 6zM18 6v12"/>', 22, 2),
  pulse: sv('<path d="M3 12h4l3-8 4 16 3-8h4"/>', 18, 2),
  home: sv('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', 22, 1.8),
  list: sv('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', 22, 1.8),
  chart: sv('<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>', 22, 1.8),
  dumbbell: sv('<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>', 22, 1.8),
  ascend: sv('<path d="M6 13l6-6 6 6M6 19l6-6 6 6"/>', 22, 1.8),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 18, 2)
};

// Linhas de velocidade estilo manga (decorativas).
export function focusSVG(w, h, cx, cy, rin, n, seed = 5, alpha = 0.3, color = '#D9AE4A') {
  let s = seed;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const rout = Math.hypot(w, h);
  let p = '';
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n + (r() - 0.5) * 0.06, r0 = rin * (1 + r() * 0.35), wd = 1 + r() * 2.6;
    const px = -Math.sin(a), py = Math.cos(a), ox = cx + Math.cos(a) * rout, oy = cy + Math.sin(a) * rout;
    p += `<path d="M${(cx + Math.cos(a) * r0).toFixed(0)} ${(cy + Math.sin(a) * r0).toFixed(0)}L${(ox + px * wd * 3).toFixed(0)} ${(oy + py * wd * 3).toFixed(0)}L${(ox - px * wd * 3).toFixed(0)} ${(oy - py * wd * 3).toFixed(0)}Z" fill-opacity="${(alpha * (0.35 + r() * 0.65)).toFixed(2)}"/>`;
  }
  return `<svg class="fx" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="${color}">${p}</g></svg>`;
}

const effLabel = () => S.settings.effort === 'rir' ? 'RIR' : 'RPE';
const top = (title, { back = true, right = '', cls = '' } = {}) =>
  `<header class="top">${back ? `<button class="icon-btn" data-a="back" aria-label="Voltar">${I.back}</button>` : ''}<h1 class="title ${cls}" style="${back ? 'flex:1;text-align:center' : ''}">${title}</h1>${right || (back ? '<span style="width:44px"></span>' : '')}</header>`;
const restFmt = s => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`;

export function tabsHTML(v) {
  const t = [['home', 'Início', I.home], ['routines', 'Rotinas', I.list], ['progress', 'Progresso', I.chart], ['library', 'Exercícios', I.dumbbell], ['ascension', 'Ascensão', I.ascend]];
  return `<nav class="tabs" aria-label="Navegação">${t.map(([k, l, i]) => `<button data-a="tab" data-v="${k}" class="${v === k ? 'on' : ''}" ${v === k ? 'aria-current="page"' : ''}>${i}${l}</button>`).join('')}</nav>`;
}

export function routineSummary(r) {
  let sets = 0, sec = 0, exN = 0; const ms = {};
  for (const it of r.items || []) {
    if (it.kind === 'cardio') { sec += (num(it.min) || 10) * 60; continue; }
    exN++; const n = +it.sets || 3; sets += n; sec += n * (40 + (+it.rest || S.settings.rest));
    const e = ex(it.exId); for (const m of e.p) ms[m] = (ms[m] || 0) + n; for (const m of e.s) ms[m] = (ms[m] || 0) + n / 2;
  }
  const topM = Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MUSCLES[m]);
  return { sets, min: Math.round(sec / 60), exN, ms, topM };
}
function lastDone(routineId) {
  const s = finished().filter(x => x.routineId === routineId).pop();
  return s ? L.relDays(s.start) : 'nunca feita';
}

// ════════ INÍCIO ════════
export function vHome() {
  const done = finished();
  const xp = L.totalXP(done), lv = L.levelFor(xp);
  const bw = L.latestWeight(S.body);
  const pw = L.powerLevel(done, bw);
  const ago = Date.now() - 30 * L.DAY;
  const old = L.powerLevel(done, L.latestWeight(S.body, ago) || bw, ago);
  const delta = pw.value != null && old.value != null && done.some(s => s.start < ago) ? pw.value - old.value : null;
  const ws = L.weekStart(Date.now()), today = new Date().setHours(0, 0, 0, 0);
  const letters = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const days = letters.map((l, i) => {
    const d0 = ws + i * L.DAY, ss = done.filter(s => s.start >= d0 && s.start < d0 + L.DAY);
    const f = ss.some(s => s.kind !== 'cardio'), c = ss.some(s => s.kind === 'cardio' || (s.items || []).some(it => it.kind === 'cardio' && it.done));
    const cls = (f && c ? 'fc' : f ? 'f' : c ? 'c' : '') + (d0 === today ? ' today' : '');
    return `<div><span class="${cls}"></span><b style="${d0 === today ? 'color:var(--tx)' : ''};font-weight:700">${l}</b></div>`;
  }).join('');
  const weekN = L.workoutsInWeek(done, ws).length, streak = L.streakWeeks(done, S.settings.weeklyTarget);
  const powerSub = pw.value == null ? `<button class="link" data-a="go" data-v="body" style="padding:0">Regista o teu peso para calcular</button>`
    : delta != null ? `${delta >= 0 ? '+' : ''}${delta} este mês` : 'Bate recordes para subir';
  const routines = S.routines.slice(0, 4).map(r => {
    const sm = routineSummary(r);
    return `<button class="card tight row" style="text-align:left;justify-content:space-between;min-height:64px" data-a="startRoutine" data-id="${r.id}">
      <span style="display:flex;flex-direction:column;gap:2px;min-width:0"><b style="font-size:16px">${esc(r.name)}</b><span class="small muted">${sm.exN} exercícios · ~${sm.min} min · ${lastDone(r.id)}</span></span><span class="dim">${I.chev}</span></button>`;
  }).join('') || `<div class="card empty">Ainda não tens rotinas. Cria a primeira com os teus exercícios.<br><button class="btn outline-gold sm" data-a="newRoutine" style="margin-top:10px">Criar rotina</button></div>`;
  return `<div class="view">
  <header class="top"><div class="row">${markSVG(32)}<h1 class="title" style="font-weight:600">ASCENDE</h1></div>
    <button class="icon-btn" data-a="go" data-v="settings" aria-label="Definições">${I.gear}</button></header>
  ${S.active ? `<button class="resume" data-a="openWorkout"><span>Treino em curso · ${esc(S.active.name)}</span><span data-elapsed>${L.fmtDur((Date.now() - S.active.start) / 1000)}</span></button>` : ''}
  <section class="hero" aria-label="Nível de poder">
    ${focusSVG(350, 200, 175, 100, 78, 64, 4, 0.3)}<span class="kanji" aria-hidden="true">昇</span>
    <div class="between"><span class="label" style="font-size:12px;letter-spacing:2px;white-space:nowrap;min-width:0;overflow:hidden">NÍVEL DE PODER</span><button class="tag" data-a="tab" data-v="ascension">${L.ROMAN[lv.i]} · ${esc(lv.cur.n.toUpperCase())}</button></div>
    <div style="text-align:center"><div class="power">${pw.value ?? '—'}</div><div class="small gold" style="font-weight:600;margin-top:4px">${powerSub}</div></div>
    <div style="display:flex;flex-direction:column;gap:6px"><div class="between tiny muted" style="font-weight:600"><span>${lv.next ? `Próximo: ${L.ROMAN[lv.i + 1]} · ${esc(lv.next.n)}` : 'Nível máximo'}</span><span>${lv.next ? `faltam ${lv.remaining} XP` : `${xp} XP`}</span></div><div class="bar"><i style="width:${Math.round(lv.progress * 100)}%"></i></div></div>
  </section>
  <section class="card" style="display:flex;flex-direction:column;gap:10px">
    <div class="baseline"><h2 style="font-size:15px;font-weight:700">Esta semana</h2><span class="small muted" style="font-weight:600">${weekN} / ${S.settings.weeklyTarget} treinos${streak ? ` · série de ${streak} ${streak === 1 ? 'semana' : 'semanas'}` : ''}</span></div>
    <div class="week">${days}</div>
    <div class="row tiny muted" style="gap:14px;font-weight:600"><span class="row" style="gap:5px"><i class="dot" style="background:var(--gold)"></i>Força</span><span class="row" style="gap:5px"><i class="dot" style="background:var(--cy)"></i>Cardio</span><button class="link" style="margin-left:auto;padding:0;font-size:13px" data-a="go" data-v="history">Ver histórico ›</button></div>
  </section>
  <button class="btn primary big" data-a="${S.active ? 'openWorkout' : 'startPicker'}">${I.play}${S.active ? 'Continuar treino' : 'Começar treino'}</button>
  <div class="grid2" style="margin-top:-4px"><button class="btn" data-a="startFree" ${S.active ? 'disabled' : ''}>Treino livre</button><button class="btn" data-a="go" data-v="cardio"><i class="dot" style="background:var(--cy)"></i>Cardio</button></div>
  <div class="baseline" style="margin-top:4px"><h2 class="h2">As tuas rotinas</h2><button class="link" data-a="newRoutine">+ Nova rotina</button></div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:-6px">${routines}</div>
  </div>`;
}

// ════════ ROTINAS ════════
export function vRoutines() {
  const list = S.routines.map(r => {
    const sm = routineSummary(r), lv = levelsFromSets(sm.ms, SESSION_STEPS);
    return `<div class="card" style="display:flex;gap:12px;align-items:center">
      <div class="row" style="gap:2px;flex:none">${bodySVG('front', lv, { w: 30, h: 50 })}${bodySVG('back', lv, { w: 30, h: 50 })}</div>
      <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><b style="font-size:16px">${esc(r.name)}</b><span class="small muted">${sm.exN} exercícios · ${sm.sets} séries · ~${sm.min} min</span><span class="tiny dim">${lastDone(r.id)}</span></div>
      <div style="display:flex;flex-direction:column;gap:6px"><button class="btn primary sm" data-a="startRoutine" data-id="${r.id}" ${S.active ? 'disabled' : ''}>Começar</button><button class="btn ghost sm" data-a="editRoutine" data-id="${r.id}">Editar</button></div></div>`;
  }).join('');
  return `<div class="view">
  <header class="top"><h1 class="title">Rotinas</h1><button class="btn outline-gold sm" data-a="newRoutine">+ Nova</button></header>
  ${list || `<div class="card empty">Cria rotinas com os teus exercícios: escolhes séries, repetições, descanso e esforço alvo. Também podes juntar blocos de cardio.</div>`}
  </div>`;
}

export function vRoutineEdit() {
  const d = S.ui.draft; if (!d) return vRoutines();
  const sm = routineSummary(d), lv = levelsFromSets(sm.ms, SESSION_STEPS);
  const items = d.items.map((it, i) => {
    if (it.kind === 'cardio') {
      return `<button class="card cy row" style="text-align:left;gap:12px" data-a="editItem" data-i="${i}"><span class="cy">${I.pulse}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><b style="font-size:15px">Cardio · ${esc(ex(it.exId).n)}</b><span class="small" style="color:var(--cy-l)">${it.min || 10} min${it.note ? ' · ' + esc(it.note) : ''}</span></span><span class="dim">${I.dots}</span></button>`;
    }
    const e = ex(it.exId), prevSS = i > 0 && d.items[i - 1].ss;
    const effT = it.eff ? ` · ${effLabel()} ${esc(it.eff)}` : '';
    return `<button class="card row" style="text-align:left;gap:12px;${prevSS ? 'margin-top:-6px;border-top-left-radius:4px;border-top-right-radius:4px' : ''}${it.ss ? ';border-bottom-left-radius:4px;border-bottom-right-radius:4px' : ''}" data-a="editItem" data-i="${i}">
      <span class="num gold" style="font-size:22px;width:18px">${i + 1}</span>
      <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px">${it.ss ? '<span class="ss">SUPERSET ↓</span>' : ''}<b style="font-size:15px">${esc(e.n)}</b><span class="small muted">${it.sets} × ${it.repMin === it.repMax ? it.repMin : `${it.repMin}–${it.repMax}`}${e.t === 'tempo' ? ' s' : ''} · descanso ${restFmt(+it.rest)}${effT}</span></span><span class="dim">${I.dots}</span></button>`;
  }).join('');
  return `<div class="view no-tabs">
  <header class="top"><button class="icon-btn" data-a="cancelRoutine" aria-label="Voltar">${I.back}</button><h1 class="title" style="font-size:24px">${d.isNew ? 'Nova rotina' : 'Editar rotina'}</h1><button class="btn primary sm" data-a="saveRoutine">Guardar</button></header>
  ${d.fromSession ? `<div class="card gold small" style="color:var(--gold-l);line-height:1.45">Criada a partir do treino. Dá-lhe um nome, ajusta o que quiseres e carrega em <b>Guardar</b>.</div>` : ''}
  <div class="field"><label for="rname">Nome</label><input id="rname" class="input" data-in="draftName" value="${esc(d.name)}" placeholder="Ex.: Push · Peito e ombros" autocomplete="off"></div>
  <section class="card row" style="gap:14px"><div class="row" style="gap:4px;flex:none">${bodySVG('front', lv, { w: 54, h: 90, label: 'Frente' })}${bodySVG('back', lv, { w: 54, h: 90, label: 'Costas' })}</div>
    <div style="display:flex;flex-direction:column;gap:4px"><b style="font-size:15px">${sm.topM.length ? sm.topM.join(' · ') : 'Sem exercícios'}</b><span class="small muted">${sm.sets} séries · ~${sm.min} min</span><span class="tiny dim">Toca num exercício para editar séries, reps, descanso e superset.</span></div></section>
  <div class="baseline"><h2 class="h2">Exercícios</h2><span class="small dim">${d.items.length}</span></div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:-4px">${items || '<div class="card empty">Adiciona exercícios da biblioteca.</div>'}</div>
  <div class="grid2"><button class="btn dashed" data-a="pick" data-mode="routine">+ Exercício</button><button class="btn dashed cy" data-a="cardioBlockSheet" data-target="routine">+ Bloco de cardio</button></div>
  ${d.isNew ? '' : `<button class="btn danger" data-a="confirm" data-what="delRoutine">Apagar rotina</button>`}
  </div>`;
}

// ════════ TREINO ════════
function prevFor(exId) { const p = L.lastPerformance(S.sessions, exId); return p ? p.sets : []; }
function bestSetText(exId) {
  let best = null, be = 0;
  for (const s of S.sessions) for (const it of s.items || []) if (it.kind === 'ex' && it.exId === exId) for (const st of L.doneSets(it)) { const e = L.e1rm(st.kg, st.reps); if (e > be) { be = e; best = st; } }
  return best ? `${L.fmtNum(best.kg)} kg × ${best.reps}` : null;
}
export function vWorkout() {
  const a = S.active; if (!a) return vHome();
  const segs = a.items.map(it => {
    const full = it.kind === 'cardio' ? it.done : it.sets.length && it.sets.every(s => s.done);
    const some = it.kind === 'ex' && it.sets.some(s => s.done);
    return `<span style="height:5px;border-radius:3px;background:${full ? 'var(--gold)' : some ? '#94742A' : 'var(--line)'}"></span>`;
  }).join('');
  const cards = a.items.map((it, i) => it.kind === 'cardio' ? cardioCard(it, i) : exCard(it, i, a)).join('');
  return `<div class="view no-tabs ${a.rest ? 'with-rest' : ''}">
  <header class="top"><button class="icon-btn" data-a="home" aria-label="Minimizar">${I.back}</button>
    <div style="flex:1;min-width:0"><h1 style="font-size:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</h1><div class="small muted" style="font-weight:600"><span data-elapsed>${L.fmtDur((Date.now() - a.start) / 1000)}</span> · ${a.items.length} ${a.items.length === 1 ? 'exercício' : 'exercícios'}</div></div>
    <button class="btn primary sm" data-a="finishWorkout">Terminar</button></header>
  ${a.items.length ? `<div style="display:grid;grid-template-columns:repeat(${a.items.length},minmax(0,1fr));gap:4px">${segs}</div>` : ''}
  ${cards || '<div class="card empty">Treino livre: adiciona os exercícios que vais fazer.</div>'}
  <div class="grid2"><button class="btn dashed" data-a="pick" data-mode="workout">+ Exercício</button><button class="btn dashed cy" data-a="cardioBlockSheet" data-target="workout">+ Cardio</button></div>
  </div>${a.rest ? restBar(a.rest) : ''}`;
}
function exCard(it, i, a) {
  const e = ex(it.exId), prev = prevFor(it.exId), last = prev.length ? prev[0] : null, best = bestSetText(it.exId);
  const prevSS = i > 0 && a.items[i - 1].kind === 'ex' && a.items[i - 1].ss;
  const isT = e.t === 'tempo', isB = e.t === 'corpo';
  const h = `<div class="sets-h"><span>#</span><span>Anterior</span><span>${isB ? '+kg' : 'kg'}</span><span>${isT ? 'seg' : 'Reps'}</span><span>${effLabel()}</span><span></span></div>`;
  const rows = it.sets.map((st, j) => {
    const p = prev[j];
    const prevTxt = st.pr ? `<span class="prtag">RECORDE</span>` : p ? `${p.kg ? L.fmtNum(p.kg) + '×' : ''}${p.reps}${isT ? 's' : ''}` : '–';
    const phKg = p && p.kg ? L.fmtNum(p.kg) : (isB || isT ? '–' : 'kg');
    const phR = p ? p.reps : (it.target ? it.target.repMax : '');
    return `<div class="set ${st.done ? 'done' : ''}">
      <button class="set-n" data-a="setMenu" data-i="${i}" data-j="${j}" aria-label="Opções da série ${j + 1}">${j + 1}</button>
      <button class="prev" data-a="usePrev" data-i="${i}" data-j="${j}" aria-label="Usar valores anteriores">${prevTxt}</button>
      <input inputmode="decimal" data-in="set" data-i="${i}" data-j="${j}" data-f="kg" value="${esc(st.kg)}" placeholder="${phKg}" aria-label="Série ${j + 1}, peso">
      <input inputmode="numeric" data-in="set" data-i="${i}" data-j="${j}" data-f="reps" value="${esc(st.reps)}" placeholder="${phR}" aria-label="Série ${j + 1}, ${isT ? 'segundos' : 'repetições'}">
      <input inputmode="decimal" data-in="set" data-i="${i}" data-j="${j}" data-f="eff" value="${esc(st.eff)}" placeholder="${it.target && it.target.eff ? esc(it.target.eff) : '–'}" aria-label="Série ${j + 1}, ${effLabel()} (opcional)">
      <button class="check" data-a="toggleSet" data-i="${i}" data-j="${j}" aria-label="${st.done ? 'Desmarcar' : 'Concluir'} série ${j + 1}">${st.done ? `<span style="color:var(--gold-ink)">${I.check}</span>` : ''}</button></div>`;
  }).join('');
  const target = it.target ? `${it.target.sets} × ${it.target.repMin === it.target.repMax ? it.target.repMin : it.target.repMin + '–' + it.target.repMax}${it.target.eff ? ` · ${effLabel()} ${esc(it.target.eff)}` : ''}` : '';
  return `<section class="ex-card" style="${prevSS ? 'margin-top:-8px;border-top-left-radius:4px;border-top-right-radius:4px' : ''}">
    ${it.ss ? '<span class="ss">SUPERSET COM O SEGUINTE</span>' : ''}
    <div class="ex-head"><button class="ex-name" data-a="exMenu" data-i="${i}">${esc(e.n)}</button><button class="icon-btn plain" data-a="exMenu" data-i="${i}" aria-label="Opções do exercício">${I.dots}</button></div>
    <div class="chips" style="gap:6px">${last ? `<span class="pill">Último · ${last.kg ? L.fmtNum(last.kg) + ' kg × ' : ''}${last.reps}${isT ? ' s' : ''}</span>` : ''}${best ? `<span class="pill gold">Recorde · ${best}</span>` : ''}${target ? `<span class="pill">Alvo · ${target}</span>` : ''}${!last && !best && !target ? '<span class="pill">Primeira vez</span>' : ''}</div>
    ${h}${rows}
    <button class="btn dashed sm" data-a="addSet" data-i="${i}">+ Série</button></section>`;
}
function cardioCard(it, i) {
  const f = (k, l, im = 'decimal') => `<div class="field"><label>${l}</label><input class="input" style="height:44px" inputmode="${im}" data-in="cardioField" data-i="${i}" data-f="${k}" value="${esc(it[k] ?? '')}"></div>`;
  return `<section class="ex-card cardio">
    <div class="ex-head"><button class="ex-name" data-a="exMenu" data-i="${i}"><span class="cy">Cardio · </span>${esc(it.label || ex(it.exId).n)}</button><button class="icon-btn plain" data-a="exMenu" data-i="${i}" aria-label="Opções">${I.dots}</button></div>
    ${it.plan ? `<span class="small" style="color:var(--cy-l)">Plano: ${esc(it.plan)}</span>` : ''}
    <div class="grid3">${f('min', 'Minutos')}${f('dist', 'Km')}${f('kcal', 'Kcal', 'numeric')}${f('hrAvg', 'FC média', 'numeric')}${f('hrMax', 'FC máx.', 'numeric')}${f('level', 'Incl./nível')}</div>
    <button class="btn ${it.done ? 'cyan' : 'ghost'}" data-a="toggleCardio" data-i="${i}">${it.done ? '✓ Concluído' : 'Marcar como concluído'}</button></section>`;
}
export function restBar(r) {
  const rem = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  return `<section class="restbar" aria-label="Descanso">
    <div class="baseline"><span class="small muted" style="font-weight:700">Descanso${r.info ? ` · <span class="dim" style="font-weight:600">${esc(r.info)}</span>` : ''}</span><span class="t" data-rest-t>${L.fmtDur(rem)}</span></div>
    <div class="bar"><i data-rest-bar style="width:${Math.round(rem / r.total * 100)}%"></i></div>
    <div class="grid3"><button class="btn sm" data-a="restAdj" data-d="-15">−15 s</button><button class="btn sm" data-a="restAdj" data-d="15">+15 s</button><button class="btn sm" style="background:var(--tx);color:var(--bg);border-color:var(--tx)" data-a="restSkip">Saltar</button></div>
    ${S.push && S.push.sub ? `<div class="row tiny muted" style="gap:6px"><span class="gold">${I.bell}</span>Notificação mesmo com o ecrã bloqueado</div>` : ''}
  </section>`;
}

export function vFinish() {
  const a = S.active; if (!a) return vHome();
  const st = L.sessionStats(a), dur = (Date.now() - a.start) / 1000;
  const preview = L.sessionXP({ ...a, end: Date.now() }, S.sessions.filter(s => s.end), S.settings.weeklyTarget);
  const btns = Array.from({ length: 10 }, (_, k) => k + 1).map(n => `<button class="btn" style="height:44px;padding:0;${a.rpe === n ? 'background:var(--gold);border-color:var(--gold);color:var(--gold-ink)' : ''}" data-a="rpe" data-n="${n}" aria-pressed="${a.rpe === n}">${n}</button>`).join('');
  const desc = { 1: 'Muito leve', 2: 'Leve', 3: 'Leve', 4: 'Moderado', 5: 'Moderado', 6: 'Moderado a duro', 7: 'Duro', 8: 'Duro', 9: 'Muito duro', 10: 'Máximo' };
  return `<div class="view no-tabs">
  <button class="link" style="align-self:flex-start;padding:0" data-a="back">‹ Voltar ao treino</button>
  <header><h1 class="title" style="font-size:38px;color:var(--gold);letter-spacing:3px">Treino concluído</h1><p class="subtitle" style="margin-top:2px">${esc(a.name)} · ${L.fmtDateLong(a.start)}</p></header>
  <div class="grid2">
    <div class="card tight"><div class="tiny muted" style="font-weight:600">Duração</div><div class="num" style="font-size:32px">${L.fmtDur(dur)}</div></div>
    <div class="card tight"><div class="tiny muted" style="font-weight:600">Volume</div><div class="num" style="font-size:32px">${L.fmtKg(st.vol)}</div></div>
    <div class="card tight"><div class="tiny muted" style="font-weight:600">Séries</div><div class="num" style="font-size:32px">${st.sets}</div></div>
    <div class="card tight gold"><div class="tiny" style="font-weight:600;color:var(--gold-l)">Recordes</div><div class="num gold" style="font-size:32px">${st.prs}</div></div>
  </div>
  <section class="card" style="display:flex;flex-direction:column;gap:10px"><div class="baseline"><h2 style="font-size:16px;font-weight:700">Esforço da sessão</h2><span class="small muted">RPE 1–10</span></div>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">${btns}</div>
    <p class="small muted">${a.rpe ? `<span class="gold" style="font-weight:700">${a.rpe} · ${desc[a.rpe]}.</span>` : 'Opcional. Ajuda a ver se estás a recuperar bem.'}</p></section>
  <div class="card gold between"><span style="font-weight:700;color:var(--gold-l)">+${preview.xp} XP</span><span class="small" style="color:#D9CDA6">${preview.parts.map(p => `${esc(p.label)} +${p.xp}`).join(' · ')}</span></div>
  <div class="field"><label for="notes">Notas (opcional)</label><textarea id="notes" class="input" data-in="notes" placeholder="Como te sentiste, ajustes para a próxima…">${esc(a.notes || '')}</textarea></div>
  <button class="btn primary big" data-a="saveWorkout" data-card="1">Guardar e criar cartão</button>
  <button class="btn ghost" data-a="saveWorkout" style="margin-top:-6px;border:none">Guardar sem cartão</button>
  ${a.routineId ? '' : `<button class="btn outline-gold" data-a="saveWorkout" data-routine="1">Guardar e criar rotina com este treino</button>`}
  <button class="btn danger" data-a="confirm" data-what="discardWorkout">Descartar treino</button>
  </div>`;
}

// ════════ CARTÃO ════════
export function vCard(p) {
  const c = S.ui.card;
  const chip = (k, l) => `<button class="chip ${c[k] ? 'on' : ''}" style="${c[k] ? 'background:var(--gold-bg);color:var(--gold-l);border-color:var(--gold)' : ''}" data-a="cardOpt" data-k="${k}" aria-pressed="${!!c[k]}">${l}</button>`;
  return `<div class="view no-tabs" style="background:#000">
  <header class="top"><button class="icon-btn" data-a="home" aria-label="Fechar">${I.close}</button><h1 style="font-size:17px;font-weight:700">Cartão do treino</h1><span style="width:44px"></span></header>
  <div class="card-preview"><img id="cardImg" alt="Cartão do treino" style="opacity:.0;transition:opacity .2s"></div>
  <div class="chips" style="justify-content:center"><button class="chip" style="border-color:var(--tx)" data-a="go" data-v="camera" data-sid="${p.sid}">${I.camera} Com foto</button>${chip('map', 'Mapa muscular')}${chip('power', 'Nível de poder')}${chip('transparent', 'Sem fundo')}</div>
  <div class="row"><button class="btn primary" style="flex:1;height:54px" data-a="saveImage">${I.down}Guardar na galeria</button><button class="icon-btn" style="width:54px;height:54px" data-a="saveImage" aria-label="Partilhar">${I.share}</button></div>
  <p class="tiny muted" style="text-align:center;margin-top:-4px">Abre o menu de partilha: “Guardar imagem” põe-na nas Fotos.</p>
  </div>`;
}
export function vCamera() {
  const L2 = [['completo', 'COMPLETO'], ['canto', 'CANTO'], ['mapa', 'SÓ MAPA']];
  return `<div class="full" id="camFull">
    <div class="cam-box" id="camBox"><video id="camVideo" playsinline autoplay muted></video><canvas id="camOverlay" width="1080" height="1920"></canvas>
      <div id="camMsg" class="empty hidden" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px"></div></div>
    <div class="cam-top"><button class="icon-btn glass" data-a="back" aria-label="Fechar câmara">${I.close}</button><span class="tag" style="border:none;color:var(--tx)">FOTO DO TREINO</span><button class="icon-btn glass" data-a="flipCam" aria-label="Virar câmara">${I.flip}</button></div>
    <div style="margin-top:auto;padding:12px 28px calc(var(--sab) + 22px);display:flex;flex-direction:column;gap:14px">
      <div class="row" style="justify-content:center;gap:20px;font-family:var(--cond);font-weight:600;font-size:13px;letter-spacing:2px">${L2.map(([k, l]) => `<button data-a="layout" data-l="${k}" style="background:none;border:none;padding:6px 0;${S.ui.layout === k ? 'color:var(--gold);border-bottom:1px solid var(--gold)' : 'color:var(--mut)'}">${l}</button>`).join('')}</div>
      <div class="between"><label class="icon-btn" style="width:52px;height:52px" aria-label="Escolher da galeria">${I.gallery}<input type="file" accept="image/*" data-in="photoFile" class="hidden"></label>
        <button class="shutter" data-a="shoot" aria-label="Tirar foto"><i></i></button>
        <label class="icon-btn" style="width:52px;height:52px" aria-label="Câmara do iPhone">${I.camera}<input type="file" accept="image/*" capture="environment" data-in="photoFile" class="hidden"></label></div>
    </div></div>`;
}
export function vPhoto() {
  const opts = [['completo', 'Completo'], ['canto', 'Canto'], ['mapa', 'Só mapa']];
  return `<div class="view no-tabs" style="background:#000">
  <header class="top"><button class="icon-btn" data-a="back" aria-label="Voltar">${I.back}</button><h1 style="font-size:17px;font-weight:700">Cartão com foto</h1><button class="link" data-a="retake">Repetir</button></header>
  <div class="card-preview"><img id="photoImg" alt="Cartão com foto" style="opacity:0;transition:opacity .2s"></div>
  <div class="grid3" role="radiogroup" aria-label="Modelo">${opts.map(([k, l]) => `<button class="btn" role="radio" aria-checked="${S.ui.layout === k}" style="height:52px;${S.ui.layout === k ? 'background:var(--gold-bg);border-color:var(--gold);color:var(--gold-l)' : ''}" data-a="layout" data-l="${k}">${l}</button>`).join('')}</div>
  <div class="row"><button class="btn primary" style="flex:1;height:54px" data-a="saveImage" data-photo="1">${I.down}Guardar na galeria</button><button class="icon-btn" style="width:54px;height:54px" data-a="saveImage" data-photo="1" aria-label="Partilhar">${I.share}</button></div>
  <p class="tiny muted" style="text-align:center;margin-top:-4px">Abre o menu de partilha: “Guardar imagem” põe-na nas Fotos (1080 × 1920).</p>
  </div>`;
}

// ════════ CARDIO ════════
export function vCardio() {
  const c = S.ui.cardio, f = c.form;
  const tabs = [['maquina', 'Máquina'], ['exterior', 'Exterior'], ['intervalos', 'Intervalos'], ['circuito', 'Circuito']];
  const inp = (k, l, im = 'decimal', ph = '') => `<div class="field"><label for="cf-${k}">${l}</label><input id="cf-${k}" class="input" inputmode="${im}" data-in="cardioForm" data-f="${k}" value="${esc(f[k] ?? '')}" placeholder="${ph}"></div>`;
  let body = '';
  if (c.result) {
    const r = c.result;
    body = `<section class="card cy" style="display:flex;flex-direction:column;gap:6px"><span class="label" style="color:var(--cy-l)">RESULTADO · ${esc(r.label)}</span>
      <div class="row" style="gap:24px"><div><div class="num" style="font-size:34px">${L.fmtDur(r.totalSec)}</div><div class="tiny muted">Tempo</div></div>${r.rounds != null ? `<div><div class="num" style="font-size:34px">${r.rounds}</div><div class="tiny muted">Rondas</div></div>` : ''}</div></section>
      ${c.cmode === 'amrap' || c.cmode === 'fortime' ? inp('rounds', 'Rondas completas', 'numeric') : ''}
      <div class="grid2">${inp('kcal', 'Calorias (kcal)', 'numeric')}${inp('dist', 'Distância (km)')}${inp('hrAvg', 'FC média (bpm)', 'numeric')}${inp('hrMax', 'FC máxima (bpm)', 'numeric')}</div>
      <div class="field"><label for="cf-notes">Notas</label><textarea id="cf-notes" class="input" data-in="cardioForm" data-f="notes" placeholder="Exercícios, cargas, como correu…">${esc(f.notes || '')}</textarea></div>
      <button class="btn cyan big" data-a="saveCardio">Guardar cardio</button><button class="btn ghost" data-a="cardioDiscard" style="border:none;margin-top:-6px">Descartar</button>`;
  } else if (c.tab === 'maquina' || c.tab === 'exterior') {
    const ids = c.tab === 'maquina' ? CARDIO_MACHINES : CARDIO_OUTDOOR, sel = c.tab === 'maquina' ? c.machine : c.outdoor;
    const dur = num(f.min), dist = num(f.dist);
    const isBike = ['c-bicicleta', 'c-ciclismo', 'c-assault'].includes(sel);
    const pace = dur > 0 && dist > 0 ? (isBike ? `${L.fmtNum(dist / (dur / 60))} km/h` : `${L.fmtDur(dur * 60 / dist)} /km`) : '–';
    const last = finished().filter(s => (s.items || []).some(it => it.kind === 'cardio' && it.exId === sel && it.done)).pop();
    const li = last && last.items.find(it => it.kind === 'cardio' && it.exId === sel);
    body = `<div class="chips">${ids.map(id => `<button class="chip ${sel === id ? 'on-cy' : ''}" data-a="cardioPick" data-id="${id}">${esc(ex(id).n)}</button>`).join('')}</div>
      <div class="grid2">${inp('min', 'Duração (min)')}${inp('dist', 'Distância (km)')}${inp('kcal', 'Calorias (kcal)', 'numeric')}
      <div class="field"><span class="lbl" style="font-size:12px;font-weight:600;color:var(--mut)">${isBike ? 'Velocidade' : 'Ritmo'} · automático</span><output class="out" data-pace>${pace}</output></div>
      ${inp('hrAvg', 'FC média (bpm)', 'numeric')}${inp('hrMax', 'FC máxima (bpm)', 'numeric')}
      ${c.tab === 'maquina' ? inp('incl', 'Inclinação (%)') + inp('speed', 'Velocidade (km/h)') + inp('level', 'Nível / resistência') : inp('elev', 'Subida (m)', 'numeric')}</div>
      <p class="small muted" style="margin-top:-2px">Copia os valores do ecrã da máquina ou do relógio. Só a duração é obrigatória.</p>
      ${li ? `<div class="card between"><div style="display:flex;flex-direction:column;gap:2px"><span class="tiny muted" style="font-weight:600">Última vez · ${esc(ex(sel).n.toLowerCase())}</span><b style="font-size:15px">${li.min ? L.fmtNum(li.min) + ' min' : '–'}${li.dist ? ' · ' + L.fmtNum(li.dist, 2) + ' km' : ''}${li.kcal ? ' · ' + li.kcal + ' kcal' : ''}</b></div><span class="tiny dim">${L.fmtDate(last.start)}</span></div>` : ''}
      <button class="btn cyan big" data-a="saveCardio">Guardar cardio</button>`;
  } else if (c.tab === 'intervalos') {
    const modes = [['hiit', 'HIIT'], ['tabata', 'Tabata']];
    const cfg = intervalCfg();
    const total = buildPhases(cfg).slice(1).reduce((a, p) => a + p.dur, 0);
    body = `<div class="chips">${modes.map(([k, l]) => `<button class="chip ${c.imode === k ? 'on-cy' : ''}" data-a="cardioMode" data-k="imode" data-m="${k}">${l}</button>`).join('')}</div>
      <p class="small muted">${c.imode === 'tabata' ? 'Tabata clássico: 20 s a fundo, 10 s de descanso, 8 rondas. Podes ajustar.' : 'Escolhe trabalho, descanso e rondas.'}</p>
      <div class="grid3">${inp('work', 'Trabalho (s)', 'numeric', c.imode === 'tabata' ? '20' : '40')}${inp('rest', 'Descanso (s)', 'numeric', c.imode === 'tabata' ? '10' : '20')}${inp('rounds', 'Rondas', 'numeric', '8')}</div>
      ${activitySelect(f)}
      <div class="card between"><span class="small muted" style="font-weight:600">Tempo total</span><b class="num" style="font-size:24px">${L.fmtDur(total)}</b></div>
      <button class="btn cyan big" data-a="startTimer">Iniciar temporizador</button>`;
  } else {
    const modes = [['emom', 'EMOM'], ['amrap', 'AMRAP'], ['fortime', 'For Time']];
    const info = { emom: 'Every Minute On the Minute: começas uma ronda no início de cada intervalo.', amrap: 'As Many Rounds As Possible: o máximo de rondas no tempo limite.', fortime: 'Faz o circuito o mais rápido possível, com tempo limite.' };
    body = `<div class="chips">${modes.map(([k, l]) => `<button class="chip ${c.cmode === k ? 'on-cy' : ''}" data-a="cardioMode" data-k="cmode" data-m="${k}">${l}</button>`).join('')}</div>
      <p class="small muted">${info[c.cmode]}</p>
      <div class="grid2">${c.cmode === 'emom' ? inp('work', 'Intervalo (s)', 'numeric', '60') + inp('rounds', 'Rondas', 'numeric', '12') : inp('cap', 'Tempo limite (min)', 'numeric', c.cmode === 'amrap' ? '12' : '20')}</div>
      <div class="field"><label for="cf-wod">Exercícios do circuito</label><textarea id="cf-wod" class="input" data-in="cardioForm" data-f="wod" placeholder="Ex.: 10 burpees, 15 kettlebell swings, 200 m remo">${esc(f.wod || '')}</textarea></div>
      <button class="btn cyan big" data-a="startTimer">Iniciar temporizador</button>`;
  }
  return `<div class="view no-tabs">
  ${top('Cardio', { cls: 'cy' })}
  ${c.result ? '' : `<div class="seg cy" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${c.tab === k}" class="${c.tab === k ? 'on' : ''}" data-a="cardioTab" data-t="${k}">${l}</button>`).join('')}</div>`}
  ${body}</div>`;
}
function activitySelect(f) {
  const all = [...CARDIO_MACHINES, ...CARDIO_OUTDOOR];
  return `<div class="field"><label for="cf-act">Atividade</label><select id="cf-act" class="input" data-in="cardioForm" data-f="act"><option value="">Exercícios variados</option>${all.map(id => `<option value="${id}" ${f.act === id ? 'selected' : ''}>${esc(ex(id).n)}</option>`).join('')}</select></div>`;
}
export function intervalCfg() {
  const c = S.ui.cardio, f = c.form;
  if (c.tab === 'intervalos') {
    const t = c.imode === 'tabata';
    return { mode: c.imode, work: num(f.work) || (t ? 20 : 40), rest: f.rest === '0' ? 0 : (num(f.rest) || (t ? 10 : 20)), rounds: num(f.rounds) || 8 };
  }
  if (c.cmode === 'emom') return { mode: 'emom', work: num(f.work) || 60, rounds: num(f.rounds) || 12 };
  return { mode: c.cmode, cap: num(f.cap) || (c.cmode === 'amrap' ? 12 : 20) };
}
export function vTimer() {
  const cfg = S.ui.timerCfg || {};
  const names = { hiit: 'HIIT', tabata: 'TABATA', emom: 'EMOM', amrap: 'AMRAP', fortime: 'FOR TIME' };
  const workRounds = cfg.mode === 'amrap' || cfg.mode === 'fortime' ? 0 : buildPhases(cfg).filter(p => p.type === 'work').length;
  const dots = workRounds ? `<div id="tDots" style="display:grid;grid-template-columns:repeat(${Math.min(workRounds, 16)},minmax(0,1fr));gap:5px;padding:0 20px">${Array.from({ length: Math.min(workRounds, 16) }, () => '<span style="height:7px;border-radius:4px;background:#24242B"></span>').join('')}</div>` : '';
  const extra = cfg.mode === 'amrap' ? `<button class="btn cyan big" style="margin:0 20px" data-a="tRound">+1 ronda</button>` : '';
  const fin = cfg.mode === 'amrap' || cfg.mode === 'fortime' ? `<button class="btn ghost" style="margin:0 20px" data-a="tFinish">Terminar agora</button>` : '';
  return `<div class="full" style="padding-top:calc(var(--sat) + 14px);gap:16px">
    <header class="top" style="padding:0 20px"><button class="icon-btn" data-a="tStop" aria-label="Parar">${I.close}</button><h1 class="title cy">${names[cfg.mode] || ''}</h1><span style="width:44px"></span></header>
    <div class="ring-wrap"><svg width="280" height="280" viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="124" fill="none" stroke="#18181C" stroke-width="14"/><circle id="tRing" cx="140" cy="140" r="124" fill="none" stroke="#7CC4E0" stroke-width="14" stroke-linecap="round" stroke-dasharray="779 779" transform="rotate(-90 140 140)"/></svg>
      <div class="ring-in"><span id="tPhase" class="label" style="font-size:20px;color:var(--cy)">PREPARAR</span><span id="tTime" class="big" style="font-size:96px;font-weight:500">0:10</span><span id="tRound" class="small muted" style="font-weight:600"></span></div></div>
    ${dots}
    <div class="row" style="justify-content:center;gap:22px"><button class="icon-btn" style="width:56px;height:56px;border-radius:28px" data-a="tBack" aria-label="Fase anterior">${I.prev}</button>
      <button id="tPause" style="width:80px;height:80px;border-radius:40px;border:none;background:var(--cy);color:var(--cy-ink);display:flex;align-items:center;justify-content:center" data-a="tPause" aria-label="Pausa">${I.pause}</button>
      <button class="icon-btn" style="width:56px;height:56px;border-radius:28px" data-a="tSkip" aria-label="Saltar fase">${I.next}</button></div>
    ${extra}${fin}
    <p class="small muted" style="text-align:center;padding:0 30px">Bip nos últimos 3 segundos de cada fase. O ecrã mantém-se ligado.</p></div>`;
}

// ════════ BIBLIOTECA ════════
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function libraryList() {
  const f = S.ui.lib, q = norm(f.q.trim());
  const all = [...S.exMap.values()].filter(e => e.t !== 'cardio');
  return all.filter(e => (!q || norm(e.n).includes(q)) && (!f.m || e.p.includes(f.m)) && (!f.eq || e.eq === f.eq) && (!f.fav || S.favs.has(e.id)))
    .sort((a, b) => (S.favs.has(b.id) - S.favs.has(a.id)) || a.n.localeCompare(b.n, 'pt'));
}
export function vLibrary(p) {
  const f = S.ui.lib, pick = p.mode, total = [...S.exMap.values()].filter(e => e.t !== 'cardio').length;
  const mChips = [`<button class="chip ${!f.m ? 'on' : ''}" data-a="libM" data-m="">Todos</button>`, ...MUSCLE_FILTERS.map(m => `<button class="chip ${f.m === m ? 'on' : ''}" data-a="libM" data-m="${m}">${MUSCLES[m]}</button>`)].join('');
  const eChips = [`<button class="chip ${f.fav ? 'on' : ''}" style="background:${f.fav ? '' : 'var(--s1)'}" data-a="libFav">★ Favoritos</button>`, ...Object.entries(EQUIPMENT).map(([k, l]) => `<button class="chip ${f.eq === k ? 'on' : ''}" style="background:${f.eq === k ? '' : 'var(--s1)'}" data-a="libEq" data-eq="${k}">${l}</button>`)].join('');
  const sel = new Set(f.sel);
  const head = pick
    ? `<header class="top"><button class="icon-btn" data-a="back" aria-label="Voltar">${I.back}</button><h1 class="title" style="font-size:22px;flex:1;text-align:center">${pick === 'swap' ? 'Trocar exercício' : 'Escolher exercícios'}</h1><button class="link" data-a="go" data-v="newEx">+ Criar</button></header>`
    : `<header class="top"><h1 class="title">Exercícios</h1><button class="btn outline-gold sm" data-a="go" data-v="newEx">+ Criar o meu</button></header>`;
  return `<div class="view ${pick ? 'no-tabs' : ''}" style="${pick ? 'padding-bottom:calc(var(--sab) + 110px)' : ''}">${head}
  <div style="position:relative"><span class="muted" style="position:absolute;left:14px;top:15px">${I.search}</span><input class="input" style="padding-left:42px;font-weight:500" type="search" data-in="libQ" value="${esc(f.q)}" placeholder="Procurar entre ${total} exercícios…" aria-label="Procurar exercícios"></div>
  <div class="scroll-x" aria-label="Filtrar por músculo">${mChips}</div>
  <div class="scroll-x" aria-label="Filtrar por material">${eChips}</div>
  <div id="libResults" style="display:flex;flex-direction:column;gap:14px">${libResults(pick)}</div>
  </div>${pick && pick !== 'swap' ? `<div class="restbar" style="flex-direction:row"><button class="btn primary" style="flex:1" data-a="libAdd" ${sel.size ? '' : 'disabled'}>Adicionar${sel.size ? ` (${sel.size})` : ''}</button></div>` : ''}`;
}
export function libResults(pick) {
  const f = S.ui.lib, list = libraryList(), sel = new Set(f.sel);
  const rows = list.slice(0, 400).map(e => {
    const meta = `${EQUIPMENT[e.eq] || ''} · ${e.p.map(m => MUSCLES[m].toLowerCase()).join(', ')}${e.s.length ? ', ' + e.s.map(m => MUSCLES[m].toLowerCase()).join(', ') : ''}`;
    const fav = S.favs.has(e.id) ? ' <span class="gold">★</span>' : '';
    if (pick) {
      const on = sel.has(e.id);
      return `<li><button class="li-main" data-a="libPick" data-id="${e.id}"><b>${esc(e.n)}${fav}</b><span>${esc(meta)}</span></button><button class="check" style="margin-right:6px;${on ? 'background:var(--gold);border-color:var(--gold)' : ''}" data-a="libPick" data-id="${e.id}" aria-label="${on ? 'Remover' : 'Selecionar'}">${on ? `<span style="color:var(--gold-ink)">${I.check}</span>` : ''}</button></li>`;
    }
    return `<li><button class="li-main" data-a="go" data-v="exercise" data-id="${e.id}"><b>${esc(e.n)}${fav}</b><span>${esc(meta)}${e.builtin ? '' : ' · teu'}</span></button><span class="dim" style="padding-right:10px">${I.chev}</span></li>`;
  }).join('');
  return `<div class="baseline"><h2 style="font-size:15px;font-weight:700">${f.m ? MUSCLES[f.m] : 'Todos'}</h2><span class="small muted">${list.length} exercícios</span></div>
  ${rows ? `<ul class="list" style="margin-top:-8px">${rows}</ul>` : '<div class="card empty">Nada encontrado. Podes criar este exercício com “+ Criar”.</div>'}`;
}

export function vNewEx() {
  const d = S.ui.newEx;
  const types = [['forca', 'Peso × reps'], ['corpo', 'Peso corporal'], ['tempo', 'Tempo']];
  const mc = (k) => MUSCLE_FILTERS.map(m => `<button class="chip ${d[k].includes(m) ? 'on' : ''}" data-a="newExM" data-k="${k}" data-m="${m}">${MUSCLES[m]}</button>`).join('');
  return `<div class="view no-tabs">${top('Novo exercício', { right: `<button class="btn primary sm" data-a="saveNewEx">Guardar</button>` })}
  <div class="field"><label for="nx">Nome</label><input id="nx" class="input" data-in="newEx" data-f="n" value="${esc(d.n)}" placeholder="Ex.: Remada na máquina do meu ginásio" autocomplete="off"></div>
  <div class="grid2"><div class="field"><label for="neq">Material</label><select id="neq" class="input" data-in="newEx" data-f="eq">${Object.entries(EQUIPMENT).map(([k, l]) => `<option value="${k}" ${d.eq === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="field"><label for="nt">Registo</label><select id="nt" class="input" data-in="newEx" data-f="t">${types.map(([k, l]) => `<option value="${k}" ${d.t === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <div class="field"><span class="lbl">Músculos principais</span><div class="chips">${mc('p')}</div></div>
  <div class="field"><span class="lbl">Músculos secundários (contam ½ no mapa)</span><div class="chips">${mc('s')}</div></div>
  </div>`;
}

export function vExercise(p) {
  const e = ex(p.id), hist = L.exerciseHistory(S.sessions, p.id), metric = S.ui.exMetric || 'e1rm';
  const chrono = hist.slice(0, 20).reverse();
  const val = h => metric === 'e1rm' ? Math.max(...h.sets.map(s => L.e1rm(s.kg, s.reps))) : metric === 'kg' ? Math.max(...h.sets.map(s => +s.kg || 0)) : h.sets.reduce((a, s) => a + (+s.kg || 0) * (+s.reps || 0), 0);
  const pts = chrono.map(h => ({ d: h.date, v: val(h) })).filter(x => x.v > 0);
  let chart = '<div class="card empty">Ainda sem registos. O gráfico aparece depois do primeiro treino com este exercício.</div>', headline = '';
  if (pts.length) {
    const vs = pts.map(x => x.v), mn = Math.min(...vs), mx = Math.max(...vs), pad = Math.max(1, (mx - mn) * 0.15);
    const lo = Math.max(0, mn - pad), hi = mx + pad, W = 350, H = 170, x0 = 34, y0 = 10, y1 = 140;
    const X = i => pts.length === 1 ? (x0 + W) / 2 : x0 + i * (W - x0 - 10) / (pts.length - 1);
    const Y = v => y1 - (v - lo) / (hi - lo) * (y1 - y0);
    let run = -1; const prDots = [];
    pts.forEach((x, i) => { if (x.v > run) { if (i > 0) prDots.push(i); run = x.v; } });
    const grid = [0, 0.5, 1].map(t => { const v = lo + (hi - lo) * t; return `<line x1="${x0}" y1="${Y(v).toFixed(1)}" x2="${W}" y2="${Y(v).toFixed(1)}" stroke="#232328"/><text x="0" y="${(Y(v) + 4).toFixed(1)}" fill="#8B8993" font-size="11" font-weight="600">${Math.round(v)}</text>`; }).join('');
    const line = `<polyline points="${pts.map((x, i) => `${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(' ')}" fill="none" stroke="#D9AE4A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    const dots = prDots.map(i => `<circle cx="${X(i).toFixed(1)}" cy="${Y(pts[i].v).toFixed(1)}" r="3" fill="#D9AE4A"/>`).join('');
    const lastP = pts.length - 1;
    const first = pts[0], last = pts[lastP];
    chart = `<figure style="margin:0"><svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução">${grid}${line}${dots}<circle cx="${X(lastP).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="6" fill="#09090B" stroke="#D9AE4A" stroke-width="3"/><text x="${x0}" y="${H - 6}" fill="#8B8993" font-size="11" font-weight="600">${L.fmtDate(first.d)}</text><text x="${W}" y="${H - 6}" text-anchor="end" fill="#8B8993" font-size="11" font-weight="600">${L.fmtDate(last.d)}</text></svg>
      <figcaption class="tiny muted row" style="gap:6px"><i class="dot" style="background:var(--gold)"></i>Cada ponto dourado é um recorde${metric === 'e1rm' ? ' · 1RM estimado pela fórmula de Epley' : ''}</figcaption></figure>`;
    const diff = last.v - first.v;
    headline = `<div class="baseline"><div class="big" style="font-size:48px;font-weight:500">${L.fmtNum(last.v)} <span style="font-size:22px">kg</span></div><div style="text-align:right"><div class="gold" style="font-weight:700">${diff >= 0 ? '+' : ''}${L.fmtNum(diff)} kg</div><div class="tiny muted">desde ${L.fmtDate(first.d)}</div></div></div>`;
  }
  let heavy = null, reps = null, volBest = null, effs = [];
  for (const h of hist) {
    let v = 0;
    for (const s of h.sets) {
      v += (+s.kg || 0) * (+s.reps || 0);
      if (!heavy || +s.kg > +heavy.s.kg || (+s.kg === +heavy.s.kg && +s.reps > +heavy.s.reps)) heavy = { s, d: h.date };
      if (!reps || +s.reps > +reps.s.reps) reps = { s, d: h.date };
    }
    if (!volBest || v > volBest.v) volBest = { v, d: h.date };
  }
  for (const h of hist.slice(0, 4)) for (const s of h.sets) if (s.eff !== '' && s.eff != null) effs.push(num(s.eff));
  const rec = (l, v, d) => `<div class="card tight"><div class="tiny muted" style="font-weight:600">${l}</div><div style="font-size:17px;font-weight:700">${v}</div><div class="tiny dim">${d}</div></div>`;
  const histRows = hist.slice(0, 8).map(h => `<div class="between small" style="padding:7px 0;border-bottom:1px solid #1E1E24"><b style="flex:none">${L.fmtDate(h.date)}</b><span class="muted" style="text-align:right">${h.sets.map(s => `${s.kg ? L.fmtNum(s.kg) + '×' : ''}${s.reps}`).join(' · ')}${h.sets.some(s => s.eff !== '' && s.eff != null) ? ` · ${effLabel()} ${h.sets.map(s => s.eff || '–').join('·')}` : ''}</span></div>`).join('');
  return `<div class="view no-tabs">
  <header class="top"><button class="icon-btn" data-a="back" aria-label="Voltar">${I.back}</button><div style="flex:1;min-width:0"><h1 style="font-size:18px;font-weight:700;line-height:1.2">${esc(e.n)}</h1><div class="small muted">${[...e.p, ...e.s].map(m => MUSCLES[m]).join(' · ')}</div></div><button class="icon-btn plain" data-a="toggleFav" data-id="${e.id}" aria-label="Favorito">${S.favs.has(e.id) ? I.starOn : I.star}</button></header>
  <div class="seg" role="tablist">${[['e1rm', '1RM estimado'], ['kg', 'Peso máximo'], ['vol', 'Volume']].map(([k, l]) => `<button role="tab" class="${metric === k ? 'on' : ''}" data-a="exMetric" data-m="${k}">${l}</button>`).join('')}</div>
  ${headline}${chart}
  ${hist.length ? `<span class="label">Recordes</span><div class="grid2" style="margin-top:-6px">${rec('Peso máximo', heavy ? `${L.fmtNum(heavy.s.kg)} kg × ${heavy.s.reps}` : '–', heavy ? L.fmtDate(heavy.d) : '')}${rec('Mais repetições', reps ? `${reps.s.kg ? L.fmtNum(reps.s.kg) + ' kg × ' : ''}${reps.s.reps}` : '–', reps ? L.fmtDate(reps.d) : '')}${rec('Volume numa sessão', volBest ? L.fmtKg(volBest.v) : '–', volBest ? L.fmtDate(volBest.d) : '')}${rec('Esforço médio', effs.length ? `${effLabel()} ${L.fmtNum(effs.reduce((a, b) => a + b, 0) / effs.length)}` : '–', 'últimas 4 sessões')}</div>
  <span class="label">Histórico</span><div style="margin-top:-8px">${histRows}</div>` : ''}
  ${e.builtin ? '' : `<button class="btn danger" data-a="confirm" data-what="delEx" data-id="${e.id}">Apagar exercício</button>`}
  </div>`;
}

// ════════ PROGRESSO ════════
export function vProgress() {
  const done = finished(), now = Date.now(), ws = L.weekStart(now);
  const week = L.muscleSets(done, S.exMap, ws, ws + 7 * L.DAY);
  const lv = levelsFromSets(week, WEEK_STEPS);
  const totalSets = Object.entries(week).reduce((a, [, v]) => a + v, 0);
  const sorted = Object.entries(week).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const sel = S.ui.prog.m;
  const list = sorted.slice(0, 8).map(([m, v]) => `<li><button style="all:unset;display:flex;justify-content:space-between;width:100%;cursor:pointer;${m === sel ? 'color:var(--gold)' : ''}" data-a="progMuscle" data-m="${m}"><span>${MUSCLES[m]}</span><span class="${v >= 12 ? 'gold' : ''}">${L.fmtNum(v)}</span></button></li>`).join('') || '<li class="muted">Sem treinos esta semana</li>';
  const bars = [];
  for (let k = 7; k >= 0; k--) { const a = ws - k * 7 * L.DAY; bars.push((L.muscleSets(done, S.exMap, a, a + 7 * L.DAY)[sel]) || 0); }
  const mxB = Math.max(1, ...bars);
  const barHTML = bars.map((v, k) => `<span title="${L.fmtNum(v)} séries" style="flex:1;height:${Math.max(4, v / mxB * 100)}%;border-radius:4px;background:${k === 7 ? 'var(--gold)' : '#34343D'}"></span>`).join('');
  const start12 = ws - 11 * 7 * L.DAY;
  let cells = '', count12 = 0, sec12 = 0;
  for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) {
    const d0 = start12 + (w * 7 + d) * L.DAY, ss = done.filter(s => s.start >= d0 && s.start < d0 + L.DAY);
    const f = ss.some(s => s.kind !== 'cardio'), c = ss.some(s => s.kind === 'cardio');
    cells += `<span style="background:${f ? 'var(--gold)' : c ? 'var(--cy)' : d0 > now ? 'transparent' : '#18181C'}"></span>`;
  }
  for (const s of done) if (s.start >= start12) { count12++; sec12 += s.dur || 0; }
  const firstWeek = done.length ? Math.max(start12, L.weekStart(done[0].start)) : ws;
  const weeks = Math.max(1, Math.round((ws - firstWeek) / (7 * L.DAY)) + 1);
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  let cN = 0, cKm = 0, cMin = 0;
  for (const s of done) if (s.start >= m0.getTime()) for (const it of s.items || []) if (it.kind === 'cardio' && it.done) { cN++; cKm += num(it.dist); cMin += num(it.min); }
  const counts = {};
  for (const s of done) for (const it of s.items || []) if (it.kind === 'ex' && L.doneSets(it).length) counts[it.exId] = (counts[it.exId] || 0) + 1;
  const topEx = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => {
    const b = L.bestBefore(S.sessions, id);
    return `<li><button class="li-main" data-a="go" data-v="exercise" data-id="${id}"><b>${esc(ex(id).n)}</b><span>1RM estimado ${L.fmtNum(b.maxE)} kg · máx. ${L.fmtNum(b.maxKg)} kg</span></button><span class="dim" style="padding-right:10px">${I.chev}</span></li>`;
  }).join('');
  return `<div class="view">
  <header class="top"><h1 class="title">Progresso</h1></header>
  <div class="grid2" style="margin-top:-4px"><button class="btn sm" data-a="go" data-v="history">Histórico de treinos</button><button class="btn sm" data-a="go" data-v="body">Corpo e peso</button></div>
  <section class="card" style="display:flex;flex-direction:column;gap:8px"><div class="baseline"><h2 style="font-size:15px;font-weight:700">Séries por músculo</h2><span class="small muted">Esta semana · ${L.fmtNum(totalSets)} séries</span></div>
    <div class="row" style="align-items:center">${bodySVG('front', lv, { w: 74, h: 124, label: 'Frente' })}${bodySVG('back', lv, { w: 74, h: 124, label: 'Costas' })}<ul style="list-style:none;margin:0;padding:0;flex:1;display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600">${list}</ul></div>
    <div class="row tiny muted" style="gap:12px;font-weight:600;flex-wrap:wrap"><span class="row" style="gap:4px"><i class="dot" style="border-radius:3px;background:#4F3F17"></i>1–5</span><span class="row" style="gap:4px"><i class="dot" style="border-radius:3px;background:#94742A"></i>6–11</span><span class="row" style="gap:4px"><i class="dot" style="border-radius:3px;background:#D9AE4A"></i>12+ séries</span><span>Secundários contam ½</span></div></section>
  <section class="card" style="display:flex;flex-direction:column;gap:8px"><div class="baseline"><h2 style="font-size:15px;font-weight:700">Séries de ${(MUSCLES[sel] || '').toLowerCase()} por semana</h2><span class="small muted">8 semanas</span></div>
    <div aria-hidden="true" style="display:flex;align-items:flex-end;gap:8px;height:64px">${barHTML}</div><span class="tiny muted">Toca num músculo da lista para mudar.</span></section>
  <section class="card" style="display:flex;flex-direction:column;gap:10px"><div class="baseline"><h2 style="font-size:15px;font-weight:700">Consistência</h2><span class="small muted">12 semanas</span></div>
    <div class="row" style="gap:16px;align-items:center"><div class="heat" style="display:grid;grid-template-rows:repeat(7,12px);grid-auto-flow:column;grid-auto-columns:12px;gap:3px;flex:none">${cells}</div>
    <div style="display:flex;flex-direction:column;gap:8px"><div><div class="num" style="font-size:24px">${L.fmtNum(count12 / weeks)}</div><div class="tiny muted">treinos por semana</div></div><div><div class="num" style="font-size:24px">${L.fmtNum(sec12 / 3600, 0)} h</div><div class="tiny muted">de treino</div></div></div></div></section>
  <section class="card cy" style="display:flex;flex-direction:column;gap:8px"><div class="baseline"><h2 style="font-size:15px;font-weight:700">Cardio este mês</h2><button class="link" style="color:var(--cy);padding:0" data-a="go" data-v="cardio">+ Registar</button></div>
    <div class="grid3"><div><div class="num" style="font-size:24px">${cN}</div><div class="tiny muted">sessões</div></div><div><div class="num" style="font-size:24px">${L.fmtNum(cKm)}</div><div class="tiny muted">km</div></div><div><div class="num" style="font-size:24px">${Math.round(cMin)}</div><div class="tiny muted">minutos</div></div></div></section>
  ${topEx ? `<span class="label">Exercícios principais</span><ul class="list" style="margin-top:-6px">${topEx}</ul>` : ''}
  </div>`;
}

// ════════ CORPO ════════
const MEASURES = [['braco', 'Braço (contraído)'], ['peito', 'Peito'], ['ombros', 'Ombros'], ['cintura', 'Cintura'], ['anca', 'Anca'], ['coxa', 'Coxa'], ['gemeo', 'Gémeo']];
export function vBody() {
  const rows = S.body.filter(b => b.weight > 0).sort((a, b) => a.date - b.date);
  const range = S.ui.body.range, from = Date.now() - range * L.DAY;
  const pts = rows.filter(r => r.date >= from);
  const latest = rows[rows.length - 1];
  const avg = pts.map((r, i) => { const w = pts.filter(x => x.date > r.date - 7 * L.DAY && x.date <= r.date); return w.reduce((a, x) => a + x.weight, 0) / w.length; });
  const ref = rows.filter(r => r.date <= Date.now() - 30 * L.DAY).pop();
  const change = latest && ref ? latest.weight - ref.weight : null;
  let chart = '<div class="empty">Regista o peso algumas vezes para veres a tendência.</div>';
  if (pts.length >= 2) {
    const vs = pts.map(p => p.weight), lo = Math.min(...vs) - 0.5, hi = Math.max(...vs) + 0.5, W = 350, H = 130;
    const X = d => 34 + (d - pts[0].date) / Math.max(1, pts[pts.length - 1].date - pts[0].date) * (W - 34);
    const Y = v => 8 + (hi - v) / (hi - lo) * (H - 20);
    const g = [hi - 0.5, (hi + lo) / 2, lo + 0.5].map(v => `<line x1="30" y1="${Y(v).toFixed(1)}" x2="${W}" y2="${Y(v).toFixed(1)}" stroke="#232328"/><text x="0" y="${(Y(v) + 4).toFixed(1)}" fill="#8B8993" font-size="11" font-weight="600">${L.fmtNum(v, 1)}</text>`).join('');
    chart = `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="Peso com média de 7 dias">${g}<g fill="#5A5A66">${pts.map(p => `<circle cx="${X(p.date).toFixed(1)}" cy="${Y(p.weight).toFixed(1)}" r="2.5"/>`).join('')}</g><polyline points="${pts.map((p, i) => `${X(p.date).toFixed(1)},${Y(avg[i]).toFixed(1)}`).join(' ')}" fill="none" stroke="#D9AE4A" stroke-width="2.5" stroke-linejoin="round"/></svg>
      <div class="row tiny muted" style="gap:14px;font-weight:600"><span class="row" style="gap:5px"><i class="dot" style="background:#5A5A66"></i>Pesagem</span><span class="row" style="gap:5px"><i style="width:14px;height:3px;border-radius:2px;background:var(--gold);display:inline-block"></i>Média de 7 dias</span></div>`;
  }
  const mrows = S.body.filter(b => b.m && Object.values(b.m).some(v => v > 0)).sort((a, b) => b.date - a.date);
  const lastM = mrows[0], prevM = mrows[1];
  const mList = lastM ? MEASURES.filter(([k]) => lastM.m[k] > 0).map(([k, l]) => {
    const d = prevM && prevM.m[k] > 0 ? lastM.m[k] - prevM.m[k] : null;
    return `<li style="min-height:44px"><span style="flex:1;font-weight:600">${l}</span><b style="width:72px;text-align:right">${L.fmtNum(lastM.m[k])} cm</b><span style="width:56px;text-align:right;padding-right:8px;font-weight:700;color:${d == null || d === 0 ? 'var(--mut)' : k === 'cintura' ? (d < 0 ? 'var(--cy)' : 'var(--gold)') : (d > 0 ? 'var(--gold)' : 'var(--cy)')}">${d == null ? '' : (d > 0 ? '+' : '') + L.fmtNum(d)}</span></li>`;
  }).join('') : '';
  const hist = [...S.body].sort((a, b) => b.date - a.date).slice(0, 10).map(b => `<li><span style="flex:1"><b style="font-size:14px">${L.fmtDate(b.date)}</b> <span class="small muted">${b.weight ? L.fmtNum(b.weight) + ' kg' : ''}${b.m && Object.values(b.m).some(v => v > 0) ? (b.weight ? ' · ' : '') + 'medidas' : ''}</span></span><button class="icon-btn plain" data-a="confirm" data-what="delBody" data-id="${b.id}" aria-label="Apagar registo">${I.close}</button></li>`).join('');
  return `<div class="view no-tabs">
  ${top('Corpo', { right: `<button class="btn primary sm" data-a="bodySheet">+ Registar</button>` })}
  <section class="card" style="display:flex;flex-direction:column;gap:10px">
    <div class="between" style="align-items:flex-end"><div><div class="tiny muted" style="font-weight:600">Peso${latest ? ' · ' + L.fmtDate(latest.date) : ''}</div><div class="big" style="font-size:44px;font-weight:500">${latest ? L.fmtNum(latest.weight) : '–'} <span style="font-size:22px">kg</span></div></div>
      <div style="text-align:right"><div style="font-weight:700">${change == null ? '' : (change > 0 ? '+' : change < 0 ? '−' : '') + L.fmtNum(Math.abs(change)) + ' kg'}</div><div class="tiny muted">${change == null ? '' : 'em 30 dias'}</div></div></div>
    <div class="seg" style="background:var(--bg)">${[[30, '1 M'], [90, '3 M'], [180, '6 M'], [365, '1 A']].map(([d, l]) => `<button class="${range === d ? 'on' : ''}" style="${range === d ? 'background:#232328;color:var(--tx)' : 'color:var(--mut)'};height:32px" data-a="bodyRange" data-d="${d}">${l}</button>`).join('')}</div>
    ${chart}</section>
  <div class="baseline"><span class="label">Medidas</span><span class="tiny muted">${lastM ? L.fmtDate(lastM.date) + (prevM ? ' · vs. ' + L.fmtDate(prevM.date) : '') : ''}</span></div>
  ${mList ? `<ul class="list" style="margin-top:-6px">${mList}</ul>` : '<div class="card empty" style="margin-top:-6px">Mede uma vez por mês: braço, peito, cintura… Ficam aqui com a diferença para a anterior.</div>'}
  ${hist ? `<span class="label">Registos</span><ul class="list" style="margin-top:-6px">${hist}</ul>` : ''}
  </div>`;
}
export function sheetBody() {
  const today = new Date().toISOString().slice(0, 10);
  return `<div class="grab"></div><h2 class="h2">Registar</h2>
  <div class="grid2"><div class="field"><label for="bd">Data</label><input id="bd" class="input" type="date" value="${today}" data-body="date"></div><div class="field"><label for="bw">Peso (kg)</label><input id="bw" class="input" inputmode="decimal" data-body="weight" placeholder="${L.fmtNum(L.latestWeight(S.body) || '')}"></div></div>
  <span class="label">Medidas em cm (opcional)</span>
  <div class="grid2">${MEASURES.map(([k, l]) => `<div class="field"><label for="m-${k}">${l}</label><input id="m-${k}" class="input" inputmode="decimal" data-body="${k}"></div>`).join('')}</div>
  <button class="btn primary big" data-a="saveBody">Guardar</button>`;
}

// ════════ ASCENSÃO ════════
export function vAscension() {
  const done = finished(), xp = L.totalXP(done), lv = L.levelFor(xp);
  const ctx = L.achievementContext(S.sessions, S.body, S.settings), ach = L.achievementStatus(ctx);
  const levels = L.LEVELS.map((l, i) => {
    const cur = i === lv.i, got = i < lv.i;
    return `<div class="row" style="height:34px;font-size:15px;font-weight:${cur ? 700 : 600};${cur ? 'color:var(--gold-l);background:var(--gold-bg);border:1px solid var(--gold-line);border-radius:8px;margin:0 -10px;padding:0 10px' : got ? '' : 'color:var(--mut)'}">
      <span style="width:14px;height:14px;border-radius:7px;flex:none;${got || cur ? `background:${l.color}` : `border:2px solid ${l.color}`}"></span><span style="flex:1">${L.ROMAN[i]} · ${l.n}</span><span class="small">${L.fmtNum(l.xp, 0)} XP${got ? ' ✓' : cur ? ' · atual' : ''}</span></div>`;
  }).join('');
  const badges = ach.map(a => `<div class="card tight" style="display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:10px 6px;${a.done ? 'border-color:var(--gold-line)' : ''}">
    <span style="width:36px;height:36px;border-radius:8px;border:1px solid ${a.done ? 'var(--gold)' : 'var(--line2)'};display:flex;align-items:center;justify-content:center;color:${a.done ? 'var(--gold)' : 'var(--dim)'}">${a.done ? I.check : I.ascend}</span>
    <span style="font-size:12px;font-weight:600;line-height:1.2;${a.done ? '' : 'color:var(--mut)'}">${esc(a.n)}</span>${a.done ? '' : `<span class="tiny dim">${L.fmtNum(Math.min(a.cur, a.goal), 1)} / ${L.fmtNum(a.goal, 0)}</span>`}</div>`).join('');
  return `<div class="view">
  <header class="top"><h1 class="title">Ascensão</h1><span class="small muted" style="font-weight:600">${L.fmtNum(xp, 0)} XP no total</span></header>
  <section class="card row" style="position:relative;overflow:hidden;gap:16px"><span aria-hidden="true" style="position:absolute;right:10px;top:-6px;font-family:var(--jp);font-weight:800;font-size:88px;line-height:1;color:var(--gold);opacity:.1">昇</span>
    <div style="width:80px;height:80px;border-radius:40px;border:2px solid ${lv.cur.color};display:flex;align-items:center;justify-content:center;flex:none" class="big"><span style="font-size:38px;color:${lv.cur.color}">${L.ROMAN[lv.i]}</span></div>
    <div style="position:relative;flex:1;display:flex;flex-direction:column;gap:6px"><div class="title" style="font-size:24px;letter-spacing:3px;line-height:1">${esc(lv.cur.n)}</div><div class="bar"><i style="width:${Math.round(lv.progress * 100)}%"></i></div>
      <div class="small muted">${lv.next ? `Faltam ${lv.remaining} XP para ${L.ROMAN[lv.i + 1]} · ${esc(lv.next.n)}` : 'Chegaste ao topo.'}</div><div class="tiny dim">Treino +${L.XP_RULES.treino} · Semana cumprida +${L.XP_RULES.semana} · Recorde +${L.XP_RULES.recorde}</div></div></section>
  <section style="display:flex;flex-direction:column;gap:4px"><span class="label" style="margin-bottom:4px">Níveis · transformações</span>${levels}</section>
  <div class="baseline"><span class="label">Conquistas · ${ach.filter(a => a.done).length} de ${ach.length}</span></div>
  <div class="grid3" style="margin-top:-6px">${badges}</div>
  </div>`;
}

// ════════ DEFINIÇÕES ════════
export function vSettings() {
  const st = S.settings, cfg = S.push;
  const rests = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  return `<div class="view no-tabs">${top('Definições')}
  <section class="card" style="display:flex;flex-direction:column;gap:12px">
    <div class="field"><span class="lbl">Escala de esforço por série</span><div class="seg">${[['rir', 'RIR'], ['rpe', 'RPE']].map(([k, l]) => `<button class="${st.effort === k ? 'on' : ''}" data-a="setOpt" data-k="effort" data-v="${k}">${l}</button>`).join('')}</div><span class="tiny dim" style="line-height:1.45">RIR = repetições que ainda ficavam no tanque (0–4). RPE = esforço de 1 a 10. RIR 2 ≈ RPE 8. É sempre opcional.</span></div>
    <div class="field"><span class="lbl">Objetivo semanal (treinos)</span><div class="seg">${[2, 3, 4, 5, 6].map(n => `<button class="${st.weeklyTarget === n ? 'on' : ''}" data-a="setOpt" data-k="weeklyTarget" data-v="${n}" data-num="1">${n}</button>`).join('')}</div></div>
    <div class="field"><label for="srest">Descanso por omissão</label><select id="srest" class="input" data-in="setRest">${rests.map(r => `<option value="${r}" ${st.rest === r ? 'selected' : ''}>${restFmt(r)}</option>`).join('')}</select></div>
  </section>
  <section class="card" style="display:flex;flex-direction:column;gap:12px">
    <h2 class="h2">Notificações no ecrã bloqueado</h2>
    <p class="small muted" style="line-height:1.45">Para o fim do descanso aparecer mesmo com o telemóvel bloqueado, a app usa um pequeno servidor gratuito. Com a app aberta, o aviso é sempre som + ecrã a piscar.</p>
    <div class="field"><label for="purl">Endereço do servidor</label><input id="purl" class="input" style="font-weight:500;font-size:15px" data-in="pushUrl" value="${esc((cfg && cfg.url) || st.pushUrl || '')}" placeholder="https://ascende-push.….workers.dev" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
    ${cfg && cfg.sub ? `<div class="row small" style="color:var(--gold-l);font-weight:600">${I.bell} Notificações ativas neste iPhone</div><div class="grid2"><button class="btn" data-a="pushTest">Testar (5 s)</button><button class="btn danger" data-a="pushOff">Desativar</button></div>`
      : `<button class="btn primary" data-a="pushOn">Ativar notificações</button>`}
  </section>
  <section class="card" style="display:flex;flex-direction:column;gap:12px">
    <h2 class="h2">Cópia de segurança</h2>
    <p class="small muted" style="line-height:1.45">Os dados ficam só neste iPhone. Exporta de vez em quando e guarda o ficheiro no iCloud Drive.</p>
    <div class="grid2"><button class="btn" data-a="exportData">Exportar</button><label class="btn" style="cursor:pointer">Importar<input type="file" accept="application/json,.json" class="hidden" data-in="importFile"></label></div>
    <button class="btn danger" data-a="confirm" data-what="wipe">Apagar todos os dados</button>
  </section>
  <p class="tiny dim" style="text-align:center">ASCENDE 1.0 · ${S.sessions.filter(s => s.end).length} treinos guardados</p>
  </div>`;
}

// ════════ FOLHAS ════════
export function sheetStart() {
  return `<div class="grab"></div><h2 class="h2">Começar treino</h2>
  <div style="display:flex;flex-direction:column;gap:8px">${S.routines.map(r => { const sm = routineSummary(r); return `<button class="card tight row" style="text-align:left;justify-content:space-between;min-height:60px" data-a="startRoutine" data-id="${r.id}"><span style="display:flex;flex-direction:column;gap:2px"><b>${esc(r.name)}</b><span class="small muted">${sm.exN} exercícios · ~${sm.min} min · ${lastDone(r.id)}</span></span><span class="gold">${I.play}</span></button>`; }).join('')}</div>
  <button class="btn" data-a="startFree">Treino livre</button>`;
}
export function sheetItem(i) {
  const it = S.ui.draft.items[i], rests = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  const last = i === S.ui.draft.items.length - 1;
  if (it.kind === 'cardio') {
    const all = [...CARDIO_MACHINES, ...CARDIO_OUTDOOR];
    return `<div class="grab"></div><h2 class="h2">Bloco de cardio</h2>
    <div class="grid2"><div class="field"><label for="ci-ex">Atividade</label><select id="ci-ex" class="input" data-item="exId">${all.map(id => `<option value="${id}" ${it.exId === id ? 'selected' : ''}>${esc(ex(id).n)}</option>`).join('')}</select></div><div class="field"><label for="ci-min">Minutos</label><input id="ci-min" class="input" inputmode="numeric" data-item="min" value="${esc(it.min ?? '')}"></div></div>
    <div class="field"><label for="ci-note">Notas</label><input id="ci-note" class="input" data-item="note" value="${esc(it.note || '')}" placeholder="Ex.: inclinação 10%, 5,5 km/h"></div>
    <div class="grid3"><button class="btn" data-a="moveItem" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>Subir</button><button class="btn" data-a="moveItem" data-i="${i}" data-d="1" ${last ? 'disabled' : ''}>Descer</button><button class="btn danger" data-a="removeItem" data-i="${i}">Remover</button></div>
    <button class="btn primary" data-a="saveItem" data-i="${i}">Feito</button>`;
  }
  const e = ex(it.exId), unit = e.t === 'tempo' ? 'seg' : 'reps';
  return `<div class="grab"></div><h2 class="h2">${esc(e.n)}</h2>
  <div class="grid3"><div class="field"><label for="it-s">Séries</label><input id="it-s" class="input" inputmode="numeric" data-item="sets" value="${it.sets}"></div><div class="field"><label for="it-a">${unit} mín.</label><input id="it-a" class="input" inputmode="numeric" data-item="repMin" value="${it.repMin}"></div><div class="field"><label for="it-b">${unit} máx.</label><input id="it-b" class="input" inputmode="numeric" data-item="repMax" value="${it.repMax}"></div></div>
  <div class="grid2"><div class="field"><label for="it-r">Descanso</label><select id="it-r" class="input" data-item="rest">${rests.map(r => `<option value="${r}" ${+it.rest === r ? 'selected' : ''}>${r ? restFmt(r) : 'Sem descanso'}</option>`).join('')}</select></div><div class="field"><label for="it-e">${effLabel()} alvo</label><input id="it-e" class="input" data-item="eff" value="${esc(it.eff || '')}" placeholder="${S.settings.effort === 'rir' ? 'Ex.: 1–2' : 'Ex.: 8'}"></div></div>
  ${last ? '' : `<label class="card tight between" style="cursor:pointer"><span><b style="font-size:15px">Superset com o seguinte</b><br><span class="small muted">Sem descanso entre os dois</span></span><input type="checkbox" data-item="ss" ${it.ss ? 'checked' : ''} style="width:24px;height:24px;accent-color:#D9AE4A"></label>`}
  <div class="grid3"><button class="btn" data-a="moveItem" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>Subir</button><button class="btn" data-a="moveItem" data-i="${i}" data-d="1" ${last ? 'disabled' : ''}>Descer</button><button class="btn danger" data-a="removeItem" data-i="${i}">Remover</button></div>
  <button class="btn primary" data-a="saveItem" data-i="${i}">Feito</button>`;
}
export function sheetCardioBlock(target) {
  const all = [...CARDIO_MACHINES, ...CARDIO_OUTDOOR];
  return `<div class="grab"></div><h2 class="h2">Adicionar cardio</h2>
  <div class="chips">${all.map((id, k) => `<label class="chip" style="display:inline-flex;align-items:center;gap:6px"><input type="radio" name="cb" value="${id}" ${k === 0 ? 'checked' : ''} style="accent-color:#7CC4E0">${esc(ex(id).n)}</label>`).join('')}</div>
  <div class="grid2"><div class="field"><label for="cb-min">Minutos (plano)</label><input id="cb-min" class="input" inputmode="numeric" placeholder="15"></div><div class="field"><label for="cb-note">Notas</label><input id="cb-note" class="input" placeholder="Ex.: inclinação 10%"></div></div>
  <button class="btn cyan" data-a="addCardioBlock" data-target="${target}">Adicionar</button>`;
}
export function sheetExMenu(i) {
  const it = S.active.items[i], isEx = it.kind === 'ex';
  return `<div class="grab"></div><h2 class="h2">${esc(it.label || ex(it.exId).n)}</h2>
  ${isEx ? `<button class="btn" data-a="swapEx" data-i="${i}">Trocar exercício</button><button class="btn" data-a="go" data-v="exercise" data-id="${it.exId}">Ver progresso</button>` : ''}
  ${isEx && i < S.active.items.length - 1 ? `<button class="btn" data-a="toggleSS" data-i="${i}">${it.ss ? 'Desfazer superset' : 'Superset com o seguinte'}</button>` : ''}
  <div class="grid2"><button class="btn" data-a="moveActive" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>Subir</button><button class="btn" data-a="moveActive" data-i="${i}" data-d="1" ${i === S.active.items.length - 1 ? 'disabled' : ''}>Descer</button></div>
  <button class="btn danger" data-a="removeActive" data-i="${i}">Remover do treino</button>`;
}
export function sheetSetMenu(i, j) {
  return `<div class="grab"></div><h2 class="h2">Série ${j + 1}</h2>
  <button class="btn" data-a="dupSet" data-i="${i}" data-j="${j}">Duplicar série</button>
  <button class="btn danger" data-a="delSet" data-i="${i}" data-j="${j}">Apagar série</button>`;
}
export function sheetConfirm(title, text, ok, what, extra = '') {
  return `<div class="grab"></div><h2 class="h2">${title}</h2><p class="small muted" style="line-height:1.45">${text}</p>
  <div class="grid2"><button class="btn" data-a="closeSheet">Cancelar</button><button class="btn danger" data-a="confirmed" data-what="${what}" ${extra}>${ok}</button></div>`;
}
export function sheetImage(url) {
  return `<div class="grab"></div><h2 class="h2">Guardar imagem</h2><p class="small muted">Toca sem soltar na imagem e escolhe “Guardar nas Fotos”.</p><img src="${url}" alt="Cartão" style="width:100%;border-radius:12px">`;
}

// ════════ HISTÓRICO ════════
const MESES_L = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function cardioTotals(sess) {
  let min = 0, dist = 0, kcal = 0;
  for (const it of sess.items || []) if (it.kind === 'cardio' && it.done) { min += num(it.min); dist += num(it.dist); kcal += num(it.kcal); }
  return { min, dist, kcal };
}
function sessionMeta(sess) {
  const st = L.sessionStats(sess), c = cardioTotals(sess), dur = Math.round((sess.dur || 0) / 60);
  if (sess.kind === 'cardio') return [`${Math.round(c.min || dur)} min`, c.dist ? `${L.fmtNum(c.dist, 2)} km` : '', c.kcal ? `${Math.round(c.kcal)} kcal` : ''].filter(Boolean).join(' · ');
  return [`${dur} min`, `${st.sets} séries`, st.vol ? L.fmtKg(st.vol) : '', st.prs ? `${st.prs} ${st.prs === 1 ? 'recorde' : 'recordes'}` : '', c.min ? `+ ${Math.round(c.min)} min cardio` : ''].filter(Boolean).join(' · ');
}
export function vHistory() {
  const f = S.ui.hist || 'all';
  const list = finished().slice().reverse().filter(s => f === 'all' || (f === 'cardio' ? s.kind === 'cardio' : s.kind !== 'cardio'));
  let html = '', month = '';
  for (const s of list) {
    const d = new Date(s.start), m = `${MESES_L[d.getMonth()]} ${d.getFullYear()}`;
    if (m !== month) { if (month) html += '</ul>'; html += `<span class="label" style="margin-top:6px">${m}</span><ul class="list" style="margin-top:-6px">`; month = m; }
    const c = s.kind === 'cardio';
    html += `<li><button class="li-main" style="flex-direction:row;align-items:center;gap:14px" data-a="go" data-v="session" data-sid="${s.id}">
      <span style="width:38px;flex:none;text-align:center;display:flex;flex-direction:column"><span class="num" style="font-size:24px;${c ? 'color:var(--cy)' : ''}">${d.getDate()}</span><span class="tiny dim" style="font-weight:600">${DIAS_C[d.getDay()]}</span></span>
      <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.name)}</b><span>${esc(sessionMeta(s))}</span></span></button><span class="dim" style="padding-right:10px">${I.chev}</span></li>`;
  }
  if (month) html += '</ul>';
  const total = finished().length;
  return `<div class="view no-tabs">${top('Histórico')}
  <div class="seg" role="tablist">${[['all', 'Todos'], ['forca', 'Força'], ['cardio', 'Cardio']].map(([k, l]) => `<button role="tab" class="${f === k ? 'on' : ''}" data-a="histFilter" data-f="${k}">${l}</button>`).join('')}</div>
  <span class="small muted" style="margin-top:-4px">${list.length} de ${total} ${total === 1 ? 'treino' : 'treinos'}</span>
  ${html || '<div class="card empty">Ainda não há treinos guardados. Aparecem aqui quando terminares o primeiro.</div>'}
  </div>`;
}
export function vSession(p) {
  const s = S.sessions.find(x => x.id === p.sid);
  if (!s) return `<div class="view no-tabs">${top('Treino')}<div class="card empty">Este treino já não existe.</div></div>`;
  const st = L.sessionStats(s), c = cardioTotals(s), isC = s.kind === 'cardio';
  const ms = L.addSessionMuscles(s, S.exMap), lv = levelsFromSets(ms, SESSION_STEPS);
  const box = (l, v, gold) => `<div class="card tight${gold ? ' gold' : ''}"><div class="tiny muted" style="font-weight:600;${gold ? 'color:var(--gold-l)' : ''}">${l}</div><div class="num${gold ? ' gold' : ''}" style="font-size:28px">${v}</div></div>`;
  const stats = isC
    ? box('Duração', L.fmtDur((c.min || s.dur / 60) * 60)) + box('Distância', c.dist ? L.fmtNum(c.dist, 2) + ' km' : '–') + box('Calorias', c.kcal ? Math.round(c.kcal) : '–') + box('XP', '+' + (s.xp || 0))
    : box('Duração', L.fmtDur(s.dur || 0)) + box('Volume', L.fmtKg(st.vol)) + box('Séries', st.sets) + box('Recordes', st.prs, st.prs > 0);
  const items = (s.items || []).map(it => {
    if (it.kind === 'cardio') {
      const parts = [it.min ? `${L.fmtNum(it.min)} min` : '', it.dist ? `${L.fmtNum(it.dist, 2)} km` : '', it.kcal ? `${it.kcal} kcal` : '', it.hrAvg ? `FC ${it.hrAvg}${it.hrMax ? '/' + it.hrMax : ''}` : '', it.rounds ? `${it.rounds} rondas` : '', it.incl ? `incl. ${it.incl}%` : '', it.speed ? `${L.fmtNum(it.speed)} km/h` : '', it.level ? `nível ${esc(it.level)}` : ''].filter(Boolean).join(' · ');
      return `<section class="ex-card cardio"><b style="font-size:16px"><span class="cy">Cardio · </span>${esc(it.label || ex(it.exId).n)}</b><span class="small" style="color:var(--cy-l)">${parts || '–'}</span>${it.wod ? `<span class="small muted" style="white-space:pre-line">${esc(it.wod)}</span>` : ''}${it.notes ? `<span class="small muted">${esc(it.notes)}</span>` : ''}</section>`;
    }
    const e = ex(it.exId), isT = e.t === 'tempo';
    const rows = it.sets.map((x, j) => `<div class="between small" style="padding:5px 0;border-top:${j ? '1px solid #1E1E24' : 'none'}"><span class="dim" style="width:22px;font-weight:700">${j + 1}</span><span style="flex:1;font-weight:700">${x.kg ? L.fmtNum(x.kg) + ' kg × ' : ''}${x.reps}${isT ? ' s' : ''}</span>${x.eff !== '' && x.eff != null ? `<span class="muted" style="margin-right:10px">${effLabel()} ${esc(x.eff)}</span>` : ''}${x.pr ? '<span class="prtag" style="color:var(--gold);font-size:11px;font-weight:700;letter-spacing:1px">RECORDE</span>' : ''}</div>`).join('');
    return `<section class="ex-card" style="gap:4px"><button class="ex-name" style="font-size:16px;padding:0 0 4px" data-a="go" data-v="exercise" data-id="${it.exId}">${esc(e.n)}</button>${rows}</section>`;
  }).join('');
  const d = new Date(s.start);
  return `<div class="view no-tabs">
  <header class="top"><button class="icon-btn" data-a="back" aria-label="Voltar">${I.back}</button><div style="flex:1;min-width:0"><h1 style="font-size:19px;font-weight:700;line-height:1.2">${esc(s.name)}</h1><div class="small muted">${L.fmtDateLong(s.start)} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</div></div></header>
  <div class="grid2">${stats}</div>
  ${!isC && Object.keys(ms).length ? `<section class="card row" style="gap:14px"><div class="row" style="gap:4px;flex:none">${bodySVG('front', lv, { w: 54, h: 90, label: 'Frente' })}${bodySVG('back', lv, { w: 54, h: 90, label: 'Costas' })}</div><div style="display:flex;flex-direction:column;gap:4px"><b style="font-size:15px">${Object.entries(ms).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => MUSCLES[m]).join(' · ')}</b>${s.rpe ? `<span class="small muted">Esforço da sessão: ${s.rpe}/10</span>` : ''}<span class="small gold" style="font-weight:600">+${s.xp || 0} XP</span></div></section>` : ''}
  ${items}
  ${s.notes ? `<div class="card"><span class="label">Notas</span><p class="small" style="margin-top:6px;line-height:1.5;white-space:pre-line">${esc(s.notes)}</p></div>` : ''}
  <button class="btn primary" data-a="go" data-v="card" data-sid="${s.id}">Criar cartão deste treino</button>
  ${s.kind !== 'cardio' ? `<button class="btn outline-gold" data-a="saveAsRoutine" data-sid="${s.id}">Guardar como nova rotina</button>` : ''}
  ${s.routineId && S.routines.some(r => r.id === s.routineId) ? `<button class="btn" data-a="confirm" data-what="updateRoutine" data-id="${s.id}">Atualizar a rotina “${esc(S.routines.find(r => r.id === s.routineId).name)}”</button>` : ''}
  <button class="btn danger" data-a="confirm" data-what="delSession" data-id="${s.id}">Apagar treino</button>
  </div>`;
}
