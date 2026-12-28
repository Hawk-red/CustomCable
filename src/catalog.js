// Кольори, роз'єми, ціни. Після змін: npm run build і заново задеплоїти worker/.
export const WIRE = {
  white: '#f1f2ee', steel: '#7d838b', black: '#17191d', blue: '#0a3fe0', cyan: '#12c3e0', red: '#d81a10',
  orange: '#ff5a0a', yellow: '#ffc814', lime: '#86d416', violet: '#7a2ff0', pink: '#ff5fa8',
};
// ті самі кольори на металі роз'ємів
export const SHELL = { ...WIRE, black: '#2a2c31', white: '#eceef0' };
export const COLORS = ['white', 'black', 'blue', 'cyan', 'red', 'orange', 'yellow', 'lime', 'violet', 'pink'];
// kind — що з чим можна з'єднати
export const PLUGS = {
  usbc: { n: 'USB‑C', r: 'USB‑C', kind: 'usb' }, lightning: { n: 'Lightning', r: 'Lightning', kind: 'usb' }, usba: { n: 'USB‑A', r: 'USB‑A', kind: 'usb' },
  hdmi: { n: 'HDMI', r: 'HDMI', kind: 'video' },
  mini: { n: 'Jack 3,5', r: 'Jack 3,5', kind: 'audio' }, jack: { n: 'Jack 6,3', r: 'Jack 6,3', kind: 'audio' }, rca: { n: 'RCA', r: 'RCA', kind: 'audio' },
  xlrm: { n: 'XLR «тато»', r: 'XLR «папа»', kind: 'audio' }, xlrf: { n: 'XLR «мама»', r: 'XLR «мама»', kind: 'audio' },
};
// що ставимо на другий кінець, коли вибраний роз'єм не поєднується з тим, що там стояв
export const MATE = { usbc: 'lightning', lightning: 'usbc', usba: 'usbc', hdmi: 'hdmi', mini: 'mini', jack: 'jack', rca: 'rca', xlrm: 'xlrf', xlrf: 'xlrm' };
export const pairs = a => Object.keys(PLUGS).filter(b => PLUGS[b].kind === PLUGS[a].kind && !(a === b && ['xlrm', 'xlrf', 'usba', 'lightning'].includes(a)));
export const okPair = (a, b) => Object.hasOwn(PLUGS, a) && Object.hasOwn(PLUGS, b) && pairs(a).includes(b);
export const LEN = { min: .1, max: 3, step: .1 };
// Ціна залежить тільки від довжини: від 400 ₴ за найкоротший до 800 ₴ за три метри
export const PRICE = { from: 400, to: 800 };
export const USD = 44.82; // курс НБУ на 28.12.2026, лише для довідкової ціни в доларах
export const price = ({ len }) => Math.round((PRICE.from + (PRICE.to - PRICE.from) * (len - LEN.min) / (LEN.max - LEN.min)) / 10) * 10;
export const WORKS = {
  'blue-white': { a: 'lightning', b: 'usba', shell: 'white', colors: ['white', 'white', 'blue', 'blue'] },
  'red-blue': { a: 'lightning', b: 'usba', shell: 'white', colors: ['red', 'red', 'blue', 'blue'] },
  'yellow-white': { a: 'usbc', b: 'usba', shell: 'white', colors: ['white', 'white', 'yellow', 'yellow'] },
};
