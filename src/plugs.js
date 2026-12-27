// Роз'єми за реальними розмірами (1 одиниця сцени = 1 см). Вісь +Z дивиться назовні, X — вшир, +Y — лицьовий бік.
import * as THREE from 'three';

const M = (type, o) => new THREE[type](o);
const nickel = M('MeshPhysicalMaterial', { color: 0xa09e9b, metalness: 1, roughness: .17, anisotropy: .4 });
const steel = M('MeshPhysicalMaterial', { color: 0xb4b6ba, metalness: 1, roughness: .24 });
const alu = M('MeshPhysicalMaterial', { color: 0x74777c, metalness: 1, roughness: .34, anisotropy: .5 });
const black = M('MeshPhysicalMaterial', { color: 0x1b1c1f, metalness: .85, roughness: .36, clearcoat: .35, clearcoatRoughness: .3 });
const gold = M('MeshStandardMaterial', { color: 0xf0bf55, metalness: 1, roughness: .2 });
const rubber = M('MeshStandardMaterial', { color: 0x0f1011, roughness: .62 });
const plastic = M('MeshStandardMaterial', { color: 0x131417, roughness: .48 });
const evGloss = M('MeshPhysicalMaterial', { color: 0x0c0d0f, roughness: .16, metalness: .1, clearcoat: 1, clearcoatRoughness: .1 });
const hole = M('MeshBasicMaterial', { color: 0x030304 });
const chrome = M('MeshPhysicalMaterial', { color: 0x3a3d43, metalness: 1, roughness: .13, clearcoat: 1, clearcoatRoughness: .04 });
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
  if (o[0][1] > o[o.length - 1][1] && o[0][0] > 0) { /* профіль іде назад — внутрішня стінка */ }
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
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
const tri = (r, f) => [90, 210, 330].map(d => { const a = d * Math.PI / 180; return f(Math.cos(a) * r, Math.sin(a) * r); });

/* ---------- аудіо ---------- */
const tail = (r, z1) => [turn([[.24, -.2], [.3, -.2], [.34, -.05], [r * .8, z1 - .25], [r, z1]], chrome, .015), turn([[r * .7, z1], [r + .004, z1], [r + .004, z1 + .09], [r * .7, z1 + .09]], inlay, .01)];
function xlrBase(front) {
  return [tail(.78, 1.0), turn([[.5, 1.09], [.86, 1.09], [.93, 1.3], [.93, 1.72], [.9, 1.74], [.9, 1.79], [.93, 1.81], ...front], black, .025)];
}
const xlrm = () => group(xlrBase([[.93, 2.5], [.95, 2.55], [.95, 4.38], [.84, 4.38]]), turn([[.84, 4.38], [.95, 4.38], [.95, 4.5], [.85, 4.5], [.85, 3.05], [0, 3.05]], nickel, .02),
  turn([[.835, 3.09], [0, 3.09]], plastic, 0),
  tri(.42, (x, y) => at(turn([[.122, 3.05], [.122, 4.05], [.1, 4.14], [.05, 4.18], [0, 4.185]], gold, .01, 28), x, y)),
  box(.16, .1, 1.3, plastic, 0, -.8, 3.7));
const xlrf = () => group(xlrBase([[.93, 2.5], [.93, 2.75], [.8, 2.78]]), turn([[.8, 2.78], [.8, 4.4], [.74, 4.4], [.74, 4.34]], nickel, .02),
  turn([[.745, 4.34], [0, 4.34]], plastic, 0),
  tri(.42, (x, y) => [at(turn([[.17, 4.342], [.13, 4.35], [.13, 4.34]], gold, 0, 28), x, y), at(turn([[.13, 4.346], [0, 4.346]], hole, 0, 28), x, y)]),
  at(ext(rr(.36, .16, .05), .8, 1.95, chrome, .02), 0, .92));
function trs(R, z, L, k) { // R — радіус штекера, L — довжина
  const y = R * .955, b = R * .22, a = z + L * .56, c = z + L * .7;
  return [turn([[R * .5, z], [R, z], [R, a], [y, a]], nickel, .01, 48), turn([[y, a - .01], [y, a + b]], plastic, 0, 48),
    turn([[y, a + b], [R, a + b], [R, c], [y, c]], nickel, .01, 48), turn([[y, c - .01], [y, c + b]], plastic, 0, 48),
    turn([[y, c + b], [R, c + b], [R, z + L * .8], [R * .62, z + L * .865], [R * .66, z + L * .88], [R * .93, z + L * .915], [R * .9, z + L * .94], [R * .5, z + L * .985], [R * .16, z + L], [0, z + L]], nickel, .012, 48)];
}
const barrel = (r, a, b) => [tail(r, a), turn([[r * .6, a + .09], [r, a + .09], [r, a + .24], [r - .02, a + .24]], black, .015), turn([[r - .008, a + .24], [r - .008, b - .3]], knurl, 0),
  turn([[r - .02, b - .3], [r, b - .3], [r, b - .1], [r * .84, b]], black, .015), turn([[r * .4, b - .01], [r * .84, b - .01], [r * .84, b + .07], [r * .4, b + .07]], nickel, .012)];
const jack = () => group(barrel(.5, .55, 2.35), trs(.3175, 2.41, 3.17));
const mini = () => group(barrel(.36, .4, 1.6), trs(.175, 1.66, 1.42));
const rca = () => group(barrel(.55, .55, 2.3), at(group(
  [0, 1, 2, 3].map(i => turn([[.44, 3.06], [.47, 3.1], [.47, 3.45], [.455, 3.7], [.47, 3.92], [.42, 3.92], [.41, 3.7], [.42, 3.08]], nickel, .008, 20, i * Math.PI / 2 + .06, Math.PI / 2 - .12)),
  turn([[.41, 3.12], [.3, 3.12], [.3, 3.4], [.16, 3.4]], ceramic, .01), turn([[.158, 3.3], [.158, 4.3], [.12, 4.42], [.05, 4.47], [0, 4.475]], gold, .01, 32)), 0, 0, -.72));

/* ---------- цифра: тонкий брусок чорного хрому, трохи більший за сам роз'єм ---------- */
const slim = (w, h, L, r) => [turn([[.2, -.16], [.25, -.16], [.25, .06]], chrome, .02, 48), ext(rr(w, h, r), .14, 0, chrome, .03), ext(rr(w - .03, h - .03, r), .07, .125, inlay, .004), ext(rr(w, h, r), L - .18, .18, chrome, .035)];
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
  return group(slim(1.62, .66, 1.34, .1), ext(s, 1.1, z, steel, .006),
    box(1.2, .34, .02, hole, 0, 0, z + .1), box(1.02, .1, .9, plastic, 0, -.09, z + .5), Array.from({ length: 10 }, (_, i) => box(.045, .012, .8, gold, -.4 + i * .089, -.036, z + .52)), box(.012, .01, 1.05, hole, 0, -.2225, z + .55),
    [-.33, .33].flatMap(x => [plate(rect(x, z + .5, .13, .36, .03), .012, .2225, hole, 0), plate(rect(x, z + .48, .08, .3, .02), .014, .2235, steel, .003)]));
}

/* ---------- зарядка електромобіля, Type 2 ---------- */
function loft(A, B, z0, z1, mat, f = t => t, n = 48) { // плавний перехід між двома контурами
  const N = A.length, P = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, k = f(t); for (let j = 0; j <= N; j++) { const a = A[j % N], b = B[j % N]; P.push(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, z0 + (z1 - z0) * t); if (i < n && j < N) { const o = i * (N + 1) + j, q = o + N + 1; I.push(o, o + 1, q, q, o + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
function type2() {
  const N = 96, ring = (R, cut) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2 - Math.PI / 2, v = new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R); const c = R * cut; if (v.y > c) v.y = c + (v.y - c) * .12; return v; });
  const S = (R, c, k = THREE.Shape) => new k(ring(R, c)), head = S(2.95, .72), wall = S(2.95, .72); wall.holes.push(S(2.68, .72, THREE.Path));
  const small = ring(.46, 2), mid = ring(1.15, 2), gloss = evGloss, matte = phys2(0x17181b, .5);
  const sm = t => t * t * (3 - 2 * t);
  const pins = [[-.62, 1.32, .3], [.62, 1.32, .3], [-1.62, .12, .5], [0, .12, .5], [1.62, .12, .5], [-.86, -1.42, .5], [.86, -1.42, .5]];
  const g = group(loft(small, mid, -.3, 2.4, matte, t => sm(t) * .75 + .25 * t), loft(mid, ring(2.95, .72), 2.4, 6.6, gloss, sm), turn([[.3, -.32], [.5, -.32], [.5, -.12]], nickel, .02),
    ext(head, .12, 6.6, inlay, .01), ext(head, .9, 6.72, matte, .04), ext(wall, 2.5, 7.6, gloss, .05), at(ext(S(2.66, .72), .1, 7.62, plastic, 0), 0, 0),
    pins.map(([x, y, r]) => [at(turn([[r, 7.6], [r, 9.7], [r * .72, 9.75], [r * .72, 8.6]], plastic, .03, 40), x, y), at(turn([[r * .7, 8.4], [r * .7, 9.5], [r * .5, 9.5], [r * .5, 8.4]], gold, .01, 32), x, y), at(turn([[r * .5, 8.5], [0, 8.5]], hole, 0, 24), x, y)]),
    ext((() => { const h = S(2.985, .72); h.holes.push(S(2.9, .72, THREE.Path)); return h; })(), .06, 7.62, light, 0),
    at(ext(rr(.9, .14, .06), 1.6, 3.6, chrome, .03), 0, 1.52));
  g.children.forEach(c => { if (c.material === light) c.castShadow = false; });
  const o = new THREE.Group(); g.scale.setScalar(.42); o.add(g); return o;
}
// Фарбування корпусів: одне місце для всіх роз'ємів
export function paint(c) { for (const m of [chrome, black, knurl, evGloss]) m.color.copy(c); }
const phys2 = (color, roughness) => M('MeshPhysicalMaterial', { color, roughness, metalness: .1, clearcoat: 1, clearcoatRoughness: roughness * .6 });

export const BUILD = { type2, xlrm, xlrf, jack, mini, rca, usba: usbA, usbc: usbC, lightning, hdmi };
export function copper() {
  const cu = M('MeshStandardMaterial', { color: 0xe08a4e, roughness: .3, metalness: 1 }), w = M('MeshStandardMaterial', { color: 0x55585c, roughness: .5 });
  return group([0, 1, 2, 3].map(() => {
    const g = new THREE.Group(), c = mesh(new THREE.CapsuleGeometry(.055, .5, 4, 12), cu), cap = mesh(new THREE.CylinderGeometry(.108, .108, .02, 18), w);
    cap.position.y = .15; g.add(c, cap); return g;
  }));
}
export { rr, turn, ext, plate, rect, box, black, alu, nickel, plastic, rubber, steel };
