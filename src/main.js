import { Stage, PLUG_AT } from './stage.js';
import { initShop } from './shop.js';
import { SHELL } from './catalog.js';
import { RU } from './i18n.js';
import { LOGO } from './logo-colors.js';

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
  const b = $('#lang'); b.innerHTML = l === 'ru' ? '<i class="ua">U</i><i class="ua">A</i>' : 'RU'; b.lang = l === 'ru' ? 'uk' : 'ru';
  b.setAttribute('aria-label', l === 'ru' ? 'Перейти на українську' : 'Перейти на русский');
  try { localStorage.setItem('cc-lang', l); } catch {}
  shop?.relang(l);
}

/* ---------- логотип: щоразу нові три кольори, решта літер біла ---------- */
function paintLogo() {
  let was = -1, i; try { was = +(localStorage.getItem('cc-logo') ?? -1); } catch {}
  do i = Math.floor(Math.random() * LOGO.length); while (i === was);
  try { localStorage.setItem('cc-logo', i); } catch {}
  const c = LOGO[i].split(' ');
  // кольорова через білу, як жили в плетінні: шість літер у трьох кольорах, п'ять білих; сусідні кольори й дві C завжди різні
  let o; do o = [0, 0, 1, 1, 2, 2].map(k => [Math.random(), k]).sort((p, q) => p[0] - q[0]).map(x => x[1]); while (o[0] === o[3] || o.some((k, n) => k === o[n + 1]));
  const word = [...'CustomCable'].map((l, n) => n % 2 ? l : `<i style="color:#${c[o[n / 2]]}">${l}</i>`).join('');
  $$('.logo').forEach(l => { l.innerHTML = word; });
}
paintLogo(); $('header .logo').addEventListener('click', paintLogo);

/* ---------- сцена ---------- */
let stage;
try { stage = new Stage($('#stage'), { still }); } catch (e) { root.classList.add('no-gl'); }

// фото відкриваються, коли до них догортали
const seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .3 });
$$('.shots figure, #works h2').forEach(f => seen.observe(f));

const shop = initShop(cfg => {
  if (!stage) return;
  stage.user.col = cfg.hex; stage.user.a = cfg.a; stage.user.b = cfg.b; stage.user.shell = SHELL[cfg.shell]; stage.user.len = cfg.len; stage.user.dir = cfg.dirs;
});
$('#lang').onclick = () => setLang(lang === 'uk' ? 'ru' : 'uk');
try { if (localStorage.getItem('cc-lang') === 'ru') setLang('ru'); } catch {}

if (stage) {
  $$('#plugs .back .beat').forEach((b, i) => { b.dataset.r = `${i ? PLUG_AT[i] : -1},${PLUG_AT[i + 1] ?? 2}`; });
  const films = $$('.film').map(el => ({ el, beats: [...el.querySelectorAll('.beat')].map(b => ({ b, r: b.dataset.r.split(',').map(Number) })) }));
  const theme = $('meta[name=theme-color]');
  const covers = [$('footer')];
  const top = $('#top'), works = $('#works'), worksH = $('#works h2');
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
    top.classList.toggle('solid', !!cover); 
    // коли під шапкою проїжджає текст чи фото, підкладаємо тінь, щоб логотип читався
    const w = works.getBoundingClientRect(); top.classList.toggle('past', !cover && (stage.over > 6 || worksH.getBoundingClientRect().top < 70 && w.bottom > 30));
    for (const f of films) {
      const r = f.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = -r.top / Math.max(1, r.height - vh);
      f.beats.forEach(({ b, r }) => b.classList.toggle('on', p >= r[0] && p < r[1]));
    }
  }
  if (!window.__manual) requestAnimationFrame(tick);
  if (window.__manual) window.__stage = stage;
  window.__step = (t) => { last = t - 5000; stage.first = true; step(t); };
}
