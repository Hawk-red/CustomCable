// Готові 3D-моделі (машина, навушники) лежать стиснутими в assets/models.js і довантажуються після першого кадру
import * as THREE from 'three';
import { gunzipSync } from 'fflate';

let wait;
export const models = () => wait ??= new Promise((ok, no) => {
  if (window.__models) return ok(unpack(window.__models));
  const s = document.createElement('script'); s.src = 'assets/models.js'; s.onload = () => { try { ok(unpack(window.__models)); } catch (e) { no(e); } }; s.onerror = no; document.head.append(s);
});

function unpack([head, b64]) {
  const s = atob(b64), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i);
  const raw = gunzipSync(z), out = {}; window.__models = null;
  for (const k in head) {
    const [off, n, ni, x, y, zz, sc] = head[k], lo = [x, y, zz]; let w = off;
    const d16 = (c, put) => { let p = 0; for (let i = 0; i < c; i++) { const d = raw[w + i] | raw[w + c + i] << 8; p = (p + ((d >> 1) ^ -(d & 1))) & 65535; put(i, p); } w += c * 2; };
    const P = new Float32Array(n * 3), N = new Int8Array(n * 4), I = new Uint16Array(ni);
    for (let c = 0; c < 3; c++) d16(n, (i, v) => { P[i * 3 + c] = lo[c] + v * sc; });
    for (let c = 0; c < 3; c++) { let p = 0; for (let i = 0; i < n; i++) { p = (p + raw[w++]) & 255; N[i * 4 + c] = p - 128; } }
    d16(ni, (i, v) => { I[i] = v; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
    out[k] = g;
  }
  return out;
}
