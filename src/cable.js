// Кабель: 4 жили, які гнуться і сплітаються прямо у вершинному шейдері.
import * as THREE from 'three';
import { TABLE, PITCH, SAMPLES } from './braid-table.js';

export const RHO = 0.11;          // радіус жили в одиницях сцени
const SPINE = 512;                // точок на осьовій лінії

const GLSL = /* glsl */ `
  attribute vec3 aP;              // s (0..1), кут, номер жили
  uniform highp sampler2D uSpine; // ряд 0: позиція, ряд 1: нормаль
  uniform highp sampler2D uBraid;
  uniform float uLen, uFront, uGap, uTime, uFat, uSwing;
  varying float vArc, vK, vAxis, vLoose;

  void spineAt(float s, out vec3 p, out vec3 n, out vec3 t){
    float f = clamp(s, 0., 1.) * ${SPINE - 1}.;
    int i = int(min(floor(f), ${SPINE - 2}.));
    float m = f - float(i);
    vec3 a = texelFetch(uSpine, ivec2(i, 0), 0).xyz, b = texelFetch(uSpine, ivec2(i + 1, 0), 0).xyz;
    n = normalize(mix(texelFetch(uSpine, ivec2(i, 1), 0).xyz, texelFetch(uSpine, ivec2(i + 1, 1), 0).xyz, m));
    t = normalize(b - a);
    p = mix(a, b, m) + t * (s - clamp(s, 0., 1.)) * uLen;
  }
  vec3 braidAt(float ph, int k){
    float f = fract(ph) * ${SAMPLES}.;
    int i = int(floor(f)) % ${SAMPLES};
    return mix(texelFetch(uBraid, ivec2(i, k), 0).xyz, texelFetch(uBraid, ivec2((i + 1) % ${SAMPLES}, k), 0).xyz, fract(f));
  }
  float looseAt(float s){
    float arc = s * uLen;
    return smoothstep(0., 3.4, arc - uFront * uLen);
  }
  vec3 strand(float s, int k, out vec3 n, out vec3 axis){
    float arc = s * uLen;
    vec3 o = braidAt(arc / ${(PITCH * RHO).toFixed(4)}, k) * ${RHO};
    float w = looseAt(s);
    float fk = float(k);
    float slot = k == 0 ? 1.5 : k == 1 ? -.5 : k == 2 ? .5 : -1.5;
    float past = max(0., arc - uFront * uLen);
    vec3 fan = vec3(slot * uGap + uSwing * sin(uFront * uLen * 2.1 + fk * 1.57) * .5 * smoothstep(0., 5., past),
                    sin(arc * .55 + fk * 1.9 + uTime * .5) * .16 + uSwing * cos(uFront * uLen * 2.1 + fk * 1.57) * .45 * smoothstep(0., 5., past), 0.);
    o = mix(o, fan, w);
    // біля роз'ємів плетіння стискається і заходить у корпус
    float e = min(arc, uLen - arc);
    o.xy *= mix(.4, 1., smoothstep(.35, 1.5, e));
    vec3 p, t;
    spineAt(s + o.z / uLen, p, n, t);
    axis = p;
    return p + n * o.x + cross(t, n) * o.y;
  }
  void cable(out vec3 pos, out vec3 nrm){
    int k = int(aP.z + .5);
    float e = .012 / uLen * 3.;
    vec3 n, ax, q0, q1;
    vec3 a = strand(aP.x - e, k, q0, q1), b = strand(aP.x + e, k, q0, q1);
    vec3 c = strand(aP.x, k, n, ax);
    vec3 t = normalize(b - a);
    vec3 u = normalize(n - t * dot(n, t)), v = cross(t, u);
    nrm = u * cos(aP.y) + v * sin(aP.y);
    pos = c + nrm * ${RHO} * uFat;
    vArc = aP.x * uLen; vK = aP.z; vLoose = looseAt(aP.x);
    vAxis = length(pos - ax) / ${RHO};
  }
`;

export class Cable {
  constructor(lite, seg = lite ? 900 : 1100, rad = lite ? 12 : 16) {
    const P = new Float32Array(4 * (seg + 1) * (rad + 1) * 3), I = [];
    let i = 0;
    for (let k = 0; k < 4; k++) for (let s = 0; s <= seg; s++) for (let r = 0; r <= rad; r++) {
      P[i++] = s / seg; P[i++] = r / rad * Math.PI * 2; P[i++] = k;
      if (s < seg && r < rad) {
        const a = k * (seg + 1) * (rad + 1) + s * (rad + 1) + r, b = a + rad + 1;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('aP', new THREE.BufferAttribute(P, 3));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.length), 3));
    g.setIndex(I);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

    const tb = new Float32Array(SAMPLES * 4 * 4);
    TABLE.forEach((v, j) => tb.set([v[0], v[1], v[2], 0], j * 4));
    const tex = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.data = new Float32Array(SPINE * 2 * 4);
    this.spine = tex(this.data, SPINE, 2);
    this.colors = [0, 1, 2, 3].map(() => new THREE.Color());
    const U = this.u = {
      uSpine: { value: this.spine }, uBraid: { value: tex(tb, SAMPLES, 4) },
      uLen: { value: 1 }, uFront: { value: 2 }, uGap: { value: .8 }, uSwing: { value: 0 },
      uTime: { value: 0 }, uFlow: { value: 0 }, uDir: { value: 1 }, uMulti: { value: 0 }, uKn: { value: new Float32Array(12) }, uRow: { value: Array.from({ length: 22 }, () => new THREE.Color()) }, uC: { value: this.colors },
    };

    const patch = (m, fat, frag) => {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U, { uFat: { value: fat } });
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\n' + GLSL)
          .replace('void main() {', 'void main() {\n vec3 cP, cN; cable(cP, cN);')
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = cN;')
          .replace('#include <begin_vertex>', 'vec3 transformed = cP;');
        frag?.(sh);
      };
      return m;
    };

    this.mat = patch(new THREE.MeshPhysicalMaterial({ roughness: .36, clearcoat: .55, clearcoatRoughness: .22 }), 1, sh => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform vec3 uC[4], uRow[22]; uniform float uMulti, uLen, uKn[12], uTime, uFlow, uDir; varying float vArc, vK, vAxis, vLoose;`)
        .replace('#include <color_fragment>', `
          int kk = int(vK + .5);
          vec3 wire = kk == 0 ? uC[0] : kk == 1 ? uC[1] : kk == 2 ? uC[2] : uC[3];
          float sN = vArc / uLen;
          if (sN < uMulti) { int q = 0; for (int i = 1; i < 11; i++) if (sN > uKn[i]) q = i; wire = uRow[q * 2 + (kk > 1 ? 1 : 0)]; }
          float cav = mix(smoothstep(.7, 3.5, vAxis), 1., vLoose);
          diffuseColor.rgb = wire * mix(.3, 1., cav);`)
        .replace('#include <emissivemap_fragment>', `
          float fl = fract(vArc * .055 * uDir + uTime * .8), pl = pow(1. - abs(fl - .5) * 2., 5.);
          totalEmissiveRadiance += (uC[2] * 1.1 + .06) * pl * uFlow * cav;`)
        .replace('#include <aomap_fragment>', `
          float aoC = mix(.25, 1., cav);
          reflectedLight.indirectDiffuse *= aoC; reflectedLight.indirectSpecular *= aoC * aoC;
          clearcoatSpecularIndirect *= aoC * aoC;`);
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 1);

    this.pts = Array.from({ length: 12 }, () => new THREE.Vector3());
    this.raw = Array.from({ length: SPINE * 2 }, () => new THREE.Vector3());
    this.cum = new Float32Array(SPINE * 2);
  }

  // Осьова лінія через 12 точок, рівномірно за довжиною, з рамкою без скручування.
  // slip — яку частку шляху кабель уже проїхав уперед власним слідом, за кінець він тягнеться по прямій
  update(pts = this.pts, slip = 0) {
    const { raw, cum, data } = this, n = pts.length - 1, M = raw.length;
    let L = 0;
    for (let i = 0; i < M; i++) {
      const u = i / (M - 1) * n, j = Math.min(n - 1, Math.floor(u)), t = u - j;
      const b = pts[j], c = pts[j + 1];
      const a = pts[j - 1], d = pts[j + 2];
      for (const x of ['x', 'y', 'z']) {
        const B = b[x], C = c[x], A = a ? a[x] : 2 * B - C, D = d ? d[x] : 2 * C - B;
        raw[i][x] = .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t);
      }
      if (i) L += raw[i].distanceTo(raw[i - 1]);
      cum[i] = L;
    }
    if (slip) slip *= L + 75;
    for (let i = 0; i < 12; i++) this.u.uKn.value[i] = cum[Math.round(i / n * (M - 1))] / L;
    const p = new THREE.Vector3(), q = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
    let j = 0;
    for (let i = 0; i < SPINE; i++) {
      const g = i / (SPINE - 1) * L + slip;
      while (j < M - 2 && cum[j + 1] < g) j++;
      if (g > L && slip) p.subVectors(raw[M - 1], raw[M - 4]).normalize().multiplyScalar(g - L).add(raw[M - 1]);
      else p.lerpVectors(raw[j], raw[j + 1], (g - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]));
      data.set([p.x, p.y, p.z, 0], i * 4);
    }
    const at = (i, v) => v.fromArray(data, i * 4);
    for (let i = 0; i < SPINE; i++) {
      T.subVectors(at(Math.min(SPINE - 1, i + 1), q), at(Math.max(0, i - 1), p)).normalize();
      if (!i) N.crossVectors(T, z);
      N.addScaledVector(T, -N.dot(T)).normalize();
      data.set([N.x, N.y, N.z, 0], (SPINE + i) * 4);
    }
    this.u.uLen.value = this.length = L;
    this.spine.needsUpdate = true;
  }

  // Позиція і напрям назовні на кінці кабелю
  end(last, pos, out) {
    const d = this.data, a = last ? SPINE - 1 : 0, b = last ? SPINE - 9 : 8;
    pos.fromArray(d, a * 4); out.fromArray(d, b * 4);
    out.subVectors(pos, out).normalize();
  }

  // Мідні кінчики чотирьох жил, поки роз'єм від'їхав
  placeBare(g, last) {
    const d = this.data, i = last ? SPINE - 1 : 0, p = new THREE.Vector3().fromArray(d, i * 4), t = new THREE.Vector3().fromArray(d, (last ? i - 1 : 1) * 4).sub(p).normalize();
    const n = new THREE.Vector3().fromArray(d, (SPINE + i) * 4), b = new THREE.Vector3().crossVectors(t, n).multiplyScalar(last ? -1 : 1);
    const f = last ? (this.length / (PITCH * RHO) % 1) * SAMPLES | 0 : 0;
    g.children.forEach((m, k) => {
      const v = TABLE[k * SAMPLES + f], r = RHO * .4;
      m.position.copy(p).addScaledVector(n, v[0] * r).addScaledVector(b, v[1] * r).addScaledVector(t, (last ? -1 : 1) * v[2] * RHO - .16);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
    });
  }

  setRows(rows) { rows.forEach((p, i) => p.forEach((c, j) => this.u.uRow.value[i * 2 + j].set(c))); }
}
