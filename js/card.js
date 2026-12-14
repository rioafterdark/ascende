// Cartões de partilha (1080 × 1920): simples ou com foto. Desenhados em canvas.
import { bodySVG } from './body.js';

export const W = 1080, H = 1920;
const GOLD = '#D9AE4A', GOLD_L = '#E6C878', IVORY = '#F4F2EC', MUTED = '#A9A7B0', BG = '#09090B';

export const MARK_PATHS = [
  'M22.6 38.6 L6.4 26.4 L25.6 32.9 Z', 'M24.6 33.9 L14.5 10.9 L30.1 30.6 Z', 'M28.8 31.0 L32.0 3.0 L35.2 31.0 Z',
  'M33.9 30.6 L49.5 10.9 L39.4 33.9 Z', 'M38.4 32.9 L57.6 26.4 L41.4 38.6 Z', 'M6 60 L32 38 L58 60 L49 60 L32 46 L15 60 Z'
];
export const markSVG = (size = 24, fill = GOLD) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><g fill="${fill}">${MARK_PATHS.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;

let fontsReady = null;
export function loadFonts() {
  if (fontsReady) return fontsReady;
  const specs = ['300 100px "Barlow Condensed"', '500 100px "Barlow Condensed"', '600 100px "Barlow Condensed"',
    '600 40px "Barlow"', '700 40px "Barlow"', '800 100px "Shippori Mincho"'];
  fontsReady = Promise.all(specs.map(s => document.fonts.load(s, s.includes('Shippori') ? '昇' : 'DIA 0123456789 ÁÉ'))).catch(() => null)
    .then(() => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]));
  return fontsReady;
}

function spaced(ctx, text, x, y, spacing, align = 'left') {
  const chars = [...text];
  const widths = chars.map(c => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  const prev = ctx.textAlign; ctx.textAlign = 'left';
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing; });
  ctx.textAlign = prev;
  return total;
}

function drawMark(ctx, x, y, size, color = GOLD) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 64, size / 64); ctx.fillStyle = color;
  for (const d of MARK_PATHS) ctx.fill(new Path2D(d));
  ctx.restore();
}

function focusLines(ctx, cx, cy, rin, rout, n, alpha) {
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  ctx.save(); ctx.fillStyle = GOLD;
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n + (rnd() - 0.5) * 0.06;
    const r0 = rin * (1 + rnd() * 0.35), w = 3 + rnd() * 9;
    const px = -Math.sin(a), py = Math.cos(a);
    const ox = cx + Math.cos(a) * rout, oy = cy + Math.sin(a) * rout;
    ctx.globalAlpha = alpha * (0.35 + rnd() * 0.65);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(ox + px * w, oy + py * w); ctx.lineTo(ox - px * w, oy - py * w);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function loadSVG(svg) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// Desenha frente e costas lado a lado, sem deformar (proporção 120:200).
async function drawBody(ctx, levels, x, y, w, h, gap) {
  let fw = (w - gap) / 2, fh = fw * 200 / 120;
  if (fh > h) { fh = h; fw = h * 120 / 200; }
  const ox = x + (w - (fw * 2 + gap)) / 2;
  const [f, b] = await Promise.all([
    loadSVG(bodySVG('front', levels, { w: 240, h: 400 })),
    loadSVG(bodySVG('back', levels, { w: 240, h: 400 }))
  ]);
  if (f) ctx.drawImage(f, ox, y, fw, fh);
  if (b) ctx.drawImage(b, ox + fw + gap, y, fw, fh);
  return { c1: ox + fw / 2, c2: ox + fw * 1.5 + gap, bottom: y + fh };
}

function drawCover(ctx, img, mirror) {
  const iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
  const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
  ctx.save();
  if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.restore();
}

function stat(ctx, x, y, value, label, color = IVORY, size = 84) {
  ctx.fillStyle = color; ctx.font = `500 ${size}px "Barlow Condensed"`; ctx.fillText(value, x, y);
  ctx.fillStyle = MUTED; ctx.font = '600 36px "Barlow"'; ctx.fillText(label, x, y + 50);
}

// d = { day, routine, date, durMin, exCount, sets, vol, prs, level, levelColor, power, levels }
export async function renderPlain(d, opts = {}) {
  await loadFonts();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  if (!opts.transparent) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    focusLines(ctx, 540, 560, 260, 2000, 84, 0.16);
    ctx.globalAlpha = 0.12; ctx.fillStyle = GOLD; ctx.font = '800 270px "Shippori Mincho"';
    ctx.textAlign = 'right'; ctx.fillText('昇', 1020, 470); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  ctx.fillStyle = MUTED; ctx.font = '600 40px "Barlow Condensed"'; spaced(ctx, d.date, 70, 130, 6);
  if (d.level) { ctx.fillStyle = d.levelColor || GOLD_L; spaced(ctx, d.level.toUpperCase(), 1010, 130, 6, 'right'); }
  ctx.fillStyle = IVORY; ctx.font = '300 210px "Barlow Condensed"'; spaced(ctx, `DIA ${d.day}`, 66, 370, 6);
  ctx.font = '600 54px "Barlow"'; ctx.fillText(d.routine, 70, 460);
  d.cols.forEach(([v, l, g], i) => stat(ctx, 70 + i * 250, 640, v, l, g ? GOLD : IVORY));
  if (opts.map !== false) {
    const b = await drawBody(ctx, d.levels, 160, 760, 760, 640, 60);
    ctx.fillStyle = MUTED; ctx.font = '600 34px "Barlow Condensed"';
    spaced(ctx, 'FRENTE', b.c1, b.bottom + 60, 6, 'center'); spaced(ctx, 'COSTAS', b.c2, b.bottom + 60, 6, 'center');
  }
  ctx.fillStyle = '#2A2A30'; ctx.fillRect(70, 1690, 940, 3);
  if (opts.power !== false && d.power) {
    ctx.fillStyle = MUTED; ctx.font = '600 36px "Barlow Condensed"'; spaced(ctx, 'NÍVEL DE PODER', 70, 1770, 6);
    ctx.fillStyle = GOLD; ctx.font = '300 110px "Barlow Condensed"'; ctx.fillText(String(d.power), 66, 1868);
  }
  ctx.fillStyle = IVORY; ctx.font = '500 52px "Barlow Condensed"';
  const ww = spaced(ctx, 'ASCENDE', 1010, 1840, 12, 'right');
  drawMark(ctx, 1010 - ww - 24 - 70, 1784, 70);
  return c;
}

// layout: 'completo' | 'canto' | 'mapa'. Sem nível nem nome da app (só o símbolo).
export async function renderPhoto(d, photo, layout = 'completo', { mirror = false, overlayOnly = false } = {}) {
  await loadFonts();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (photo) drawCover(ctx, photo, mirror);
  else if (!overlayOnly) { ctx.fillStyle = '#1B1B21'; ctx.fillRect(0, 0, W, H); }
  const shadow = on => { ctx.shadowColor = on ? 'rgba(0,0,0,0.55)' : 'transparent'; ctx.shadowBlur = on ? 24 : 0; };

  if (layout === 'completo') {
    ctx.fillStyle = 'rgba(9,9,11,0.66)'; roundRect(ctx, 52, 52, 330, 90, 22); ctx.fill();
    ctx.fillStyle = IVORY; ctx.font = '600 44px "Barlow Condensed"'; spaced(ctx, d.date, 217, 112, 7, 'center');
    const top = H - 840;
    ctx.fillStyle = 'rgba(9,9,11,0.8)'; ctx.fillRect(0, top, W, 840);
    ctx.fillStyle = IVORY; ctx.font = '300 172px "Barlow Condensed"'; spaced(ctx, `DIA ${d.day}`, 56, top + 190, 7);
    ctx.font = '600 50px "Barlow"'; ctx.fillText(d.routine, 60, top + 270);
    d.cols2.forEach(([v, l, g], i) => stat(ctx, 60 + (i % 2) * 260, top + 390 + Math.floor(i / 2) * 150, v, l, g ? GOLD : IVORY, 76));
    await drawBody(ctx, d.levels, 650, top + 60, 380, 320, 20);
    ctx.fillStyle = '#2A2A30'; ctx.fillRect(60, top + 720, W - 120, 3);
    if (d.power) {
      ctx.fillStyle = MUTED; ctx.font = '600 44px "Barlow Condensed"'; const w = spaced(ctx, 'PODER ', 60, top + 795, 7);
      ctx.fillStyle = GOLD; ctx.font = '600 56px "Barlow Condensed"'; ctx.fillText(String(d.power), 60 + w + 10, top + 797);
    }
    drawMark(ctx, W - 60 - 76, top + 742, 76);
  } else if (layout === 'canto') {
    shadow(true);
    const x = 75, base = H - 70;
    drawMark(ctx, x, base - 82, 82);
    ctx.fillStyle = '#E2E0E8'; ctx.font = '500 50px "Barlow"'; ctx.fillText(d.line, x, base - 120);
    ctx.fillStyle = IVORY; ctx.font = '600 54px "Barlow"'; ctx.fillText(d.routine, x, base - 190);
    ctx.font = '300 240px "Barlow Condensed"'; spaced(ctx, `DIA ${d.day}`, x - 6, base - 270, 7);
    ctx.fillStyle = GOLD_L; ctx.font = '600 46px "Barlow Condensed"'; spaced(ctx, d.date, x, base - 505, 10);
    shadow(false);
    boxMaps(ctx, d, W - 60 - 412, H - 60 - 334);
    await drawBody(ctx, d.levels, W - 60 - 412 + 38, H - 60 - 334 + 30, 336, 274, 8);
  } else {
    boxMaps(ctx, d, W - 60 - 412, H - 60 - 334);
    await drawBody(ctx, d.levels, W - 60 - 412 + 38, H - 60 - 334 + 30, 336, 274, 8);
    shadow(true);
    ctx.fillStyle = IVORY; ctx.font = '300 150px "Barlow Condensed"'; spaced(ctx, `DIA ${d.day}`, 70, H - 170, 6);
    shadow(false);
    drawMark(ctx, 75, H - 145, 76);
  }
  return c;
}
function boxMaps(ctx, d, x, y) { ctx.fillStyle = 'rgba(9,9,11,0.62)'; roundRect(ctx, x, y, 412, 334, 36); ctx.fill(); }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export const fmtT = v => v >= 1000 ? (Math.round(v / 100) / 10).toLocaleString('pt-PT') + ' t' : Math.round(v) + ' kg';

export function toBlob(canvas, transparent) {
  return new Promise(r => canvas.toBlob(r, transparent ? 'image/png' : 'image/jpeg', 0.92));
}

// Guardar: no iPhone abre o menu de partilha (“Guardar imagem” põe a foto nas Fotos).
export async function shareBlob(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  return 'fallback';
}
