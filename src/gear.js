// Техніка для сцен: пульт і клавіатура власного дизайну, без логотипів.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const phys = o => new THREE.MeshPhysicalMaterial(o);
const cap = phys({ color: 0x24262a, metalness: .2, roughness: .42, clearcoat: .3, clearcoatRoughness: .4 });
const alu = phys({ color: 0x7c7f84, metalness: 1, roughness: .36 });
const slot = new THREE.MeshBasicMaterial({ color: 0x050506 });
const O = new THREE.Object3D();

function many(geo, mat, list, shadow = true) { // list: [x, y, z, поворот, колір]
  const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
  list.forEach(([x, y, z, r = 0, k], i) => { O.position.set(x, y, z); O.rotation.set(0, 0, r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (k !== undefined) m.setColorAt(i, c.set(k)); });
  m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; return m;
}
const slab = (w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const lathe = (p, s = 40) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), s).rotateX(Math.PI / 2);
const rnd = i => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); };


const basic = (color, o) => new THREE.MeshBasicMaterial({ color, ...o });
function canvas(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, ...o });
}
const plane = (w, h, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); return p; };
const FONT = 'Geo, "Helvetica Neue", Arial, sans-serif';

/* ---------- DJ-пульт: дві деки і мікшер на чотири канали ---------- */
export function mixer() {
  const g = new THREE.Group(), W = 34, H = 20;
  const top = phys({ color: 0x0d0e10, metalness: .35, roughness: .5 }), gloss = phys({ color: 0x08090a, roughness: .5, metalness: .2 });
  g.add(slab(W, H, 1.6, .35, top, 0, 0, -.8), slab(W + .3, H + .3, .5, .2, alu, 0, 0, -1.35), slab(9.4, H - .6, .14, .06, gloss, 0, 0, .02));
  // задня панель: сюди входить кабель
  g.add(slab(9.6, 1.5, .3, .8, phys({ color: 0x1b1d21, metalness: .6, roughness: .4 }), 7.4, H / 2 + .35, -.95));
  for (const [x, c] of [[4.4, 0xd6231f], [6, 0xf0f1f3], [8.2, 0xd6231f], [9.8, 0xf0f1f3]]) { const o = new THREE.Group(); o.add(new THREE.Mesh(lathe([[0, 0], [.54, 0], [.54, .16], [.46, .22], [.46, .4], [.3, .4], [.3, .05]], 40), phys({ color: c, roughness: .4 })), new THREE.Mesh(lathe([[.3, .05], [.3, .55], [.21, .55], [.21, .05]], 40), phys({ color: 0xd9a441, metalness: 1, roughness: .25 }))); o.position.set(x, H / 2 + 1.1, -.55); g.add(o); }
  const print = [], knobs = [], marks = [], rings = [], leds = [], slots = [], caps = [], lines = [], pads = [], small = [];
  const txt = (s, x, y, k = .26, c = '#aeb3b9') => print.push([s, x, y, k, c]);
  const knob = (x, y, i, n) => { const a = (rnd(i) - .5) * 3.4; knobs.push([x, y, .08, a]); marks.push([x + Math.sin(-a) * .3, y + Math.cos(a) * .3, .748, a]); rings.push([x, y, .09]); if (n) txt(n, x, y - .82, .22); };
  const fader = (x, y, h, v) => { slots.push([x, y, .1, h]); caps.push([x, y - h / 2 + v * h, .4]); };
  // мікшер
  for (let c = 0; c < 4; c++) {
    const x = (c - 1.5) * 2.25;
    ['TRIM', 'HI', 'MID', 'LOW', 'FILTER'].forEach((n, r) => knob(x, 8.2 - r * 1.85, c * 7 + r, n));
    fader(x - .3, -4.1, 5, .35 + rnd(c + 3) * .6); txt(String(c + 1), x - .3, -7.15, .4, '#e8eaec');
    const lv = 6 + Math.floor(rnd(c + 9) * 5);
    for (let i = 0; i < 14; i++) leds.push([x + .62, -6.5 + i * .36, .12, 0, i > lv ? 0x12181a : i > 11 ? 0xff3b28 : i > 8 ? 0xffb020 : 0x35e07a]);
    small.push([x, -.55, .14, 0, c === 1 || c === 2 ? 0xffa21f : 0x2a2d31]); txt('CUE', x, -.55, .2, c === 1 || c === 2 ? '#241500' : '#9aa0a6');
  }
  slots.push([0, -8.7, .1, -5]); caps.push([.9, -8.7, .4, Math.PI / 2]);
  // деки
  const jogs = [];
  for (const s of [-1, 1]) {
    const X = s * 10.9;
    const jog = new THREE.Group(), edge = phys({ color: 0x2b2d31, metalness: 1, roughness: .35 });
    const teeth = many(new THREE.BoxGeometry(.13, .22, .5), edge, Array.from({ length: 110 }, (_, i) => { const a = i / 110 * Math.PI * 2; return [Math.cos(a) * 4.32, Math.sin(a) * 4.32, .5, a]; }));
    const rim = new THREE.Mesh(lathe([[0, .1], [4.6, .1], [4.6, .22], [4.3, .3], [4.3, .74], [4.12, .82], [3.95, .82]].reverse(), 120), edge); rim.geometry.scale(1, 1, 1);
    const plate = new THREE.Mesh(lathe([[1.75, .8], [3.98, .8]].reverse(), 120), phys({ color: 0x4b4e53, metalness: 1, roughness: .3, anisotropy: .9, side: 2 }));
    const lp = new THREE.Mesh(new THREE.RingGeometry(4.62, 4.74, 120), basic(s < 0 ? 0x2f8dff : 0xff5a1f, { toneMapped: false })); lp.position.z = .1;
    const hub = plane(3.6, 3.6, canvas(512, 512, (x, w) => {
      x.fillStyle = '#050607'; x.beginPath(); x.arc(256, 256, 254, 0, 7); x.fill(); x.lineWidth = 14; x.strokeStyle = '#23272c'; x.beginPath(); x.arc(256, 256, 226, 0, 7); x.stroke();
      x.strokeStyle = s < 0 ? '#4da0ff' : '#ff7a3d'; x.beginPath(); x.arc(256, 256, 226, -1.57, s < 0 ? 1.9 : .6); x.stroke();
      x.fillStyle = '#f2f4f6'; x.textAlign = 'center'; x.font = '500 104px ' + FONT; x.fillText(s < 0 ? '128.0' : '126.5', 256, 268); x.fillStyle = '#9aa1a8'; x.font = '400 42px ' + FONT; x.fillText('BPM', 256, 334); x.fillText(s < 0 ? '02:47' : '04:12', 256, 172);
    }), 0, 0, .81);
    rim.castShadow = rim.receiveShadow = plate.receiveShadow = true; edge.side = 2; jog.add(rim, teeth, plate, lp, hub); jog.position.set(X, 1.2, 0); g.add(jog); jogs.push(jog);
    // екран з доріжкою
    g.add(plane(9.4, 2.5, canvas(1024, 272, (x, w, h) => {
      x.fillStyle = '#040506'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 5) { const b = Math.pow(Math.abs(Math.sin(i * .049)), 8), v = (18 + b * 78 + rnd(i + s) * 34) * (.6 + .4 * Math.sin(i * .006 + s)); x.fillStyle = i < w / 2 ? (s < 0 ? '#1f5fae' : '#a8401a') : (s < 0 ? '#58a9ff' : '#ff7f45'); x.fillRect(i, 160 - v / 1.3, 3, v * 1.54); }
      x.fillStyle = '#fff'; x.fillRect(w / 2 - 1.5, 62, 3, h); x.font = '500 34px ' + FONT; x.fillText(s < 0 ? 'DECK 1' : 'DECK 2', 24, 44); x.fillStyle = '#9aa1a8'; x.textAlign = 'right'; x.fillText(s < 0 ? 'Am' : 'C', w - 24, 44);
    }), X, 8, .03));
    // педи
    for (let i = 0; i < 8; i++) pads.push([X - 3 + (i % 4) * 2, -5.7 - Math.floor(i / 4) * 1.75, .1, 0, s < 0 ? (i < 4 ? 0x2f8dff : 0x22c7dd) : (i < 4 ? 0xff7a1f : 0xff3d4e)]);
    fader(X + s * 5.3, .6, 6.4, .5 + s * .08); txt('TEMPO', X + s * 5.3, -3.1, .24);
    for (const [i, n, c] of [[0, 'CUE', 0xffa21f], [1, 'PLAY', 0x35e07a]]) { const b = new THREE.Mesh(new THREE.TorusGeometry(.62, .06, 12, 48), basic(c, { toneMapped: false })), k = new THREE.Mesh(lathe([[0, .3], [.5, .3], [.56, .24], [.56, 0]].reverse()), cap); b.position.set(X - s * 5.3, -5.7 - i * 1.75, .1); k.position.set(X - s * 5.3, -5.7 - i * 1.75, 0); g.add(b, k); txt(n, X - s * 5.3, -5.7 - i * 1.75, .22, '#e8eaec'); }
  }
  const slotG = new THREE.BoxGeometry(1, 1, .02), sl = new THREE.InstancedMesh(slotG, slot, slots.length);
  slots.forEach(([x, y, z, h], i) => { O.position.set(x, y, z); O.rotation.set(0, 0, 0); O.scale.set(h < 0 ? -h : .13, h < 0 ? .13 : h, 1); O.updateMatrix(); sl.setMatrixAt(i, O.matrix); }); O.scale.set(1, 1, 1);
  const fc = many(new RoundedBoxGeometry(1.0, .58, .62, 4, .08), phys({ color: 0x2c2f33, metalness: .7, roughness: .3 }), caps);
  g.add(sl, fc, many(new THREE.BoxGeometry(.94, .045, .02), basic(0xf4f5f6), caps.map(([x, y, z, a]) => [x, y, .715, a]), false),
    many(lathe([[0, .66], [.4, .66], [.44, .62], [.47, .1], [.55, .06], [.55, 0]].reverse()), phys({ color: 0x1d1f22, roughness: .4, clearcoat: .4, side: 2 }), knobs),
    many(new THREE.BoxGeometry(.06, .28, .02), basic(0xf4f5f6), marks, false), many(new THREE.RingGeometry(.58, .625, 40), basic(0x8d9298), rings, false),
    many(new THREE.BoxGeometry(.34, .24, .05), basic(0xffffff, { toneMapped: false }), leds, false), many(new RoundedBoxGeometry(1.1, .5, .14, 3, .06), basic(0xffffff), small, false),
    many(new RoundedBoxGeometry(1.72, 1.47, .16, 4, .08), basic(0xffffff, { toneMapped: false }), pads, false), many(new RoundedBoxGeometry(1.6, 1.35, .24, 4, .1), phys({ color: 0xffffff, roughness: .8, metalness: 0 }), pads.map(p => [...p.slice(0, 4), new THREE.Color(p[4]).multiplyScalar(.16).getHex()])));
  // друк на панелі
  const K = 60; g.add(plane(W, H, canvas(W * K, H * K, x => { x.textAlign = 'center'; x.textBaseline = 'middle'; print.forEach(([s, a, b, k, c]) => { x.fillStyle = c; x.font = `500 ${k * K}px ${FONT}`; x.fillText(s, (a + W / 2) * K, (H / 2 - b) * K); }); }, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, 0, .24));
  g.jogs = jogs; return g;
}

/* ---------- низькопрофільна клавіатура з літерами ---------- */
export function keyboard() {
  const g = new THREE.Group(), u = 1.9, W = 15 * u, H = 6 * u;
  // розкладка Mac, тільки англійські літери
  const L = 'esc,F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,⏏;`~,1!,2@,3#,4$,5%,6^,7&,8*,9(,0),-_,=+,delete;tab,Q,W,E,R,T,Y,U,I,O,P,[{,]},\\|;caps lock,A,S,D,F,G,H,J,K,L,¦:,\'",return;shift,Z,X,C,V,B,N,M,¸<,.>,/?,shift;fn,control,option,command,,command,option,←,↑,→'.split(';').map(r => r.split(','));
  const widths = [[1, ...Array(12).fill(1), 2], [...Array(13).fill(1), 2], [1.5, ...Array(12).fill(1), 1.5], [1.75, ...Array(11).fill(1), 2.25], [2.25, ...Array(10).fill(1), 2.75], [1, 1, 1.25, 1.5, 5.25, 1.5, 1.25, 1, 1, 0.25].slice(0, 9).concat(1.25).map((w, i) => i === 4 ? 5.25 - 1 : w)];
  const metal = phys({ color: 0x3b3e43, metalness: 1, roughness: .34, anisotropy: .8 });
  g.add(slab(W + 1, H + 2.6, .7, .25, metal, 0, .8, -.65), slab(W + 1.06, H + 2.66, .16, .07, alu, 0, .8, -.72));
  // неон під клавішами і навколо корпусу: колір щокадру задає сцена
  const neon = basic(0xffffff, { toneMapped: false, vertexColors: true }), neonM = plane(W + .05, H, neon, 0, 0, -.27); g.add(neonM);
  const halo = canvas(256, 192, (x, w, h) => { x.filter = 'blur(22px)'; x.fillStyle = '#fff'; x.fillRect(46, 46, w - 92, h - 92); x.fillRect(46, 46, w - 92, h - 92); }, { depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  halo.vertexColors = true; const strip = basic(0xffffff, { toneMapped: false, vertexColors: true }), edge = new THREE.Mesh(new RoundedBoxGeometry(W + 1.18, H + 2.78, .1, 3, .05), strip); edge.position.set(0, .8, -.84); const haloM = plane(W * 1.52, (H + 2.6) * 1.75, halo, 0, .8, -1.3); g.add(haloM, edge);
  g.neon = [neonM, haloM, edge].map((m, i) => { const p = m.geometry.attributes.position, c = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3); m.geometry.setAttribute('color', c); return { c, u: Float32Array.from({ length: p.count }, (_, j) => Math.min(1, Math.max(0, p.getX(j) / W + .5))), k: [1.5, .75, 1.9][i] }; });
  const cell = 128, C = 14, tex = canvas(C * cell, 6 * cell, x => {
    x.textBaseline = 'middle'; x.fillStyle = '#eef5ff';
    L.forEach((r, j) => r.forEach((s, i) => { const X = i * cell, Y = j * cell; s = s.replace('¦', ';').replace('¸', ',');
      if ([...s].length === 2 && !/^F\d$|^fn$/.test(s)) { const [a, b] = [...s]; x.textAlign = 'center'; x.font = `400 42px ${FONT}`; x.fillText(b, X + 64, Y + 40); x.fillText(a, X + 64, Y + 88); }
      else { x.textAlign = 'center'; x.font = `${s.length > 1 ? 400 : 500} ${s.length > 6 ? 25 : s.length > 1 ? 29 : 58}px ${FONT}`; x.fillText(s, X + 64, Y + 66); } }));
  }, { depthWrite: false, toneMapped: false });
  const keys = {}, uv = [], pos = [], idx = [];
  widths.forEach((r, j) => { let x = -W / 2; r.forEach((w, i) => {
    const cx = x + w * u / 2, cy = (2.5 - j) * u; (keys[w] ??= []).push([cx, cy, .06, 0, 0x1c1e21]);
    const o = pos.length / 3, h = .72; pos.push(cx - h, cy - h, .345, cx + h, cy - h, .345, cx + h, cy + h, .345, cx - h, cy + h, .345);
    const a = i / C, b = (i + 1) / C, c = 1 - (j + 1) / 6, d = 1 - j / 6; uv.push(a, c, b, c, b, d, a, d); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); x += w * u;
  }); });
  const topM = phys({ roughness: .46, clearcoat: .25, clearcoatRoughness: .5 });
  for (const w in keys) {
    const k = new RoundedBoxGeometry(w * u - .2, u - .2, .55, 4, .12), p = k.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + .275) / .55, hw = w * u / 2; p.setX(i, p.getX(i) * (1 - t * .1 / hw)); p.setY(i, p.getY(i) * (1 - t * .1)); }
    k.computeVertexNormals(); g.add(many(k, topM, keys[w]));
  }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx);
  g.add(new THREE.Mesh(q, tex));
  // круглі кнопки з підписами і живлення з лампочкою
  const by = H / 2 + .92, B = [['MODE', 0], ['VOL −', 1], ['VOL +', 2], ['MUTE', 3]];
  g.add(many(new THREE.CylinderGeometry(.4, .43, .2, 40).rotateX(Math.PI / 2), topM, B.map(([, i]) => [-W / 2 + .95 + i * 2.3, by, -.24, 0, 0x26282c])), many(new THREE.TorusGeometry(.45, .03, 8, 40), alu, B.map(([, i]) => [-W / 2 + .95 + i * 2.3, by, -.26])));
  const pw = new THREE.Mesh(new THREE.CylinderGeometry(.5, .53, .22, 48).rotateX(Math.PI / 2), topM.clone()); pw.material.color.set(0x26282c); pw.position.set(W / 2 - .95, by, -.23); pw.castShadow = true;
  const led = basic(0x46f08a, { toneMapped: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(.58, .05, 10, 56), led); ring.position.set(W / 2 - .95, by, -.24); g.add(pw, ring); g.led = led;
  g.add(plane(W, 1.2, canvas(W * 60, 72, x => {
    x.textBaseline = 'middle'; x.fillStyle = '#e9edf2'; x.textAlign = 'left'; x.font = `500 24px ${FONT}`; B.forEach(([n, i]) => x.fillText(n, (.95 + i * 2.3 + .6) * 60, 38));
    x.textAlign = 'right'; x.fillText('POWER', (W - .95 - .78) * 60, 38); x.strokeStyle = '#e9edf2'; x.lineWidth = 3.4; x.lineCap = 'round'; const X = (W - .95) * 60; x.beginPath(); x.arc(X, 37, 11, -1.0, 4.14); x.stroke(); x.beginPath(); x.moveTo(X, 22); x.lineTo(X, 35); x.stroke();
  }, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, by, -.11));
  return g;
}
