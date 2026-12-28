// Готує легкі версії 3D-моделей: об'єднує деталі за матеріалом, спрощує сітку, стискає
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import { gzipSync } from 'node:zlib'; import fs from 'node:fs';
import draco3d from 'draco3dgltf';
await S.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const parts = {}; // key -> {p:[],n:[],i:[]}
const put = (key, node, xf = v => v) => { const M = node.getWorldMatrix(); for (const pr of node.getMesh().listPrimitives()) { const k = key(pr, node); if (!k) continue;
  const o = parts[k] ??= { p: [], n: [], i: [] }, P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), I = pr.getIndices(), base = o.p.length / 3, v = [], q = [];
  const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]);
  for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); N.getElement(i, q); const w = [0, 1, 2].map(r => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]), n = [0, 1, 2].map(r => M[r] * q[0] + M[4 + r] * q[1] + M[8 + r] * q[2]), l = Math.hypot(...n) || 1; o.p.push(...xf(w)); o.n.push(...n.map(a => a / l)); }
  const c = I ? I.getCount() : P.getCount(); for (let i = 0; i < c; i += 3) { const t = [0, 1, 2].map(j => base + (I ? I.getScalar(i + j) : i + j)); if (det < 0) t.reverse(); o.i.push(...t); } } };
const car = await io.read('/home/claude/khronosgroup/gltf-sample-assets/Models/CarConcept/GLB/CarConcept.glb');
const wheel = [-.98, .38, -1.31];
for (const n of car.getRoot().listNodes()) { if (!n.getMesh()) continue; const nm = n.getName(), par = n.getParentNode()?.getName() ?? '';
  if (/^Interior|^Engine|HoodInterior|License|HoodUnder/.test(nm)) continue;
  if (/^Wheel/.test(nm + par)) { if ((nm + par).includes('WheelRearR')) put(pr => { const m = pr.getMaterial()?.getName() ?? ''; return 'w_' + (/Rim2/.test(m) ? 'rim2' : /Rim1/.test(m) ? 'rim' : /Tire/.test(m) ? 'tyre' : /Disc/.test(m) ? 'disc' : 'brake'); }, n, ([x, y, z]) => [x - wheel[0], y - wheel[1], z - wheel[2]]); continue; }
  put(pr => { const m = pr.getMaterial()?.getName() ?? ''; return 'c_' + (/Paint 1/.test(m) ? 'paint' : /Paint 2/.test(m) ? 'trim' : /Glass/.test(m) ? 'glass' : /Brakelight/.test(m) ? 'red' : /Headlight/.test(m) ? 'white' : /Signal/.test(m) ? 'amber' : /Mirror/.test(m) ? 'mirror' : 'black'); }, n); }
const hp = await io.read('/home/claude/trees/pmndrs_market-assets/files/models/headphones/model.gltf');
for (const n of hp.getRoot().listNodes()) if (n.getMesh()) put(pr => 'h_' + { 'Cushion': 'soft', 'Black-1': 'body', 'Black-2': 'band', 'Connector': 'metal', 'GlowBlue': 'glow' }[pr.getMaterial().getName()], n);
const LIM = { c_paint: 26000, c_trim: 13000, c_glass: 6000, c_black: 8000, w_rim: 4200, w_rim2: 900, w_brake: 900, h_soft: 5000, h_body: 11000, h_band: 4000, h_metal: 4000 };
const head = {}, bufs = []; let off = 0, tt = 0;
for (const [k, o] of Object.entries(parts)) {
  const map = new Map(), P = [], N = [], I = []; // зварити однакові вершини
  const re = []; for (let i = 0; i < o.p.length / 3; i++) { const a = o.p.slice(i * 3, i * 3 + 3), b = o.n.slice(i * 3, i * 3 + 3), h = a.map(v => Math.round(v * 2e4)) + '|' + b.map(v => Math.round(v * 24)); let j = map.get(h); if (j === undefined) { j = P.length / 3; map.set(h, j); P.push(...a); N.push(...b); } re.push(j); }
  for (let i = 0; i < o.i.length; i += 3) { const t = [re[o.i[i]], re[o.i[i + 1]], re[o.i[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t); }
  let idx = new Uint32Array(I), err = 0; const pf = new Float32Array(P), nf = new Float32Array(N);
  const lim = (LIM[k] ?? 4000) * 3; if (idx.length > lim) [idx, err] = S.simplifyWithAttributes(idx, pf, 3, nf, 3, [.5, .5, .5], null, lim, .02, []);
  const used = new Map(), oi = new Uint32Array(idx.length); idx.forEach((v, i) => { if (!used.has(v)) used.set(v, used.size); oi[i] = used.get(v); });
  const n = used.size, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of used.keys()) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], pf[v * 3 + c]); hi[c] = Math.max(hi[c], pf[v * 3 + c]); }
  const sc = Math.max(...hi.map((h, c) => h - lo[c])) / 65535, big = n > 65535; if (big) throw k;
  // розкладено по байтах із різницями — так краще стискається
  const q = [0, 1, 2].map(() => new Uint16Array(n)), m = [0, 1, 2].map(() => new Uint8Array(n)); let j = 0; for (const v of used.keys()) { for (let c = 0; c < 3; c++) { q[c][j] = Math.round((pf[v * 3 + c] - lo[c]) / sc); m[c][j] = Math.round(nf[v * 3 + c] * 127) + 128; } j++; }
  const out = Buffer.alloc(n * 9 + oi.length * 2); let w = 0; const d16 = a => { let pr = 0; const L = w, H = w + a.length; a.forEach((v, i) => { let d = (v - pr) & 65535; d = ((d << 1) ^ (d & 32768 ? 65535 : 0)) & 65535; pr = v; out[L + i] = d & 255; out[H + i] = d >> 8; }); w += a.length * 2; };
  q.forEach(d16); m.forEach(a => { let pr = 0; a.forEach(v => { out[w++] = (v - pr) & 255; pr = v; }); }); d16(oi);
  head[k] = [off, n, oi.length, ...lo.map(v => +v.toFixed(5)), sc]; off += out.length; bufs.push(out); tt += oi.length / 3; console.log(k, 'tri', o.i.length / 3, '→', oi.length / 3, 'v', n, 'err', err.toFixed(4), lo.map(v => v.toFixed(2)) + ' .. ' + hi.map(v => v.toFixed(2)));
}
const raw = Buffer.concat(bufs), z = gzipSync(raw, { level: 9 }); console.log('tri', tt, 'raw', raw.length, 'gz', z.length);
fs.writeFileSync('/home/claude/site/assets/models.js', `/* 3D: "Car Concept" (c) Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0, https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept — змінено: спрощено, без логотипів і салону. Навушники: sudeepsingh, CC0 */\nwindow.__models=${JSON.stringify([head, z.toString('base64')])};\n`);
