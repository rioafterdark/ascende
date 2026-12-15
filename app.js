// ASCENDE — navegação, ações e ligação entre ecrãs.
import { db, persist } from './db.js';
import { S, esc, uid, clone, num, ex, finished, loadAll, save, saveActive, rebuildExMap } from './state.js';
import * as L from './logic.js';
import * as V from './views.js';
import { levelsFromSets, SESSION_STEPS } from './body.js';
import { unlockAudio, alarm, push, IntervalTimer } from './timer.js';
import { renderPlain, renderPhoto, toBlob, shareBlob, markSVG, fmtT } from './card.js';

const $ = s => document.querySelector(s);
const VIEWS = {
  home: V.vHome, routines: V.vRoutines, routineEdit: V.vRoutineEdit, workout: V.vWorkout, finish: V.vFinish,
  card: V.vCard, camera: V.vCamera, photo: V.vPhoto, cardio: V.vCardio, timer: V.vTimer, library: V.vLibrary,
  newEx: V.vNewEx, exercise: V.vExercise, progress: V.vProgress, body: V.vBody, ascension: V.vAscension, settings: V.vSettings, history: V.vHistory, session: V.vSession
};
const TABS = ['home', 'routines', 'progress', 'library', 'ascension'];
const cur = () => S.nav[S.nav.length - 1];
let lastView = null;

// ── Navegação ──
function render(keepScroll = true) {
  const c = cur();
  const same = lastView && lastView.v === c.v && lastView === c;
  const y = window.scrollY;
  $('#view').innerHTML = (VIEWS[c.v] || V.vHome)(c.p || {}) + (TABS.includes(c.v) && !(c.p && c.p.mode) ? V.tabsHTML(c.v) : '');
  window.scrollTo(0, same && keepScroll ? y : 0);
  lastView = c;
  after(c);
}
function leaving(c) {
  if (c.v === 'camera') stopCamera();
  if (c.v === 'timer' && itimer) { itimer.stop(); itimer = null; }
}
function go(v, p = {}) { closeSheet(); leaving(cur()); S.nav.push({ v, p }); render(false); }
function back() {
  closeSheet(); leaving(cur());
  if (S.nav.length > 1) S.nav.pop(); else S.nav = [{ v: 'home', p: {} }];
  render(false);
}
function reset(v = 'home', p = {}) { closeSheet(); leaving(cur()); S.nav = [{ v, p }]; render(false); }
function after(c) {
  if (c.v === 'card') genCard();
  if (c.v === 'photo') genPhoto();
  if (c.v === 'camera') startCamera();
}

// ── Folhas, avisos e sobreposições ──
function openSheet(html) { $('#sheet').innerHTML = `<div class="sheet-bg"><div class="sheet" role="dialog" aria-modal="true">${html}</div></div>`; }
function closeSheet() { const s = $('#sheet'); if (s) s.innerHTML = ''; }
let toastT = null;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms);
}
function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function overlay(html) { $('#overlay').innerHTML = html; }
function prOverlay(exName, st, best, setNo) {
  const e1 = L.e1rm(st.kg, st.reps), gain = best && best.maxE ? e1 - best.maxE : 0;
  const unit = ex(exName).t === 'tempo' ? ' s' : '';
  overlay(`<div class="full" role="dialog" aria-label="Novo recorde">
    <div class="pr-fx">${V.focusSVG(390, 844, 195, 250, 96, 110, 9, 0.4, '#E6C878')}</div>
    <div class="pr-emblem">${markSVG(72)}</div>
    <div class="pr-jp" aria-hidden="true">新記録</div>
    <div style="position:absolute;right:22px;top:calc(var(--sat) + 62px);text-align:right" class="label">SÉRIE ${setNo}<br>AGORA MESMO</div>
    <div class="pr-panel">
      <h1 style="font-family:var(--cond);font-weight:500;font-size:42px;letter-spacing:8px;line-height:1;color:var(--gold)">NOVO RECORDE</h1>
      <p style="margin-top:4px;font-size:16px;font-weight:600;color:#C9C7CF">${esc(ex(exName).n)}</p>
      <div class="big" style="font-size:64px;line-height:1.05">${st.kg ? L.fmtNum(st.kg) + ' kg × ' : ''}${st.reps}${unit}</div>
      ${e1 ? `<p class="small muted">1RM estimado ${L.fmtNum(e1)} kg${gain > 0 ? ` · +${L.fmtNum(gain)} kg face ao anterior` : ''}</p>` : ''}
      <div class="row" style="margin-top:8px"><span class="tag" style="border-color:var(--gold-line)">+${L.XP_RULES.recorde} XP</span></div>
      <div style="flex:1"></div>
      <button class="btn primary big" style="align-self:stretch" data-a="overlayClose">Continuar</button></div></div>`);
}
function levelOverlay(i) {
  const lv = L.LEVELS[i];
  overlay(`<div class="full" role="dialog" aria-label="Novo nível">
    <div class="pr-fx">${V.focusSVG(390, 844, 195, 250, 96, 120, 3, 0.45, lv.color)}</div>
    <div class="pr-emblem" style="border-color:${lv.color}"><span class="big" style="font-size:54px;color:${lv.color}">${L.ROMAN[i]}</span></div>
    <div class="pr-jp" aria-hidden="true" style="color:${lv.color}">変身</div>
    <div class="pr-panel">
      <span class="label">NOVO NÍVEL</span>
      <h1 style="font-family:var(--cond);font-weight:500;font-size:46px;letter-spacing:5px;line-height:1.05;color:${lv.color}">${esc(lv.n.toUpperCase())}</h1>
      <p class="small muted">${L.ROMAN[i]} de VIII. ${L.LEVELS[i + 1] ? `O próximo é ${esc(L.LEVELS[i + 1].n)}, aos ${L.fmtNum(L.LEVELS[i + 1].xp, 0)} XP.` : 'Chegaste ao topo.'}</p>
      <div style="flex:1"></div>
      <button class="btn primary big" style="align-self:stretch" data-a="overlayClose">Continuar</button></div></div>`);
}

// ── Treino ──
const blankSet = () => ({ kg: '', reps: '', eff: '', done: false });
function toActive(it) {
  if (it.kind === 'cardio') return { kind: 'cardio', exId: it.exId, plan: `${it.min ? it.min + ' min' : ''}${it.note ? (it.min ? ' · ' : '') + it.note : ''}`, min: '', dist: '', kcal: '', hrAvg: '', hrMax: '', level: '', done: false };
  return { kind: 'ex', exId: it.exId, rest: +it.rest, ss: !!it.ss, target: { sets: +it.sets, repMin: +it.repMin, repMax: +it.repMax, eff: it.eff || '' }, sets: Array.from({ length: Math.max(1, +it.sets || 3) }, blankSet) };
}
function startWorkout(r) {
  unlockAudio();
  if (S.active) { toast('Já tens um treino em curso.'); return go('workout'); }
  S.active = { id: uid(), kind: 'forca', name: r ? r.name : 'Treino livre', routineId: r ? r.id : null, start: Date.now(), items: r ? r.items.map(toActive) : [], rest: null, rpe: null, notes: '' };
  saveActive(true);
  S.nav = [{ v: 'home', p: {} }];
  go('workout');
}
function currentBest(i, j) {
  const it = S.active.items[i];
  const b = L.bestBefore(S.sessions, it.exId);
  const merge = st => { b.count++; b.maxKg = Math.max(b.maxKg, +st.kg || 0); b.maxE = Math.max(b.maxE, L.e1rm(st.kg, st.reps)); b.maxReps = Math.max(b.maxReps, +st.reps || 0); };
  S.active.items.forEach((x, xi) => {
    if (x.kind !== 'ex' || x.exId !== it.exId) return;
    x.sets.forEach((st, sj) => { if (st.done && !(xi === i && sj === j)) merge(st); });
  });
  return b;
}
function nextInfo(i, j) {
  const items = S.active.items;
  for (let a = i; a < items.length; a++) {
    const it = items[a]; if (it.kind !== 'ex') continue;
    for (let b = a === i ? j + 1 : 0; b < it.sets.length; b++) {
      if (it.sets[b].done) continue;
      const p = (L.lastPerformance(S.sessions, it.exId) || { sets: [] }).sets[b];
      const v = it.sets[b].kg || it.sets[b].reps ? `${it.sets[b].kg || (p && p.kg) || ''}${(it.sets[b].kg || (p && p.kg)) ? ' kg × ' : ''}${it.sets[b].reps || (p && p.reps) || ''}` : p ? `${p.kg ? L.fmtNum(p.kg) + ' kg × ' : ''}${p.reps}` : '';
      return `Série ${b + 1} · ${ex(it.exId).n}${v ? ': ' + v : ''}`;
    }
  }
  return 'Próximo exercício';
}
function startRest(sec, info) {
  if (!sec) return;
  S.active.rest = { end: Date.now() + sec * 1000, total: sec, info, cancelled: false };
  push.schedule(sec, 'Descanso terminado', info);
}
function restDue() {
  const r = S.active && S.active.rest; if (!r) return;
  const late = Date.now() - r.end;
  S.active.rest = null; saveActive();
  if (document.visibilityState === 'visible' && late < 5000) {
    if (S.settings.sound !== false) alarm();
    flash(); toast(r.info ? 'Descanso terminado · ' + r.info : 'Descanso terminado');
  }
  if (cur().v === 'workout') render();
}

// ── Cartões ──
function cardData(sess) {
  const done = finished(), idx = Math.max(0, done.findIndex(s => s.id === sess.id));
  const st = L.sessionStats(sess), upTo = done.slice(0, idx + 1);
  const lv = L.levelFor(L.totalXP(upTo));
  const pw = L.powerLevel(upTo, L.latestWeight(S.body)).value;
  const ms = L.addSessionMuscles(sess, S.exMap);
  for (const it of sess.items || []) if (it.kind === 'cardio' && it.done) for (const [m, v] of Object.entries(CARDIO_MUSCLES[it.exId] || CARDIO_MUSCLES.default)) ms[m] = (ms[m] || 0) + v;
  const levels = levelsFromSets(ms, SESSION_STEPS);
  const durMin = Math.round((sess.dur || 0) / 60);
  let min = 0, dist = 0, kcal = 0, hr = '';
  for (const it of sess.items || []) if (it.kind === 'cardio' && it.done) { min += num(it.min); dist += num(it.dist); kcal += num(it.kcal); hr = hr || it.hrAvg; }
  const isC = sess.kind === 'cardio';
  const cols = isC
    ? [[`${Math.round(min || durMin)}m`, 'Duração'], [dist ? L.fmtNum(dist, 2) : '–', 'Km'], [kcal ? String(Math.round(kcal)) : '–', 'Calorias'], [hr ? String(hr) : '–', 'FC média']]
    : [[`${durMin}m`, 'Duração'], [String(st.exCount), 'Exercícios'], [String(st.sets), 'Séries'], [String(st.prs), 'Recordes', st.prs > 0]];
  const cols2 = isC ? cols : [[`${durMin}m`, 'Duração'], [String(st.sets), 'Séries'], [fmtT(st.vol), 'Volume'], [String(st.prs), 'Recordes', st.prs > 0]];
  const line = isC ? [`${Math.round(min || durMin)} min`, dist ? `${L.fmtNum(dist, 2)} km` : '', kcal ? `${Math.round(kcal)} kcal` : ''].filter(Boolean).join(' · ')
    : `${durMin} min · ${st.sets} séries · ${st.prs} ${st.prs === 1 ? 'recorde' : 'recordes'}`;
  return { day: idx + 1, routine: sess.name, date: L.fmtDateCard(sess.start), cols, cols2, line, level: lv.cur.n, levelColor: lv.cur.color, power: pw, levels };
}
const LEGS = { quadriceps: 4, gemeos: 3, gluteos: 2, isquiotibiais: 2 };
const CARDIO_MUSCLES = {
  default: LEGS, 'c-passadeira': LEGS, 'c-bicicleta': { quadriceps: 5, gemeos: 2, gluteos: 2, isquiotibiais: 1 }, 'c-escadas': { quadriceps: 4, gluteos: 4, gemeos: 3, isquiotibiais: 2 },
  'c-eliptica': { quadriceps: 3, gluteos: 2, gemeos: 2, ombros: 1, costas: 1 }, 'c-corrida': LEGS, 'c-caminhada': { quadriceps: 2, gemeos: 2, gluteos: 1 },
  'c-ciclismo': { quadriceps: 5, gemeos: 2, gluteos: 2, isquiotibiais: 1 }, 'c-corda': { gemeos: 5, quadriceps: 2, ombros: 1, antebracos: 1 },
  'c-remo': { costas: 4, quadriceps: 3, biceps: 2, gluteos: 2, ombros: 1, lombar: 1 }, 'c-skierg': { costas: 4, triceps: 3, ombros: 2, abdominais: 2 },
  'c-assault': { quadriceps: 4, ombros: 2, costas: 2, gluteos: 2 }, 'c-natacao': { costas: 4, ombros: 4, triceps: 2, peito: 2 }
};
const sessFor = p => S.sessions.find(s => s.id === p.sid) || finished().pop();
let cardURL = null, photoURL = null, cardJob = 0;
async function genCard() {
  const job = ++cardJob, sess = sessFor(cur().p); if (!sess) return;
  S.ui.cardBlob = null;
  const c = await renderPlain(cardData(sess), S.ui.card);
  const blob = await toBlob(c, S.ui.card.transparent);
  if (job !== cardJob || cur().v !== 'card') return;
  S.ui.cardBlob = blob;
  if (cardURL) URL.revokeObjectURL(cardURL);
  cardURL = URL.createObjectURL(blob);
  const img = $('#cardImg'); if (img) { img.src = cardURL; img.style.opacity = 1; }
}
async function genPhoto() {
  const job = ++cardJob, sess = sessFor(cur().p); if (!sess || !S.ui.photoSrc) return;
  S.ui.photoBlob = null;
  const c = await renderPhoto(cardData(sess), S.ui.photoSrc, S.ui.layout);
  const blob = await toBlob(c, false);
  if (job !== cardJob || cur().v !== 'photo') return;
  S.ui.photoBlob = blob;
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = URL.createObjectURL(blob);
  const img = $('#photoImg'); if (img) { img.src = photoURL; img.style.opacity = 1; }
}

// ── Câmara ──
let stream = null;
function layoutCam() {
  const box = $('#camBox'); if (!box) return;
  const h = Math.min(window.innerHeight - 190, window.innerWidth * 16 / 9);
  box.style.height = h + 'px'; box.style.width = (h * 9 / 16) + 'px';
}
async function drawCamOverlay() {
  const sess = sessFor(cur().p); const oc = $('#camOverlay'); if (!sess || !oc) return;
  const c = await renderPhoto(cardData(sess), null, S.ui.layout, { overlayOnly: true });
  const g = oc.getContext('2d'); g.clearRect(0, 0, oc.width, oc.height); g.drawImage(c, 0, 0);
}
async function startCamera() {
  layoutCam(); drawCamOverlay();
  const v = $('#camVideo'), msg = $('#camMsg');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sem câmara');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: S.ui.facing || 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (cur().v !== 'camera') return stopCamera();
    v.srcObject = stream; v.style.transform = S.ui.facing === 'user' ? 'scaleX(-1)' : '';
    await v.play();
  } catch (e) {
    if (!msg) return;
    msg.classList.remove('hidden');
    msg.innerHTML = `<p>Não foi possível abrir a câmara dentro da app.</p><label class="btn primary">Tirar foto<input type="file" accept="image/*" capture="environment" data-in="photoFile" class="hidden"></label><label class="btn">Escolher da galeria<input type="file" accept="image/*" data-in="photoFile" class="hidden"></label>`;
  }
}
function stopCamera() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
function capture() {
  const v = $('#camVideo');
  if (!stream || !v || !v.videoWidth) return toast('A câmara ainda não está pronta.');
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d'), iw = v.videoWidth, ih = v.videoHeight, s = Math.max(1080 / iw, 1920 / ih);
  if (S.ui.facing === 'user') { g.translate(1080, 0); g.scale(-1, 1); }
  g.drawImage(v, (1080 - iw * s) / 2, (1920 - ih * s) / 2, iw * s, ih * s);
  S.ui.photoSrc = c;
  const p = cur().p; stopCamera(); S.nav.pop(); go('photo', p);
}

// ── Temporizador de intervalos ──
let itimer = null;
const PHASE = { prep: 'PREPARAR', work: 'TRABALHO', rest: 'DESCANSO' };
function timerDOM(v) {
  const t = $('#tTime'); if (!t) return;
  const name = v.phase === 'work' && v.mode === 'amrap' ? 'AMRAP' : v.phase === 'work' && v.mode === 'fortime' ? 'FOR TIME' : PHASE[v.phase];
  $('#tPhase').textContent = v.paused ? 'PAUSA' : name;
  $('#tPhase').style.color = v.phase === 'rest' ? '#F4F2EC' : v.phase === 'prep' ? '#A9A7B0' : '#7CC4E0';
  t.textContent = L.fmtDur(v.mode === 'fortime' && v.phase === 'work' ? Math.floor(v.shown) : Math.ceil(v.shown));
  $('#tRound').textContent = v.rounds ? (v.round ? `Ronda ${v.round} de ${v.rounds}` : 'A seguir: ronda 1') : v.mode === 'amrap' ? `${v.amrapRounds} ${v.amrapRounds === 1 ? 'ronda' : 'rondas'}` : '';
  const ring = $('#tRing');
  ring.setAttribute('stroke-dasharray', `${(v.frac * 779).toFixed(1)} 779`);
  ring.setAttribute('stroke', v.phase === 'rest' ? '#F4F2EC' : v.phase === 'prep' ? '#5A5A66' : '#7CC4E0');
  const dots = $('#tDots');
  if (dots && v.rounds) [...dots.children].forEach((d, k) => { d.style.background = k + 1 < v.round || (k + 1 === v.round && v.phase === 'rest') ? '#7CC4E0' : k + 1 === v.round ? '#2E5F73' : '#24242B'; });
  const pb = $('#tPause'); if (pb) pb.innerHTML = v.paused ? V.I.resume : V.I.pause;
}
function timerDone(res) {
  const cfg = S.ui.timerCfg;
  const labels = { hiit: 'HIIT', tabata: 'Tabata', emom: 'EMOM', amrap: 'AMRAP', fortime: 'For Time' };
  const sum = cfg.mode === 'hiit' || cfg.mode === 'tabata' ? ` · ${cfg.rounds} × ${cfg.work}/${cfg.rest} s` : cfg.mode === 'emom' ? ` · ${cfg.rounds} × ${cfg.work} s` : ` · ${cfg.cap} min`;
  S.ui.cardio.result = { ...res, label: labels[cfg.mode] + sum, mode: cfg.mode };
  if (cfg.mode === 'amrap') S.ui.cardio.form.rounds = String(res.rounds);
  itimer = null;
  S.nav.pop(); render(false);
}

// ── Ações (data-a) ──
const A = {
  tab: d => reset(d.v),
  go: d => { const p = { ...d }; delete p.a; delete p.v; go(d.v, p); },
  back: () => back(),
  home: () => reset('home'),
  closeSheet: () => closeSheet(),
  overlayClose: () => overlay(''),

  startPicker: () => { unlockAudio(); S.routines.length ? openSheet(V.sheetStart()) : startWorkout(null); },
  startFree: () => { closeSheet(); startWorkout(null); },
  startRoutine: d => { closeSheet(); startWorkout(S.routines.find(r => r.id === d.id)); },
  openWorkout: () => { S.nav = [{ v: 'home', p: {} }]; go('workout'); },

  newRoutine: () => { S.ui.draft = { id: uid(), name: '', items: [], isNew: true, created: Date.now() }; go('routineEdit'); },
  editRoutine: d => { const r = S.routines.find(x => x.id === d.id); if (!r) return; S.ui.draft = { ...clone(r), isNew: false }; go('routineEdit'); },
  cancelRoutine: () => { S.ui.draft = null; back(); },
  saveRoutine: async () => {
    const d = S.ui.draft;
    if (!d.name.trim()) return toast('Dá um nome à rotina.');
    if (!d.items.length) return toast('Adiciona pelo menos um exercício.');
    const r = { id: d.id, name: d.name.trim(), items: d.items, created: d.created || Date.now(), updated: Date.now() };
    const k = S.routines.findIndex(x => x.id === r.id);
    if (k >= 0) S.routines[k] = r; else S.routines.push(r);
    await save.routine(r); S.ui.draft = null; toast('Rotina guardada.'); back();
  },
  editItem: d => openSheet(V.sheetItem(+d.i)),
  saveItem: d => {
    const it = S.ui.draft.items[+d.i];
    document.querySelectorAll('#sheet [data-item]').forEach(el => {
      const k = el.dataset.item;
      if (k === 'ss') it.ss = el.checked;
      else if (['sets', 'repMin', 'repMax', 'rest', 'min'].includes(k)) it[k] = el.value === '' ? '' : Math.max(0, Math.round(num(el.value)));
      else it[k] = el.value;
    });
    if (it.kind === 'ex') { it.sets = Math.max(1, it.sets || 1); it.repMin = it.repMin || 1; it.repMax = Math.max(it.repMin, it.repMax || it.repMin); }
    closeSheet(); render();
  },
  moveItem: d => { const a = S.ui.draft.items, i = +d.i, j = i + +d.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; closeSheet(); render(); },
  removeItem: d => { S.ui.draft.items.splice(+d.i, 1); closeSheet(); render(); },
  pick: d => { S.ui.lib.sel = []; go('library', { mode: d.mode, i: d.i }); },
  swapEx: d => { closeSheet(); S.ui.lib.sel = []; go('library', { mode: 'swap', i: d.i }); },
  cardioBlockSheet: d => openSheet(V.sheetCardioBlock(d.target)),
  addCardioBlock: d => {
    const id = (document.querySelector('#sheet input[name="cb"]:checked') || {}).value || 'c-passadeira';
    const min = num($('#cb-min').value) || '', note = $('#cb-note').value.trim();
    if (d.target === 'routine') S.ui.draft.items.push({ kind: 'cardio', exId: id, min, note });
    else { S.active.items.push(toActive({ kind: 'cardio', exId: id, min, note })); saveActive(); }
    closeSheet(); render();
  },

  libM: d => { S.ui.lib.m = d.m; render(); },
  libEq: d => { S.ui.lib.eq = S.ui.lib.eq === d.eq ? '' : d.eq; render(); },
  libFav: () => { S.ui.lib.fav = !S.ui.lib.fav; render(); },
  libPick: d => {
    const p = cur().p;
    if (p.mode === 'swap') {
      const it = S.active.items[+p.i]; it.exId = d.id; it.sets = it.sets.map(blankSet); it.target = it.target ? { ...it.target } : null;
      saveActive(); return back();
    }
    const sel = S.ui.lib.sel, k = sel.indexOf(d.id);
    if (k >= 0) sel.splice(k, 1); else sel.push(d.id);
    $('#libResults').innerHTML = V.libResults(p.mode);
    const btn = document.querySelector('[data-a="libAdd"]');
    if (btn) { btn.disabled = !sel.length; btn.textContent = sel.length ? `Adicionar (${sel.length})` : 'Adicionar'; }
  },
  libAdd: () => {
    const p = cur().p, ids = S.ui.lib.sel.slice();
    if (p.mode === 'routine') for (const id of ids) S.ui.draft.items.push({ kind: 'ex', exId: id, sets: 3, repMin: 8, repMax: 12, rest: S.settings.rest, eff: '', ss: false });
    if (p.mode === 'workout') { for (const id of ids) S.active.items.push({ kind: 'ex', exId: id, rest: S.settings.rest, ss: false, target: null, sets: [blankSet(), blankSet(), blankSet()] }); saveActive(); }
    S.ui.lib.sel = []; back();
  },
  newExM: d => {
    const n = S.ui.newEx, arr = n[d.k], other = n[d.k === 'p' ? 's' : 'p'], k = arr.indexOf(d.m);
    if (k >= 0) arr.splice(k, 1); else { arr.push(d.m); const o = other.indexOf(d.m); if (o >= 0) other.splice(o, 1); }
    render();
  },
  saveNewEx: async () => {
    const n = S.ui.newEx;
    if (!n.n.trim()) return toast('Escreve o nome do exercício.');
    if (!n.p.length) return toast('Escolhe pelo menos um músculo principal.');
    const e = { id: 'u-' + uid(), n: n.n.trim(), eq: n.eq, t: n.t, p: n.p, s: n.s };
    S.custom.push(e); await save.custom(e); rebuildExMap();
    if (S.ui.lib.sel) S.ui.lib.sel.push(e.id);
    toast('Exercício criado.'); back();
  },
  toggleFav: d => { S.favs.has(d.id) ? S.favs.delete(d.id) : S.favs.add(d.id); save.favs(); render(); },
  exMetric: d => { S.ui.exMetric = d.m; render(); },

  toggleSet: d => {
    unlockAudio();
    const i = +d.i, j = +d.j, it = S.active.items[i], st = it.sets[j], e = ex(it.exId);
    if (st.done) { st.done = false; st.pr = null; saveActive(); return render(); }
    const prev = (L.lastPerformance(S.sessions, it.exId) || { sets: [] }).sets[j];
    const before = it.sets.slice(0, j).reverse().find(s => s.done);
    if (st.kg === '') st.kg = prev && prev.kg ? String(prev.kg) : before && before.kg ? before.kg : '';
    if (st.reps === '') st.reps = prev ? String(prev.reps) : before ? before.reps : it.target ? String(it.target.repMax) : '';
    if (!(num(st.reps) > 0)) { render(); return toast(e.t === 'tempo' ? 'Indica os segundos.' : 'Indica as repetições.'); }
    st.kg = st.kg === '' ? '' : String(num(st.kg)); st.reps = String(Math.round(num(st.reps)));
    st.done = true; st.t = Date.now();
    const pr = L.bestBefore(S.sessions, it.exId).count ? L.prType({ kg: num(st.kg), reps: num(st.reps) }, currentBest(i, j), e.t) : null;
    st.pr = pr;
    const items = S.active.items, nextEx = items[i + 1], prevEx = items[i - 1];
    if (!(it.ss && nextEx && nextEx.kind === 'ex')) {
      const rest = prevEx && prevEx.kind === 'ex' && prevEx.ss ? (prevEx.rest ?? S.settings.rest) : (it.rest ?? S.settings.rest);
      startRest(+rest, nextInfo(i, j));
    }
    saveActive(); render();
    if (pr) prOverlay(it.exId, { kg: num(st.kg), reps: num(st.reps) }, currentBest(i, j), j + 1);
  },
  usePrev: d => {
    const it = S.active.items[+d.i], st = it.sets[+d.j];
    const p = (L.lastPerformance(S.sessions, it.exId) || { sets: [] }).sets[+d.j];
    if (!p || st.done) return;
    st.kg = p.kg ? String(p.kg) : ''; st.reps = String(p.reps); saveActive(); render();
  },
  addSet: d => {
    const it = S.active.items[+d.i], last = it.sets[it.sets.length - 1];
    it.sets.push({ kg: last ? last.kg : '', reps: last ? last.reps : '', eff: '', done: false }); saveActive(); render();
  },
  setMenu: d => openSheet(V.sheetSetMenu(+d.i, +d.j)),
  dupSet: d => { const it = S.active.items[+d.i], s = it.sets[+d.j]; it.sets.splice(+d.j + 1, 0, { kg: s.kg, reps: s.reps, eff: s.eff, done: false }); saveActive(); closeSheet(); render(); },
  delSet: d => { const it = S.active.items[+d.i]; it.sets.splice(+d.j, 1); if (!it.sets.length) it.sets.push(blankSet()); saveActive(); closeSheet(); render(); },
  exMenu: d => openSheet(V.sheetExMenu(+d.i)),
  toggleSS: d => { const it = S.active.items[+d.i]; it.ss = !it.ss; saveActive(); closeSheet(); render(); },
  moveActive: d => { const a = S.active.items, i = +d.i, j = i + +d.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; saveActive(); closeSheet(); render(); },
  removeActive: d => { S.active.items.splice(+d.i, 1); saveActive(); closeSheet(); render(); },
  toggleCardio: d => { const it = S.active.items[+d.i]; it.done = !it.done; saveActive(); render(); },
  restAdj: d => {
    const r = S.active.rest; if (!r) return;
    r.end += +d.d * 1000; r.total = Math.max(1, r.total + +d.d); r.cancelled = false;
    const rem = (r.end - Date.now()) / 1000;
    if (rem <= 0) return restDue();
    push.schedule(rem, 'Descanso terminado', r.info); saveActive(); tick();
  },
  restSkip: () => { S.active.rest = null; push.cancel(); saveActive(); render(); },
  finishWorkout: () => {
    const a = S.active, any = a.items.some(it => it.kind === 'ex' ? it.sets.some(s => s.done) : it.done);
    if (!any) return openSheet(V.sheetConfirm('Terminar sem registos?', 'Ainda não concluíste nenhuma série. O treino vai ser descartado.', 'Descartar', 'discardWorkout'));
    go('finish');
  },
  rpe: d => { S.active.rpe = S.active.rpe === +d.n ? null : +d.n; saveActive(); render(); },
  saveWorkout: async d => {
    const a = S.active; if (!a) return;
    const end = Date.now();
    const items = a.items.map(it => it.kind === 'ex' ? { ...it, sets: it.sets.filter(s => s.done) } : it).filter(it => it.kind === 'ex' ? it.sets.length : it.done);
    const sess = { id: a.id, kind: items.every(it => it.kind === 'cardio') ? 'cardio' : 'forca', name: a.name, routineId: a.routineId || null, start: a.start, end, dur: Math.round((end - a.start) / 1000), items, rpe: a.rpe || null, notes: a.notes || '' };
    await commitSession(sess, d.routine ? 'routine' : !!d.card);
  },
  confirm: d => {
    const T = {
      delRoutine: ['Apagar rotina?', 'Os treinos já feitos com esta rotina continuam guardados.', 'Apagar'],
      discardWorkout: ['Descartar treino?', 'As séries deste treino não vão ser guardadas.', 'Descartar'],
      delEx: ['Apagar exercício?', 'Sai da biblioteca. Os treinos antigos com ele mantêm-se.', 'Apagar'],
      delBody: ['Apagar registo?', 'Este registo de peso/medidas vai ser apagado.', 'Apagar'],
      updateRoutine: ['Atualizar a rotina?', 'A rotina passa a ter os exercícios, séries e reps deste treino. O nome mantém-se.', 'Atualizar'],
      delSession: ['Apagar treino?', 'Sai do histórico, das estatísticas e do XP. Não dá para desfazer.', 'Apagar'],
      wipe: ['Apagar tudo?', 'Treinos, rotinas, peso e exercícios teus. Não dá para desfazer. Exporta uma cópia antes, se quiseres.', 'Apagar tudo'],
      importData: ['Importar cópia?', 'Os dados atuais deste iPhone vão ser substituídos pelos do ficheiro.', 'Importar']
    }[d.what];
    openSheet(V.sheetConfirm(T[0], T[1], T[2], d.what, d.id ? `data-id="${esc(d.id)}"` : ''));
  },
  confirmed: async d => {
    closeSheet();
    if (d.what === 'delRoutine') { const id = S.ui.draft.id; S.routines = S.routines.filter(r => r.id !== id); await save.delRoutine(id); S.ui.draft = null; return reset('routines'); }
    if (d.what === 'discardWorkout') { S.active = null; await db.setKV('active', null); push.cancel(); return reset('home'); }
    if (d.what === 'delEx') { S.custom = S.custom.filter(e => e.id !== d.id); await save.delCustom(d.id); rebuildExMap(); return back(); }
    if (d.what === 'updateRoutine') {
      const sess = S.sessions.find(x => x.id === d.id), r = sess && S.routines.find(x => x.id === sess.routineId);
      if (!r) return toast('A rotina já não existe.');
      r.items = draftFromSession(sess).items; r.updated = Date.now();
      await save.routine(r); toast(`Rotina “${r.name}” atualizada.`); return render();
    }
    if (d.what === 'delSession') { S.sessions = S.sessions.filter(x => x.id !== d.id); await save.delSession(d.id); toast('Treino apagado.'); return back(); }
    if (d.what === 'delBody') { S.body = S.body.filter(b => b.id !== d.id); await save.delBody(d.id); return render(); }
    if (d.what === 'wipe') { for (const s of ['kv', 'routines', 'sessions', 'body', 'exercises']) await db.clear(s); await loadAll(); toast('Dados apagados.'); return reset('home'); }
    if (d.what === 'importData') { try { await db.importAll(S.ui.pendingImport); await loadAll(); toast('Cópia importada.'); reset('home'); } catch (e) { toast(e.message || 'Não foi possível importar.'); } }
  },

  cardOpt: d => { S.ui.card[d.k] = !S.ui.card[d.k]; render(); },
  saveImage: async d => {
    const blob = d.photo ? S.ui.photoBlob : S.ui.cardBlob;
    if (!blob) return toast('A preparar a imagem…');
    const sess = sessFor(cur().p);
    const name = `ascende-dia-${cardData(sess).day}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    const r = await shareBlob(blob, name);
    if (r === 'fallback') openSheet(V.sheetImage(d.photo ? photoURL : cardURL));
  },
  layout: d => {
    S.ui.layout = d.l;
    if (cur().v === 'camera') {
      document.querySelectorAll('[data-a="layout"]').forEach(b => { const on = b.dataset.l === d.l; b.style.color = on ? 'var(--gold)' : 'var(--mut)'; b.style.borderBottom = on ? '1px solid var(--gold)' : 'none'; });
      drawCamOverlay();
    } else render();
  },
  shoot: () => capture(),
  retake: () => { const p = cur().p; S.nav.pop(); go('camera', p); },
  flipCam: () => { S.ui.facing = S.ui.facing === 'user' ? 'environment' : 'user'; stopCamera(); startCamera(); },

  cardioTab: d => { S.ui.cardio.tab = d.t; render(); },
  cardioPick: d => { if (S.ui.cardio.tab === 'maquina') S.ui.cardio.machine = d.id; else S.ui.cardio.outdoor = d.id; render(); },
  cardioMode: d => { S.ui.cardio[d.k] = d.m; S.ui.cardio.form = {}; render(); },
  startTimer: () => {
    unlockAudio();
    S.ui.timerCfg = V.intervalCfg();
    go('timer');
    itimer = new IntervalTimer(S.ui.timerCfg, timerDOM, timerDone);
    itimer.start();
  },
  tPause: () => itimer && itimer.togglePause(),
  tSkip: () => itimer && itimer.skip(),
  tBack: () => itimer && itimer.back(),
  tRound: () => itimer && itimer.addRound(),
  tFinish: () => itimer && itimer.finish(),
  tStop: () => back(),
  cardioDiscard: () => { S.ui.cardio.result = null; S.ui.cardio.form = {}; render(); },
  saveCardio: async () => {
    const c = S.ui.cardio, f = c.form, now = Date.now();
    let item, name, dur;
    if (c.result) {
      dur = c.result.totalSec;
      const act = c.tab === 'intervalos' && f.act ? f.act : null;
      name = act ? `${ex(act).n} · ${c.result.label}` : c.result.label;
      item = { kind: 'cardio', exId: act || 'c-circuito', label: name, mode: c.result.mode, min: Math.round(dur / 6) / 10, rounds: num(f.rounds) || c.result.rounds || '', dist: num(f.dist) || '', kcal: num(f.kcal) || '', hrAvg: num(f.hrAvg) || '', hrMax: num(f.hrMax) || '', notes: f.notes || '', wod: f.wod || '', done: true };
    } else {
      const id = c.tab === 'maquina' ? c.machine : c.outdoor, min = num(f.min);
      if (!(min > 0)) return toast('Indica a duração em minutos.');
      dur = Math.round(min * 60); name = ex(id).n;
      item = { kind: 'cardio', exId: id, min, dist: num(f.dist) || '', kcal: num(f.kcal) || '', hrAvg: num(f.hrAvg) || '', hrMax: num(f.hrMax) || '', incl: num(f.incl) || '', speed: num(f.speed) || '', level: f.level || '', elev: num(f.elev) || '', done: true };
    }
    const sess = { id: uid(), kind: 'cardio', name, start: now - dur * 1000, end: now, dur, items: [item], rpe: null, notes: f.notes || '' };
    S.ui.cardio.result = null; S.ui.cardio.form = {};
    await commitSession(sess, true);
  },

  progMuscle: d => { S.ui.prog.m = d.m; render(); },
  histFilter: d => { S.ui.hist = d.f; render(); },
  saveAsRoutine: d => {
    const sess = S.sessions.find(x => x.id === d.sid); if (!sess) return;
    const draft = draftFromSession(sess);
    if (!draft.items.length) return toast('Este treino não tem exercícios para guardar.');
    S.ui.draft = draft; go('routineEdit');
  },
  bodyRange: d => { S.ui.body.range = +d.d; render(); },
  bodySheet: () => openSheet(V.sheetBody()),
  saveBody: async () => {
    const vals = {}; document.querySelectorAll('#sheet [data-body]').forEach(el => { vals[el.dataset.body] = el.value; });
    const weight = num(vals.weight), m = {};
    for (const k of ['braco', 'peito', 'ombros', 'cintura', 'anca', 'coxa', 'gemeo']) if (num(vals[k]) > 0) m[k] = num(vals[k]);
    if (!(weight > 0) && !Object.keys(m).length) return toast('Escreve o peso ou uma medida.');
    const date = vals.date ? new Date(vals.date + 'T12:00:00').getTime() : Date.now();
    const row = { id: uid(), date, weight: weight > 0 ? weight : null, m: Object.keys(m).length ? m : null };
    S.body.push(row); await save.body(row); closeSheet(); toast('Registo guardado.'); render();
  },

  setOpt: d => { S.settings[d.k] = d.num ? +d.v : d.v; save.settings(); render(); },
  pushOn: async (d, el) => {
    el.disabled = true; el.textContent = 'A ativar…';
    try { await push.enable(S.settings.pushUrl); S.push = await push.config(); toast('Notificações ativas.'); }
    catch (e) { toast(e.message || 'Não foi possível ativar.', 5000); }
    render();
  },
  pushOff: async () => { await push.disable(); S.push = null; toast('Notificações desativadas.'); render(); },
  pushTest: async () => { await push.schedule(5, 'ASCENDE', 'Teste: as notificações estão a funcionar.'); toast('Bloqueia o iPhone: a notificação chega em ~5 s.', 4000); },
  exportData: async () => {
    const data = await db.exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const name = `ascende-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const r = await shareBlob(blob, name);
    if (r === 'fallback') { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); }
  }
};

// Cria um rascunho de rotina a partir de um treino feito (séries, reps, descanso, supersets, cardio).
function draftFromSession(sess) {
  const items = [];
  for (const it of sess.items || []) {
    if (it.kind === 'ex') {
      const reps = it.sets.map(x => Math.round(num(x.reps))).filter(n => n > 0);
      const t = it.target;
      items.push({
        kind: 'ex', exId: it.exId,
        sets: t && t.sets ? t.sets : Math.max(1, it.sets.length),
        repMin: t && t.repMin ? t.repMin : (reps.length ? Math.min(...reps) : 8),
        repMax: t && t.repMax ? t.repMax : (reps.length ? Math.max(...reps) : 12),
        rest: it.rest ?? S.settings.rest, eff: t && t.eff ? t.eff : '', ss: !!it.ss
      });
    } else if (it.kind === 'cardio' && S.exMap.has(it.exId)) {
      items.push({ kind: 'cardio', exId: it.exId, min: Math.round(num(it.min)) || '', note: '' });
    }
  }
  const name = sess.name === 'Treino livre' ? '' : sess.name;
  return { id: uid(), name, items, isNew: true, created: Date.now(), fromSession: sess.id };
}

async function commitSession(sess, withCard) {
  const before = finished();
  const lvBefore = L.levelFor(L.totalXP(before)).i;
  const achBefore = new Set(L.achievementStatus(L.achievementContext(S.sessions, S.body, S.settings)).filter(a => a.done).map(a => a.id));
  const xp = L.sessionXP(sess, before, S.settings.weeklyTarget);
  sess.xp = xp.xp; sess.xpParts = xp.parts;
  S.sessions.push(sess); await save.session(sess);
  if (S.active && S.active.id === sess.id) { S.active = null; await db.setKV('active', null); push.cancel(); }
  const lvAfter = L.levelFor(L.totalXP(finished())).i;
  const newAch = L.achievementStatus(L.achievementContext(S.sessions, S.body, S.settings)).filter(a => a.done && !achBefore.has(a.id));
  if (withCard === 'routine') { S.ui.draft = draftFromSession(sess); S.nav = [{ v: 'home', p: {} }, { v: 'routineEdit', p: {} }]; }
  else S.nav = withCard ? [{ v: 'home', p: {} }, { v: 'card', p: { sid: sess.id } }] : [{ v: 'home', p: {} }];
  leaving(cur()); render(false);
  toast(`+${sess.xp} XP${newAch.length ? ` · Conquista: ${newAch.map(a => a.n).join(', ')}` : ''}`, 3500);
  if (lvAfter > lvBefore) levelOverlay(lvAfter);
}

// ── Campos (data-in) ──
const IN = {
  draftName: (d, v) => { S.ui.draft.name = v; },
  set: (d, v) => { S.active.items[+d.i].sets[+d.j][d.f] = v; saveActive(); },
  cardioField: (d, v) => { S.active.items[+d.i][d.f] = v; saveActive(); },
  notes: (d, v) => { S.active.notes = v; saveActive(); },
  libQ: (d, v) => { S.ui.lib.q = v; const r = $('#libResults'); if (r) r.innerHTML = V.libResults(cur().p.mode); },
  newEx: (d, v) => { S.ui.newEx[d.f] = v; },
  cardioForm: (d, v) => {
    S.ui.cardio.form[d.f] = v;
    const out = document.querySelector('[data-pace]');
    if (out && (d.f === 'min' || d.f === 'dist')) {
      const f = S.ui.cardio.form, dur = num(f.min), dist = num(f.dist), sel = S.ui.cardio.tab === 'maquina' ? S.ui.cardio.machine : S.ui.cardio.outdoor;
      const bike = ['c-bicicleta', 'c-ciclismo', 'c-assault'].includes(sel);
      out.textContent = dur > 0 && dist > 0 ? (bike ? `${L.fmtNum(dist / (dur / 60))} km/h` : `${L.fmtDur(dur * 60 / dist)} /km`) : '–';
    }
  },
  pushUrl: (d, v) => { S.settings.pushUrl = v.trim(); }
};
const CH = {
  setRest: (d, v) => { S.settings.rest = +v; save.settings(); },
  pushUrl: () => save.settings(),
  cardioForm: () => { if (['intervalos', 'circuito'].includes(S.ui.cardio.tab) && !S.ui.cardio.result) render(); },
  photoFile: (d, v, el) => {
    const file = el.files && el.files[0]; if (!file) return;
    const img = new Image();
    img.onload = () => { S.ui.photoSrc = img; const p = cur().p; if (cur().v === 'camera') { stopCamera(); S.nav.pop(); } go('photo', p); };
    img.onerror = () => toast('Não foi possível abrir a imagem.');
    img.src = URL.createObjectURL(file);
  },
  importFile: async (d, v, el) => {
    const file = el.files && el.files[0]; if (!file) return;
    try { S.ui.pendingImport = JSON.parse(await file.text()); A.confirm({ what: 'importData' }); }
    catch (e) { toast('Ficheiro inválido.'); }
  }
};

// ── Relógio: tempo de treino e descanso ──
function tick() {
  if (!S.active) return;
  const el = (Date.now() - S.active.start) / 1000;
  document.querySelectorAll('[data-elapsed]').forEach(x => { x.textContent = L.fmtDur(el); });
  const r = S.active.rest; if (!r) return;
  const rem = (r.end - Date.now()) / 1000;
  const t = document.querySelector('[data-rest-t]'), b = document.querySelector('[data-rest-bar]');
  if (t) t.textContent = L.fmtDur(Math.max(0, Math.ceil(rem)));
  if (b) b.style.width = Math.max(0, Math.min(100, rem / r.total * 100)) + '%';
  // Com a app aberta, o aviso é local: cancela o push para não chegar duplicado.
  if (rem <= 3.5 && rem > 0 && !r.cancelled && document.visibilityState === 'visible' && S.push && S.push.sub) { r.cancelled = true; push.cancel(); }
  if (rem <= 0) restDue();
}

// ── Arranque ──
async function init() {
  persist();
  await loadAll();
  S.ui.newEx = { n: '', eq: 'halteres', t: 'forca', p: [], s: [] };
  document.addEventListener('click', e => {
    if (e.target.classList && e.target.classList.contains('sheet-bg')) return closeSheet();
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    const fn = A[el.dataset.a]; if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el.dataset, el, e); }
  });
  document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el.dataset, el.value, el); });
  document.addEventListener('change', e => { const el = e.target.closest('[data-in]'); if (el && CH[el.dataset.in]) CH[el.dataset.in](el.dataset, el.value, el); });
  document.addEventListener('touchend', unlockAudio, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); if (cur().v === 'workout') render(); } });
  window.addEventListener('resize', () => { if (cur().v === 'camera') layoutCam(); });
  // Ecrã de "novo exercício" reabre limpo.
  const goOrig = A.go;
  A.go = (d, el, e) => { if (d.v === 'newEx') S.ui.newEx = { n: S.ui.lib.q || '', eq: 'halteres', t: 'forca', p: [], s: [] }; goOrig(d, el, e); };
  render(false);
  setInterval(tick, 500);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
init();
