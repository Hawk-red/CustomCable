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

/* ---------- станція швидкої зарядки: великий екран, контур світла, гніздо для штекера ---------- */
export const box2 = (w, h, r) => { const p = new THREE.Shape(), x = w / 2, y = h / 2; p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.absarc(x - r, -y + r, r, -Math.PI / 2, 0); p.lineTo(x, y - r); p.absarc(x - r, y - r, r, 0, Math.PI / 2); p.lineTo(-x + r, y); p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); p.lineTo(-x, -y + r); p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return p; };
const slab = (w, h, r, d, m, b = .12, holes = []) => { const s = box2(w - 2 * b, h - 2 * b, Math.max(.01, r - b)); s.holes.push(...holes); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 24 }); g.translate(0, 0, b); return mesh(g, m); };
const loop = (w, h, r) => { const p = box2(w, h, r).getSpacedPoints(120); p.pop(); return new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(v.x, v.y, 0)), true); };
// світло, яке біжить уздовж трубки
const flowMat = (n = 3) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, t: { value: 0 }, on: { value: 0 } }, vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 c; uniform float t, on; varying float u; void main(){ float p = pow(fract(u * ${n.toFixed(1)} - t), 5.); vec3 k = mix(vec3(.85, .88, .92), c * (.35 + 2.4 * p) + p * p * .55, on); gl_FragColor = vec4(k, 1.); #include <colorspace_fragment>\n }`.replace('; #include', ';\n#include') });
const BOLT = (x, k, X, Y) => { x.beginPath(); [[.12, -1], [-.62, .16], [-.06, .16], [-.16, 1], [.62, -.22], [.06, -.22]].forEach(([a, b]) => x.lineTo(X + a * k, Y + b * k)); x.closePath(); x.fill(); };
function station() {
  const g = new THREE.Group(), W = 8.8, H = 20.4, shell = phys({ color: 0x3a3f46, metalness: .75, roughness: .32, clearcoat: .8 }), glass = phys({ color: 0x040506, roughness: .12, clearcoat: 1 }), dark = phys({ color: 0x0b0c0e, roughness: .6 });
  add(g, slab(W, H, 1.5, 4.8, shell, .3), 0, H / 2 + .5, -4.8); add(g, rbox(W + 1.4, .6, 6.6, .2, dark), 0, .3, -2.3); add(g, slab(W - .7, H - .7, 1.25, .2, glass, .06), 0, H / 2 + .5, -.04);
  const flow = flowMat(4), edge = mesh(new THREE.TubeGeometry(loop(W - .55, H - .55, 1.3), 240, .1, 8, true), flow); add(g, edge, 0, H / 2 + .5, .12);
  const c = document.createElement('canvas'); c.width = 480; c.height = 640; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const x = c.getContext('2d');
  const scr = mesh(new THREE.PlaneGeometry(7.2, 9.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); add(g, scr, 0, 14.8, .18);
  add(g, mesh(new THREE.PlaneGeometry(6.4, 1), draw(640, 100, (x, w, h) => { x.fillStyle = '#eef1f4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 58px ' + FONT; x.fillText('CUSTOM CABLE', w / 2, h / 2 + 4); }, { transparent: true })), 0, 9.2, .18);
  // гніздо, де висить штекер, і вихід кабелю
  const ring = basic(0xffffff); add(g, slab(3.2, 3, .5, .4, phys({ color: 0x16181b, roughness: .4 }), .08), ...HOLD); add(g, mesh(new THREE.TorusGeometry(1.2, .08, 14, 72), ring), HOLD[0], HOLD[1], .52); add(g, mesh(new THREE.CircleGeometry(1.1, 48), basic(0x020203)), HOLD[0], HOLD[1], .51);
  const gland = lathe([[0, 0], [.62, 0], [.62, .3], [.42, .5], [.42, .9], [0, .9]], dark, 32); gland.rotation.z = -Math.PI / 2; add(g, gland, W / 2 - .05, 3, -1.9);
  let last = -1, lp = -1;
  g.live = (time, on, pct, col, sent = 0) => {
    flow.uniforms.t.value = time * .55; flow.uniforms.on.value = on; flow.uniforms.c.value.copy(col); ring.color.set(0xffffff).lerp(_c.copy(col).multiplyScalar(1.4), on * .5);
    if (last >= 0 && time - last < .055 && time >= last && Math.abs(sent - lp) < 3) return; last = time; lp = sent;
    const w = 480, h = 640, A = '#b6ff2e', k = .5 + .5 * Math.sin(time * 4); x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h);
    const gl = x.createRadialGradient(w / 2, 330, 20, w / 2, 330, 330); gl.addColorStop(0, `rgba(132,255,40,${.1 + .16 * on})`); gl.addColorStop(1, 'rgba(132,255,40,0)'); x.fillStyle = gl; x.fillRect(0, 0, w, h);
    x.textAlign = 'left'; x.fillStyle = '#eef3f0'; x.font = '500 46px ' + FONT; x.fillText('150 kW', 36, 72); x.textAlign = 'right'; x.fillStyle = '#93a09a'; x.font = '400 40px ' + FONT; x.fillText(sent.toFixed(1).replace('.', ',') + ' kWh', w - 36, 70);
    // батарея з рідким зарядом
    const X = 120, Y = 128, BW = 240, BH = 330; x.fillStyle = '#26302b'; x.beginPath(); x.roundRect(X + 80, Y - 20, 80, 24, 8); x.fill(); x.lineWidth = 9; x.strokeStyle = A; x.globalAlpha = on > .5 ? .65 + .35 * k : .8; x.beginPath(); x.roundRect(X, Y, BW, BH, 34); x.stroke(); x.globalAlpha = 1;
    x.save(); x.beginPath(); x.roundRect(X + 13, Y + 13, BW - 26, BH - 26, 24); x.clip();
    for (const [o, a, sp] of [[8, .4, 1.6], [0, 1, 2.3]]) { const top = Y + BH - 13 - (BH - 26) * pct / 100; x.globalAlpha = a; const f = x.createLinearGradient(0, top, 0, Y + BH); f.addColorStop(0, '#c6ff4a'); f.addColorStop(1, '#2fae1c'); x.fillStyle = f; x.beginPath(); x.moveTo(X, Y + BH); for (let i = 0; i <= BW; i += 8) x.lineTo(X + i, top - o + Math.sin(i * .035 + time * sp + o) * (3 + 5 * on)); x.lineTo(X + BW, Y + BH); x.fill(); }
    x.globalAlpha = 1; if (on > .5) for (let i = 0; i < 12; i++) { const u = (time * (.28 + i % 3 * .1) + i * .37) % 1; x.fillStyle = `rgba(240,255,215,${.75 * (1 - u)})`; x.beginPath(); x.arc(X + 30 + (i * 61) % 180, Y + BH - 20 - u * (BH - 40) * pct / 100, 3 + i % 3 * 1.6, 0, 7); x.fill(); }
    x.restore(); x.fillStyle = '#0a1204'; x.globalAlpha = on > .5 ? .55 + .45 * k : .75; BOLT(x, 74, w / 2, Y + BH / 2 + 20); x.globalAlpha = 1;
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 96px ' + FONT; x.fillText(Math.round(pct) + ' %', w / 2, 556);
    for (let i = 0; i < 14; i++) { const u = on > .5 ? Math.pow(Math.max(0, Math.sin(time * 3.4 - i * .5)), 3) : 0; x.fillStyle = `rgba(182,255,46,${.16 + .84 * u})`; x.beginPath(); x.roundRect(36 + i * 29.3, 592, 22, 18, 5); x.fill(); }
    tex.needsUpdate = true;
  };
  return g;
}
const _c = new THREE.Color(), HOLD = [1.6, 6, .1];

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
  g.add(port);
  // світлова смуга на порозі заповнюється під час заряджання
  const pts = []; for (let i = 0; i <= 40; i++) { const h = side(-9.5 + 21.5 * i / 40, 3.5); if (h) pts.push(h.p.addScaledVector(h.n, .06)); }
  const line = tubeAlong(pts, .13, basic(0xffffff), 200), rail = tubeAlong(pts, .1, basic(0x1a1d21), 120); g.add(rail, line);
  // номерний знак
  const plate = mesh(new THREE.PlaneGeometry(5.6, 1.25), draw(560, 125, (x, w, h) => { x.fillStyle = '#eef0f2'; x.beginPath(); x.roundRect(0, 0, w, h, 18); x.fill(); x.fillStyle = '#0c0d0f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 62px ' + FONT; x.fillText('CUSTOM CABLE', w / 2, h / 2 + 5); }, { transparent: true })); plate.rotation.y = -Math.PI / 2; plate.position.set(-1.96 * SIZE, .34 * SIZE, 0); g.add(plate);
  // підлога і м'яка тінь
  const sh = mesh(new THREE.PlaneGeometry(76, 44), draw(256, 128, (x, w, h) => { const r = x.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.6, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.setTransform(1, 0, 0, .5, 0, 32); x.fillStyle = r; x.fillRect(0, -64, w, h * 2); }, { transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; add(g, sh, 3, .03, 0);
  // індикатор над машиною: майже порожня батарея мигає червоним, під час заряджання наповнюється
  const hc = document.createElement('canvas'); hc.width = 640; hc.height = 260; const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; ht.anisotropy = 8; const hx = hc.getContext('2d');
  const hud = mesh(new THREE.PlaneGeometry(13.5, 5.5), new THREE.MeshBasicMaterial({ map: ht, transparent: true, toneMapped: false, depthWrite: false })); g.add(hud); let was = '';
  hud.live = (time, pct, on) => {
    const low = pct < 25, beat = low ? .5 + .5 * Math.cos(time * 5.2) : on > .5 ? .75 + .25 * Math.sin(time * 4) : 1, key = Math.round(pct) + '|' + Math.round(beat * 12); if (key === was) return; was = key;
    const x = hx, c = low ? '#ff3b2f' : pct < 60 ? '#ffc814' : '#9be82a'; x.clearRect(0, 0, 640, 260); x.shadowColor = c; x.shadowBlur = 26 * beat; x.globalAlpha = low ? .3 + .7 * beat : 1;
    x.lineWidth = 11; x.strokeStyle = c; x.beginPath(); x.roundRect(40, 60, 290, 140, 30); x.stroke(); x.fillStyle = c; x.beginPath(); x.roundRect(340, 104, 18, 52, 8); x.fill();
    const w = Math.max(24, 258 * pct / 100); x.beginPath(); x.roundRect(56, 76, w, 108, 16); x.fill(); x.shadowBlur = 0; if (on > .5) { x.fillStyle = '#0a1204'; BOLT(x, 40, 185, 130); }
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '600 96px ' + FONT; x.textBaseline = 'middle'; x.fillText(Math.round(pct) + '%', 392, 136); ht.needsUpdate = true;
  };
  const post = station(); post.position.set(...POST); const all = new THREE.Group(); all.add(g, post);
  all.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial && !o.material.isShaderMaterial) o.castShadow = o.receiveShadow = true; });
  return Object.assign(all, { auto: g, post, hud, port: hit.p, ring, line, n: hit.n, wheels });
}
// місце порту на борту (уздовж машини, висота) і стійки
export const PORT = [-21.4, 10.4], POST = [-49.9, 0, 11.4];

/* ---------- техніка на задньому плані ---------- */
const grille = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#d5d8dc'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 32); x.moveTo(32, 0); x.lineTo(0, 32); x.stroke(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(34, 14); t.colorSpace = THREE.SRGBColorSpace; return phys({ map: t, metalness: .9, roughness: .35 }); })();

// Кожен прилад: g — модель, sock — гніздо {p: точка, d: куди входить штекер, u: «верх» штекера}, live(on, S, time) — реакція на підключення
const V = (...a) => new THREE.Vector3(...a);
function mic() {
  const g = new THREE.Group(), led = basic(0x46e08a), halo = basic(0x46e08a); // студійний конденсаторний мікрофон у підвісі
  g.add(lathe([[0, -4.4], [1.15, -4.4], [1.3, -4.2], [1.42, -3.4], [1.42, .3], [1.5, .4], [1.5, .75], [0, .75]], body), lathe([[1.46, .75], [1.52, 1.2], [1.52, 2.9], [1.3, 3.8], [.8, 4.35], [0, 4.5]], grille));
  add(g, mesh(new THREE.TorusGeometry(1.53, .07, 12, 64), metal), 0, .78).rotation.x = Math.PI / 2; add(g, mesh(new THREE.TorusGeometry(1.53, .06, 12, 64), metal), 0, 2.1).rotation.x = Math.PI / 2;
  add(g, mesh(new THREE.TorusGeometry(1.43, .05, 12, 64), halo), 0, -3.3).rotation.x = Math.PI / 2; add(g, mesh(new THREE.TorusGeometry(1.02, .12, 12, 48), metal), 0, -4.4).rotation.x = Math.PI / 2;
  for (const y of [-2.7, -.4]) add(g, mesh(new THREE.TorusGeometry(2.5, .13, 14, 72), metal), 0, y).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = a + .4; g.add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.cos(a) * 2.5, i % 2 ? -.4 : -2.7, Math.sin(a) * 2.5), V(Math.cos(b) * 1.42, -1.55, Math.sin(b) * 1.42)), 1, .06, 6), soft)); }
  add(g, mesh(new THREE.CylinderGeometry(.2, .2, 5.4, 20), metal), 3, -1.7, 0); add(g, rbox(.7, .5, .5, .12, body), 2.7, -1.5, 0); add(g, mesh(new THREE.CircleGeometry(.13, 20), led), 0, -.6, 1.44);
  return { g, sock: { p: V(0, -4.4, 0), d: V(0, 1, 0), u: V(0, 0, 1) }, live(on, S, t) { led.color.setHex(on > .5 ? 0x46f08a : 0x5a1512); halo.color.copy(S.col[2]).multiplyScalar(on * (1.1 + .5 * Math.sin(t * 5))).addScalar(.02); } };
}
function phones(M) {
  const g = new THREE.Group(), H = { soft: { color: 0x202226, roughness: .8 }, body: { color: 0xd3d7dc, roughness: .3, metalness: .2, clearcoat: .9 }, band: { color: 0x33363c, roughness: .5 }, metal: { color: 0xc9a24a, roughness: .22, metalness: 1 } }, mat = {}, glow = basic(0xc9a24a), at = V(0, -1.39, -.54);
  for (const k in H) g.add(mesh(M['h_' + k], mat[k] = phys(H[k]))); g.add(mesh(M.h_glow, glow)); g.children.forEach(m => m.position.copy(at)); g.children[4].scale.set(1.012, 1, 1); g.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(V(-.9, -4, 0), V(0, 1, 0)), p = (ray.intersectObjects([g.children[1]])[0]?.point ?? V(-.93, -1.2, 0)).clone(), port = mesh(new THREE.CylinderGeometry(.12, .15, .1, 32), mat.band); port.position.copy(p); g.add(port);
  return { g, sock: { p: p.add(V(0, -.05, 0)), d: V(-.14, 1, 0).normalize(), u: V(0, 0, 1) }, live(on, S, t) { mat.body.color.copy(S.pc); mat.band.color.copy(S.pc).multiplyScalar(.45).addScalar(.012); glow.color.copy(S.col[2]).multiplyScalar(on ? 1.2 + .7 * Math.sin(t * 6) : .25); } };
}
function speaker() {
  // активний студійний монітор: корпус із заокругленням, динаміки поверх панелі, тож нічого не зрізано
  const g = new THREE.Group(), cab = phys({ color: 0x16181b, roughness: .34, metalness: .2, clearcoat: .6 }), face = phys({ color: 0x25282d, roughness: .5, metalness: .35 }), ringM = phys({ color: 0xd0d4d9, metalness: 1, roughness: .2 }), copper = phys({ color: 0xc8764a, metalness: 1, roughness: .3, side: 2 }), rub = phys({ color: 0x0d0e10, roughness: .55, side: 2 }), halo = phys({ color: 0x2a2d32, metalness: .8, roughness: .3, clearcoat: 1 });
  add(g, slab(7.6, 12.4, .9, 6.8, cab, .3), 0, 0, -3.6); add(g, slab(7.1, 11.9, .7, .3, face, .1), 0, 0, 3.1);
  const drv = (r, y, tw) => { const o = new THREE.Group(), cone = new THREE.Group(); o.rotation.x = Math.PI / 2; add(g, o, 0, y, 3.4);
    o.add(lathe([[r * 1.24, 0], [r * 1.24, .16], [r * 1.2, .24], [r * 1.06, .24], [r, .12], [r * .97, 0]], ringM, 96)); // рамка
    add(o, mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, .02, 72), rub), 0, .01, 0);
    if (tw) o.add(lathe([[r * .98, .16], [r * .72, .08], [r * .5, .05]], face, 72)), cone.add(lathe([[r * .5, .05], [r * .44, .2], [r * .28, .33], [0, .4]], copper, 64));
    else { o.add(lathe([[r * .99, .14], [r * .95, .34], [r * .88, .4], [r * .81, .32], [r * .78, .16]], rub, 96)); cone.add(lathe(Array.from({ length: 61 }, (_, i) => { const u = i / 60; return [r * (.79 - .49 * u), .2 - .19 * u + Math.sin(u * 44) * .008]; }), copper, 96), lathe([[r * .31, .03], [r * .27, .2], [r * .15, .32], [0, .36]], rub, 64)); }
    o.add(cone); return cone; };
  const wf = drv(2.5, -1.5), tw = drv(1.02, 3.5, 1), hl = add(g, mesh(new THREE.TorusGeometry(3.17, .07, 12, 96), halo), 0, -1.5, 3.42);
  for (const s of [-1, 1]) for (const y of [-5.35, 5.35]) { const b = mesh(new THREE.CylinderGeometry(.14, .14, .08, 6), ringM); b.rotation.x = Math.PI / 2; add(g, b, s * 3, y, 3.42); }
  add(g, slab(3.6, .5, .24, .06, phys({ color: 0x020203, roughness: .9 }), .02), 0, -5.15, 3.38);
  // кабель входить ззаду, динамік і кільце беруть його колір
  let lvl = 0, hit = -9, next = -9;
  return { g, sock: { p: V(-2.9, -2.6, -3.62), d: V(.72, 0, .69).normalize(), u: V(0, 1, 0) }, live(on, S, t) { 
    // удари трьох сил — сильний, середній, слабкий — у випадковому порядку і з різними паузами, як у музиці
    if (t >= next || t < hit - 1) { const r = Math.random; lvl = (lvl + 1 + (r() < .5)) % 3; hit = t; next = t + [.27, .27, .4, .54][Math.floor(r() * 4)]; }
    const e = t - hit, b = on * [1, .55, .24][lvl] * Math.min(1, e / .03) * Math.exp(-e * 5.5);
    wf.position.y = b * (.17 * Math.cos(e * 44) + .04 * Math.sin(e * 66)); tw.position.y = b * .025 * Math.sin(e * 78); copper.color.setHex(0xc8764a).lerp(S.col[2], on); halo.color.setHex(0x2a2d32).lerp(S.col[2], on); } };
}
const glare = () => phys({ color: 0x000000, roughness: .08, metalness: 0, transparent: true, opacity: .1, clearcoat: 1, depthWrite: false });
function tv() {
  const g = new THREE.Group(), frame = phys({ color: 0x2b2e33, metalness: .9, roughness: .3 }); g.add(rbox(21, 12, .36, .14, frame)); add(g, rbox(19.6, 6.4, 1.3, .3, soft), -.55, -2.2, -.75);
  // жива картинка: полярне сяйво над гірським озером
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, on: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
    uniform float t, on; varying vec2 u;
    float h(float n){ return fract(sin(n * 127.1) * 43758.5); }
    float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
    float ridge(float x, float s){ return .5 * n1(x * 3. + s) + .27 * n1(x * 7. + s) + .13 * n1(x * 17. + s) + .06 * n1(x * 41. + s) + .025 * n1(x * 97. + s); }
    vec3 sky(vec2 p){
      vec3 c = mix(vec3(.10, .20, .38), vec3(.008, .014, .06), smoothstep(.0, .75, p.y)); c += vec3(.85, .30, .20) * exp(-p.y * 7.5) * .75;
      vec2 g = floor(p * vec2(230., 120.)); float s = h(g.x * 1.7 + g.y * 91.3); c += step(.9965, s) * (.6 + .4 * sin(t * 2. + s * 900.)) * smoothstep(.15, .5, p.y);
      for (int i = 0; i < 3; i++) { float k = float(i), x = p.x * 2.2 + k * 1.7, w = .30 + k * .1 + .09 * sin(x * 1.6 + t * .22 + k) + .05 * sin(x * 4.1 - t * .31); float d = p.y - w; float a = smoothstep(-.012, .02, d) * exp(-d * (6.5 - k)) * (.55 + .45 * n1(x * 16. + t * .7)) * (.6 + .4 * n1(x * 3. - t * .2)); c += a * mix(vec3(.10, 1., .55), vec3(.55, .2, 1.), clamp(d * 3.4 + k * .16, 0., 1.)) * .62; }
      return c; }
    vec3 land(vec2 p){ vec3 c = sky(p);
      float r = .10 + .30 * ridge(p.x * 1.1, 4.); if (p.y < r) { float sn = smoothstep(r - .11, r - .015, p.y + .03 * n1(p.x * 60.)); c = mix(vec3(.018, .035, .08), vec3(.34, .46, .66), sn * (.35 + .65 * n1(p.x * 90. + p.y * 40.))) + vec3(.01, .07, .05); }
      r = .05 + .18 * ridge(p.x * 1.7 + 3., 9.); if (p.y < r) c = mix(vec3(.008, .02, .04), vec3(.03, .075, .10), smoothstep(r - .06, r, p.y));
      r = .015 + .05 * n1(p.x * 60.) * (.4 + .6 * n1(p.x * 5.)) + .02 * n1(p.x * 9.); if (p.y < r) c = vec3(.006, .014, .02); return c; }
    void main(){ vec2 p = vec2(u.x * 1.77, u.y); float y0 = .3; vec3 c;
      if (p.y > y0) c = land(vec2(p.x, p.y - y0)); else { float d = y0 - p.y; vec2 q = vec2(p.x + sin(d * 150. - t * 1.6) * .0035 * (1. + d * 14.), d * 1.12 + sin(p.x * 26. + t) * .003); c = land(q) * mix(.72, .34, d / y0) + vec3(.0, .012, .022); c += exp(-d * 90.) * vec3(.10, .22, .24); }
      float open = smoothstep(0., .5, on); float band = step(abs(u.y - .5), .5 * open + .002); gl_FragColor = vec4(mix(vec3(.006), c * 1.25 + (1. - smoothstep(.5, 1., on)) * .5 * open, band * step(.02, on)), 1.);
      #include <colorspace_fragment>
    }` });
  add(g, mesh(new THREE.PlaneGeometry(20.7, 11.7), m), 0, 0, .19);
  const tag = draw(512, 256, (x, w, h) => { x.fillStyle = '#fff'; x.font = '600 190px ' + FONT; x.textBaseline = 'middle'; x.fillText('8K', 10, h / 2 + 10); x.font = '400 50px ' + FONT; x.fillText('120 Hz', 290, h / 2 + 56); }, { transparent: true, opacity: 0, depthWrite: false }); add(g, mesh(new THREE.PlaneGeometry(5.6, 2.8), tag), -6.9, 4.0, .26).renderOrder = 2;
  add(g, mesh(new THREE.PlaneGeometry(20.7, 11.7), glare()), 0, 0, .23); const led = add(g, mesh(new THREE.CircleGeometry(.08, 16), basic(0xff2a1c)), 9.9, -5.72, .24);
  for (const s of [-1, 1]) { const f = rbox(.32, 2.2, .32, .1, frame); f.rotation.z = s * .5; add(g, f, s * 6.6, -6.7, 0); add(g, rbox(.34, .2, 5, .08, frame), s * 7.1, -7.6, 0); }
  add(g, rbox(.12, 2.1, .9, .04, metal), -10.36, -2.6, -.8);
  return { g, sock: { p: V(-10.42, -2.6, -.75), d: V(1, 0, 0), u: V(0, 0, 1) }, live(on, S, t) { m.uniforms.t.value = t + 20; m.uniforms.on.value = on; tag.opacity = Math.max(0, on * 2 - 1); led.visible = on < .5; } };
}
function laptop() {
  const g = new THREE.Group(), lid = new THREE.Group(), al = phys({ color: 0x9298a0, metalness: .95, roughness: .3, clearcoat: .25 }), well = phys({ color: 0x0f1012, roughness: .55 }), keyM = phys({ color: 0x1b1d21, roughness: .55 }), glow = basic(0x000000);
  const W = 17, D = 11.6, flat = (o, y) => { o.rotation.x = -Math.PI / 2; o.position.y = y; g.add(o); return o; };
  flat(slab(W, D, .75, .5, al, .13), -.26); flat(slab(W - .5, D - .5, .6, .12, soft, .04), -.34);
  // клавіатура з підсвіткою і справжніми літерами
  flat(slab(14.3, 5.5, .22, .03, well, .01), .222).position.z = -1.7; const gp = flat(mesh(new THREE.PlaneGeometry(14, 5.2), glow), .256); gp.position.z = -1.7;
  const rows = ['esc,F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,⏻', '`,1,2,3,4,5,6,7,8,9,0,-,=,delete:1.6', 'tab:1.6,Q,W,E,R,T,Y,U,I,O,P,[,],\\', 'caps:1.85,A,S,D,F,G,H,J,K,L,;,\',return:1.75', 'shift:2.35,Z,X,C,V,B,N,M,<,>,/,shift:2.25', 'fn,ctrl,alt,cmd:1.3,space:5.4,cmd:1.3,alt,←,↑↓,→'], K = [], T = [];
  rows.forEach((r, i) => { const k = r.split(',').map(s => { const [a, b] = s.length > 1 ? s.split(':') : [s]; return [a, +(b || 1)]; }), sum = k.reduce((a, b) => a + b[1], 0), u = 13.9 / sum; let x = -6.95; const h = i ? .86 : .56, z = i ? -4.36 + i * .915 + .12 : -4.1; k.forEach(([n, w]) => { K.push([x + w * u / 2, z, w * u - .15, h - .12]); T.push([n === 'space' ? '' : n, x + w * u / 2, z]); x += w * u; }); });
  const im = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, .07), keyM, K.length), q = new THREE.Matrix4(); K.forEach(([x, z, w, d], i) => im.setMatrixAt(i, q.makeScale(w, .13, d).setPosition(x, .3, z))); g.add(im);
  const let_ = draw(1680, 640, (x, w, h) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; T.forEach(([n, X, Z]) => { x.font = `500 ${n.length > 1 ? 24 : 42}px ${FONT}`; x.fillText(n, (X + 7) * 120, (Z + 1.7 + 2.667) * 120); }); }, { transparent: true }); flat(mesh(new THREE.PlaneGeometry(14, 5.333), let_), .372).position.z = -1.7;
  const pad = flat(slab(6.4, 3.7, .25, .02, phys({ color: 0x4b5057, metalness: .8, roughness: .36 }), .008), .224); pad.position.z = 3.35;
  const dots = draw(64, 512, (x, w, h) => { x.fillStyle = '#0008'; for (let i = 0; i < 6; i++) for (let j = 0; j < 48; j++) { x.beginPath(); x.arc(6 + i * 10.4, 6 + j * 10.6, 2.6, 0, 7); x.fill(); } }, { transparent: true }); for (const s of [-1, 1]) { const o = flat(mesh(new THREE.PlaneGeometry(.64, 5.1), dots), .245); o.position.x = s * 7.82; o.position.z = -1.7; }
  // порти на лівому боці
  for (const [z, w] of [[-3.2, .95], [-1.7, .95], [.2, 1.5]]) add(g, rbox(.06, .27, w, .1, phys({ color: 0x020203, roughness: .7 })), -W / 2 - .005, 0, z);
  add(lid, slab(W, 11, .7, .24, al, .08), 0, 5.5, -.14); add(lid, slab(W - .12, 10.88, .64, .05, phys({ color: 0x020203, roughness: .12, clearcoat: 1 }), .02), 0, 5.5, .08);
  const tex = new THREE.TextureLoader().load('assets/img/screen.webp'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const scr = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0 });
  add(lid, mesh(new THREE.PlaneGeometry(16.3, 10.19), scr), 0, 5.52, .14); add(lid, mesh(new THREE.PlaneGeometry(16.3, 10.19), glare()), 0, 5.52, .15); add(lid, mesh(new THREE.CircleGeometry(.06, 16), basic(0x1c2a44)), 0, 10.78, .145);
  const hinge = mesh(new THREE.CylinderGeometry(.2, .2, 13.4, 20), soft); hinge.rotation.z = Math.PI / 2; add(g, hinge, 0, .2, -5.75); lid.position.set(0, .2, -5.75); lid.rotation.x = -.26; g.add(lid);
  return { g, sock: { p: V(-W / 2 - .03, 0, -3.2), d: V(1, 0, 0), u: V(0, 1, 0) }, live(on, S, t) { scr.color.setScalar(on); glow.color.copy(S.col[2]).multiplyScalar(on * (.9 + .25 * Math.sin(t * 2.6))); let_.color.setScalar(.35 + .65 * on); } };
}
function phone() {
  const g = new THREE.Group(), frame = phys({ color: 0xb9bdc4, metalness: 1, roughness: .24 }); add(g, slab(6.16, 12.76, 1.03, .68, frame, .1), 0, 0, -.34);
  add(g, mesh(new THREE.ShapeGeometry(box2(6, 12.6, .95), 20), phys({ color: 0x020203, roughness: .1, clearcoat: 1 })), 0, 0, .345);
  for (const [s, y, h] of [[1, 2.2, 1.7], [-1, 3.1, .9], [-1, 1.7, .9]]) add(g, rbox(.14, h, .24, .06, frame), s * 3.1, y, 0);
  add(g, rbox(.95, .08, .26, .03, phys({ color: 0x020203 })), 0, -6.37, 0); for (let i = 0; i < 10; i++) if (i < 4 || i > 5) add(g, mesh(new THREE.SphereGeometry(.07, 10, 8), soft), (i - 4.5) * .3 + (i < 5 ? -.55 : .55), -6.36, 0);
  const fit = m => { const s = mesh(new THREE.ShapeGeometry(box2(5.62, 12.22, .8), 20), m), uv = s.geometry.attributes.uv, p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.62 + .5, p.getY(i) / 12.22 + .5); return s; };
  // шпалери світлотінню, колір дає кабель
  const paper = new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 a, b; uniform float t; varying vec2 u; void main(){ vec3 c = mix(a * .10, a * .55, smoothstep(1., .1, u.y));
    for (int i = 0; i < 6; i++) { float k = float(i), y = .74 - k * .115 + sin(u.x * 4.2 + k * 1.1 + t * .25) * .055 + sin(u.x * 9. - k + t * .17) * .012, d = y - u.y; float m = smoothstep(0., .003, d); vec3 w = mix(a, b, fract(k * .5) * 1.6) * (1.05 - k * .1); c = mix(c, w * (.35 + .75 * exp(-d * 9.)), m * .85); }
    gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` });
  add(g, fit(paper), 0, 0, .355); const c = document.createElement('canvas'); c.width = 540; c.height = 1174; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; add(g, fit(new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })), 0, 0, .365); let last = '';
  return { g, sock: { p: V(0, -6.42, 0), d: V(0, 1, 0), u: V(0, 0, 1) }, live(on, S, t) {
    paper.uniforms.a.value.copy(S.col[2]); paper.uniforms.b.value.copy(S.col[0]).lerp(S.col[2], .45); paper.uniforms.t.value = t; frame.color.copy(S.pc).lerp(_c.set(0xb9bdc4), .35);
    const f = Math.round(on * 20) / 20, ph = on > .5 ? Math.round((t % 2) * 15) : 0, k = f + '|' + ph; if (k === last) return; last = k;
    const w = 540, h = 1174, pct = 24 + 58 * f; x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 150px ' + FONT; x.fillText('12:40', w / 2, 300); x.fillStyle = '#030304'; x.beginPath(); x.arc(w / 2, 46, 16, 0, 7); x.fill();
    tex.needsUpdate = true; if (!f) return; x.globalAlpha = f; x.lineWidth = 18; x.lineCap = 'round'; x.strokeStyle = '#ffffff40'; x.beginPath(); x.arc(w / 2, 680, 132, 0, 7); x.stroke(); x.strokeStyle = '#fff'; x.beginPath(); x.arc(w / 2, 680, 132, -1.57, -1.57 + 6.283 * pct / 100); x.stroke(); x.font = '500 82px ' + FONT; x.fillStyle = '#fff'; x.fillText(Math.round(pct) + '%', w / 2 + 14, 708); x.globalAlpha = f * (.5 + .5 * Math.cos(ph / 30 * 6.283)); BOLT(x, 34, w / 2, 600); x.globalAlpha = 1;
  } };
}
// [модель, поворот відносно камери, прямокутник на екрані (центр x, y, пів ширини, пів висоти), те саме для телефона, довжина корпусу штекера до гнізда, найменший масштаб]
export const PROPS = {
  xlrf: [mic, [.04, .25, .06], [.44, .3, .3, .54], [.22, .38, .6, .31], 2.75, 1.02], jack: [phones, [.1, .5, 0], [.44, .3, .44, .54], [.16, .37, .74, .31], 2.45, 3.2], rca: [speaker, [.05, .3, 0], [.5, .04, .4, .78], [.26, .32, .64, .34], 2.32, 1],
  hdmi: [tv, [.03, .1, 0], [.4, .06, .56, .72], [.14, .34, .74, .34], 1.4, .8], usbc: [laptop, [.34, .34, 0], [.42, .04, .54, .72], [.16, .34, .74, .34], 1.12, .95], lightning: [phone, [-.02, .3, -.04], [.46, .24, .36, .56], [.24, .33, .5, .29], 1.02, .8],
};
