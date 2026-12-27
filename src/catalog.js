// Кольори, роз'єми, ціни. Після змін: npm run build і заново задеплоїти worker/.
export const WIRE = {
  white: '#f1f2ee', steel: '#7d838b', black: '#17191d', blue: '#0a3fe0', cyan: '#12c3e0', red: '#d81a10',
  orange: '#ff5a0a', yellow: '#ffc814', lime: '#86d416', violet: '#7a2ff0', pink: '#ff5fa8',
};
export const COLORS = ['white', 'black', 'blue', 'cyan', 'red', 'orange', 'yellow', 'lime', 'violet', 'pink'];
// kind — що з чим можна з'єднати
export const PLUGS = {
  xlrm: { n: 'XLR «тато»', r: 'XLR «папа»', kind: 'audio' }, xlrf: { n: 'XLR «мама»', r: 'XLR «мама»', kind: 'audio' },
  jack: { n: 'Jack 6,3', r: 'Jack 6,3', kind: 'audio' }, mini: { n: 'Jack 3,5', r: 'Jack 3,5', kind: 'audio' }, rca: { n: 'RCA', r: 'RCA', kind: 'audio' },
  usbc: { n: 'USB‑C', r: 'USB‑C', kind: 'usb' }, usba: { n: 'USB‑A', r: 'USB‑A', kind: 'usb' }, lightning: { n: 'Lightning', r: 'Lightning', kind: 'usb' },
  hdmi: { n: 'HDMI', r: 'HDMI', kind: 'video' },
};
export const pairs = a => Object.keys(PLUGS).filter(b => PLUGS[b].kind === PLUGS[a].kind && !(a === b && ['xlrm', 'xlrf', 'usba', 'lightning'].includes(a)));
export const okPair = (a, b) => Object.hasOwn(PLUGS, a) && Object.hasOwn(PLUGS, b) && pairs(a).includes(b);
export const LEN = { min: .3, max: 3, step: .1, free: 1, perMeter: 150 };
export const COLOR_STEP = 25;
// Поки false — на сайті замість цифр табличка «Ціна: узгодимо». Поставте true, коли заповните ціни нижче.
export const SHOW_PRICES = false;
// Ціни зі старого сайту. Пари без ціни теж підуть як «узгодимо».
const BASE = { 'usba+usbc': 350, 'lightning+usba': 420, 'mini+mini': 450 };
export function price({ a, b, len, colors }) {
  const p = SHOW_PRICES && BASE[[a, b].sort().join('+')];
  return p ? Math.round(p + Math.max(0, len - LEN.free) * LEN.perMeter + (new Set(colors).size - 1) * COLOR_STEP) : null;
}
export const WORKS = {
  'blue-white': { a: 'lightning', b: 'usba', colors: ['white', 'white', 'blue', 'blue'] },
  'red-blue': { a: 'lightning', b: 'usba', colors: ['red', 'red', 'blue', 'blue'] },
  'yellow-white': { a: 'usbc', b: 'usba', colors: ['white', 'white', 'yellow', 'yellow'] },
};
