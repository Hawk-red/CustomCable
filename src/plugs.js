// Роз'єми за реальними розмірами (1 одиниця сцени = 1 см). Вісь +Z дивиться назовні, X — вшир, +Y — лицьовий бік.
import * as THREE from 'three';

const M = (type, o) => new THREE[type](o);
const nickel = M('MeshPhysicalMaterial', { color: 0xa09e9b, metalness: 1, roughness: .17, anisotropy: .4 });
const steel = M('MeshPhysicalMaterial', { color: 0xb4b6ba, metalness: 1, roughness: .24 });
const alu = M('MeshPhysicalMaterial', { color: 0x74777c, metalness: 1, roughness: .34, anisotropy: .5 });
const black = M('MeshPhysicalMaterial', { color: 0x1b1c1f, metalness: .85, roughness: .36, clearcoat: .35, clearcoatRoughness: .3 });
const gold = M('MeshStandardMaterial', { color: 0xeab04a, metalness: 1, roughness: .17 });
const rubber = M('MeshStandardMaterial', { color: 0x0f1011, roughness: .62 });
const plastic = M('MeshStandardMaterial', { color: 0x131417, roughness: .48 });
const evGloss = M('MeshPhysicalMaterial', { color: 0x0c0d0f, roughness: .16, metalness: .1, clearcoat: 1, clearcoatRoughness: .1 });
const hole = M('MeshBasicMaterial', { color: 0x030304 });
const chrome = M('MeshPhysicalMaterial', { color: 0x3a3d43, metalness: 1, roughness: .13, clearcoat: 1, clearcoatRoughness: .04 });
// площина зрізу: контакти, що вже увійшли в гніздо, не просвічують крізь корпус приладу
export const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e5);
export const inlay = M('MeshPhysicalMaterial', { color: 0xffffff, roughness: .3, clearcoat: 1 }); // кільце в колір кабелю
const light = M('MeshBasicMaterial', { color: 0xe8f2ff, toneMapped: false });
const ceramic = M('MeshStandardMaterial', { color: 0xb9bab8, roughness: .45 });
{ // тонке шліфування на алюмінії
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 256; i++) { const v = 150 + Math.random() * 90 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, 8, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.5); t.anisotropy = 8; alu.roughnessMap = t; alu.roughness = .46;
}
const knurl = black.clone();
{
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), d = x.createImageData(64, 64);
  const h = (u, v) => Math.max(Math.abs(((u + v) / 32 % 1 + 1) % 1 - .5), Math.abs(((u - v) / 32 % 1 + 1) % 1 - .5)) * 2;
  for (let v = 0; v < 64; v++) for (let u = 0; u < 64; u++) {
    const n = new THREE.Vector3((h(u - 1, v) - h(u + 1, v)) * 7, (h(u, v - 1) - h(u, v + 1)) * 7, 1).normalize();
    d.data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (v * 64 + u) * 4);
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 7); t.anisotropy = 8;
  knurl.normalMap = t; knurl.roughness = .42; knurl.clearcoat = 0;
}

/* ---------- будівельні деталі ---------- */
const mesh = (g, m) => new THREE.Mesh(g, m);
// Точене тіло: профіль [радіус, z], гострі кути отримують фаску
function turn(p, mat, ch = .02, seg = 72, from = 0, len = Math.PI * 2) {
  const o = [];
  p.forEach(([r, z], i) => {
    const a = p[i - 1], b = p[i + 1];
    if (!a || !b) return o.push([r, z]);
    const u = new THREE.Vector2(a[0] - r, a[1] - z), v = new THREE.Vector2(b[0] - r, b[1] - z), lu = u.length(), lv = v.length();
    if (u.normalize().dot(v.normalize()) < -.95) return o.push([r, z]);
    const c = Math.min(ch, lu * .4, lv * .4), e = c * .08;
    o.push([r + u.x * (c + e), z + u.y * (c + e)], [r + u.x * c, z + u.y * c], [r + v.x * c, z + v.y * c], [r + v.x * (c + e), z + v.y * (c + e)]);
  });
  const g = new THREE.LatheGeometry(o.map(([r, z]) => new THREE.Vector2(Math.max(0, r), z)), seg, from, len);
  g.rotateX(Math.PI / 2);
  return mesh(g, mat);
}
function rr(w, h, r, S = THREE.Shape) {
  const s = new S(), x = w / 2, y = h / 2; r = Math.min(r, x - 1e-4, y - 1e-4);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function ext(shape, d, z, mat, b = .01) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, z + b); return mesh(g, mat);
}
// Пластина у площині XZ: форма (x, z), товщина по Y
function plate(shape, t, y, mat, b = .006) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, b - t / 2); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return mesh(g, mat);
}
const box = (w, h, d, mat, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const at = (m, x, y, z = 0) => { m.position.x += x; m.position.y += y; m.position.z += z; return m; };
function rect(x, z, w, d, r, S) { const s = rr(w, d, r, S); return shift(s, x, z); }
function shift(s, x, y) { const S = s instanceof THREE.Shape ? THREE.Shape : THREE.Path, p = new S(s.getPoints(12).map(v => v.add(new THREE.Vector2(x, y)))); return p; }
function group(...a) {
  const g = new THREE.Group(); g.add(...a.flat(Infinity));
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
const tri = (r, f) => [90, 210, 330].map(d => { const a = d * Math.PI / 180; return f(Math.cos(a) * r, Math.sin(a) * r); });

/* ---------- гравіювання CUSTOM CABLE ---------- */
const prints = [];
function print(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
  const go = () => { const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; f(x, w, h); t.needsUpdate = true; }; go();
  const m = M('MeshStandardMaterial', { alphaMap: t, transparent: true, roughness: .35, metalness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); prints.push({ m, go }); return m;
}
export const reprint = () => prints.forEach(p => p.go()); // коли завантажився шрифт
const font = (n, w = 600) => `${w} ${n}px Geo, "Helvetica Neue", Arial, sans-serif`;
const spaced = (x, s, X, Y, k) => { x.letterSpacing = k + 'px'; x.fillText(s, X + k / 2, Y); x.letterSpacing = '0px'; };
const around = print(2048, 192, (x, w, h) => { x.font = font(94); for (const i of [0, .5, 1]) spaced(x, 'CUSTOM CABLE', w * i, h / 2 + 4, 6); });
const twoLines = print(512, 384, (x, w, h) => { x.font = font(104); spaced(x, 'CUSTOM', w / 2, h * .34, 6); spaced(x, 'CABLE', w / 2, h * .66, 6); });
const hdmiTop = print(768, 512, (x, w, h) => { x.font = font(190, 700); spaced(x, 'HDMI', w / 2, h * .62, 10); x.font = font(66); spaced(x, 'CUSTOM CABLE', w / 2, h * .27, 5); });
const along = print(1024, 160, (x, w, h) => { x.font = font(108); spaced(x, 'CUSTOM CABLE', w / 2, h / 2 + 4, 10); });
const band = (r0, r1, z0, z1) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, 72, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); const m = mesh(g, around); m.userData.flat = 1; return m; };
const face = (w, l, y, z, mat, turn = 0) => { // напис на лицьовому (+Y) або тильному (−Y) боці, верх літер до роз'єму
  const m = mesh(new THREE.PlaneGeometry(w, l), mat), s = Math.sign(y); m.matrixAutoUpdate = true;
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-s, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, s, 0))); if (turn) m.rotateZ(turn);
  m.position.set(0, y, z); m.userData.flat = 1; return m;
};

/* ---------- аудіо ---------- */
const tail = (r, z1) => [turn([[.24, -.2], [.3, -.2], [.34, -.05], [r * .8, z1 - .25], [r, z1]], chrome, .015), turn([[r * .7, z1], [r + .004, z1], [r + .004, z1 + .09], [r * .7, z1 + .09]], inlay, .01)];
function xlrBase(front) {
  return [tail(.78, 1.0), turn([[.5, 1.09], [.86, 1.09], [.93, 1.3], [.93, 1.72], [.9, 1.74], [.9, 1.79], [.93, 1.81], ...front], black, .025), band(.934, .934, 1.9, 2.44)];
}
const xlrm = () => group(xlrBase([[.93, 2.5], [.95, 2.55], [.95, 4.38], [.84, 4.38]]), turn([[.84, 4.38], [.95, 4.38], [.95, 4.5], [.85, 4.5], [.85, 3.05], [0, 3.05]], nickel, .02),
  turn([[.835, 3.09], [0, 3.09]], plastic, 0),
  tri(.42, (x, y) => at(turn([[.122, 3.05], [.122, 4.05], [.1, 4.14], [.05, 4.18], [0, 4.185]], gold, .01, 28), x, y)),
  box(.16, .1, 1.3, plastic, 0, -.8, 3.7));
const xlrf = () => group(xlrBase([[.93, 2.5], [.93, 2.75], [.8, 2.78]]), turn([[.8, 2.78], [.8, 4.4], [.74, 4.4], [.74, 4.34]], nickel, .02),
  turn([[.745, 4.34], [0, 4.34]], plastic, 0),
  tri(.42, (x, y) => [at(turn([[.17, 4.342], [.13, 4.35], [.13, 4.34]], gold, 0, 28), x, y), at(turn([[.13, 4.346], [0, 4.346]], hole, 0, 28), x, y)]),
  at(ext(rr(.16, .36, .05), .8, 1.95, chrome, .02), .92, 0));
function trs(R, z, L, k) { // R — радіус штекера, L — довжина
  const y = R * .955, b = R * .22, a = z + L * .56, c = z + L * .7;
  return [turn([[R * .5, z], [R, z], [R, a], [y, a]], gold, .01, 48), turn([[y, a - .01], [y, a + b]], plastic, 0, 48),
    turn([[y, a + b], [R, a + b], [R, c], [y, c]], gold, .01, 48), turn([[y, c - .01], [y, c + b]], plastic, 0, 48),
    turn([[y, c + b], [R, c + b], [R, z + L * .8], [R * .62, z + L * .865], [R * .66, z + L * .88], [R * .93, z + L * .915], [R * .9, z + L * .94], [R * .5, z + L * .985], [R * .16, z + L], [0, z + L]], gold, .012, 48)];
}
const barrel = (r, a, b) => [tail(r, a), turn([[r * .6, a + .09], [r, a + .09], [r, a + .24], [r - .02, a + .24]], black, .015), turn([[r - .008, a + .24], [r - .008, a + .24 + (b - a) * .12]], knurl, 0), turn([[r - .03, a + .24 + (b - a) * .12], [r - .003, a + .24 + (b - a) * .12], [r - .003, b - .3 - (b - a) * .1], [r - .03, b - .3 - (b - a) * .1]], black, .01),
  band(r, r, (a + b) / 2 + .02 - r * .36, (a + b) / 2 + .02 + r * .36), turn([[r - .008, b - .3 - (b - a) * .1], [r - .008, b - .3]], knurl, 0),
  turn([[r - .02, b - .3], [r, b - .3], [r, b - .1], [r * .84, b]], black, .015), turn([[r * .4, b - .01], [r * .84, b - .01], [r * .84, b + .07], [r * .4, b + .07]], gold, .012)];
const jack = () => group(barrel(.5, .55, 2.35), trs(.3175, 2.41, 3.17));
const mini = () => group(barrel(.36, .4, 1.6), trs(.175, 1.66, 1.42));
const rca = () => group(barrel(.55, .55, 2.3), at(group(
  [0, 1, 2, 3].map(i => turn([[.44, 3.06], [.47, 3.1], [.47, 3.45], [.455, 3.7], [.47, 3.92], [.42, 3.92], [.41, 3.7], [.42, 3.08]], gold, .008, 20, i * Math.PI / 2 + .06, Math.PI / 2 - .12)),
  turn([[.41, 3.12], [.3, 3.12], [.3, 3.4], [.16, 3.4]], ceramic, .01), turn([[.158, 3.3], [.158, 4.3], [.12, 4.42], [.05, 4.47], [0, 4.475]], gold, .01, 32)), 0, 0, -.72));

/* ---------- цифра: тонкий брусок чорного хрому, трохи більший за сам роз'єм ---------- */
const slim = (w, h, L, r, label) => [turn([[.2, -.16], [.25, -.16], [.25, .06]], chrome, .02, 48), ext(rr(w, h, r), .14, 0, chrome, .03), ext(rr(w - .03, h - .03, r), .07, .125, inlay, .004), ext(rr(w, h, r), L - .18, .18, chrome, .035), label === false ? [] : [face(Math.min(w * .94, 1.2), Math.min(w * .94, 1.2) * .75, h / 2 + .003, .18 + (L - .18) / 2, twoLines), face(Math.min(w * .94, 1.2), Math.min(w * .94, 1.2) * .75, -h / 2 - .003, .18 + (L - .18) / 2, twoLines, Math.PI)]];
function usbA() {
  const w = 1.2, h = .45, t = .032, z = 1.2, L = 1.88 * .68, zc = z + L / 2, y = h / 2 - t / 2, side = s => {
    const p = new THREE.Shape(), x = w / 2, Y = h / 2, r = .07;
    p.moveTo(x - .1, Y); p.lineTo(x - r, Y); p.absarc(x - r, Y - r, r, Math.PI / 2, 0, true); p.lineTo(x, -Y + r); p.absarc(x - r, -Y + r, r, 0, -Math.PI / 2, true); p.lineTo(x - .1, -Y);
    p.lineTo(x - .1, -Y + t); p.lineTo(x - r, -Y + t); p.absarc(x - r, -Y + r, r - t, -Math.PI / 2, 0); p.lineTo(x - t, Y - r); p.absarc(x - r, Y - r, r - t, 0, Math.PI / 2); p.lineTo(x - .1, Y - t);
    const m = ext(p, L, z, steel, .005); if (s < 0) m.rotation.z = Math.PI; return m;
  };
  const top = (Y, seam) => {
    const s = rect(0, zc, w - .196, L - .004, .004);
    [-.27, .27].forEach(x => s.holes.push(rect(x, z + .72, .22, .26, .03, THREE.Path)));
    const a = [plate(s, t, Y, steel, .004)];
    if (seam) a.push(box(.012, t + .004, L, hole, 0, Y, zc));
    return a;
  };
  return group(slim(1.3, .56, 1.24, .1), side(1), side(-1), top(y), top(-y, 1),
    [-.27, .27].flatMap(x => [1, -1].map(s => { const m = box(.17, .012, .3, steel, x, s * .165, z + .7); m.rotation.x = s * .16; return m; })),
    box(1.12, .15, L - .1, plastic, 0, -.115, zc - .04), [-.35, -.1, .1, .35].map(x => box(.1, .012, .72, gold, x, -.036, z + .78)), box(1.1, .36, .02, hole, 0, 0, z + .02));
}
function usbC() {
  const z = 1.05, s = rr(.826, .25, .125); s.holes.push(rr(.766, .19, .095, THREE.Path));
  return group(slim(.98, .42, 1.08, .2), ext(s, .67, z, steel, .009),
    box(.7, .18, .02, hole, 0, 0, z + .12), box(.74, .05, .5, plastic, 0, .062, z + .36), box(.74, .05, .5, plastic, 0, -.062, z + .36),
    [1, -1].flatMap(k => Array.from({ length: 12 }, (_, i) => box(.022, .01, .4, gold, -.275 + i * .05, k * .034, z + .4))));
}
function lightning() {
  const z = .98, s = new THREE.Shape(), x = .335, L = .7, r = .1;
  s.moveTo(-x, z - .1); s.lineTo(x, z - .1); s.lineTo(x, z + .3); s.absarc(x + .012, z + .35, .05, -Math.PI * .57, Math.PI * .57, true); s.lineTo(x, z + L - r);
  s.absarc(x - r, z + L - r, r, 0, Math.PI / 2); s.lineTo(-x + r, z + L); s.absarc(-x + r, z + L - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, z + .4); s.absarc(-x - .012, z + .35, .05, Math.PI * .43, -Math.PI * .43, true); s.lineTo(-x, z - .1);
  const pads = k => [plate(rect(0, z + .4, .52, .4, .05), .01, k * .0755, ceramic, .002), ...Array.from({ length: 8 }, (_, i) => plate(rect(-.21 + i * .06, z + .4, .042, .3, .02), .012, k * .0775, gold, .003))];
  return group(slim(.82, .4, 1.0, .13), plate(s, .15, 0, nickel, .028), pads(1), pads(-1));
}
function hdmi() {
  const z = 1.3, prof = (S, d) => { const p = new S(), x = .695 - d, t = .2225 - d, b = -.2225 + d, k = .13; p.moveTo(-x + k, b); p.lineTo(x - k, b); p.lineTo(x, b + .12); p.lineTo(x, t - .02); p.lineTo(x - .02, t); p.lineTo(-x + .02, t); p.lineTo(-x, t - .02); p.lineTo(-x, b + .12); p.closePath(); return p; };
  const s = prof(THREE.Shape, 0); s.holes.push(prof(THREE.Path, .035));
  const B = 1.62, H = .7, L = 1.3, teeth = (n, y, dx) => Array.from({ length: n }, (_, i) => box(.05, .016, .86, gold, (i - (n - 1) / 2) * dx, y, z + .56));
  return group(slim(B, H, L, .1, false), face(1.44, .96, H / 2 + .003, .18 + (L - .18) / 2, hdmiTop), face(1.44, .96, -H / 2 - .003, .18 + (L - .18) / 2, hdmiTop),
    ext(rr(1.5, .56, .07), .1, z - .02, gold, .02), ext(s, 1.12, z, gold, .008), ext(prof(THREE.Shape, .04), .03, z + .1, hole, 0),
    box(1.12, .05, .9, plastic, 0, .16, z + .54), box(.94, .05, .9, plastic, 0, -.165, z + .54), teeth(10, .128, .1), teeth(9, -.134, .1), box(.012, .01, 1.05, hole, 0, -.2225, z + .55),
    [-.34, .34].flatMap(x => [1, -1].flatMap(k => [plate(rect(x * (k > 0 ? 1 : .8), z + .52, .15, .34, .03), .012, k * .2225, hole, 0), plate(rect(x * (k > 0 ? 1 : .8), z + .5, .09, .28, .02), .014, k * .2245, gold, .003)])));
}

/* ---------- зарядка електромобіля: відкритий стандарт NACS (SAE J3400) ---------- */
function loft(A, B, z0, z1, mat, f = t => t, n = 48) { // плавний перехід між двома контурами
  const N = A.length, P = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, k = f(t); for (let j = 0; j <= N; j++) { const a = A[j % N], b = B[j % N]; P.push(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, z0 + (z1 - z0) * t); if (i < n && j < N) { const o = i * (N + 1) + j, q = o + N + 1; I.push(o, o + 1, q, q, o + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
function nacs() {
  const N = 120, ring = (a, b, k = 1, dy = 0) => Array.from({ length: N }, (_, i) => { // k > 1 — звужений низ
    const t = i / N * Math.PI * 2 - Math.PI / 2, p = .72, x = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), p) * a, y = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), p) * b; return new THREE.Vector2(x * (y < 0 ? 1 - (k - 1) * Math.pow(-y / b, 1.6) : 1), y + dy); });
  const S = (a, b, k = THREE.Shape) => new k(ring(a, b, 1.26)), sm = t => t * t * (3 - 2 * t), gloss = evGloss, matte = phys2(0x17181b, .42);
  const pins = [[-.98, .5, .52], [.98, .5, .52], [0, -.72, .4], [-1.02, -.72, .22], [1.02, -.72, .22]];
  const lip = S(2.32, 1.72); lip.holes.push(S(2.16, 1.56, THREE.Path));
  const g = group(turn([[.36, -.5], [.56, -.5], [.62, -.2]], chrome, .02), loft(ring(.62, .62), ring(1.02, 1.06, 1, .05), -.22, 2.2, matte, sm), loft(ring(1.02, 1.06, 1, .05), ring(1.5, 1.3, 1.1, .06), 2.2, 7.2, gloss, sm), loft(ring(1.5, 1.3, 1.1, .06), ring(2.42, 1.86, 1.26), 7.2, 9.3, gloss, sm),
    ext(S(2.42, 1.86), .26, 9.28, gloss, .06), ext(S(2.36, 1.8), .16, 9.52, inlay, .01), ext(S(2.32, 1.72), 1.9, 9.66, matte, .05), ext(lip, .34, 11.5, matte, .05),
    pins.map(([x, y, r]) => [at(turn([[r + .13, 11.5], [r + .13, 11.66], [r + .02, 11.66], [r + .02, 10.6]], plastic, .02, 40), x, y), at(turn([[r, 11.62], [r, 10.7]], gold, 0, 40), x, y), at(turn([[r, 11.63], [r - .07, 11.63], [r - .07, 11]], gold, .01, 40), x, y), at(turn([[r, 11.2], [0, 11.2]], hole, 0, 32), x, y)]),
    at(ext(rr(.86, .2, .09), 1.5, 5.0, chrome, .05), 0, 1.3), [1, -1].map(k => { const m = mesh(new THREE.PlaneGeometry(4.6, .72), along); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -k), new THREE.Vector3(0, 1, 0), new THREE.Vector3(k, 0, 0))); m.position.set(k * 1.31, .02, 4.7); m.rotateY(k * .096); m.userData.flat = 1; return m; }));
  const o = new THREE.Group(); g.scale.setScalar(.42); o.add(g); return o;
}
gold.clippingPlanes = plastic.clippingPlanes = [clip];
// Фарбування корпусів: одне місце для всіх роз'ємів
export function paint(c) { for (const m of [chrome, black, knurl, evGloss]) m.color.copy(c); const k = .3 * c.r + .59 * c.g + .11 * c.b > .22 ? 0x101215 : 0xf4f5f6; for (const p of prints) p.m.color.set(k); }
const phys2 = (color, roughness) => M('MeshPhysicalMaterial', { color, roughness, metalness: .1, clearcoat: 1, clearcoatRoughness: roughness * .6 });

export const BUILD = { none: () => new THREE.Group(), nacs, xlrm, xlrf, jack, mini, rca, usba: usbA, usbc: usbC, lightning, hdmi };
// Роз'єм зі своїм власним кольором, незалежно від спільного фарбування
export function tint(o, hex, ring) {
  const c = new THREE.Color(hex), k = .3 * c.r + .59 * c.g + .11 * c.b > .22 ? 0x101215 : 0xf4f5f6, own = new Map();
  const take = m => { if (![chrome, black, knurl, inlay].includes(m) && !prints.some(p => p.m === m)) return m; if (!own.has(m)) { const n = m.clone(); n.color.set(m === inlay ? ring : prints.some(p => p.m === m) ? k : hex); own.set(m, n); } return own.get(m); };
  o.traverse(m => { if (m.isMesh) m.material = take(m.material); }); return o;
}
// Рівний зріз кабелю: чотири жили врівень, у кожної мідна цятка посередині
export function cut() {
  const cu = M('MeshStandardMaterial', { color: 0xe8a04e, roughness: .35, metalness: 1 });
  return group([0, 1, 2, 3].map(() => {
    const g = new THREE.Group(), cap = mesh(new THREE.CylinderGeometry(.109, .109, .02, 28), M('MeshStandardMaterial', { roughness: .5 })), dot = mesh(new THREE.CylinderGeometry(.052, .052, .024, 24), cu);
    cap.position.y = dot.position.y = .16; g.add(cap, dot); return g;
  }));
}
export { rr, turn, ext, plate, rect, box, black, alu, nickel, plastic, rubber, steel };
