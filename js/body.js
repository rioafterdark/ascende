// Mapa muscular: figura de frente e de costas, cada região pintada pela intensidade.
export const HEAT = ['#34343D', '#4F3F17', '#94742A', '#D9AE4A'];
const NEUTRAL = '#23232A';

const SHAPES = {
  front: {
    neutral: '<ellipse cx="60" cy="16" rx="10" ry="12"/><rect x="55" y="27" width="10" height="7" rx="2"/><circle cx="32" cy="114" r="4"/><circle cx="88" cy="114" r="4"/><path d="M48 93 L72 93 L67 106 L53 106 Z"/><ellipse cx="51" cy="194" rx="6" ry="3"/><ellipse cx="69" cy="194" rx="6" ry="3"/>',
    regions: {
      ombros: '<ellipse cx="40" cy="45" rx="9" ry="9"/><ellipse cx="80" cy="45" rx="9" ry="9"/>',
      peito: '<path d="M59 38 L48 40 L46 54 L51 60 L59 58 Z"/><path d="M61 38 L72 40 L74 54 L69 60 L61 58 Z"/>',
      biceps: '<rect x="30" y="56" width="10" height="24" rx="5"/><rect x="80" y="56" width="10" height="24" rx="5"/>',
      antebracos: '<rect x="28" y="83" width="9" height="26" rx="4.5"/><rect x="83" y="83" width="9" height="26" rx="4.5"/>',
      abdominais: '<rect x="52" y="62" width="7" height="8" rx="2"/><rect x="61" y="62" width="7" height="8" rx="2"/><rect x="52" y="72" width="7" height="8" rx="2"/><rect x="61" y="72" width="7" height="8" rx="2"/><rect x="52" y="82" width="7" height="8" rx="2"/><rect x="61" y="82" width="7" height="8" rx="2"/><path d="M45 58 L50 62 L50 90 L46 86 Z"/><path d="M75 58 L70 62 L70 90 L74 86 Z"/>',
      quadriceps: '<path d="M46 98 L57 108 L57 146 L48 146 L44 120 Z"/><path d="M74 98 L63 108 L63 146 L72 146 L76 120 Z"/>',
      gemeos: '<rect x="47" y="152" width="9" height="36" rx="4.5"/><rect x="64" y="152" width="9" height="36" rx="4.5"/>'
    }
  },
  back: {
    neutral: '<ellipse cx="60" cy="16" rx="10" ry="12"/><rect x="55" y="27" width="10" height="7" rx="2"/><circle cx="32" cy="114" r="4"/><circle cx="88" cy="114" r="4"/><ellipse cx="51" cy="194" rx="6" ry="3"/><ellipse cx="69" cy="194" rx="6" ry="3"/>',
    regions: {
      trapezio: '<path d="M60 28 L47 40 L60 54 L73 40 Z"/>',
      ombros: '<ellipse cx="40" cy="45" rx="9" ry="9"/><ellipse cx="80" cy="45" rx="9" ry="9"/>',
      costas: '<path d="M49 47 L58 56 L58 80 L51 86 L46 62 Z"/><path d="M71 47 L62 56 L62 80 L69 86 L74 62 Z"/>',
      triceps: '<rect x="30" y="56" width="10" height="24" rx="5"/><rect x="80" y="56" width="10" height="24" rx="5"/>',
      antebracos: '<rect x="28" y="83" width="9" height="26" rx="4.5"/><rect x="83" y="83" width="9" height="26" rx="4.5"/>',
      lombar: '<rect x="53" y="86" width="14" height="10" rx="3"/>',
      gluteos: '<ellipse cx="53" cy="106" rx="8" ry="9"/><ellipse cx="67" cy="106" rx="8" ry="9"/>',
      isquiotibiais: '<path d="M45 117 L57 117 L57 148 L48 148 Z"/><path d="M75 117 L63 117 L63 148 L72 148 Z"/>',
      gemeos: '<ellipse cx="52" cy="168" rx="6" ry="15"/><ellipse cx="68" cy="168" rx="6" ry="15"/>'
    }
  }
};

// Converte séries em nível 0–3. `steps` = limites [nível1, nível2, nível3].
export function levelsFromSets(sets, steps = [0.5, 3, 5]) {
  const lv = {};
  for (const [m, v] of Object.entries(sets || {})) {
    lv[m] = v >= steps[2] ? 3 : v >= steps[1] ? 2 : v >= steps[0] ? 1 : 0;
  }
  // Adutores aparecem na zona da coxa.
  if (lv.adutores) lv.quadriceps = Math.max(lv.quadriceps || 0, lv.adutores);
  return lv;
}
export const WEEK_STEPS = [0.5, 6, 12];
export const SESSION_STEPS = [0.5, 3, 5];

export function bodySVG(side, levels = {}, { w = 54, h = 90, label = '', inactive = HEAT[0] } = {}) {
  const sh = SHAPES[side];
  let g = '';
  for (const [m, d] of Object.entries(sh.regions)) {
    const l = levels[m] || 0;
    g += `<g fill="${l ? HEAT[l] : inactive}">${d}</g>`;
  }
  const aria = label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 120 200"${aria}><g fill="${NEUTRAL}">${sh.neutral}</g>${g}</svg>`;
}

export function bodyPair(levels, opts = {}) {
  return bodySVG('front', levels, { ...opts, label: 'Frente' }) + bodySVG('back', levels, { ...opts, label: 'Costas' });
}
