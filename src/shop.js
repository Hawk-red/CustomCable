// Конструктор, кошик і замовлення.
import { WIRE, SHELL, COLORS, PLUGS, pairs, okPair, LEN, WORKS, price, USD } from './catalog.js';
import { STR } from './i18n.js';

const $ = s => document.querySelector(s);
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const uah = n => n.toLocaleString('uk-UA').replace(/\s/g, '\u00a0') + '\u00a0₴';
const api = $('meta[name=order-api]').content.trim().replace(/\/$/, '');
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// Конвеєр коннекторів: стрічка їде по колу вліво-вправо, вибір — той, що зупинився посередині
function reel(box, onPick) {
  const W = 116;
  let ids = [], n = 0, cur = '', key = '', drag = null, quiet = 0, tm;
  const at = () => Math.max(0, Math.min(box.children.length - 1, Math.round(box.scrollLeft / W)));
  const go = (i, smooth) => box.scrollTo({ left: Math.max(0, Math.min(box.children.length - 1, i)) * W, behavior: smooth ? 'smooth' : 'instant' });
  const hush = () => { quiet = performance.now() + 150; };
  const mark = () => [...box.children].forEach((o, i) => {
    const k = Math.min(1.6, Math.abs(i - box.scrollLeft / W));
    o.style.transform = `scale(${1 - k * .24})`; o.style.opacity = 1 - k * .42; o.setAttribute('aria-selected', i === at());
  });
  const settle = () => {
    if (drag) return;
    const i = at(), v = ids[i % n];
    if (box.children.length > n && (i < n || i >= 2 * n)) { hush(); go(n + i % n, false); mark(); }
    if (v && v !== cur) { let d = i % n - ids.indexOf(cur); if (Math.abs(d) > n / 2) d = -d; cur = v; onPick(v, Math.sign(d) || 1); }
  };
  box.addEventListener('scroll', () => { mark(); if (performance.now() < quiet) return; clearTimeout(tm); tm = setTimeout(settle, 130); }, { passive: true });
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { drag = { x: e.clientX, left: box.scrollLeft, moved: false }; box.setPointerCapture(e.pointerId); } });
  box.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 4 && !drag.moved) { drag.moved = true; box.classList.add('drag'); } if (drag.moved) box.scrollLeft = drag.left - d; });
  const up = e => {
    if (!drag) return; const m = drag.moved; drag = null;
    if (m) { go(at(), true); setTimeout(() => { box.classList.remove('drag'); settle(); }, 380); return; }
    go(at() + Math.round((e.clientX - box.getBoundingClientRect().left - box.clientWidth / 2) / W), true);
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', () => { drag = null; box.classList.remove('drag'); settle(); });
  box.addEventListener('keydown', e => {
    const base = box.children.length > n ? n : 0, i = { ArrowRight: at() + 1, ArrowLeft: at() - 1, Home: base, End: base + n - 1 }[e.key];
    if (i !== undefined) { e.preventDefault(); go(i, false); }
  });
  box.parentElement.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => go(at() + +b.dataset.go, true); });
  return (list, v, name) => {
    const k = list.map(name).join();
    if (k !== key) {
      key = k; ids = list; n = list.length; hush(); cur = '';
      const loop = n > 2 ? [...list, ...list, ...list] : list;
      box.replaceChildren(...loop.map(i => el('div', { role: 'option' }, el('img', { src: `assets/img/plugs/${i}.webp`, alt: '', draggable: false, width: 116, height: 62 }), el('span', { textContent: name(i) }))));
    }
    if (v !== cur) { cur = v; hush(); go((box.children.length > n ? n : 0) + ids.indexOf(v), false); }
    mark();
  };
}

export function initShop(onChange) {
  let T = STR.uk, L = 'uk', active = 0;
  const okItem = i => i && okPair(i.a, i.b) && i.len >= LEN.min && i.len <= LEN.max && Array.isArray(i.colors) && i.colors.length === 4 && i.colors.every(c => WIRE[c]) && i.qty > 0;
  const cfg = { a: 'xlrm', b: 'xlrf', shell: 'black', len: 1, colors: ['white', 'white', 'blue', 'blue'] };
  let bag = (store.get('cc-bag2') || []).filter?.(okItem).map(i => ({ ...i, shell: WIRE[i.shell] ? i.shell : 'black' })) || [];

  const meters = n => n.toFixed(1).replace('.', ',') + '\u00a0' + T.m;
  const pn = p => PLUGS[p][L === 'ru' ? 'r' : 'n'], plugName = i => `${pn(i.a)} – ${pn(i.b)}`;
  const cost = (p, q = 1) => p === null ? T.ask : uah(p * q);
  const names = c => [...new Set(c)].map(x => T.c[x].toLowerCase()).join(', ');

  /* --- конструктор --- */
  const strands = $('#strands'), palette = $('#palette');
  for (let i = 0; i < 4; i++) strands.append(el('button', { type: 'button', onclick: () => { active = i; draw(); } }));
  COLORS.forEach(c => palette.append(el('button', { type: 'button', onclick: () => { cfg.colors[active] = c; active = (active + 1) % 4; draw(); } })));
  const shells = $('#shells');
  COLORS.forEach(c => shells.append(el('button', { type: 'button', onclick: () => { cfg.shell = c; draw(); } })));
  $('#dice').onclick = () => {
    const pick = [...COLORS].sort(() => Math.random() - .5), n = 2 + Math.floor(Math.random() * 3);
    cfg.colors = [pick[0], pick[n > 2 ? 2 : 0], pick[1], pick[n > 3 ? 3 : 1]]; cfg.shell = Math.random() < .5 ? pick[1] : pick[4]; draw();
  };
  let dirs = [1, 1];
  const ends = [reel($('#endA'), (v, d) => { dirs = [d, d]; cfg.a = v; if (!okPair(cfg.a, cfg.b)) cfg.b = v === 'xlrm' ? 'xlrf' : v === 'xlrf' ? 'xlrm' : pairs(v)[0]; draw(); }), reel($('#endB'), (v, d) => { dirs[1] = d; cfg.b = v; draw(); })];
  $('#len').oninput = e => { cfg.len = +(+e.target.value).toFixed(1); draw(); };
  const cart = $('#cart'), show = () => { if (!cart.open) cart.showModal(); };
  document.querySelectorAll('[data-cart]').forEach(b => { b.onclick = show; });
  $('#cartX').onclick = () => cart.close();
  cart.onclick = e => { if (e.target === cart) cart.close(); };
  document.querySelectorAll('[data-work]').forEach(b => b.onclick = () => {
    const w = WORKS[b.dataset.work]; cfg.a = w.a; cfg.b = w.b; cfg.shell = w.shell; cfg.colors = [...w.colors]; draw();
    $('#build').scrollIntoView();
  });
  $('#maker').onsubmit = e => {
    e.preventDefault();
    const same = bag.find(i => i.a === cfg.a && i.b === cfg.b && i.shell === cfg.shell && i.len === cfg.len && i.colors.join() === cfg.colors.join());
    if (same) same.qty = Math.min(99, same.qty + 1); else bag.push({ ...cfg, colors: [...cfg.colors], qty: 1 });
    save();
    const b = $('.bag'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    back(); show();
  };

  function draw() {
    ends[0](Object.keys(PLUGS), cfg.a, pn); ends[1](pairs(cfg.a), cfg.b, pn);
    [...strands.children].forEach((b, i) => {
      const c = cfg.colors[i];
      b.style.setProperty('--c', WIRE[c]); b.setAttribute('aria-pressed', i === active);
      b.setAttribute('aria-label', `${T.strand} ${i + 1}: ${T.c[c]}`);
    });
    [...palette.children].forEach((b, i) => {
      const c = COLORS[i]; b.style.setProperty('--c', WIRE[c]); b.setAttribute('aria-pressed', cfg.colors[active] === c);
      b.setAttribute('aria-label', T.c[c]); b.title = T.c[c];
    });
    [...shells.children].forEach((b, i) => {
      const c = COLORS[i]; b.style.setProperty('--c', SHELL[c]); b.setAttribute('aria-pressed', cfg.shell === c);
      b.setAttribute('aria-label', `${T.shell}: ${T.c[c]}`); b.title = T.c[c];
    });
    $('#len').value = cfg.len; $('#lenV').textContent = meters(cfg.len);
    $('#cost').textContent = cost(price(cfg)); $('#usd').textContent = `≈ ${Math.round(price(cfg) / USD)} $`;
    onChange({ ...cfg, dirs, hex: cfg.colors.map(c => WIRE[c]) });
  }

  /* --- кошик --- */
  const form = $('#checkout'), done = $('#done');
  const total = () => bag.reduce((s, i) => s + (price(i) ?? 0) * i.qty, 0);
  const sumText = () => { const t = total(), open = bag.some(i => price(i) === null); return open ? (t ? `${uah(t)} ${T.plus}` : T.ask) : `${uah(t)} (≈ ${Math.round(t / USD)} $)`; };
  function icon(c) {
    const X = [0, 1, 2, 3, 4].map(i => i * 14 + 2);
    const a = X.map((x, i) => `<path d="M${x} 12L${x + 14} 32" stroke="${WIRE[c[i % 2]]}"/>`), b = X.map((x, i) => `<path d="M${x} 32L${x + 14} 12" stroke="${WIRE[c[2 + i % 2]]}"/>`);
    const s = el('span'); s.innerHTML = `<svg viewBox="0 0 72 44" fill="none" stroke-width="7" stroke-linecap="round" aria-hidden="true">${X.map((_, i) => i % 2 ? a[i] + b[i] : b[i] + a[i]).join('')}</svg>`;
    return s.firstChild;
  }
  function save() { store.set('cc-bag2', bag); drawBag(); }
  function drawBag() {
    $('#items').replaceChildren(...bag.map((i, n) => {
      const q = d => () => { i.qty = Math.min(99, i.qty + d); if (i.qty < 1) bag.splice(n, 1); save(); };
      return el('li', {}, icon(i.colors),
        el('div', {}, el('b', { textContent: `${plugName(i)}, ${meters(i.len)}` }), el('small', { textContent: `${names(i.colors)}; ${T.shell.toLowerCase()} ${T.c[i.shell].toLowerCase()}` })),
        el('b', { textContent: price(i) === null ? '' : cost(price(i), i.qty) }),
        el('div', { className: 'r' },
          el('div', { className: 'qty' }, el('button', { type: 'button', textContent: '−', ariaLabel: T.less, onclick: q(-1) }), el('output', { textContent: i.qty }), el('button', { type: 'button', textContent: '+', ariaLabel: T.more, onclick: q(1) })),
          el('button', { type: 'button', className: 'link', textContent: T.remove, onclick: () => { bag.splice(n, 1); save(); } })));
    }));
    $('#empty').hidden = bag.length > 0; $('.total').hidden = !bag.length; form.hidden = !bag.length || !done.hidden;
    $('#total').textContent = sumText(); $('#totalL').textContent = total() ? T.sumL : T.priceL;
    $('#bagN').textContent = bag.reduce((s, i) => s + i.qty, 0);
  }

  /* --- замовлення --- */
  const err = $('#err');
  const F = n => form.elements[n];
  const phone = () => { const d = F('phone').value.replace(/\D/g, '').replace(/^38(?=0)/, ''); return /^0\d{9}$/.test(d) ? '+38' + d : ''; };
  function back() { done.hidden = true; form.hidden = !bag.length; }
  function fail(name, msg) { err.textContent = msg; if (name) { F(name).setAttribute('aria-invalid', 'true'); F(name).focus(); } }
  form.oninput = e => { e.target.removeAttribute?.('aria-invalid'); err.textContent = ''; };

  function text(o) {
    return [T.head, '', ...o.items.map(i => `${i.qty} × ${plugName(i)}, ${meters(i.len)}, ${T.strand.toLowerCase()} 1–4: ${i.colors.map(c => T.c[c].toLowerCase()).join(' / ')}, ${T.shell.toLowerCase()}: ${T.c[i.shell].toLowerCase()}${price(i) === null ? '' : ' — ' + cost(price(i), i.qty)}`),
      `${total() ? T.total : T.priceL}: ${sumText()}`, '', o.name, o.phone, `${T.city}: ${o.city}`, `${T.branch}: ${o.branch}`, `${T.pay}: ${T[o.pay]}`, ...(o.note ? [`${T.note}: ${o.note}`] : [])].join('\n');
  }
  function manual(o, failed) {
    const t = text(o), copy = el('button', { type: 'button', className: 'link', textContent: T.copy });
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(t); copy.textContent = T.copied; } catch { getSelection().selectAllChildren(pre); }
    };
    const pre = el('pre', { textContent: t });
    done.replaceChildren(el('h3', { textContent: T.manH }), el('p', { textContent: (failed ? T.failP : '') + T.manP }), pre,
      el('p', { className: 'act' }, el('a', { className: 'btn', textContent: T.mail, href: `mailto:customcableua@gmail.com?subject=${encodeURIComponent(T.head)}&body=${encodeURIComponent(t)}` }), copy,
        el('button', { type: 'button', className: 'link', style: 'color:#fff', textContent: T.again, onclick: back })));
    form.hidden = true; done.hidden = false; done.focus();
  }
  form.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    if (!bag.length) return fail(null, T.eBag);
    if (F('name').value.trim().length < 3) return fail('name', T.eName);
    if (!phone()) return fail('phone', T.ePhone);
    if (!F('city').value.trim()) return fail('city', T.eCity);
    if (!F('branch').value.trim()) return fail('branch', T.eBranch);
    const o = { items: bag, name: F('name').value.trim(), phone: phone(), city: F('city').value.trim(), branch: F('branch').value.trim(), pay: F('pay').value, note: F('note').value.trim() };
    if (!api) return manual(o);
    const b = form.querySelector('[type=submit]'), was = b.textContent; b.disabled = true; b.textContent = T.sending;
    try {
      const r = await fetch(api + '/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
      const j = await r.json(); if (!r.ok || !j.ok) throw 0;
      if (j.payUrl) { location.href = j.payUrl; return; }
      done.replaceChildren(el('h3', { textContent: `${T.okH} № ${j.id}` }), el('p', { textContent: T.okP.replace('{phone}', o.phone) + (bag.some(i => price(i) === null) ? ' ' + T.askH : '') }));
      form.hidden = true; done.hidden = false; done.focus(); form.reset(); bag = []; save(); $('#empty').hidden = true;
    } catch { manual(o, true); }
    b.disabled = false; b.textContent = was;
  };

  // Підказки міст і відділень — через обробник, ключ Нової пошти в браузер не потрапляє
  if (api) {
    fetch(api + '/config').then(r => r.json()).then(c => { $('#pay').hidden = !c.online; $('#payNote').hidden = c.online; }).catch(() => {});
    let tm; const hint = (inp, list, url) => { F(inp).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(async () => {
      try { const r = await (await fetch(url())).json(); $(list).replaceChildren(...r.map(v => el('option', { value: v }))); } catch {} }, 250); }); };
    hint('city', '#cities', () => `${api}/np/cities?q=${encodeURIComponent(F('city').value)}`);
    hint('branch', '#branches', () => `${api}/np/branches?city=${encodeURIComponent(F('city').value)}&q=${encodeURIComponent(F('branch').value)}`);
  }

  draw(); drawBag();
  return { relang(l) { T = STR[l]; L = l; draw(); drawBag(); if (!done.hidden) back(); } };
}
