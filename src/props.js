// Декорації: електромобіль для першої сцени і техніка за роз'ємами. Логотипів немає.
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
const tubeAlong = (pts, r, mat, seg = 80) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8), mat);

/* ---------- електромобіль: корма ліворуч, борт дивиться на +Z, земля на y = 0 ---------- */
export const SIZE = 12.6; // одиниць сцени в метрі
export function car(M) {
  const g = new THREE.Group(), shell = new THREE.Group(); shell.scale.setScalar(SIZE); shell.rotation.y = Math.PI / 2; g.add(shell);
  const paint = phys({ color: 0xcdd3da, metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .04 });
  const mat = {
    paint, trim: phys({ color: 0x15171a, metalness: .6, roughness: .3, clearcoat: 1 }), glass: phys({ color: 0x050709, metalness: .1, roughness: .05, clearcoat: 1 }), black: phys({ color: 0x0a0b0c, roughness: .6, side: 2 }),
    red: basic(0xff2418), white: basic(0xf4f8ff), amber: basic(0x7a2c08), mirror: phys({ color: 0x9aa3ad, metalness: 1, roughness: .08 }),
    rim: phys({ color: 0x24272b, metalness: .9, roughness: .3, clearcoat: 1 }), rim2: phys({ color: 0xc9ced5, metalness: 1, roughness: .22 }), tyre: phys({ color: 0x0c0d0e, roughness: .85 }), disc: phys({ color: 0x8c9196, metalness: 1, roughness: .35 }), brake: phys({ color: 0x84d600, roughness: .4, clearcoat: 1 }),
  };
  const solid = [];
  for (const k of ['paint', 'trim', 'glass', 'black', 'red', 'white', 'amber', 'mirror']) { const m = mesh(M['c_' + k], mat[k]); shell.add(m); if (k === 'paint' || k === 'trim' || k === 'black') solid.push(m); }
  const wheels = [];
  for (const [x, z] of [[-.98, 1.49], [.98, 1.49], [-.98, -1.31], [.98, -1.31]]) {
    const w = new THREE.Group(), r = new THREE.Group(); w.position.set(x, .38, z); if (x > 0) w.rotation.y = Math.PI; w.add(r, mesh(M.w_brake, mat.brake));
    for (const k of ['rim', 'rim2', 'tyre', 'disc']) r.add(mesh(M['w_' + k], mat[k])); r.userData.s = x > 0 ? 1 : -1; wheels.push(r); shell.add(w);
  }
  // промінь на борт: знаходимо точку і нормаль для порту та світлової смуги
  g.updateMatrixWorld(true); const ray = new THREE.Raycaster();
  const side = (x, y, only = solid) => { ray.set(new THREE.Vector3(x, y, 40), new THREE.Vector3(0, 0, -1)); const h = ray.intersectObjects(only)[0]; return h && { p: h.point, n: h.face.normal.clone().transformDirection(shell.matrixWorld) }; };
  const hit = side(...PORT), port = new THREE.Group(), ring = basic(0xffffff); port.position.copy(hit.p); port.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.n);
  add(port, mesh(new RoundedBoxGeometry(2.9, 2.7, .5, 5, .24), phys({ color: 0x08090a, roughness: .45 })), 0, 0, .02);
  add(port, mesh(new THREE.TorusGeometry(1.2, .085, 14, 72), ring), 0, 0, .3); add(port, mesh(new THREE.CircleGeometry(1.1, 48), basic(0x020203)), 0, 0, .285);
  const flap = mesh(new RoundedBoxGeometry(2.9, 2.7, .2, 5, .09), paint); flap.position.set(-1.95, 0, 1.45); flap.rotation.y = 1.72; port.add(flap); g.add(port);
  // світлова смуга на порозі заповнюється під час заряджання
  const pts = []; for (let i = 0; i <= 40; i++) { const h = side(-9.5 + 21.5 * i / 40, 3.5); if (h) pts.push(h.p.addScaledVector(h.n, .06)); }
  const line = tubeAlong(pts, .13, basic(0xffffff), 200), rail = tubeAlong(pts, .1, basic(0x1a1d21), 120); g.add(rail, line);
  // номерний знак
  const plate = mesh(new THREE.PlaneGeometry(5.6, 1.25), draw(560, 125, (x, w, h) => { x.fillStyle = '#eef0f2'; x.beginPath(); x.roundRect(0, 0, w, h, 18); x.fill(); x.fillStyle = '#0c0d0f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 62px ' + FONT; x.fillText('CUSTOM CABLE', w / 2, h / 2 + 5); }, { transparent: true })); plate.rotation.y = -Math.PI / 2; plate.position.set(-1.96 * SIZE, .34 * SIZE, 0); g.add(plate);
  // підлога і м'яка тінь
  const sh = mesh(new THREE.PlaneGeometry(76, 44), draw(256, 128, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.6, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.setTransform(1, 0, 0, .5, 0, 32); x.fillStyle = r; x.fillRect(0, -64, w, h * 2); }, { transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; add(g, sh, 3, .03, 0);
  // стійка зарядки
  const post = new THREE.Group(); post.add(mesh(new RoundedBoxGeometry(5.4, 19, 3.4, 6, .7), phys({ color: 0x1b1d21, roughness: .35, clearcoat: 1 })));
  const strip = add(post, mesh(new RoundedBoxGeometry(.24, 15.5, .1, 3, .05), basic(0xffffff)), -1.7, 0, 1.72);
  add(post, mesh(new THREE.PlaneGeometry(2.6, 3.4), draw(208, 272, (x, w, h) => { x.fillStyle = '#050607'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#eef2f5'; x.font = '500 66px ' + FONT; x.fillText('82 %', w / 2, 120); x.fillStyle = '#8f969d'; x.font = '400 26px ' + FONT; x.fillText('Custom', w / 2, 190); x.fillText('Cable', w / 2, 222); })), .7, 4.6, 1.72);
  post.position.set(...POST); const all = new THREE.Group(); all.add(g, post);
  all.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
  return Object.assign(all, { auto: g, post, port: hit.p, ring, line, strip: strip.material, n: hit.n, wheels });
}
// місце порту на борту (уздовж машини, висота) і стійки
export const PORT = [-21.4, 10.4], POST = [-43, 9.5, 9];

/* ---------- техніка на задньому плані ---------- */
const grille = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#d5d8dc'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 32); x.moveTo(32, 0); x.lineTo(0, 32); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(34, 14); t.colorSpace = THREE.SRGBColorSpace; return phys({ map: t, metalness: .9, roughness: .35 }); })();

function mic() {
  const g = new THREE.Group(); // студійний конденсаторний мікрофон у підвісі
  g.add(lathe([[0, -4.4], [1.15, -4.4], [1.3, -4.2], [1.42, -3.4], [1.42, .3], [1.5, .4], [1.5, .75], [0, .75]], body), lathe([[1.46, .75], [1.52, 1.2], [1.52, 2.9], [1.3, 3.8], [.8, 4.35], [0, 4.5]], grille));
  add(g, mesh(new THREE.TorusGeometry(1.53, .07, 12, 64), metal), 0, .78).rotation.x = Math.PI / 2; add(g, mesh(new THREE.TorusGeometry(1.53, .06, 12, 64), metal), 0, 2.1).rotation.x = Math.PI / 2;
  for (const y of [-2.9, -.4]) add(g, mesh(new THREE.TorusGeometry(2.5, .13, 14, 72), metal), 0, y).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = a + .4; g.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 2.5, i % 2 ? -.4 : -2.9, Math.sin(a) * 2.5), new THREE.Vector3(Math.cos(b) * 1.42, -1.65, Math.sin(b) * 1.42)), 1, .06, 6), soft)); }
  add(g, mesh(new THREE.CylinderGeometry(.22, .22, 4.6, 20), metal), 2.6, -4.6, 0); add(g, mesh(new THREE.CircleGeometry(.12, 20), basic(0x46e08a)), 0, -.6, 1.44); return g;
}
function phones(M) {
  const g = new THREE.Group(), H = { soft: { color: 0x202226, roughness: .8 }, body: { color: 0xd3d7dc, roughness: .3, metalness: .25, clearcoat: .8 }, band: { color: 0x33363c, roughness: .5 }, metal: { color: 0xc9a24a, roughness: .22, metalness: 1 } };
  for (const k in H) g.add(mesh(M['h_' + k], phys(H[k]))); g.add(mesh(M.h_glow, basic(0xc9a24a))); g.children.forEach(m => m.position.set(0, -1.39, -.54)); return g;
}
function speaker() {
  const g = new THREE.Group(), wood = phys({ color: 0x1b1d20, roughness: .38, metalness: .1, clearcoat: .7 }), front = phys({ color: 0x24272b, roughness: .55 }), y = phys({ color: 0xd9a93c, metalness: .25, roughness: .42, side: 2 }), dome = phys({ color: 0x9aa0a7, metalness: 1, roughness: .25, side: 2 });
  add(g, rbox(7.4, 12, 6.2, .45, wood), 0, 0, -.5);
  const sh = new THREE.Shape(); sh.moveTo(-3.45, -5.75); sh.lineTo(3.45, -5.75); sh.lineTo(3.45, 5.75); sh.lineTo(-3.45, 5.75); for (const [r, yy] of [[2.55, -1.7], [1.02, 3.05]]) { const h = new THREE.Path(); h.absarc(0, yy, r * .99, 0, 7, true); sh.holes.push(h); }
  const plate = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 3, curveSegments: 48 }); add(g, mesh(plate, front), 0, 0, 2.55);
  const put = (r, yy, c, d) => { const o = new THREE.Group(); o.add(lathe([[r * .26, -.95], [r * .55, -.62], [r * .8, -.12]], c), lathe([[r * .78, -.14], [r * .84, .16], [r * .92, .24], [r, .05]], soft), lathe([[r, .06], [r * 1.04, .14], [r * 1.17, .12], [r * 1.18, -.05]], metal), lathe([[r * .32, -.88], [r * .28, -.62], [r * .16, -.48], [0, -.44]], d));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = mesh(new THREE.CylinderGeometry(.075, .075, .06, 12), soft); b.position.set(Math.cos(a) * r * 1.1, .14, Math.sin(a) * r * 1.1); o.add(b); } o.rotation.x = Math.PI / 2; add(g, o, 0, yy, 3.68); };
  put(2.55, -1.7, y, soft); put(1.02, 3.05, dome, dome);
  add(g, rbox(4.2, .62, .1, .05, basic(0x020203)), 0, -5.05, 3.68); add(g, mesh(new THREE.CircleGeometry(.13, 20), basic(0x46e08a)), 2.8, 5.15, 3.69); return g;
}
// шпалери екрана: м'які хвилі світла
const wall = (x, w, h, c) => { const b = x.createLinearGradient(0, 0, w, h); c[0].forEach((v, i, a) => b.addColorStop(i / (a.length - 1), v)); x.fillStyle = b; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 9; k++) { const y0 = h * (.3 + k * .09), g = x.createLinearGradient(0, y0 - h * .1, 0, h); g.addColorStop(0, c[1][k % c[1].length] + 'aa'); g.addColorStop(1, c[1][(k + 1) % c[1].length] + '22'); x.fillStyle = g; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += w / 90) x.lineTo(i, y0 + Math.sin(i / w * 5 + k * .8) * h * (.11 - k * .006) + Math.sin(i / w * 11 + k) * h * .018); x.lineTo(w, h); x.fill(); } };
const glare = () => phys({ color: 0x000000, roughness: .08, metalness: 0, transparent: true, opacity: .1, clearcoat: 1 });
function tv() {
  const g = new THREE.Group(), frame = phys({ color: 0x2b2e33, metalness: .9, roughness: .3 }); g.add(rbox(21, 12, .36, .14, frame)); add(g, rbox(12, 6, 1, .3, soft), 0, -2, -.6);
  add(g, mesh(new THREE.PlaneGeometry(20.7, 11.7), draw(1280, 724, (x, w, h) => {
    wall(x, w, h, [['#120a3c', '#7a1f8f', '#ff7a3c'], ['#ff9a4d', '#d43c7c', '#6a1f9c', '#2a1268']]); x.fillStyle = '#fff'; x.font = '500 84px ' + FONT; x.fillText('4K 120 Hz', 70, 140);
    x.fillStyle = '#ffffff55'; x.beginPath(); x.roundRect(70, h - 84, w - 140, 9, 5); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(70, h - 84, (w - 140) * .38, 9, 5); x.fill(); x.beginPath(); x.arc(70 + (w - 140) * .38, h - 79, 15, 0, 7); x.fill();
  })), 0, 0, .19); add(g, mesh(new THREE.PlaneGeometry(20.7, 11.7), glare()), 0, 0, .2);
  for (const s of [-1, 1]) { const f = rbox(.32, 2.2, .32, .1, frame); f.rotation.z = s * .5; add(g, f, s * 6.6, -6.7, 0); add(g, rbox(.34, .2, 5, .08, frame), s * 7.1, -7.6, 0); } return g;
}
function laptop() {
  const g = new THREE.Group(), lid = new THREE.Group(), al = phys({ color: 0xb4b9c0, metalness: 1, roughness: .3 }), well = phys({ color: 0x17181b, roughness: .6 }), key = phys({ color: 0x0e0f11, roughness: .5, clearcoat: .2 });
  g.add(rbox(16, .46, 11, .2, al)); add(g, rbox(14, .04, 5.5, .02, well), 0, .225, -1.75);
  const K = []; [[14, .5], [14, .84], [14, .84], [13, .84], [12, .84]].forEach(([n, d], r) => { const w = 13.7 / n; for (let i = 0; i < n; i++) K.push([-6.85 + w * (i + .5), -4.05 + r * .94 - (r ? 0 : -.1), w - .1, d]); });
  [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1].reduce((a, w) => { const u = 13.7 / 13.5 * w; K.push([a + u / 2, .65, u - .1, .84]); return a + u; }, -6.85);
  const im = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, .08), key, K.length), q = new THREE.Matrix4(); K.forEach(([x, z, w, d], i) => im.setMatrixAt(i, q.makeScale(w, .12, d).setPosition(x, .27, z))); g.add(im);
  add(g, rbox(5.8, .03, 3.5, .012, phys({ color: 0xa4a9b0, metalness: .9, roughness: .38 })), 0, .225, 3.2);
  for (const s of [-1, 1]) add(g, mesh(new THREE.PlaneGeometry(.5, 5.2), well), s * 7.45, .236, -1.75).rotation.x = -Math.PI / 2;
  const top = add(lid, rbox(16, 10.5, .2, .09, al), 0, 5.25, 0); add(lid, rbox(15.8, 10.3, .06, .03, phys({ color: 0x030304, roughness: .15, clearcoat: 1 })), 0, 5.25, .09);
  add(lid, mesh(new THREE.PlaneGeometry(15.35, 9.6), draw(1360, 850, (x, w, h) => {
    wall(x, w, h, [['#06122e', '#123a8c', '#38b6d8'], ['#5fe0d0', '#2f8fe0', '#2a49c8', '#141f6a']]);
    x.fillStyle = 'rgba(12,14,19,.93)'; x.beginPath(); x.roundRect(130, 110, w - 260, h - 250, 20); x.fill(); ['#ff6058', '#ffbf2f', '#29c941'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(164 + i * 28, 142, 8, 0, 7); x.fill(); });
    const C = ['#ff8a3d', '#45d9b5', '#5b8cff', '#ff5d8f', '#ffd23d', '#9b6bff']; C.forEach((c, r) => { const y = 192 + r * 66; x.fillStyle = '#1b1f28'; x.fillRect(150, y, 130, 56); x.fillStyle = c; x.beginPath(); x.roundRect(164, y + 23, 62 + (r * 23) % 40, 10, 5); x.fill(); let a = 292 + (r * 47) % 90;
      for (let k = 0; a < w - 210; k++) { const u = Math.min(w - 150 - a, 130 + ((r * 97 + k * 61) % 190)); x.globalAlpha = .28; x.beginPath(); x.roundRect(a, y, u, 56, 8); x.fill(); x.globalAlpha = 1; for (let i = 6; i < u - 6; i += 5) { const v = 4 + Math.abs(Math.sin(i * .31 + r * 2 + k) * Math.cos(i * .07 + k)) * 42; x.fillRect(a + i, y + 28 - v / 2, 3, v); } a += u + 10 + (k * 37) % 60; } });
    x.fillStyle = '#fff'; x.fillRect(716, 176, 3, h - 330); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.roundRect(w / 2 - 250, h - 104, 500, 78, 24); x.fill(); C.concat('#e8edf2').forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect(w / 2 - 232 + i * 68, h - 92, 54, 54, 14); x.fill(); });
  })), 0, 5.3, .125); add(lid, mesh(new THREE.PlaneGeometry(15.35, 9.6), glare()), 0, 5.3, .13);
  const hinge = mesh(new THREE.CylinderGeometry(.16, .16, 13, 16), soft); hinge.rotation.z = Math.PI / 2; add(g, hinge, 0, .2, -5.35); lid.position.set(0, .16, -5.4); lid.rotation.x = -.3; g.add(lid);
  const o = new THREE.Group(); g.position.set(0, -4.4, 1); o.add(g); return o;
}
function phone() {
  const g = new THREE.Group(), rr = (w, h, r) => { const p = new THREE.Shape(), x = w / 2, y = h / 2; p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.absarc(x - r, -y + r, r, -Math.PI / 2, 0); p.lineTo(x, y - r); p.absarc(x - r, y - r, r, 0, Math.PI / 2); p.lineTo(-x + r, y); p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); p.lineTo(-x, -y + r); p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return p; };
  const frame = phys({ color: 0xb9a58a, metalness: 1, roughness: .24 }), bodyG = new THREE.ExtrudeGeometry(rr(6, 12.6, .95), { depth: .5, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 4, curveSegments: 20 }); bodyG.translate(0, 0, -.25); g.add(mesh(bodyG, frame));
  add(g, mesh(new THREE.ShapeGeometry(rr(6, 12.6, .95), 20), phys({ color: 0x020203, roughness: .1, clearcoat: 1 })), 0, 0, .335);
  for (const [s, y, h] of [[1, 2.2, 1.7], [-1, 3.1, .9], [-1, 1.7, .9]]) add(g, rbox(.14, h, .24, .06, frame), s * 3.1, y, 0);
  const s = mesh(new THREE.ShapeGeometry(rr(5.62, 12.22, .8), 20), draw(720, 1566, (x, w, h) => {
    wall(x, w, h, [['#0a0f3a', '#3a37c9', '#ff6fae'], ['#ff9ac4', '#8f5bff', '#3f6bff', '#141a66']]); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 196px ' + FONT; x.fillText('12:40', w / 2, 430);
    x.fillStyle = '#030304'; x.beginPath(); x.arc(w / 2, 62, 22, 0, 7); x.fill(); x.lineWidth = 22; x.strokeStyle = '#ffffff30'; x.beginPath(); x.arc(w / 2, 900, 165, 0, 7); x.stroke(); x.strokeStyle = '#6cf59a'; x.lineCap = 'round'; x.beginPath(); x.arc(w / 2, 900, 165, -1.57, 3.6); x.stroke(); x.fillStyle = '#fff'; x.font = '500 96px ' + FONT; x.fillText('82%', w / 2, 934);
  })); const uv = s.geometry.attributes.uv, p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.62 + .5, p.getY(i) / 12.22 + .5); add(g, s, 0, 0, .345); return g;
}
// [модель, поворот відносно камери, прямокутник на екрані (центр x, y, пів ширини, пів висоти), те саме для телефона]
export const PROPS = {
  xlrm: [mic, [.08, -.3, -.1], [.36, .02, .3, .82], [.34, .3, .5, .42]], jack: [phones, [.12, -.62, .04], [.36, .08, .5, .74], [.1, .34, .8, .36]], rca: [speaker, [.04, -.42, 0], [.4, .04, .5, .8], [.2, .3, .7, .32]],
  hdmi: [tv, [.02, -.2, 0], [.26, .06, .68, .8], [0, .36, .92, .36]], usbc: [laptop, [.3, -.42, 0], [.3, .04, .64, .8], [.02, .36, .9, .36]], lightning: [phone, [-.02, -.38, -.06], [.36, .02, .5, .84], [.24, .28, .6, .34]],
};
