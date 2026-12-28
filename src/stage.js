// Режисура: кожен кадр — стан кабелю, камери, світла і фону. Між кадрами веде прокрутка.
import * as THREE from 'three';
import { Cable } from './cable.js';
import { BUILD, clip, cut, inlay, paint, reprint, tint } from './plugs.js';
import { car, draw, PROPS, POST } from './props.js';
import { models } from './models.js';
import { mixer, keyboard } from './gear.js';
import { WIRE, SHELL } from './catalog.js';

const W = WIRE;
const line = (f) => Array.from({ length: 12 }, (_, i) => f(i / 11));

// Порт машини стоїть у точці PORT_AT, його нормаль — PORT_N. Кабель лежить на підлозі, підіймається, стає навпроти порту і рівно входить
const PORT_AT = [-1.5, .8, -3], PORT_N = [-.165, .264, .95], off = (k, p = PORT_AT) => p.map((v, c) => v + PORT_N[c] * k);
const TAIL = [[-12, -9.25, -4], [-18, -9.1, -6.5], [-21.6, -7.2, -7.4], [-24.6, -6.6, -7.4]];
const HOLD = [[-28.2, -3.2, -.8], [-28.1, -3, 1.6], [-28, -3.7, 3.8], [-27.8, -5.7, 5], [-27.2, -8, 4.6], [-25.6, -9.1, 3], [-23, -9.25, .8], [-20.6, -9.1, -2], [-19.8, -8.4, -5], [-20.8, -7.3, -7], [-22.4, -6.7, -7.5], [-24.6, -6.6, -7.4]];
const AWAY = HOLD.map((p, i) => i < 2 ? [p[0] + .3, p[1] + .8, p[2] + 6.4] : i === 2 ? [-27.6, -3, 10] : i === 3 ? [-27.2, -5.4, 11] : i === 4 ? [-26.2, -8, 9.6] : i === 5 ? [-24.6, -9.2, 6.8] : p);
const MID = [[-15.2, 3.4, 6.4], [-15, 4.1, 8.7], [-14.8, 3, 11.2], [-14.4, -.6, 12.4], [-14, -5, 11.6], [-13.8, -8.4, 9], [-14, -9.25, 5.6], [-14, -9.25, 1.6], [-15.6, -9.25, -2.6], [-18.6, -9, -6], [-21.6, -7.2, -7.4], [-24.6, -6.6, -7.4]];
const DOCK = [off(4.2), off(6.6), [-2.8, 1.9, 5.9], [-1.9, -1.2, 8.3], [-.2, -5.6, 8.5], [.4, -8.9, 6.6], [-2, -9.25, 4.2], [-6.6, -9.25, .4], ...TAIL];
const ALIGN = DOCK.map((p, i) => i < 2 ? off(6, p) : i === 2 ? [-3.6, 3, 11.8] : i === 3 ? [-2.6, -.6, 14] : i === 4 ? [-.8, -5.8, 13] : i === 5 ? [-.4, -9, 9.6] : p);
// штекер дивиться праворуч, на прилад; кабель приходить зліва, від машини
const PLUG = [[1.6, 1.2, 1.9], [.5, .75, 1.15], [-.8, .15, .7], [-2.4, -.5, .5], [-4.2, -1, .3], [-6.2, -1.3, .2], [-8.4, -1.5, 0], [-10.8, -1.6, 0], [-13.4, -1.8, 0], [-16, -2, 0], [-19, -2.2, 0], [-22, -2.4, 0]];
// відкрита петля: кінці розходяться вгору, ніщо нічого не перекриває
const OMEGA = [[-2.35, 4.3, 1.5], [-1.75, 3.2, 1.2], [-1.9, 2.1, .9], [-2.95, .95, .7], [-3.35, -.8, .5], [-2.1, -2.75, .4], [2.1, -2.75, .4], [3.35, -.8, .5], [2.95, .95, .7], [1.9, 2.1, .9], [1.75, 3.2, 1.2], [2.35, 4.3, 1.5]];
const HORSE = [[-3.4, 3.4, 1.7], [-2.85, 2.4, 1.3], [-2.7, 1, .9], [-2.95, -.8, .6], [-2.4, -2.4, .4], [-.9, -3.4, .3], [.9, -3.4, .3], [2.4, -2.4, .4], [2.95, -.8, .6], [2.7, 1, .9], [2.85, 2.4, 1.3], [3.4, 3.4, 1.7]];
// короткий кабель на 10 см крупно
const SHORT = line(t => [(t - .5) * 5.6, Math.sin(t * Math.PI) * -.25, 0]);
const BASE = { front: 2, swing: 0, gap: .8, sh: [0, 0], fov: 30, desk: 0, keys: 0, car: 0, dock: 0, roll: 0, five: 0, gone: 0, ins: 0, pool: .16 };
const lerp = (a, b, t) => a + (b - a) * t;
const DARK = '#0c0d0f', GREY = '#1b1d20';
const two = (a, b) => [W[a], W[a], W[b], W[b]];
// кабель входить просто в торець пульта, контакти сховані всередині і йде вгору за кадр
const DESKIN = [[4.4, 11.8, -1.15], [4.4, 14, -1.15], [4.6, 16.4, -.6], [5.6, 18.9, .2], [7.8, 20.9, .8], [10.4, 21.8, .9], [12.8, 20.8, .7], [15.4, 20, .5], [18.6, 20.6, .3], [22.4, 22.4, 0], [27, 24, 0], [32, 25, 0]];
const PLUGKEY = [[-2, 8.72, -1.35], [-2, 10.2, -1.32], [-1.8, 12.4, -.7], [-.6, 14.6, 0], [1.8, 16, .3], [4.2, 15.6, .3], [5.6, 13.9, .3], [7.6, 12.8, .3], [10.4, 13.4, .2], [14, 15.4, 0], [18, 17, 0], [22, 18, 0]];
// десять кабелів від найкоротшого до найдовшого: [метри, жили, жили, роз'єми, колір роз'ємів]. Поєднання кольорів — зі словника Сандзо Вади
// ще два кабелі в пульті: великий джек, з навушниками й підсилювачем десь за кадром
const DESK2 = [
  [['white', 'blue'], 'blue', [[7.7, 11.9, -.8], [7.7, 13.6, -.8], [8, 15.4, -.3], [9.1, 17, .3], [11, 17.8, .6], [13.4, 17.4, .5], [15.8, 16.6, .4], [18.4, 16.4, .3], [21.6, 17.2, .2], [25, 18.4, .1], [29, 19.4, 0], [33, 20, 0]]],
  [['black', 'lime'], 'lime', [[11.3, 11.9, -.8], [11.3, 12.9, -.8], [11.7, 14, -.3], [12.8, 14.8, .4], [14.5, 14.9, .7], [16.5, 14.2, .6], [18.8, 13.5, .5], [21.4, 13.4, .4], [24, 14, .3], [27, 14.8, .2], [30, 15.4, .1], [34, 16, 0]]],
];
const TEN = [[.1, 'white', 'black', 'usbc', 'usbc', 'white'], [.2, 'orange', 'cyan', 'usbc', 'lightning', 'orange'], [.3, 'black', 'yellow', 'mini', 'mini', 'yellow'], [.5, 'white', 'blue', 'usba', 'lightning', 'blue'], [.8, 'black', 'red', 'rca', 'rca', 'red'],
  [1, 'white', 'pink', 'jack', 'jack', 'pink'], [1.5, 'white', 'orange', 'hdmi', 'hdmi', 'black'], [2, 'black', 'lime', 'xlrm', 'xlrf', 'lime'], [2.5, 'pink', 'violet', 'usba', 'usbc', 'violet'], [3, 'white', 'cyan', 'jack', 'mini', 'cyan']];
const TIP = { usbc: 1.72, usba: 2.48, lightning: 1.68, hdmi: 2.42, mini: 3.08, jack: 5.58, rca: 3.76, xlrm: 4.5, xlrf: 4.4 }, SPAN = m => 46.5 * Math.pow(m / 3, .7), TENZ = 74;
// поки штекер у приладі, поєднання змінюються: [роз'єм, жила, жила]. Кожне встигає показатися і за прокруткою, і саме по собі
const MIX = {
  xlrf: [['red', 'black', 'red'], ['orange', 'black', 'cyan'], ['pink', 'white', 'cyan'], ['red', 'white', 'red'], ['black', 'white', 'orange'], ['yellow', 'white', 'black']],
  rca: [['orange', 'black', 'orange'], ['blue', 'white', 'blue'], ['red', 'black', 'red'], ['lime', 'black', 'lime'], ['violet', 'white', 'violet']],
};
// частка прокрутки, де починається кожен роз'єм: мікрофон і колонка тримаються довше
const HOLD_AT = [2.1, 1, 1.8, 1, 1, 1], SUM = HOLD_AT.reduce((a, b) => a + b, 0);
export const PLUG_AT = HOLD_AT.map((_, i) => HOLD_AT.slice(0, i).reduce((a, b) => a + b, 0) / SUM);
const SHOW = { cam: [2.4, 1.6, 12.5], tg: [2, 1.4, .5], sh: [.24, -.12], m: { sh: [.06, -.05], z: 1.75 }, bg: GREY, cp: PLUG, pb: 'none' };

// s — розділ, a — частка прокрутки; pa/pb — роз'єми на кінцях; m — поправки для вертикального екрана
export const FRAMES = [
  ...[[0, 0, HOLD, [-14, 7, 94], [5, -.6, -8], [.02, -.3], [.8, -.06], 1.95], [.13, 0, HOLD, [-20, 3, 44], [-21, -1.4, -4], [-.06, -.12], [.74, -.04], 1.5], [.24, 0, AWAY, [-22, 3, 42], [-20, -1.4, -2], [-.1, -.1], [.77, -.04], 1.5], [.36, 0, MID, [-20, 5, 38], [-9, -.6, -1], [0, -.08], [.34, -.06], 1.6],
    [.46, 0, ALIGN, [-16, 5, 25], [-1.6, .2, 1], [.06, -.06], [.04, -.1], 1.6], [.56, 1, DOCK, [-14, 4.6, 21], [-1, 0, 0], [.06, -.06], [.04, -.1], 1.6], [.63, 1, DOCK, [-14, 4.6, 21], [-1, 0, 0], [.06, -.06], [.04, -.1], 1.6],
    [.82, 1, DOCK, [-14, 7, 94], [5, -.6, -8], [.02, -.3], [.8, -.06], 1.95], [.95, 1, DOCK, [-14, 7, 94], [5, -.6, -8], [.02, -.3], [.8, -.06], 1.95], [1, 0, ALIGN, [-14, 7, 90], [4, -.6, -8], [.02, -.3], [.76, -.06], 1.95]].map(([a, dock, cp, cam, tg, sh, ms, z]) =>
    ({ s: 'hero', a, car: 1, dock, pc: 'black', cp, cam, tg, sh, m: { sh: ms, z }, bg: '#17191c', pool: .26, col: two('black', 'lime'), pa: 'nacs', pb: 'none' })),
  // кожен штекер: прилетів, показався, змінив колір, увійшов у свій прилад, вийшов
  ...['xlrf', 'jack', 'rca', 'hdmi', 'usbc', 'lightning'].flatMap((pa, i, A) => {
    const n = A.length, e = HOLD_AT[i] - 1, look = [
      [[two('white', 'black'), 'black'], [two('white', 'red'), 'red'], [two('black', 'red'), 'red']], [[two('white', 'orange'), 'white'], [two('black', 'lime'), 'black'], [two('white', 'red'), 'red']],
      [[two('white', 'red'), 'red'], [two('black', 'cyan'), 'cyan'], [two('black', 'orange'), 'orange']], [[two('violet', 'black'), 'violet'], [two('white', 'orange'), 'orange'], [two('black', 'lime'), 'black']],
      [[two('steel', 'orange'), 'black'], [two('black', 'lime'), 'lime'], [two('white', 'cyan'), 'white']], [[two('white', 'blue'), 'blue'], [two('white', 'pink'), 'pink'], [two('white', 'violet'), 'violet']]][i];
    const D = [14.5, 14, 13, 12, 11.5, 11.5][i], X = [-.3, -.34, -.3, -.26, -.2, -.2][i], mx = [-.1, -.3, -.12, -.04, 0, 0][i], z = [1.9, 2, 1.85, 1.8, 1.7, 1.7][i];
    const f = (q, k, ins = 0) => { const a = PLUG_AT[i] + (q > .6 ? q + e : q) / SUM; return { ...SHOW, s: 'plugs', a, pa, ins, col: look[k][0], pc: look[k][1], cam: [3.2 - q * 1.4, 2.4 - q * 1.2, D], sh: [X, -.14], m: { sh: [mx, -.2], z } }; };
    return [f(i ? .15 : .02, 0), f(.33, 1), f(.57, 2, 1), f(.76, 2, 1), f(i < n - 1 ? .86 : 1, 2)];
  }),
  ...[[0, ['white', 'red'], 'red', [-6, -21, 25], [0, 6.6, 0]], [.4, ['black', 'orange'], 'orange', [0, -20, 23], [1.5, 7, 0]], [.72, ['white', 'cyan'], 'white', [5, -18, 21], [2.8, 7.6, 0]], [1, ['black', 'yellow'], 'yellow', [9, -16, 19], [3.6, 8.4, 0]]].map(([a, c, pc, cam, tg], i) =>
    ({ s: 'desk', a, cut: i ? 0 : 'y', pc, cp: DESKIN, cam, tg, sh: [.02 + a * .09, -.24], m: { sh: [-.3, -.12], z: 1.75 }, bg: DARK, pool: .1, desk: 1, col: two(...c), pa: 'rca', pb: 'none' })),
  // чотири пари кольорів: кабель і підсвітка змінюються разом, потім камера наближається і штекер виходить
  ...(() => { const P = [['cyan', 'pink'], ['orange', 'yellow'], ['blue', 'cyan'], ['violet', 'pink']], far = [[-9, -15, 19], [0, 6.2, 0], [.06, -.26], [.02, -.16], 2.5], mid = [[-5, -14.4, 19], [0, 6.2, 0], [.06, -.26], [.02, -.16], 2.5], near = [[1.5, -4, 13.5], [-1.2, 8.4, -.6], [.24, -.16], [.16, -.26], 2.4], OFF = PLUGKEY.map(([x, y, z], i) => [x, y + (i < 3 ? 3.4 : 2.6), z + (i < 3 ? 1.2 : .6)]);
    const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), f = (a, i, V, cp = PLUGKEY) => ({ s: 'keys', a, pc: P[i][1], cp, cam: V[0], tg: V[1], sh: V[2], m: { sh: V[3], z: V[4] }, bg: '#0b0d11', pool: .12, keys: 1, roll: Math.PI, col: two(...P[i]), pa: 'usbc', pb: 'usba' });
    return [...P.flatMap((_, i) => [.0, .1].map(d => { const a = i * .18 + d, t = a / .64; return f(a, i, [mix(far[0], mid[0], t), far[1], far[2], far[3], 2.5]); })), f(.82, 3, near), f(.88, 3, near), f(1, 3, near, OFF)]; })(),
  ...[['#8f1019', 'white', 'black', -5], ['#0b2fb3', 'white', 'yellow', -3], ['#b83a05', 'black', 'white', -1], ['#0a5a45', 'lime', 'black', 1], ['#43189c', 'cyan', 'pink', 3]].map(([bg, x, y, cy], i) =>
    ({ s: 'colors', a: i / 4, pc: ['black', 'yellow', 'white', 'lime', 'pink'][i], cp: OMEGA, cam: [-3 + i * 1.6, cy, 20.5], tg: [0, 1.4, .5], sh: [.42, -.03], m: { sh: [.03, -.2], z: 1.95 }, bg, pool: .16, col: i < 3 ? two(x, y) : i === 3 ? [W.lime, W.white, W.black, W.black] : [W.cyan, W.pink, W.white, W.yellow], pa: 'usbc', pb: 'usba' })),
  // найкоротший кабель показуємо крупно, він лягає першим рядом, а знизу один за одним викочуються інші довжини
  ...[['length', 0], ['length', .16], ['length', .45, 1, .42], ['length', .455, 1, .42, 1], ['length', .84, 1, 1, 1], ['length', 1, 1, 1, 1], ['works', 0, 1, 0, 1], ['works', 1, 1, 0, 1], ['works', 1, 1, 0, 1, .3]].map(([s, a, row = 0, five = 0, gone = 0, pre]) =>
    ({ s, a, five, gone, row, ...(pre && { at: 'build', pre }), pc: 'white', cp: SHORT, cam: row ? [0, -5, TENZ] : [0, -1, 17], tg: [0, 0, 0], sh: row ? [0, 0] : [.3, 0], m: row ? { sh: [0, 0], z: 2.02 } : { sh: [0, -.1], z: 2.9 }, bg: GREY, col: two('white', 'black'), pa: 'usbc', pb: 'usbc' })),
  // кабель конструктора заходить тільки тоді, коли фото вже піднялися вище за нього
  { s: 'build', a: 0, pre: .02, cut: 1, pc: 'user', cp: HORSE, cam: [0, -2, 30], tg: [0, 1.3, .6], sh: [-.42, -.07], m: { sh: [.2, .63], z: 3.3 }, bg: GREY, col: 'user', pa: 'user', pb: 'user' },
];

const ease = t => t * t * (3 - 2 * t);
const _a = new THREE.Color(), _b = new THREE.Color();

export class Stage {
  constructor(canvas, { still }) {
    this.canvas = canvas; this.still = still;
    this.lite = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0);
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
    r.localClippingEnabled = true; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const sc = this.scene = new THREE.Scene();
    sc.environment = this.studio();
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 260);

    this.key = new THREE.DirectionalLight(0xffffff, 2.5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(this.lite ? 1024 : 2048);
    this.key.shadow.radius = 4; this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .02;
    Object.assign(this.key.shadow.camera, { near: 1, far: 110 });
    sc.add(this.key, this.key.target);

    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .55, color: 0x000000, depthWrite: false }));
    this.wall.position.z = -2.1; this.wall.receiveShadow = true; sc.add(this.wall);

    this.cable = new Cable(this.lite);
    sc.add(this.cable.mesh);
    this.plugs = [{}, {}];
    this.bare = [cut(), cut()];
    this.desk = new THREE.Group(); this.keys = new THREE.Group(); this.car = new THREE.Group(); this.props = {}; this.five = new THREE.Group(); this.autoT = 0; this.row0 = SHORT; this.r0 = 0;
    const rim = new THREE.DirectionalLight(0xbfd2ff, 1.1); rim.position.set(14, 6, 5); sc.add(rim);
    sc.add(...this.bare, this.desk, this.keys, this.car, this.five);

    this.user = { col: two('white', 'blue'), a: 'usbc', b: 'lightning', len: 1, shell: SHELL.black };
    this.uShell = new THREE.Color(SHELL.black);
    this.ends = [0, 1].map(i => ({ cur: this.user[i ? 'b' : 'a'], prev: this.user[i ? 'b' : 'a'], t: 1 }));
    this.uCol = this.user.col.map(c => new THREE.Color(c)); this.uLen = 1;
    this.ptr = [0, 0]; this.pp = [0, 0];
    this.pos = 0; this.first = true;
    this.S = { cp: Array.from({ length: 12 }, () => [0, 0, 0]), cam: [0, 0, 0], tg: [0, 0, 0], sh: [0, 0], col: [0, 1, 2, 3].map(() => new THREE.Color()), bg: new THREE.Color(), pc: new THREE.Color() };
    this.resize();
  }

  // Техніку будуємо, коли завантажився шрифт: на ній є написи. Машина і навушники приходять окремим файлом
  gear() {
    reprint();
    this.desk.add(mixer()); this.keys.add(keyboard());
    this.extra = DESK2.map(([c, pc, P]) => { const C = new Cable(this.lite, this.lite ? 260 : 400, 8), o = tint(BUILD.jack(), SHELL[pc], W[c[1]]); two(...c).forEach((x, k) => C.colors[k].set(x)); C.u.uFront.value = 2; this.desk.add(C.mesh, o); return { C, o, P }; });
    TEN.forEach(([m, a, b, pa, pb, pc]) => {
      const g = new THREE.Group(), text = draw(256, 128, (x, w, h) => { x.fillStyle = '#eef0f2'; x.font = '500 88px Geo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(m).replace('.', ',') + ' м', w / 2, h / 2 + 4); }, { transparent: true, depthWrite: false });
      g.label = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), text); g.roll = new THREE.Group(); g.cable = new Cable(this.lite, Math.round(40 + SPAN(m) * (this.lite ? 7 : 11)), 8); two(a, b).forEach((c, k) => g.cable.colors[k].set(c)); g.cable.u.uFront.value = 2;
      g.ends = [pa, pb].map(k => tint(BUILD[k](), SHELL[pc], W[b])); g.roll.add(g.cable.mesh, ...g.ends); g.add(g.roll, g.label); this.five.add(g);
    });
    for (const k in PROPS) if (k !== 'jack') this.prop(k);
    models().then(M => {
      const c = this.auto = car(M); c.position.set(...PORT_AT).sub(c.port); this.car.add(c);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.ShadowMaterial({ opacity: .5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(10, c.position.y + .01, 0); fl.receiveShadow = true; this.car.add(fl);
      this.prop('jack', M); this.r.compile(this.scene, this.cam);
    }).catch(() => {});
    this.desk.visible = this.keys.visible = true; this.r.compile(this.scene, this.cam); this.layoutFive(); this.measure();
  }
  prop(k, M) {
    const g = this.props[k] = new THREE.Group(), P = PROPS[k][0](M), o = P.g; g.add(o); this.scene.add(g); g.live = P.live; g.traverse(m => { if (m.isMesh && !m.material.isMeshBasicMaterial) m.receiveShadow = true; });
    o.rotation.set(...PROPS[k][1]); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); o.position.sub(c); g.half = b.getSize(c.clone()).multiplyScalar(.5); g.visible = false; g.updateMatrixWorld(true);
    g.sock = { p: P.sock.p.clone().applyMatrix4(o.matrixWorld), d: P.sock.d.clone().transformDirection(o.matrixWorld), u: P.sock.u.clone().transformDirection(o.matrixWorld) }; g.on = 0;
  }
  // розкладаємо десять кабелів на весь екран: на широкому — рядками, на телефоні — стовпчиками
  layoutFive() {
    const H = 2 * Math.tan(Math.PI / 12) * TENZ * (this.tall ? 2.02 : Math.max(1, 1.7 * this.h / this.w)), W_ = H * this.w / this.h;
    this.five.children.forEach((g, i) => {
      const [m, , , pa, pb] = TEN[i], a = TIP[pa] - .25, L = SPAN(m), end = a + L + TIP[pb];
      g.cable.pts.forEach((p, j) => { const s = a + L * j / 11; this.tall ? p.set(0, -s, 0) : p.set(s, 0, 0); }); g.cable.update(); g.ends.forEach((o, k) => this.place(o, k, 0, 0, g.cable));
      g.home = this.tall ? [lerp(-.42, .42, i / 9) * W_, .37 * H] : [-.455 * W_, lerp(.395, -.36, i / 9) * H]; g.far = this.tall ? W_ : H;
      if (!i) this.row0 = g.cable.pts.map(p => [p.x + g.home[0], p.y + g.home[1], 0]);
      g.label.scale.setScalar(this.tall ? .66 : 1); g.label.position.set(...(this.tall ? [0, -end - 1.3, .6] : [end + 2.7, 0, .6]));
    });
  }

  // Студія з великих м'яких ламп — саме вони малюють блиски на ізоляції
  studio() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ gl_FragColor = vec4(mix(vec3(.16,.17,.19), vec3(.95,.97,1.), smoothstep(-.7, .8, p.y + p.z * .55)) * .4 + vec3(1.5, 1.55, 1.65) * pow(.5 + .5 * sin(p.x * 11. - p.y * 9. + 1.2), 3.) * smoothstep(.1, .8, p.z), 1.); }' })));
    const lamp = (w, h, p, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
      m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
    };
    lamp(26, 9, [-14, 26, 16], 11); lamp(5, 40, [30, 4, 12], 9); lamp(44, 3, [0, -28, 14], 4); lamp(3, 34, [-32, -4, 8], 8); lamp(14, 14, [6, 8, 40], 1.6);
    const g = new THREE.PMREMGenerator(this.r), t = g.fromScene(s, .02).texture;
    g.dispose(); return t;
  }

  resize() {
    const w = this.w = this.canvas.clientWidth, h = this.h = this.canvas.clientHeight;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.lite ? 1.75 : 2));
    this.r.setSize(w, h, false);
    this.tall = w / h <= .85 || w <= 820; this.layoutFive();
    this.measure();
  }
  measure() {
    const vh = innerHeight;
    this.marks = FRAMES.map(f => {
      const e = document.getElementById(f.at ?? f.s), r = e.getBoundingClientRect(), top = r.top + scrollY;
      return f.pre ? top - vh * f.pre : top + f.a * Math.max(0, r.height - vh);
    });
  }

  // Стан для поточної прокрутки
  sample(y) {
    const M = this.marks; let i = 0;
    while (i < M.length - 2 && y >= M[i + 1]) i++;
    const A = FRAMES[i], B = FRAMES[i + 1];
    const raw = Math.min(1, Math.max(0, (y - M[i]) / Math.max(1, M[i + 1] - M[i])));
    const cut = A.s !== B.s;
    const t = cut ? ease(raw) : ['braid', 'length', 'desk', 'keys', 'plugs'].includes(A.s) ? raw : ease(raw);
    this.over = 0;
    const S = this.S, g = k => lerp(A[k] ?? BASE[k], B[k] ?? BASE[k], t);
    for (const k of ['front', 'swing', 'gap', 'fov', 'desk', 'keys', 'car', 'dock', 'roll', 'five', 'gone', 'ins', 'pool']) S[k] = g(k);
    S.swap = ['pa', 'pb'].map((k, i) => {
      const e = this.ends[i], n = f => f[k] === 'user' ? e.cur : f[k];
      return B[k] === 'user' && t > .97 ? [e.prev, e.cur, e.t] : [n(A), n(B), t];
    });
    const grow = (f, j, c) => f.row ? this.row0[j][c] : this.tall && f.tall ? f.tall[j][c] : f.s === 'build' ? f.cp[j][c] * (c < 2 ? .8 + .25 * this.uLen / 3 : 1) : f.cp[j][c];
    for (let j = 0; j < 12; j++) for (let c = 0; c < 3; c++) S.cp[j][c] = lerp(grow(A, j, c), grow(B, j, c), t);
    // різка зміна сцени: старий кабель іде ліворуч, новий заходить праворуч, без перетікання одного в інший
    if (B.cut) { const q = t < .5, F = q ? A : B, v = B.cut === 'y' && !q ? 1 : 0, dx = q ? -Math.pow(t * 2, 2) * 46 : Math.pow(2 - 2 * t, 2) * (v ? 26 : B.s === 'build' && !this.tall ? -46 : 46); for (let j = 0; j < 12; j++) for (let c = 0; c < 3; c++) S.cp[j][c] = grow(F, j, c) + (c === v ? dx : 0); S.gone = q ? A.gone ?? 0 : 0; if (t <= .97) S.swap = S.swap.map(([a, b]) => q ? [a, a, 0] : [b, b, 0]); }
    for (let c = 0; c < 3; c++) { S.cam[c] = lerp(A.cam[c], B.cam[c], t); S.tg[c] = lerp(A.tg[c], B.tg[c], t); }
    const sh = f => this.tall ? f.m.sh : f.sh, z = f => this.tall ? f.m.z : Math.max(1, 1.7 * this.h / this.w);
    S.sh[0] = lerp(sh(A)[0], sh(B)[0], t); S.sh[1] = lerp(sh(A)[1], sh(B)[1], t); S.z = lerp(z(A), z(B) * (B.s === 'build' ? (this.tall ? .3 + .7 * this.uZoom : this.uZoom) : 1), t);
    // конструктор: кабель вписуємо у вільне місце ліворуч від панелі, під заголовком; на телефоні він їде вгору разом зі сторінкою
    if (B.s === 'build') {
      const w = this.w, h = this.h;
      const long = (.8 + .25 * this.uLen / 3) / .883, big = (this.uZoom - .74) / .26;
      if (this.tall) { this.over = Math.max(0, y - M[M.length - 1] - h * .02); S.sh[1] += this.over * 2 / h - .025 * big * t; S.z *= lerp(1, Math.max(1, long) * (1 + .1 * big), t); }
      else {
        const free = w - Math.min(w * .5, 680) - Math.min(72, Math.max(20, w * .044)), g = long * h / 810;
        const k = Math.max(1, 640 * g / z(B) / (free - 56), 585 * g / z(B) / (h - 190));
        S.z *= lerp(1, k, t); S.sh[0] = lerp(sh(A)[0], free / w - .985, t); S.sh[1] = lerp(sh(A)[1], -.07 - .17 * big / k, t);
      }
    }
    const col = (f, k, o) => f.col === 'user' ? o.copy(this.uCol[k]) : o.set(f.col[k]);
    // колір набігає на жили по черзі
    for (let k = 0; k < 4; k++) S.col[k].copy(col(A, k, _a)).lerp(col(B, k, _b), ease(Math.min(1, Math.max(0, t * 1.6 - k * .2))));
    _a.set(A.bg); _b.set(B.bg);
    const bt = cut ? ease(Math.min(1, Math.max(0, (raw - .3) / .4))) : t;
    S.bg.copy(_a).lerp(_b, bt);
    const pc = (f, o) => f.pc === 'user' ? o.copy(this.uShell) : o.set(SHELL[f.pc]);
    S.pc.copy(pc(A, _a)).lerp(pc(B, _b), ease(Math.min(1, Math.max(0, t * 1.5 - .3))));
    S.from = A; S.to = B; S.t = t;
    return S;
  }

  place(obj, last, off, spin, cable = this.cable, up) {
    const p = this._p ??= new THREE.Vector3(), o = this._o ??= new THREE.Vector3();
    const x = this._x ??= new THREE.Vector3(), y = this._y ??= new THREE.Vector3(), m = this._m ??= new THREE.Matrix4();
    cable.end(last, p, o);
    x.crossVectors(up ? y.copy(up) : y.set(0, 0, 1), o).normalize(); y.crossVectors(o, x);
    m.makeBasis(x, y, o); obj.quaternion.setFromRotationMatrix(m);
    obj.rotateZ(spin); obj.position.copy(p).addScaledVector(o, off - .25);
  }

  frame(y, dt, time) {
    const k = this.first || this.still ? 1 : 1 - Math.exp(-dt * 7);
    this.pos = lerp(this.pos, y, k);
    if (Math.abs(this.pos - y) < .3) this.pos = y;
    const f = this.first ? 1 : 1 - Math.exp(-dt * 8);
    this.uShell.lerp(_a.set(this.user.shell), f);
    this.uCol.forEach((c, i) => c.lerp(_a.set(this.user.col[i]), f));
    this.ends.forEach((e, i) => { const w = this.user[i ? 'b' : 'a']; if (e.t >= 1 && w !== e.cur) { e.prev = e.cur; e.cur = w; e.t = 0; e.dir = this.user.dir?.[i] || 1; } e.t = this.first || this.still ? 1 : Math.min(1, e.t + dt / 2); if (this.first) e.cur = e.prev = w; });
    this.uLen = lerp(this.uLen, this.user.len, f);
    // дрібні роз'єми показуємо ближче
    const near = { usbc: .74, usba: .77, lightning: .74, hdmi: .8, mini: .84 };
    this.uZoom = lerp(this.uZoom ?? 1, Math.max(near[this.user.a] ?? 1, near[this.user.b] ?? 1), f);
    const jump = this.first; this.first = false;
    const S = this.sample(this.pos), C = this.cable, U = C.u;

    const live = this.still ? 0 : 1;
    // штекер у приладі: блим — і нове поєднання. Крок веде час, але прокрутка не дає жодного пропустити
    const kp = S.to.s === 'plugs' ? S.from.ins ? S.from.pa : S.to.pa : null, mixes = MIX[kp], xl = this.props[kp];
    if (mixes && xl?.visible && xl.on > .02) {
      if (xl.on > .5) this.t0 ??= time; const n = mixes.length, seen = S.from.ins && S.to.ins ? S.t * (n - .3) : S.from.ins ? n - .3 : 0, q = Math.max(live ? (time - (this.t0 ?? time)) / 1.25 : 0, seen), i = Math.floor(q), f = i ? ease(Math.min(1, (q - i) * 4)) : 1, N = mixes[i % n], O = mixes[(i + n - 1) % n];
      const go = (o, a, b) => o.lerp(_a.set(a).lerp(_b.set(b), f), xl.on);
      for (let k = 0; k < 4; k++) go(S.col[k], W[O[k < 2 ? 1 : 2]], W[N[k < 2 ? 1 : 2]]); go(S.pc, SHELL[O[0]], SHELL[N[0]]);
    } else this.t0 = null;
    this.pp[0] = lerp(this.pp[0], this.ptr[0], .06); this.pp[1] = lerp(this.pp[1], this.ptr[1], .06);
    const cam = this.cam;
    cam.fov = S.fov; cam.aspect = this.w / this.h;
    const px = this.pp[0] * live, py = this.pp[1] * live;
    cam.position.set(...S.cam).sub(_v.set(...S.tg)).multiplyScalar(S.z);
    const d = cam.position.length();
    cam.position.x += px * d * .05; cam.position.y -= py * d * .05;
    cam.position.add(_v); cam.lookAt(_v);
    cam.setViewOffset(this.w, this.h, -S.sh[0] * this.w / 2, S.sh[1] * this.h / 2, this.w, this.h);

    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const c01 = v => Math.min(1, Math.max(0, v)), T30 = Math.tan(cam.fov * Math.PI / 360), view = (x, y, D, o) => o.set((x - S.sh[0]) * T30 * D * cam.aspect, (y - S.sh[1]) * T30 * D, -D).applyQuaternion(cam.quaternion).add(cam.position);
    // техніка за роз'ємом: завжди ціла в кадрі, розмір рахуємо від екрана
    let dock = null;
    for (const k in this.props) {
      const g = this.props[k], A = S.from, B = S.to, t = ease(S.t), P = PROPS[k], w = (A.s === 'plugs' && A.pa === k ? 1 - t : 0) + (B.s === 'plugs' && B.pa === k ? t : 0);
      g.visible = w > .01; if (!g.visible) { g.on = 0; continue; }
      const [cx, cy, hw, hh] = P[this.tall ? 3 : 2], inn = B.pa === k && A.pa !== k, k1 = T30 * Math.min(hw * cam.aspect / g.half.x, hh / g.half.y), D = Math.max(30, P[5] / k1), sc = k1 * D;
      view(cx + (inn ? (1 - w) * 1.6 : 0), cy - (1 - w) * (inn ? .5 : 2.2), D, g.position);
      g.quaternion.copy(cam.quaternion).multiply(_q.setFromEuler(_e.set(0, (inn ? 1 : -1) * (1 - w) * 1.3 + Math.sin(time * .4) * .035 * live, 0))); g.scale.setScalar(sc); g.updateMatrixWorld(true);
      const hot = c01((S.ins - .9) * 10) * (A.pa === k || B.pa === k ? 1 : 0); g.on = this.still || jump ? hot : lerp(g.on, hot, 1 - Math.exp(-dt * 5)); g.live(g.on < .004 ? 0 : g.on > .996 ? 1 : g.on, S, live ? time : 1.3);
      if (S.ins > 0 && (A.pa === k && A.ins || B.pa === k && B.ins)) dock = [g, P[4], D];
    }
    C.pts.forEach((p, j) => p.set(
      S.cp[j][0] + Math.sin(time * .7 + j * .8) * .05 * live,
      S.cp[j][1] + Math.sin(time * .6 + j * 1.1) * .06 * live,
      S.cp[j][2] + Math.sin(time * .5 + j * .7) * .09 * live));
    // штекер їде до гнізда, стає навпроти і рівно заходить; решта кабелю плавно тягнеться від лівого краю
    let up = null; clip.constant = 1e5;
    if (dock) {
      const [g, body, D] = dock, e = ease(c01(S.ins / .62)), push = 1 - ease(c01((S.ins - .62) / .3)), q = this._q3 ??= [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()), [Q, d, u, b1, b2, b3] = q;
      Q.copy(g.sock.p).applyMatrix4(g.matrixWorld); d.copy(g.sock.d).transformDirection(g.matrixWorld); u.copy(g.sock.u).transformDirection(g.matrixWorld);
      if (S.ins > .6) clip.setFromNormalAndCoplanarPoint(_v2.copy(d).negate(), Q);
      const base = body - .25 + push * 4.2, side = Math.abs(_v2.copy(d).applyQuaternion(_q.copy(cam.quaternion).invert()).y) > .6;
      view(-1.25, this.tall ? -.4 : -.42, D - 4, b3); view(-.5, this.tall ? -.5 : -.52, D - 4, b2); b1.copy(Q).addScaledVector(d, -(base + (side ? 4.6 : 7)));
      const p1 = _v3.copy(Q).addScaledVector(d, -(base + 2.2));
      C.pts.forEach((p, j) => {
        if (j < 2) _v2.copy(Q).addScaledVector(d, -(base + j * 2.2));
        else { const t = (j - 1) / 10, k = 1 - t; _v2.set(0, 0, 0).addScaledVector(p1, k * k * k).addScaledVector(b1, 3 * k * k * t).addScaledVector(b2, 3 * k * t * t).addScaledVector(b3, t * t * t); }
        p.lerp(_v2, e);
      });
      up = this._up ??= new THREE.Vector3(); up.set(0, 0, 1).lerp(u, e).normalize();
    }
    C.update(); C.mesh.visible = S.gone < .5;

    U.uFront.value = S.front; U.uSwing.value = S.swing * Math.min(1, (1.05 - S.front) * 5); U.uGap.value = S.gap;
    U.uTime.value = this.still ? 0 : time;
    U.uFlow.value = Math.max(c01(S.dock * 8 - 7) * S.car, c01((S.ins - .9) * 10)); U.uDir.value = 1;
    C.colors.forEach((c, i) => c.copy(S.col[i]));
    inlay.color.copy(S.col[2]); paint(S.pc);
    for (const b of this.bare) b.children.forEach((g, k) => g.children[0].material.color.copy(S.col[k]));
    const jogs = this.desk.children[0]?.jogs; if (jogs && !this.still && S.desk > .01) jogs.forEach((j, i) => { j.children[1].rotation.z = -time * (i ? .9 : 1.3); });

    if (this.desk.visible && S.desk > .01) this.extra?.forEach(({ C, o, P }, n) => { C.pts.forEach((p, j) => { const k = Math.min(1, Math.max(0, j - 1) / 4) * live; p.set(P[j][0], P[j][1] + Math.sin(time * .6 + j * 1.1 + n * 2) * .07 * k, P[j][2] + Math.sin(time * .5 + j * .7 + n) * .09 * k); }); C.update(); this.place(o, 0, 0, 0, C); });

    // роз'єми: старий робить повний оберт і від'їжджає, новий так само приходить
    const build = S.to.s === 'build', user = build && S.t > .97, idle = build ? (time * .55 % (Math.PI * 2)) * live * S.t : 0;
    S.swap.forEach(([from, to, t], i) => {
      const P = this.plugs[i], vis = S.gone < .5;
      for (const k in P) { P[k].visible = false; P[k].scale.setScalar(1); }
      const get = k => { if (!P[k]) this.scene.add(P[k] = BUILD[k]()); P[k].visible = vis; return P[k]; };
      let bare = 0;
      if (from === to) this.place(get(to), i, 0, idle + (i ? 0 : S.roll), C, to === 'nacs' ? UP : i ? null : up);
      else if (user) { // конвеєр: старий спокійно від'їжджає вбік, новий підкочується з іншого боку
        const dir = this.ends[i].dir || 1, a = c01(t / .62), b = c01((t - .36) / .64);
        const s1 = ease(c01((a - .2) / .8)), s2 = 1 - ease(c01(b / .74));
        if (a < 1) { const o = get(from); this.place(o, i, 1.7 * ease(c01(a / .4)), idle + ease(a) * 4.4); o.position.x -= dir * s1 * 6.5; o.scale.setScalar(Math.max(.001, 1 - s1)); }
        if (b > 0) { const o = get(to); this.place(o, i, 1.7 * (1 - ease(c01((b - .55) / .45))), idle - (1 - ease(b)) * 4.4); o.position.x += dir * s2 * 6.5; o.scale.setScalar(Math.max(.001, 1 - s2)); }
        bare = t > .04 && t < .97;
      } else {
        const out = t < .5, a = out ? t * 2 : 2 - t * 2, k = out ? from : to;
        if (a < .995) this.place(get(k), i, 10 * Math.pow(a, 2.3), (out ? 1 : -1) * ease(c01(a * 1.12)) * Math.PI * 2, C, k === 'nacs' ? UP : null);
        bare = t > .01 && t < .99;
      }
      this.bare[i].visible = !!(vis && bare) && to !== 'none';
      if (this.bare[i].visible) C.placeBare(this.bare[i], i);
    });

    // машина: здає задом до стійки, кільце порту зеленіє, смуга на борту заповнюється, потім їде далі
    this.car.visible = S.car > .005;
    if (this.auto && this.car.visible) {
      this.autoT = this.still || jump ? 1 : Math.min(1, this.autoT + dt / 1.9);
      const inn = Math.pow(1 - this.autoT, 3) * 95, out = Math.pow(c01((1 - S.car) * 2.2), 1.7) * 150, a = this.auto; a.auto.position.x = inn + out;
      for (const w of a.wheels) w.rotation.x = w.userData.s * -(inn + out) / 4.8;
      this.car.position.y = -40 * c01((1 - S.car) * 2.2 - 1);
      const on = c01(S.dock * 8 - 7), p = live ? .72 + .28 * Math.sin(time * 3) : 1;
      a.ring.color.set(0xffffff).lerp(_a.copy(S.col[2]).multiplyScalar(1.5), on).multiplyScalar(on ? p : .9);
      // станція: відсоток росте, поки гортаєш; коли машина їде, станція відходить ліворуч
      const all = this.marks, h0 = all[4], h1 = all[8], pct = 8 + 92 * c01((this.pos - h0) / Math.max(1, h1 - h0)); a.post.position.x = POST[0] - out * .5; a.post.live(live ? time : 1, on, 100, S.col[2], (pct - 8) * .62);
      a.hud.position.set(this.tall ? -16.5 : -9, 19.6, 6); a.hud.quaternion.copy(cam.quaternion); a.hud.live(live ? time : 0, pct, on); a.hud.material.opacity = c01(1 - out / 12) * c01(this.autoT * 6 - 5);
      a.line.visible = on > .01; a.line.material.color.copy(S.col[2]).multiplyScalar(1.7);
      const n = a.line.geometry.index.count; a.line.geometry.setDrawRange(0, Math.floor(n * on * (live ? .12 + .88 * ease((time * .22) % 1) : 1) / 48) * 48);
    }
    // п'ять кабелів різної довжини
    this.five.visible = S.five > .004;
    if (this.five.visible) { const away = S.to.s === 'works', down = away ? 1 : -1; this.five.children.forEach((g, i) => {
      const o = away ? 9 - i : i, w = !i && !away ? +(S.gone >= .5) : ease(c01((away ? c01(1 - (1 - S.five) * 1.75) : S.five) * 1.9 - (away ? o : i - 1) * .1)), k = (1 - w) * g.far * 1.12, x = g.home[0] + (this.tall ? (away ? -k : k) : 0), y = g.home[1] + (this.tall ? 0 : down * k) + Math.sin(time * .5 + i * .9) * .1 * live;
      g.visible = w > .002; g.position.set(x, y, 0); if (!i) this.r0 = S.gone < .5 ? 0 : this.r0 + dt * .42 * live; const sp = (i ? i * .7 + time * .42 * live : this.r0) + k * .32 * (away ? -1 : 1); g.roll.rotation.set(this.tall ? 0 : sp, this.tall ? sp : 0, 0); g.label.material.opacity = c01(w * 3 - 2);
    }); }
    // неон клавіатури дихає кольором кабелю
    const kb = this.keys.children[0];
    if (kb && S.keys > .01) { const p = live ? .82 + .24 * Math.sin(time * 2.4) + .08 * Math.sin(time * 7.3) : 1; for (const { c, u, k } of kb.neon) { for (let j = 0; j < u.length; j++) { _a.copy(S.col[0]).lerp(S.col[2], ease(u[j])); c.setXYZ(j, _a.r * k * p, _a.g * k * p, _a.b * k * p); } c.needsUpdate = true; } }

    this.desk.visible = S.desk > .005; this.keys.visible = S.keys > .005;
    this.desk.position.y = (1 - S.desk) * -34; this.keys.position.y = (1 - S.keys) * -30;
    this.desk.position.z = -.35 - (1 - S.desk) * 6; this.keys.position.z = -.7 - (1 - S.keys) * 6;
    this.wall.position.z = -2.1 - Math.max(S.desk, S.keys) * 2 - S.car * 60 - c01(S.ins * 1.6) * 60; this.wall.visible = S.car < .35;

    const r = Math.min(46, d * .62);
    this.key.target.position.copy(_v);
    this.key.position.set(_v.x - 9 * (1 + S.car * .8), _v.y + 13 * (1 + S.car * .8), _v.z + 20 * (1 + S.car * .8));
    const q = this.key.shadow.camera;
    if (Math.abs((q.right || 0) - r) > .01) { q.left = q.bottom = -r; q.right = q.top = r; q.updateProjectionMatrix(); }
    this.r.render(this.scene, cam);
    return S;
  }

}
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
