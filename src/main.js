import { Stage, FRAMES } from './stage.js';
import { initShop } from './shop.js';
import { SHELL } from './catalog.js';
import { RU } from './i18n.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- мова ---------- */
const UK = {};
$$('[data-i]').forEach(e => UK[e.dataset.i] ??= e.innerHTML);
$$('[data-alt-ru]').forEach(e => e.dataset.altUk = e.alt);
let lang = 'uk';
function setLang(l) {
  lang = l; root.lang = l;
  const D = l === 'ru' ? RU : UK;
  $$('[data-i]').forEach(e => { e.innerHTML = D[e.dataset.i]; });
  $$('[data-alt-ru]').forEach(e => { e.alt = l === 'ru' ? e.dataset.altRu : e.dataset.altUk; });
  const b = $('#lang'); b.textContent = l === 'ru' ? 'UA' : 'RU'; b.lang = l === 'ru' ? 'uk' : 'ru';
  b.setAttribute('aria-label', l === 'ru' ? 'Перейти на українську' : 'Перейти на русский');
  try { localStorage.setItem('cc-lang', l); } catch {}
  shop?.relang(l);
}

/* ---------- сцена ---------- */
let stage;
try { stage = new Stage($('#stage'), { still }); } catch (e) { root.classList.add('no-gl'); }

const shop = initShop(cfg => {
  if (!stage) return;
  stage.user.col = cfg.hex; stage.user.a = cfg.a; stage.user.b = cfg.b; stage.user.shell = SHELL[cfg.shell]; stage.user.len = cfg.len; stage.user.dir = cfg.dirs;
});
$('#lang').onclick = () => setLang(lang === 'uk' ? 'ru' : 'uk');
try { if (localStorage.getItem('cc-lang') === 'ru') setLang('ru'); } catch {}

if (stage) {
  const films = $$('.film').map(el => ({ el, beats: [...el.querySelectorAll('.beat')].map(b => ({ b, r: b.dataset.r.split(',').map(Number) })) }));
  const meters = $('#meters'), theme = $('meta[name=theme-color]');
  const covers = [$('#works'), $('footer')];
  const top = $('#top'), works = $('#works'), shots = $$('.shots figure');
  // фото можна тягнути мишкою чи пальцем: рух убік перетворюється на прокрутку
  const box = $('.shots'), room = () => (works.offsetHeight - innerHeight) / 2, topY = () => works.getBoundingClientRect().top + scrollY;
  const show = i => scrollTo({ top: topY() + room() * Math.max(0, Math.min(2, i)), behavior: still ? 'instant' : 'smooth' });
  let grab = null;
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button')) return; grab = { x: e.clientX, y: scrollY, from: Math.round((scrollY - topY()) / room()), go: 0 }; });
  addEventListener('pointermove', e => { if (!grab) return; const d = e.clientX - grab.x; if (!grab.go && Math.abs(d) < 6) return; if (!grab.go) { grab.go = 1; box.setPointerCapture(e.pointerId); box.classList.add('drag'); } scrollTo({ top: Math.max(topY(), Math.min(topY() + 2 * room(), grab.y - d / Math.min(shots[0].offsetWidth * .86, box.clientWidth * .5) * room())), behavior: 'instant' }); });
  addEventListener('pointerup', e => {
    if (!grab) return; const g = grab, d = e.clientX - g.x; grab = null; box.classList.remove('drag');
    if (g.go) show(Math.abs(d) > 50 ? g.from - Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / shots[0].offsetWidth)) : g.from);
    else { const f = e.target.closest?.('.shots figure'); if (f && !f.classList.contains('on')) show(shots.indexOf(f)); }
  });
  addEventListener('pointercancel', () => { grab = null; box.classList.remove('drag'); });
  $$('#works [data-go]').forEach(b => { b.onclick = () => show(Math.round((scrollY - topY()) / room()) + +b.dataset.go); });
  let last = performance.now(), hud = '';

  const measure = () => stage.measure();
  addEventListener('resize', () => stage.resize());
  new ResizeObserver(measure).observe(document.body);
  Promise.all(['400', '500'].map(w => document.fonts.load(w + ' 40px Geo', 'AЇ1'))).catch(() => {}).then(() => stage.gear());
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') stage.ptr = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });

  const setHud = (ink, bg) => { const k = ink + bg; if (k !== hud) { hud = k; root.style.setProperty('--hud', ink); root.style.setProperty('--hudbg', bg); theme.content = bg; } };

  function tick(now) {
    requestAnimationFrame(tick);
    step(now);
  }
  function step(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const vh = innerHeight;
    // коли полотно повністю закрите — не малюємо, бережемо батарею
    const cover = covers.map(c => c.getBoundingClientRect()).find(r => r.top <= 40 && r.bottom > 40);
    const hidden = covers.map(c => c.getBoundingClientRect()).some(r => r.top <= 0 && r.bottom >= vh);
    if (!hidden) {
      const S = stage.frame(scrollY, dt, now / 1000);
      const css = '#' + S.bg.getHexString();
      root.style.setProperty('--bg', css); root.style.setProperty('--pool', S.pool.toFixed(3));
      if (!cover) setHud('#ffffff', css);
    }
    if (cover) { const c = covers.findIndex(e => e.getBoundingClientRect().top <= 40 && e.getBoundingClientRect().bottom > 40); setHud('#ffffff', '#0c0d0f'); }
    // фото їдуть по дузі, кожне трохи наближається, коли стає головним
    const wr = works.getBoundingClientRect();
    if (wr.top < vh && wr.bottom > 0) {
      const w = works.querySelector('.shots').clientWidth, size = shots[0].offsetWidth, p = Math.min(1, Math.max(0, -wr.top / Math.max(1, wr.height - vh))) * 2;
      shots.forEach((f, i) => {
        const d = i - p, near = d - Math.sign(d) * Math.max(0, Math.min(.18, Math.abs(d))), k = Math.min(1.5, Math.abs(near)), sway = still ? 0 : Math.sin(now / 1700 + i * 2);
        f.style.transform = `translateX(${near * Math.min(size * .86, w * .5)}px) translateZ(${-k * 260}px) rotateY(${-near * 34 + sway * 1.2}deg)`;
        f.style.zIndex = 10 - Math.round(k * 4); f.style.opacity = 1 - Math.max(0, k - .55) * .75; f.classList.toggle('on', k < .3);
        f.querySelector('img').style.transform = `scale(${1 + k * .14}) translateX(${near * 5}%)`;
      });
    }
    top.classList.toggle('solid', !!cover);
    for (const f of films) {
      const r = f.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = -r.top / Math.max(1, r.height - vh);
      f.beats.forEach(({ b, r }) => b.classList.toggle('on', p >= r[0] && p < r[1]));
      if (f.el.id === 'length') {
        const m = .1 + 2.9 * Math.pow(Math.min(1, Math.max(0, p / .56)), 1.35);
        meters.textContent = m.toFixed(1).replace('.', ',') + ' м'; meters.style.opacity = Math.max(0, Math.min(1, (.66 - p) * 14));
      }
    }
  }
  if (!window.__manual) requestAnimationFrame(tick);
  if (window.__manual) window.__stage = stage;
  window.__step = (t) => { last = t - 5000; stage.first = true; step(t); };
}
