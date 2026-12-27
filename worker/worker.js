// Обробник замовлень CustomCable (Cloudflare Worker, безкоштовного тарифу досить).
// Секрети: TG_TOKEN, TG_CHAT, NP_KEY (підказки Нової пошти), MONO_TOKEN (оплата на сайті, потрібен ФОП).
import { WIRE, PLUGS, okPair, LEN, price } from '../src/catalog.js';

const NAMES = { white: 'білий', blue: 'синій', red: 'червоний', yellow: 'жовтий', black: 'чорний', cyan: 'бірюзовий', pink: 'рожевий', lime: 'салатовий', violet: 'фіолетовий', orange: 'помаранчевий' };
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);

export function check(o) {
  if (!Array.isArray(o?.items) || !o.items.length || o.items.length > 30) return null;
  const items = [];
  for (const i of o.items) {
    const len = Math.round(i.len * 10) / 10, qty = Math.trunc(i.qty);
    if (!okPair(i.a, i.b) || !(len >= LEN.min && len <= LEN.max) || !(qty >= 1 && qty <= 99)) return null;
    if (!Array.isArray(i.colors) || i.colors.length !== 4 || !i.colors.every(c => Object.hasOwn(WIRE, c)) || !Object.hasOwn(WIRE, i.shell)) return null;
    const it = { a: i.a, b: i.b, len, qty, colors: i.colors, shell: i.shell };
    const p = price(it);
    items.push({ ...it, sum: p === null ? null : p * qty }); // ціну рахуємо тут, браузеру не віримо
  }
  const r = { items, name: str(o.name, 80), phone: str(o.phone, 20), city: str(o.city, 80), branch: str(o.branch, 160), note: str(o.note, 500), pay: o.pay === 'online' ? 'online' : 'cod' };
  if (r.name.length < 3 || !/^\+380\d{9}$/.test(r.phone) || !r.city || !r.branch) return null;
  r.total = items.reduce((s, i) => s + (i.sum ?? 0), 0);
  r.ask = items.some(i => i.sum === null); // є позиції без ціни: онлайн-оплату не вмикаємо
  if (r.ask) r.pay = 'cod';
  return r;
}
export const message = (id, o) => [`Замовлення № ${id}`, '',
  ...o.items.map(i => `${i.qty} × ${PLUGS[i.a].n} – ${PLUGS[i.b].n}, ${i.len.toFixed(1).replace('.', ',')} м\n   жили: ${i.colors.map(c => NAMES[c]).join(' / ')}, роз'єм: ${NAMES[i.shell]} (${i.sum === null ? 'назвати ціну' : i.sum + ' ₴'})`),
  '', o.total ? `Разом: ${o.total} ₴${o.ask ? ' + позиції без ціни' : ''}` : 'Ціна: назвати клієнту', `Оплата: ${o.pay === 'online' ? 'карткою на сайті, чекаємо підтвердження' : 'при отриманні'}`, '',
  o.name, o.phone, `${o.city}, ${o.branch}`, ...(o.note ? [`Коментар: ${o.note}`] : [])].join('\n');

const tg = (env, text) => fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: env.TG_CHAT, text }) }).then(r => { if (!r.ok) throw new Error('telegram ' + r.status); });
const np = async (env, calledMethod, methodProperties) => (await (await fetch('https://api.novaposhta.ua/v2.0/json/', { method: 'POST', body: JSON.stringify({ apiKey: env.NP_KEY, modelName: 'Address', calledMethod, methodProperties }) })).json()).data || [];

export default {
  async fetch(req, env) {
    const site = env.SITE || 'https://customcable.com.ua', url = new URL(req.url);
    const from = req.headers.get('origin') || '';
    const head = { 'access-control-allow-origin': from === site || from === site.replace('://', '://www.') ? from : site, 'access-control-allow-headers': 'content-type', vary: 'origin' };
    const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...head, 'content-type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: head });
    try {
      if (url.pathname === '/config') return json({ online: !!env.MONO_TOKEN });
      if (url.pathname === '/np/cities') { const q = str(url.searchParams.get('q'), 40); return json(q.length < 2 || !env.NP_KEY ? [] : (await np(env, 'getCities', { FindByString: q, Limit: '12' })).map(c => c.Description)); }
      if (url.pathname === '/np/branches') { const c = str(url.searchParams.get('city'), 80); return json(!c || !env.NP_KEY ? [] : (await np(env, 'getWarehouses', { CityName: c, FindByString: str(url.searchParams.get('q'), 40), Limit: '20' })).map(w => w.Description)); }
      if (url.pathname === '/order' && req.method === 'POST') {
        const o = check(await req.json());
        if (!o) return json({ ok: false }, 400);
        if (o.pay === 'online' && !env.MONO_TOKEN) o.pay = 'cod';
        const id = new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(crypto.getRandomValues(new Uint16Array(1))[0] % 9000 + 1000);
        let payUrl;
        if (o.pay === 'online') {
          const r = await fetch('https://api.monobank.ua/api/merchant/invoice/create', { method: 'POST', headers: { 'X-Token': env.MONO_TOKEN, 'content-type': 'application/json' },
            body: JSON.stringify({ amount: o.total * 100, ccy: 980, merchantPaymInfo: { reference: id, destination: `Замовлення № ${id}, CustomCable` }, redirectUrl: site }) });
          if (!r.ok) throw new Error('mono ' + r.status);
          payUrl = (await r.json()).pageUrl;
        }
        await tg(env, message(id, o));
        return json({ ok: true, id, payUrl });
      }
      return json({ ok: false }, 404);
    } catch (e) { console.error(e); return json({ ok: false }, 502); }
  },
};
