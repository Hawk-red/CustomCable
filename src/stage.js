// Режисура: кожен кадр — стан кабелю, камери, світла і фону. Між кадрами веде прокрутка.
import * as THREE from 'three';
import { Cable } from './cable.js';
import { BUILD, cut, inlay, paint, reprint } from './plugs.js';
import { car, PROPS } from './props.js';
import { mixer, keyboard } from './gear.js';
import { WIRE, SHELL } from './catalog.js';

const W = WIRE;
const line = (f) => Array.from({ length: 12 }, (_, i) => f(i / 11));

const HERO = [[-1.6, .5, 2.6], [-.5, .1, 1.5], [.9, -.7, .9], [2.7, -1.9, .5], [4.8, -2.4, .3], [6.6, -1.5, .3], [7.2, .4, .5], [6.2, 2, .8], [6.4, 3.8, .6], [8.6, 5, .3], [12, 5.2, 0], [16, 5, 0]];
// порт машини стоїть у точці PORT_AT; кабель від нього спускається на підлогу і йде до стійки
const PORT_AT = [-1.5, .8, -3];
const DOCK = [[-.3, .34, .85], [.12, .16, 2.05], [1.1, -1.5, 3.3], [1.4, -4.6, 4.1], [-.6, -7, 4.6], [-5, -7.4, 4.8], [-10, -7.4, 3], [-15, -7.3, 0], [-19, -6.6, -3.4], [-21.8, -4.8, -5.4], [-22.8, -2.6, -5.9], [-23, -1.2, -6.8]];
const PLUG = [[-1.6, 1.2, 1.9], [-.5, .75, 1.15], [.8, .15, .7], [2.4, -.5, .5], [4.2, -.8, .3], [6.2, -.6, .2], [8.4, 0, 0], [10.8, .6, 0], [13.4, .9, 0], [16, .8, 0], [19, .5, 0], [22, .2, 0]];
// відкрита петля: кінці розходяться вгору, ніщо нічого не перекриває
const OMEGA = [[-2.35, 4.3, 1.5], [-1.75, 3.2, 1.2], [-1.9, 2.1, .9], [-2.95, .95, .7], [-3.35, -.8, .5], [-2.1, -2.75, .4], [2.1, -2.75, .4], [3.35, -.8, .5], [2.95, .95, .7], [1.9, 2.1, .9], [1.75, 3.2, 1.2], [2.35, 4.3, 1.5]];
const HORSE = [[-3.4, 3.4, 1.7], [-2.85, 2.4, 1.3], [-2.7, 1, .9], [-2.95, -.8, .6], [-2.4, -2.4, .4], [-.9, -3.4, .3], [.9, -3.4, .3], [2.4, -2.4, .4], [2.95, -.8, .6], [2.7, 1, .9], [2.85, 2.4, 1.3], [3.4, 3.4, 1.7]];
// змійка росте вшир, ряди весь час на відстані, тож кабель ніде не перетинає сам себе
const SNAKE = g => { const e = Math.min(1, g * 5), h = 5.6 + 7.6 * e, w = .1 + 8.6 * Math.pow(g, 1.25);
  return line(t => { const n = Math.round(t * 11); return [(n % 2 ? 1 : -1) * w * (n === 0 || n === 11 ? .82 : 1), h / 2 - h * t, Math.sin(n) * .15 * g]; }); };
const BASE = { front: 2, swing: 0, gap: .8, sh: [0, 0], fov: 30, desk: 0, keys: 0, car: 0, dock: 0, roll: 0, multi: 0, pool: .16 };
const DARK = '#0c0d0f', GREY = '#1b1d20';
const two = (a, b) => [W[a], W[a], W[b], W[b]];
// без петель: кабель лежить на пульті однією вільною хвилею
const COIL = [[-3.4, -6.6, 1.6], [-2.7, -4.6, 1.3], [-1.6, -2, 1.1], [-1.4, .8, 1.1], [-.6, 3.4, 1.1], [1.4, 5, 1], [3.6, 4.6, 1], [4.8, 2.6, 1], [5.4, .4, 1.1], [6.8, -1.4, 1.1], [8.8, -2.4, 1.2], [10.8, -3, 1.3]];
const PLUGKEY = [[-2, 8.72, -1.35], [-2, 10.2, -1.32], [-1.8, 12.4, -.7], [-.6, 14.6, 0], [1.8, 16, .3], [4.2, 15.6, .3], [5.6, 13.9, .3], [7.6, 12.8, .3], [10.4, 13.4, .2], [14, 15.4, 0], [18, 17, 0], [22, 18, 0]];
const SHOW = { cam: [-2.4, 1.6, 12.5], tg: [-2.2, 1.5, .5], sh: [.24, -.12], m: { sh: [.06, -.05], z: 1.75 }, bg: GREY, cp: PLUG, pb: 'usba' };

// s — розділ, a — частка прокрутки; pa/pb — роз'єми на кінцях; m — поправки для вертикального екрана
export const FRAMES = [
  { s: 'hero', a: 0, car: 1, pc: 'black', cp: HERO, cam: [-6, -1, 19], tg: [.4, .4, .5], sh: [.66, -.2], m: { sh: [.12, -.2], z: 1.75 }, bg: DARK, pool: .12, col: two('black', 'lime'), pa: 'nacs', pb: 'none' },
  { s: 'hero', a: .42, car: 1, dock: 1, pc: 'black', cp: DOCK, cam: [-11, 4, 17], tg: [-.6, .2, 0], sh: [.24, -.1], m: { sh: [.1, -.2], z: 1.6 }, bg: DARK, pool: .12, col: two('black', 'lime'), pa: 'nacs', pb: 'none' },
  { s: 'hero', a: .92, car: 1, dock: 1, pc: 'black', cp: DOCK, cam: [-16, 8, 80], tg: [12.5, 1.5, -10], sh: [.02, -.28], m: { sh: [0, -.18], z: 1.95 }, bg: DARK, pool: .17, col: two('black', 'lime'), pa: 'nacs', pb: 'none' },
  { s: 'hero', a: 1, car: 1, dock: 1, pc: 'black', cp: DOCK, cam: [-16, 8, 80], tg: [12.5, 1.5, -10], sh: [.02, -.28], m: { sh: [0, -.18], z: 1.95 }, bg: DARK, pool: .17, col: two('black', 'lime'), pa: 'nacs', pb: 'none' },
  ...['xlrm', 'jack', 'rca', 'hdmi', 'usbc', 'lightning'].flatMap((pa, i, A) => {
    const n = A.length;
    // [жили, роз'єм] на початку і в кінці показу кожного штекера
    const look = [
      [[two('white', 'black'), 'black'], [two('white', 'red'), 'red']], [[two('red', 'black'), 'black'], [two('white', 'black'), 'white']],
      [[two('white', 'red'), 'red'], [two('black', 'cyan'), 'cyan']], [[two('violet', 'black'), 'violet'], [two('white', 'orange'), 'orange']],
      [[two('steel', 'orange'), 'black'], [two('black', 'lime'), 'lime']], [[two('white', 'blue'), 'blue'], [two('white', 'pink'), 'pink']]][i];
    const f = (a, k) => ({ ...SHOW, s: 'plugs', a, pa, col: look[k][0], pc: look[k][1], cam: [-3.4 + a * 2.4, 2.6 - a * 2, [14.5, 14, 13, 12, 11.5, 11.5][i]], sh: [[.2, .34, .22, .16, .1, .1][i], -.16], m: { sh: [[.14, .5, .16, .06, 0, 0][i], -.12], z: [1.9, 2, 1.85, 1.8, 1.7, 1.7][i] } });
    return [f(i / n + (i ? .045 : 0), 0), f((i + 1) / n - (i < n - 1 ? .045 : 0), 1)];
  }),
  { s: 'desk', a: 0, pc: 'red', cp: COIL, cam: [-5.5, -25, 14], tg: [0, 5, 0], sh: [.04, -.24], m: { sh: [0, -.16], z: 1.6 }, bg: DARK, pool: .1, desk: 1, col: two('white', 'red'), pa: 'rca', pb: 'jack' },
  { s: 'desk', a: 1, pc: 'yellow', cp: COIL, cam: [8, -19, 13], tg: [1, 1.4, 0], sh: [.04, -.2], m: { sh: [0, -.16], z: 1.5 }, bg: DARK, pool: .1, desk: 1, col: two('black', 'yellow'), pa: 'rca', pb: 'jack' },
  ...[[0, 'cyan', [-9, -15, 19], [0, 6.6, 0], [.08, -.24], [.02, -.16], 2.5], [.3, 'pink', [-6, -11, 17], [0, 6.8, 0], [.12, -.23], [.06, -.18], 2.2], [.6, 'lime', [-1, -4, 12], [-.8, 7.8, -.6], [.22, -.21], [.12, -.26], 2.3], [.88, 'orange', [2.6, 1.6, 8.4], [-1.4, 8.4, -1], [.3, -.2], [.2, -.34], 2.7], [1, 'orange', [3, 1.9, 8.2], [-1.4, 8.4, -1], [.3, -.2], [.2, -.34], 2.7]].map(([a, c, cam, tg, sh, ms, z]) =>
    ({ s: 'keys', a, pc: a ? c : 'white', cp: PLUGKEY, cam, tg, sh, m: { sh: ms, z }, bg: '#0b0d11', pool: .12, keys: 1, roll: Math.PI, col: two('white', c), pa: 'usbc', pb: 'usba' })),
  ...[['#8f1019', 'white', 'black', -5], ['#0b2fb3', 'white', 'yellow', -3], ['#b83a05', 'black', 'white', -1], ['#0a5a45', 'lime', 'black', 1], ['#43189c', 'cyan', 'pink', 3]].map(([bg, x, y, cy], i) =>
    ({ s: 'colors', a: i / 4, pc: ['black', 'yellow', 'white', 'lime', 'pink'][i], cp: OMEGA, cam: [-3 + i * 1.6, cy, 20.5], tg: [0, 1.4, .5], sh: [.42, -.03], m: { sh: [.03, -.2], z: 1.95 }, bg, pool: .16, col: i < 3 ? two(x, y) : i === 3 ? [W.lime, W.white, W.black, W.black] : [W.cyan, W.pink, W.white, W.yellow], pa: 'usbc', pb: 'usba' })),
  ...[[0, '#1b1d20', two('white', 'black'), 0], [.1, '#5a1018', two('white', 'orange'), 0], [.2, '#8f1019', two('white', 'yellow'), 0], [.42, '#0b2fb3', two('white', 'red'), .3], [.64, '#0a5a45', two('white', 'black'), .62], [.92, DARK, two('white', 'black'), 1.02], [1, DARK, two('white', 'black'), 1.02]].map(([a, bg, col, multi]) => {
    const g = Math.min(1, a / .92), cp = SNAKE(g), d = 19 + 9 * Math.min(1, g * 5) + 9 * g;
    return { s: 'length', a, pc: { 0: 'white', .1: 'orange', .2: 'yellow', .42: 'red', .64: 'lime' }[a] ?? 'orange', cp, tall: cp.map(([x, y, z]) => [-y, x * .92, z]), cam: [0, -1 - 4 * g, d], tg: [0, 0, 0], sh: [.38 + .03 * g, 0], m: { sh: [0, -.2], z: 2.45 - .6 * g }, bg, col, multi, pa: 'usbc', pb: 'usba' };
  }),
  { s: 'build', a: 0, pre: 1, pc: 'user', cp: HORSE, cam: [0, -2, 30], tg: [0, 1.3, .6], sh: [-.42, -.07], m: { sh: [.2, .63], z: 3.3 }, bg: GREY, col: 'user', pa: 'user', pb: 'user' },
];
// кольори рядів у фіналі сцени з довжиною
const ROWS = [['white', 'red'], ['black', 'yellow'], ['white', 'blue'], ['orange', 'black'], ['cyan', 'white'], ['violet', 'pink'], ['lime', 'black'], ['red', 'yellow'], ['white', 'black'], ['blue', 'cyan'], ['pink', 'white']];

const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const _a = new THREE.Color(), _b = new THREE.Color();

export class Stage {
  constructor(canvas, { still }) {
    this.canvas = canvas; this.still = still;
    this.lite = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0, 0);
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const sc = this.scene = new THREE.Scene();
    sc.environment = this.studio();
    this.cam = new THREE.PerspectiveCamera(30, 1, .1, 200);

    this.key = new THREE.DirectionalLight(0xffffff, 2.5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(this.lite ? 1024 : 2048);
    this.key.shadow.radius = 4; this.key.shadow.bias = -.0006; this.key.shadow.normalBias = .02;
    Object.assign(this.key.shadow.camera, { near: 1, far: 110 });
    sc.add(this.key, this.key.target);

    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .55, color: 0x000000 }));
    this.wall.position.z = -2.1; this.wall.receiveShadow = true; sc.add(this.wall);

    this.cable = new Cable(this.lite);
    sc.add(this.cable.mesh);
    this.plugs = [{}, {}];
    this.bare = [cut(), cut()];
    this.desk = new THREE.Group(); this.keys = new THREE.Group(); this.car = new THREE.Group(); this.props = {};
    const rim = new THREE.DirectionalLight(0xbfd2ff, 1.1); rim.position.set(14, 6, 5); sc.add(rim);
    sc.add(...this.bare, this.desk, this.keys, this.car);
    this.cable.setRows(ROWS.map(p => p.map(c => W[c])));

    this.user = { col: two('white', 'blue'), a: 'xlrm', b: 'xlrf', len: 1, shell: SHELL.black };
    this.uShell = new THREE.Color(SHELL.black);
    this.ends = [0, 1].map(i => ({ cur: this.user[i ? 'b' : 'a'], prev: this.user[i ? 'b' : 'a'], t: 1 }));
    this.uCol = this.user.col.map(c => new THREE.Color(c)); this.uLen = 1;
    this.ptr = [0, 0]; this.pp = [0, 0];
    this.pos = 0; this.first = true;
    this.S = { cp: Array.from({ length: 12 }, () => [0, 0, 0]), cam: [0, 0, 0], tg: [0, 0, 0], sh: [0, 0], col: [0, 1, 2, 3].map(() => new THREE.Color()), bg: new THREE.Color(), pc: new THREE.Color() };
    this.resize();
  }

  // Техніку будуємо, коли завантажився шрифт: на ній є написи
  gear() {
    reprint();
    const c = this.auto = car(); c.position.set(...PORT_AT).sub(c.port); this.car.add(c);
    this.desk.add(mixer()); this.keys.add(keyboard());
    for (const k in PROPS) { const g = this.props[k] = new THREE.Group(); g.add(PROPS[k][0]()); this.scene.add(g); g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.receiveShadow = true; }); }
    this.desk.visible = this.keys.visible = true; this.r.compile(this.scene, this.cam); this.measure();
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
    this.tall = w / h <= .85 || w <= 820;
    this.measure();
  }
  measure() {
    const vh = innerHeight;
    this.marks = FRAMES.map(f => {
      const e = document.getElementById(f.s), r = e.getBoundingClientRect(), top = r.top + scrollY;
      return f.pre ? top - vh : top + f.a * Math.max(0, r.height - vh);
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
    const S = this.S, g = k => lerp(A[k] ?? BASE[k], B[k] ?? BASE[k], t);
    for (const k of ['front', 'swing', 'gap', 'fov', 'desk', 'keys', 'car', 'dock', 'roll', 'multi', 'pool']) S[k] = g(k);
    S.swap = ['pa', 'pb'].map((k, i) => {
      const e = this.ends[i], n = f => f[k] === 'user' ? e.cur : f[k];
      return B[k] === 'user' && t > .97 ? [e.prev, e.cur, e.t] : [n(A), n(B), t];
    });
    const grow = (f, j, c) => this.tall && f.tall ? f.tall[j][c] : f.s === 'build' ? f.cp[j][c] * (c < 2 ? .8 + .25 * this.uLen / 3 : 1) : f.cp[j][c];
    for (let j = 0; j < 12; j++) for (let c = 0; c < 3; c++) S.cp[j][c] = lerp(grow(A, j, c), grow(B, j, c), t);
    for (let c = 0; c < 3; c++) { S.cam[c] = lerp(A.cam[c], B.cam[c], t); S.tg[c] = lerp(A.tg[c], B.tg[c], t); }
    const sh = f => this.tall ? f.m.sh : f.sh, z = f => this.tall ? f.m.z : Math.max(1, 1.7 * this.h / this.w);
    S.sh[0] = lerp(sh(A)[0], sh(B)[0], t); S.sh[1] = lerp(sh(A)[1], sh(B)[1], t); S.z = lerp(z(A), z(B) * (B.s === 'build' ? (this.tall ? .3 + .7 * this.uZoom : this.uZoom) : 1), t);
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

  place(obj, last, off, spin) {
    const p = this._p ??= new THREE.Vector3(), o = this._o ??= new THREE.Vector3();
    const x = this._x ??= new THREE.Vector3(), y = this._y ??= new THREE.Vector3(), m = this._m ??= new THREE.Matrix4();
    this.cable.end(last, p, o);
    x.crossVectors(y.set(0, 0, 1), o).normalize(); y.crossVectors(o, x);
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
    this.first = false;
    const S = this.sample(this.pos), C = this.cable, U = C.u;

    const live = this.still ? 0 : 1;
    this.pp[0] = lerp(this.pp[0], this.ptr[0], .06); this.pp[1] = lerp(this.pp[1], this.ptr[1], .06);
    C.pts.forEach((p, j) => p.set(
      S.cp[j][0] + Math.sin(time * .7 + j * .8) * .05 * live,
      S.cp[j][1] + Math.sin(time * .6 + j * 1.1) * .06 * live,
      S.cp[j][2] + Math.sin(time * .5 + j * .7) * .09 * live));
    C.update();
    U.uFront.value = S.front; U.uSwing.value = S.swing * Math.min(1, (1.05 - S.front) * 5); U.uGap.value = S.gap;
    U.uTime.value = this.still ? 0 : time; U.uMulti.value = S.multi;
    C.colors.forEach((c, i) => c.copy(S.col[i]));
    inlay.color.copy(S.col[2]); paint(S.pc);
    for (const b of this.bare) b.children.forEach((g, k) => g.children[0].material.color.copy(S.col[k]));
    const jogs = this.desk.children[0]?.jogs; if (jogs && !this.still && S.desk > .01) jogs.forEach((j, i) => { j.children[1].rotation.z = -time * (i ? .9 : 1.3); });

    // роз'єми: старий робить повний оберт і від'їжджає, новий так само приходить
    const build = S.to.s === 'build', user = build && S.t > .97, idle = build ? (time * .55 % (Math.PI * 2)) * live * S.t : 0, c01 = v => Math.min(1, Math.max(0, v));
    S.swap.forEach(([from, to, t], i) => {
      const P = this.plugs[i], vis = i === 0 || S.front > .98;
      for (const k in P) { P[k].visible = false; P[k].scale.setScalar(1); }
      const get = k => { if (!P[k]) this.scene.add(P[k] = BUILD[k]()); P[k].visible = vis; return P[k]; };
      let bare = 0;
      if (from === to) this.place(get(to), i, 0, idle + (i ? 0 : S.roll));
      else if (user) { // конвеєр: старий спокійно від'їжджає вбік, новий підкочується з іншого боку
        const dir = this.ends[i].dir || 1, a = c01(t / .62), b = c01((t - .36) / .64);
        const s1 = ease(c01((a - .2) / .8)), s2 = 1 - ease(c01(b / .74));
        if (a < 1) { const o = get(from); this.place(o, i, 1.7 * ease(c01(a / .4)), idle + ease(a) * 4.4); o.position.x -= dir * s1 * 6.5; o.scale.setScalar(Math.max(.001, 1 - s1)); }
        if (b > 0) { const o = get(to); this.place(o, i, 1.7 * (1 - ease(c01((b - .55) / .45))), idle - (1 - ease(b)) * 4.4); o.position.x += dir * s2 * 6.5; o.scale.setScalar(Math.max(.001, 1 - s2)); }
        bare = t > .04 && t < .97;
      } else {
        const out = t < .5, a = out ? t * 2 : 2 - t * 2, k = out ? from : to;
        if (a < .995) this.place(get(k), i, 10 * Math.pow(a, 2.3), (out ? 1 : -1) * ease(c01(a * 1.12)) * Math.PI * 2);
        bare = t > .01 && t < .99;
      }
      this.bare[i].visible = !!(vis && bare) && to !== 'none';
      if (this.bare[i].visible) C.placeBare(this.bare[i], i);
    });

    // машина: кільце порту зеленіє, смуга на борту заповнюється
    this.car.visible = S.car > .005; this.car.position.set(0, (1 - S.car) * -70, (1 - S.car) * -20);
    if (this.auto && this.car.visible) {
      const on = c01(S.dock * 6 - 5), p = live ? .72 + .28 * Math.sin(time * 3) : 1;
      this.auto.ring.color.set(0xffffff).lerp(_a.copy(S.col[2]).multiplyScalar(1.5), on).multiplyScalar(on ? p : .8); this.auto.strip.color.copy(this.auto.ring.color);
      this.auto.line.visible = on > .01; this.auto.line.material.color.copy(S.col[2]).multiplyScalar(1.7);
      const n = this.auto.line.geometry.index.count; this.auto.line.geometry.setDrawRange(0, Math.floor(n * on * (live ? .12 + .88 * ease((time * .22) % 1) : 1) / 36) * 36);
    }
    // техніка за роз'ємом
    for (const k in this.props) {
      const g = this.props[k], [, pos, rot, sc, mp] = PROPS[k], A = S.from, B = S.to, t = ease(S.t);
      const w = (A.s === 'plugs' && A.pa === k ? 1 - t : 0) + (B.s === 'plugs' && B.pa === k ? t : 0);
      g.visible = w > .01; if (!g.visible) continue;
      const q = this.tall ? mp : pos, side = B.pa === k && A.pa !== k ? 1 : -1;
      g.position.set(q[0] + side * (1 - w) * 7, q[1] - (1 - w) * 13, q[2]); g.rotation.set(rot[0], rot[1] + (1 - w) * side * 1.5 + Math.sin(time * .4) * .07 * live, rot[2]); g.scale.setScalar(sc * (this.tall ? .92 : 1));
    }
    // неон клавіатури дихає кольором кабелю
    const kb = this.keys.children[0];
    if (kb && S.keys > .01) { const p = live ? .78 + .3 * Math.sin(time * 2.4) + .1 * Math.sin(time * 7.3) : 1; kb.neon[0].color.copy(S.col[2]).multiplyScalar(1.5 * p); kb.neon[1].color.copy(S.col[2]).multiplyScalar(.75 * p); kb.neon[2].color.copy(S.col[2]).multiplyScalar(1.9 * p); }

    this.desk.visible = S.desk > .005; this.keys.visible = S.keys > .005;
    this.desk.position.y = (1 - S.desk) * -34; this.keys.position.y = (1 - S.keys) * -30;
    this.desk.position.z = -.35 - (1 - S.desk) * 6; this.keys.position.z = -.7 - (1 - S.keys) * 6;
    this.wall.position.z = -2.1 - Math.max(S.desk, S.keys) * 2 - S.car * 40;

    const cam = this.cam;
    cam.fov = S.fov; cam.aspect = this.w / this.h;
    const px = this.pp[0] * live, py = this.pp[1] * live;
    cam.position.set(...S.cam).sub(_v.set(...S.tg)).multiplyScalar(S.z);
    const d = cam.position.length();
    cam.position.x += px * d * .05; cam.position.y -= py * d * .05;
    cam.position.add(_v); cam.lookAt(_v);
    cam.setViewOffset(this.w, this.h, -S.sh[0] * this.w / 2, S.sh[1] * this.h / 2, this.w, this.h);

    const r = Math.min(46, d * .62);
    this.key.target.position.copy(_v);
    this.key.position.set(_v.x - 9 * (1 + S.car), _v.y + 13 * (1 + S.car), _v.z + 20 * (1 + S.car));
    const q = this.key.shadow.camera;
    if (Math.abs((q.right || 0) - r) > .01) { q.left = q.bottom = -r; q.right = q.top = r; q.updateProjectionMatrix(); }
    this.r.render(this.scene, cam);
    return S;
  }

}
const _v = new THREE.Vector3();
