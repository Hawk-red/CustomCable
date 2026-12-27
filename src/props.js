// Декорації: електромобіль для першої сцени і техніка за роз'ємами. Усе власного дизайну, без логотипів.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const phys = o => new THREE.MeshPhysicalMaterial(o), basic = (color, o) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
const mesh = (g, m) => new THREE.Mesh(g, m);
const body = phys({ color: 0x24272c, metalness: .5, roughness: .42, clearcoat: .4 }), metal = phys({ color: 0x8d9299, metalness: 1, roughness: .28 }), soft = phys({ color: 0x141518, roughness: .75 }), rbox = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 5, r), m);
const lathe = (p, m, s = 64) => mesh(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), s), m);
const FONT = 'Geo, "Helvetica Neue", Arial, sans-serif';
export function draw(w, h, f, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false, ...o });
}
// плавна крива через опорні точки без хвиль (монотонний кубічний сплайн)
const key = K => {
  const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { let i = 0; while (i < n - 2 && x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = Math.min(1, Math.max(0, (x - K[i][0]) / h)), a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * K[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * K[i + 1][1] + (b - a) * h * m[i + 1]; };
};

/* ---------- електромобіль: 60 одиниць завдовжки, корма на x = 0, борт дивиться на +Z ---------- */
const W = key([[-.6, 9.4], [2, 10.4], [8, 11.3], [18, 11.5], [44, 11.5], [52, 11.2], [57, 10], [60.6, 7.2]]);
const LOW = key([[-.6, 5.6], [2, 4.4], [6, 3], [12, 2.5], [48, 2.4], [56, 2.7], [60.6, 4]]);
const DECK = key([[-.6, 11.3], [1.2, 12.1], [6, 12.5], [20, 12.3], [36, 11.8], [44, 11], [52, 9.6], [57.5, 7.9], [60.6, 6.2]]);
const ROOF = key([[1.5, 12], [6, 13.5], [13, 15.7], [21, 17.3], [28, 17.7], [34, 17], [40, 14.9], [48, 11.1]]);
function section(x) { // від порога до осі даху, [z, y]
  const w = W(x), a = LOW(x), d = DECK(x), h = d - a;
  return new THREE.SplineCurve([[.9 * w, a], [.97 * w, a + h * .12], [w, a + h * .36], [.99 * w, a + h * .58], [.955 * w, a + h * .78], [.87 * w, a + h * .925], [.66 * w, d - .02], [.34 * w, d + .12], [0, d + .16]].map(p => new THREE.Vector2(...p)));
}
function cabin(x) {
  const w = W(x), d = DECK(x) - .9, r = Math.max(ROOF(x), d + .02), k = r - d;
  return new THREE.SplineCurve([[.885 * w, d], [.845 * w, d + k * .3], [.79 * w, d + k * .6], [.72 * w, d + k * .85], [.6 * w, d + k * .965], [.32 * w, r + .02], [0, r + .06]].map(p => new THREE.Vector2(...p)));
}
function skin(f, x0, x1, nx, nu, mat) {
  const P = [], I = [], row = 2 * nu + 1;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, s = f(x).getPoints(nu);
    for (let j = 0; j < row; j++) { const p = j <= nu ? s[j] : s[2 * nu - j]; P.push(x, p.y, j <= nu ? p.x : -p.x); }
    if (i) for (let j = 0; j < row - 1; j++) { const a = (i - 1) * row + j, b = a + row; I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
const onSide = (x, u, k = 1.004) => { const p = section(x).getPoint(u); return new THREE.Vector3(x, p.y, p.x * k); };
const tubeAlong = (pts, r, mat, seg = 80) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6), mat);
const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const PORT = { x: 5.4, u: .53 };

export function car() {
  const g = new THREE.Group(), paint = phys({ color: 0x59606a, metalness: .85, roughness: .3, clearcoat: 1, clearcoatRoughness: .05, side: 2 });
  const glass = phys({ color: 0x07090c, roughness: .06, metalness: .2, clearcoat: 1, side: 2 }), seam = basic(0x050608), dark = phys({ color: 0x0b0c0e, roughness: .7, side: 2 });
  g.add(skin(section, -.6, 60.6, 140, 30, paint), skin(cabin, 1.8, 47.8, 140, 26, glass));
  for (const [x, f] of [[-.6, -1], [60.6, 1]]) { const s = section(x).getPoints(30), sh = new THREE.Shape([...s, ...s.slice(0, -1).reverse().map(p => new THREE.Vector2(-p.x, p.y))]), m = mesh(new THREE.ShapeGeometry(sh), paint); m.rotation.y = f * Math.PI / 2; m.position.x = x; g.add(m); }
  add(g, mesh(new THREE.BoxGeometry(46, 1.6, 18), dark), 29.5, 2.6, 0);
  // двері, ручки, лінія скла
  for (const x of [21, 34.5, 45]) g.add(tubeAlong(range(10, t => onSide(x + (x < 30 ? -1.4 : .6) * (1 - t), .08 + t * .68)), .045, seam));
  g.add(tubeAlong(range(30, t => onSide(12 + 33 * t, .8, 1.006)), .07, phys({ color: 0x22252a, roughness: .3 })));
  for (const x of [23.5, 37]) { const h = mesh(new RoundedBoxGeometry(3.2, .34, .12, 3, .05), paint), p = onSide(x, .6); h.position.copy(p); g.add(h); }
  // дах у колір кузова, стійки і молдинг
  const top = (x, u, k = 1.006) => { const p = cabin(x).getPoint(u); return new THREE.Vector3(x, p.y * 1.001, p.x * k); };
  g.add(tubeAlong(range(60, t => top(2.6 + 44.6 * t, .5)), .3, paint, 160), tubeAlong(range(10, t => top(29.5 - 1.2 * t, .02 + .48 * t)), .34, body), tubeAlong(range(10, t => top(14.5 + 2.4 * t, .02 + .48 * t)), .5, paint));
  g.add(tubeAlong(range(50, t => top(3 + 44 * t, .015, 1.012)), .1, metal, 160));
  // колеса
  const tyre = phys({ color: 0x0a0b0c, roughness: .8 }), rim = phys({ color: 0x8b9097, metalness: 1, roughness: .28 }), arch = basic(0x020203);
  for (const x of [11.6, 48.2]) {
    const z = W(x) + .04; add(g, mesh(new THREE.CircleGeometry(5.15, 64), arch), x, 4.6, z);
    const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(3.75, .78, 20, 80), tyre), mesh(new THREE.CircleGeometry(3.4, 64), phys({ color: 0x111215, roughness: .5 })), mesh(new THREE.TorusGeometry(3.12, .16, 12, 80), rim));
    for (let i = 0; i < 10; i++) { const s = mesh(new RoundedBoxGeometry(.5, 2.9, .3, 2, .1), rim), a = i / 10 * Math.PI * 2; s.position.set(Math.sin(a) * 1.65, Math.cos(a) * 1.65, .2); s.rotation.z = -a + .18; w.add(s); }
    w.add(mesh(new THREE.SphereGeometry(.62, 24, 12), rim)); add(g, w, x, 4.35, z + .16);
  }
  // світло
  const red = basic(0xff1c12), white = basic(0xf2f7ff);
  g.add(tubeAlong([...range(12, t => onSide(3.6 - 4 * t, .72, 1.006)), ...range(14, t => new THREE.Vector3(-.72, section(-.6).getPoint(.72).y, section(-.6).getPoint(.72).x * (1 - 2 * t)))], .16, red, 160));
  g.add(tubeAlong(range(14, t => onSide(54.4 + 6 * t, .74, 1.006)), .15, white));
  // смуга заряду вздовж борта: заповнюється, поки кабель підключений
  const line = tubeAlong(range(40, t => onSide(15.8 + 27.6 * t, .16, 1.008)), .11, basic(0xffffff), 200);
  const rail = tubeAlong(range(40, t => onSide(15.8 + 27.6 * t, .16, 1.004)), .1, basic(0x1c1f24), 200); g.add(rail, line);
  // порт зарядки
  const p = onSide(PORT.x, PORT.u, 1), port = new THREE.Group(), q = onSide(PORT.x + .4, PORT.u, 1), v = onSide(PORT.x, PORT.u + .04, 1);
  const n = q.clone().sub(p).cross(v.clone().sub(p)).normalize(); port.position.copy(p); port.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  const ring = basic(0xffffff); add(port, mesh(new RoundedBoxGeometry(2.9, 2.5, .1, 4, .05), seam), 0, 0, .02); add(port, mesh(new THREE.TorusGeometry(1.02, .06, 12, 64), ring), 0, 0, .12).scale.set(1.16, .92, 1);
  const flap = mesh(new RoundedBoxGeometry(2.9, .14, 2.3, 4, .06), paint); flap.position.set(0, 1.62, 1.0); flap.rotation.x = -.35; port.add(flap); g.add(port);
  // тінь під машиною
  const sh = mesh(new THREE.PlaneGeometry(82, 40), draw(256, 128, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.55, 'rgba(0,0,0,.7)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.setTransform(1, 0, 0, .5, 0, 32); x.fillStyle = r; x.fillRect(0, -64, w, h * 2); }, { transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; add(g, sh, 30, .02, 2);
  // стійка зарядки
  const post = new THREE.Group(); post.add(mesh(new RoundedBoxGeometry(5.4, 19, 3.4, 6, .7), phys({ color: 0x1b1d21, roughness: .35, clearcoat: 1 })));
  const strip = add(post, mesh(new RoundedBoxGeometry(.24, 15.5, .1, 3, .05), basic(0xffffff)), -1.7, 0, 1.72);
  add(post, mesh(new THREE.PlaneGeometry(2.6, 3.4), draw(208, 272, (x, w, h) => { x.fillStyle = '#050607'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#eef2f5'; x.font = '500 66px ' + FONT; x.fillText('82 %', w / 2, 120); x.fillStyle = '#8f969d'; x.font = '400 26px ' + FONT; x.fillText('Custom', w / 2, 190); x.fillText('Cable', w / 2, 222); })), .7, 4.6, 1.72);
  add(g, post, -16.5, 9.5, 6);
  g.traverse(o => { if (o.isMesh && o.material !== arch && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
  return Object.assign(g, { port: p, ring, line, strip: strip.material, n });
}

/* ---------- техніка на задньому плані ---------- */
const grille = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#d5d8dc'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 32); x.moveTo(32, 0); x.lineTo(0, 32); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(34, 14); t.colorSpace = THREE.SRGBColorSpace; return phys({ map: t, metalness: .9, roughness: .35 }); })();

function mic() {
  const g = new THREE.Group(); // студійний конденсаторний мікрофон у підвісі
  g.add(lathe([[0, -4.4], [1.15, -4.4], [1.3, -4.2], [1.42, -3.4], [1.42, .3], [1.5, .4], [1.5, .75], [0, .75]], body), lathe([[1.46, .75], [1.52, 1.2], [1.52, 2.9], [1.3, 3.8], [.8, 4.35], [0, 4.5]], grille));
  add(g, mesh(new THREE.TorusGeometry(1.53, .07, 12, 64), metal), 0, .78).rotation.x = Math.PI / 2; add(g, mesh(new THREE.TorusGeometry(1.53, .06, 12, 64), metal), 0, 2.1).rotation.x = Math.PI / 2;
  for (const y of [-2.9, -.4]) add(g, mesh(new THREE.TorusGeometry(2.5, .13, 14, 72), metal), 0, y).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = a + .4; g.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 2.5, i % 2 ? -.4 : -2.9, Math.sin(a) * 2.5), new THREE.Vector3(Math.cos(b) * 1.42, -1.65, Math.sin(b) * 1.42)), 1, .06, 6), soft)); }
  add(g, mesh(new THREE.CylinderGeometry(.22, .22, 9, 20), metal), 2.6, -6.6, 0); add(g, mesh(new THREE.CircleGeometry(.12, 20), basic(0x46e08a)), 0, -.6, 1.44); return g;
}
function phones() {
  const g = new THREE.Group();
  const band = mesh(new THREE.TorusGeometry(3.5, .34, 16, 90, Math.PI * 1.06), body); band.rotation.z = -.03 * Math.PI; band.scale.z = 2.3; g.add(band);
  const pad = mesh(new THREE.TorusGeometry(3.2, .3, 16, 60, Math.PI * .6), soft); pad.rotation.z = Math.PI * .2; pad.scale.z = 2.2; g.add(pad);
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.add(lathe([[0, .95], [1.5, .95], [1.95, .6], [2, 0], [1.7, -.25]].reverse(), body), lathe([[0, .97], [.95, .97], [1.02, .93]].reverse(), metal));
    add(c, mesh(new THREE.TorusGeometry(1.42, .62, 20, 60), soft), 0, -.6).rotation.x = Math.PI / 2; c.rotation.z = s * -Math.PI / 2 - s * .06; c.scale.set(1.15, 1, .95); add(g, c, s * 3.35, -2.1, 0);
    add(g, rbox(.3, 2.5, .5, .1, metal), s * 3.62, .15, 0);
  }
  return g;
}
function speaker() {
  const g = new THREE.Group(); g.add(rbox(7, 11, 6, .5, body)); const cone = phys({ color: 0x17191c, roughness: .55, side: 2 }), y = phys({ color: 0xc99a3a, metalness: .4, roughness: .4, side: 2 });
  const put = (r, yy, c) => { const d = new THREE.Group(); d.add(lathe([[r * .28, -.9], [r * .8, -.1]], c), lathe([[r * .78, -.1], [r * .88, .16], [r * .98, 0]], soft), lathe([[r * .98, .02], [r * 1.12, .1], [r * 1.14, -.05]], metal), lathe([[r * .3, -.86], [r * .2, -.62], [0, -.55]], c)); d.rotation.x = Math.PI / 2; add(g, d, 0, yy, 3.06); };
  put(2.5, -1.9, y); put(1.05, 2.9, cone); add(g, mesh(new THREE.CircleGeometry(.12, 20), basic(0x46e08a)), 2.6, 4.7, 3.02); return g;
}
function tv() {
  const g = new THREE.Group(); g.add(rbox(20, 11.4, .5, .18, body));
  add(g, mesh(new THREE.PlaneGeometry(19.7, 11.1), draw(1024, 576, (x, w, h) => {
    const b = x.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#12062e'); b.addColorStop(.5, '#5c1a72'); b.addColorStop(1, '#f0722a'); x.fillStyle = b; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, h * (.38 + k * .09) + Math.sin(i * .006 + k * 1.1) * (56 - k * 5) + Math.sin(i * .017 + k) * 12); x.lineTo(w, h); x.fillStyle = `rgba(${20 + k * 6},${8 + k * 3},${50 - k * 5},.5)`; x.fill(); }
    x.fillStyle = '#ffd9a8'; x.beginPath(); x.arc(w * .68, h * .3, 46, 0, 7); x.fill();
  })), 0, 0, .26); add(g, rbox(.5, 3, .5, .1, metal), 0, -7, -.3); add(g, rbox(7, .25, 3.4, .1, metal), 0, -8.4, 0); return g;
}
function laptop() {
  const g = new THREE.Group(), lid = new THREE.Group(), al = phys({ color: 0x6d7177, metalness: 1, roughness: .34 }); g.add(rbox(13, .42, 9, .18, al)); add(g, rbox(11.6, .06, 4.2, .03, soft), 0, .22, -1.4); add(g, rbox(4.4, .05, 2.6, .02, body), 0, .22, 2.8);
  lid.add(add(new THREE.Group(), rbox(13, 8.8, .26, .12, al), 0, 4.4, 0).parent); add(lid, mesh(new THREE.PlaneGeometry(12.5, 8.2), draw(1000, 656, (x, w, h) => {
    x.fillStyle = '#0d1016'; x.fillRect(0, 0, w, h); x.fillStyle = '#171b24'; x.fillRect(0, 0, 210, h); for (let i = 0; i < 7; i++) { x.fillStyle = i === 1 ? '#3b6cff' : '#2a303d'; x.beginPath(); x.roundRect(28, 50 + i * 58, 150, 26, 8); x.fill(); }
    x.lineWidth = 6; ['#3b6cff', '#ff8a3d'].forEach((c, k) => { x.strokeStyle = c; x.beginPath(); for (let i = 0; i < 70; i++) x.lineTo(260 + i * 10, 300 - k * 40 - Math.sin(i * .13 + k) * 60 - i * 1.6); x.stroke(); }); for (let i = 0; i < 12; i++) { x.fillStyle = '#2b3550'; const v = 40 + Math.abs(Math.sin(i * 1.7)) * 110; x.fillRect(262 + i * 58, 600 - v, 34, v); }
  })), 0, 4.4, .14); lid.position.set(0, .1, -4.4); lid.rotation.x = -.28; g.add(lid); return g;
}
function phone() {
  const g = new THREE.Group(); g.add(rbox(6, 12.4, .7, .34, metal)); g.children[0].scale.set(1, 1, 1);
  const s = mesh(new THREE.ShapeGeometry((() => { const p = new THREE.Shape(), x = 2.86, y = 6.06, r = .7; p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.absarc(x - r, -y + r, r, -Math.PI / 2, 0); p.lineTo(x, y - r); p.absarc(x - r, y - r, r, 0, Math.PI / 2); p.lineTo(-x + r, y); p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); p.lineTo(-x, -y + r); p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return p; })()), draw(572, 1212, (x, w, h) => {
    const b = x.createLinearGradient(0, 0, w * .6, h); b.addColorStop(0, '#0a1a4a'); b.addColorStop(.6, '#183fb8'); b.addColorStop(1, '#ff6fae'); x.fillStyle = b; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 150px ' + FONT; x.fillText('12:40', w / 2, 330);
    x.fillStyle = '#050608'; x.beginPath(); x.arc(w / 2, 58, 17, 0, 7); x.fill(); x.lineWidth = 16; x.strokeStyle = '#ffffff33'; x.beginPath(); x.arc(w / 2, 740, 120, 0, 7); x.stroke(); x.strokeStyle = '#5bf08f'; x.lineCap = 'round'; x.beginPath(); x.arc(w / 2, 740, 120, -1.57, 3.6); x.stroke(); x.fillStyle = '#fff'; x.font = '500 72px ' + FONT; x.fillText('82%', w / 2, 765);
  })); const uv = s.geometry.attributes.uv, p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.72 + .5, p.getY(i) / 12.12 + .5); add(g, s, 0, 0, .36); return g;
}
// [модель, позиція, поворот, масштаб, позиція на телефоні]
export const PROPS = {
  xlrm: [mic, [5.4, 2.2, -7], [.1, -.35, -.28], .95, [1.2, 5, -9]], jack: [phones, [5.8, 1.6, -7], [.1, -.55, .06], 1.05, [.6, 4.6, -9]], rca: [speaker, [6, 1.4, -8], [.02, -.5, 0], .85, [1.4, 4.4, -11]],
  hdmi: [tv, [5.4, 2.6, -12], [0, -.32, 0], .85, [.6, 2.6, -15]], usbc: [laptop, [5.2, -.6, -8], [.32, -.5, 0], .82, [.6, 1.6, -11]], lightning: [phone, [5.4, 1.8, -7], [-.08, -.5, -.12], .78, [1.2, 3.6, -10]],
};
