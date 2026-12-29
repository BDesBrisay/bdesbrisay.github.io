// Light that has been somewhere. Every room is path traced on the graphics card: rays leave each patch of
// wall and each corner of furniture, bounce around, and bring back what they find. The result is stored on
// the surfaces, so it holds while the camera moves. three.js adds the crisp direct light of the spots on top.
import * as THREE from 'three';

const DEEP = 3.8;                                   // metres of floor and side wall that are ever in view
// Where each surface lives in the light map: x, y, width, height. Below them, one texel per vertex.
const CHARTS = { back: [0, 0, 640, 400], floor: [0, 400, 640, 240], left: [640, 0, 192, 400], right: [832, 0, 192, 400], top: [640, 400, 384, 128] };
const WIDE = 1024, TALL = 640, EXTRA = 176;

const FETCH = 'vec4 fetch(sampler2D t, int i){ return texelFetch(t, ivec2(i & 1023, i >> 10), 0); }';
const TRACE = `precision highp float; precision highp int; precision highp sampler2D;
  uniform sampler2D tTri, tNode, tPos, tNrm, tOld, tGobo0, tGobo1; uniform vec3 uRoom, cBack, cSide, cFloor, cTop, uSky; uniform vec4 uChart[5];
  uniform int uFrame, uTris, uRects, uBounce; uniform float uTall; uniform vec3 uRect[30], uRectColor[10], uSpotPos[2], uSpotDir[2], uSpotColor[2]; uniform vec3 uSpotCone[2]; uniform mat4 uSpotMat[2];
  ${FETCH}
  const float PI = 3.14159265;
  uint pcg(inout uint s){ s = s * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
  float rnd(inout uint s){ return float(pcg(s) >> 8u) / 16777216.; }
  float slab(vec3 o, vec3 inv, vec3 a, vec3 b, float t){ vec3 p = (a - o) * inv, q = (b - o) * inv, lo = min(p, q), hi = max(p, q); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), f = min(min(hi.x, hi.y), min(hi.z, t)); return n <= f ? n : 1e9; }
  int walk(vec3 o, vec3 d, inout float t, bool any){
    if (uTris == 0) return -1;
    int stack[32]; int sp = 0, hit = -1; d += vec3(1e-7); vec3 inv = 1. / d; vec4 A = fetch(tNode, 0), B = fetch(tNode, 1);
    if (slab(o, inv, A.xyz, B.xyz, t) > 1e8) return -1;
    for (int i = 0; i < 300; i++) {
      int n = int(B.w), f = int(A.w);
      if (n > 0) {
        for (int k = f; k < f + n; k++) {
          vec3 v = fetch(tTri, k * 3).xyz, e = fetch(tTri, k * 3 + 1).xyz, g = fetch(tTri, k * 3 + 2).xyz, p = cross(d, g); float det = dot(e, p); if (abs(det) < 1e-10) continue;
          float s = 1. / det; vec3 q = o - v; float a = dot(q, p) * s; if (a < 0. || a > 1.) continue; vec3 r = cross(q, e); float b = dot(d, r) * s; if (b < 0. || a + b > 1.) continue;
          float x = dot(g, r) * s; if (x > .0004 && x < t) { t = x; hit = k; if (any) return k; }
        }
      } else {
        vec4 a = fetch(tNode, f * 2), b = fetch(tNode, f * 2 + 1), c = fetch(tNode, f * 2 + 2), e = fetch(tNode, f * 2 + 3);
        float l = slab(o, inv, a.xyz, b.xyz, t), r = slab(o, inv, c.xyz, e.xyz, t);
        if (l < 1e8 || r < 1e8) { bool near = l < r; if (l < 1e8 && r < 1e8 && sp < 32) stack[sp++] = near ? f + 1 : f; if (near) { A = a; B = b; } else { A = c; B = e; } continue; }
      }
      if (sp == 0) break; int m = stack[--sp]; A = fetch(tNode, m * 2); B = fetch(tNode, m * 2 + 1);
    }
    return hit; }
  bool open(vec3 p, vec3 n, vec3 L, float d){ float t = d - .012; return walk(p + n * .0015, L, t, true) < 0; }
  vec3 spot(int k, vec3 p, vec3 n){
    vec3 L = uSpotPos[k] - p; float d = length(L); L /= d; float c = dot(n, L); if (c <= 0.) return vec3(0.);
    float cone = smoothstep(uSpotCone[k].x, uSpotCone[k].y, dot(L, uSpotDir[k])); if (cone <= 0.) return vec3(0.);
    vec4 m = uSpotMat[k] * vec4(p, 1.); vec2 uv = m.xy / m.w; vec3 g = k == 0 ? textureLod(tGobo0, uv, 0.).rgb : textureLod(tGobo1, uv, 0.).rgb;
    vec3 e = uSpotColor[k] * g * cone * pow(d, -uSpotCone[k].z) * c / PI; if (max(e.r, max(e.g, e.b)) < .002) return vec3(0.);
    return open(p, n, L, d) ? e : vec3(0.); }
  vec3 area(vec3 p, vec3 n, inout uint s){
    int k = min(int(rnd(s) * float(uRects)), uRects - 1); vec3 u = uRect[k * 3 + 1], v = uRect[k * 3 + 2], N = cross(u, v); float A = length(N); N /= A;
    vec3 L = uRect[k * 3] + u * (rnd(s) * 2. - 1.) + v * (rnd(s) * 2. - 1.) - p; float d2 = max(dot(L, L), .012), d = sqrt(d2); L /= d; float c = dot(n, L), l = -dot(N, L); if (c <= 0. || l <= 0.) return vec3(0.);
    return open(p, n, L, d) ? uRectColor[k] * c * l * A * 4. / d2 / PI * float(uRects) : vec3(0.); }
  void main(){
    ivec2 px = ivec2(gl_FragCoord.xy); vec4 old = texelFetch(tOld, px, 0); uint s = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uFrame) * 26699u; pcg(s); s ^= uint(uFrame) * 7919u;
    vec3 p, n; vec2 f = gl_FragCoord.xy + vec2(rnd(s), rnd(s)) - .5; float W = uRoom.x, H = uRoom.y; bool on = false;
    if (gl_FragCoord.y > uTall) { vec4 P = texelFetch(tPos, px - ivec2(0, int(uTall)), 0); if (P.w == 0.) { gl_FragColor = vec4(0.); return; } n = texelFetch(tNrm, px - ivec2(0, int(uTall)), 0).xyz; p = P.xyz + n * .002; on = true; }
    else for (int i = 0; i < 5; i++) { vec4 c = uChart[i]; vec2 q = (gl_FragCoord.xy - c.xy) / c.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue; q = clamp((f - c.xy) / c.zw, .0005, .9995); on = true;
      if (i == 0) { p = vec3((q.x - .5) * W, q.y * H, .001); n = vec3(0., 0., 1.); } else if (i == 1) { p = vec3((q.x - .5) * W, .001, q.y * ${DEEP}); n = vec3(0., 1., 0.); }
      else if (i == 4) { p = vec3((q.x - .5) * W, H - .001, q.y * ${DEEP}); n = vec3(0., -1., 0.); } else { float g = i == 2 ? 1. : -1.; p = vec3(-g * (W * .5 - .001), q.y * H, q.x * ${DEEP}); n = vec3(g, 0., 0.); } break; }
    if (!on) { gl_FragColor = vec4(0.); return; }
    vec3 sum = vec3(0.), thr = vec3(1.);
    for (int b = 0; b < uBounce; b++) {
      vec3 e = area(p, n, s); if (b > 0) e += spot(0, p, n) + spot(1, p, n);
      sum += min(thr * e, vec3(6.)); if (b == uBounce - 1) break;
      float a = rnd(s) * 2. * PI, z = rnd(s) * 2. - 1.; vec3 d = normalize(n * 1.0001 + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z));
      vec3 o = p + n * .0015, hi = (vec3(W * .5, H, uRoom.z) - o) / d, lo = (vec3(-W * .5, 0., 0.) - o) / d, q = max(hi, lo); float t = min(q.x, min(q.y, q.z)); int plane = t == q.x ? 0 : t == q.y ? 1 : 2;
      int h = walk(o, d, t, false); p = o + d * t;
      if (h >= 0) { vec4 A = fetch(tTri, h * 3), B = fetch(tTri, h * 3 + 1), C = fetch(tTri, h * 3 + 2); n = normalize(cross(B.xyz, C.xyz)); if (dot(n, d) > 0.) n = -n; thr *= vec3(A.w, B.w, C.w); }
      else if (plane == 0) { n = vec3(-sign(d.x), 0., 0.); thr *= cSide; } else if (plane == 1) { n = vec3(0., -sign(d.y), 0.); thr *= d.y < 0. ? cFloor : cTop; }
      else if (d.z < 0.) { n = vec3(0., 0., 1.); thr *= cBack; } else { sum += thr * uSky; break; }
    }
    if (any(isnan(sum)) || any(isinf(sum))) sum = vec3(0.);
    gl_FragColor = old + vec4(sum, 1.); }`;
// Flat pictures all carry the same grid of points, so the light on them can be smoothed (media.js uses it too).
export const FLAT = [36, 24], GRID = FLAT.map(n => n + 1);
// Smooths what is left of the noise: a small blur, then the same blur with its samples spread wider.
const SETTLE = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tOld, tNrm, tPos; uniform vec4 uChart[5]; uniform float uTall; uniform int uSpan;
  float near(int i){ float a = abs(float(i)); return 3. - a * (a > 1.5 ? 1.25 : 1.); }
  void main(){ ivec2 px = ivec2(gl_FragCoord.xy); vec4 me = texelFetch(tOld, px, 0); if (gl_FragCoord.y > uTall) {
      ivec2 top = ivec2(0, int(uTall)); float mark = texelFetch(tNrm, px - top, 0).w;
      if (mark > 0.) {  // a point on a flat picture: average it with its neighbours on that picture
        int m = int(mark + .5) - 1, col = m % ${GRID[0]}, row = m / ${GRID[0]}, first = (px.y - top.y) * ${WIDE} + px.x - m; vec4 s = vec4(0.);
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { int c = clamp(col + x * uSpan, 0, ${GRID[0] - 1}), q = clamp(row + y * uSpan, 0, ${GRID[1] - 1}), i = first + q * ${GRID[0]} + c; vec4 v = texelFetch(tOld, ivec2(i % ${WIDE}, i / ${WIDE}) + top, 0); s += vec4(v.rgb / max(v.a, 1.), 1.) * near(x) * near(y); }
        gl_FragColor = vec4(s.rgb / s.a, 1.); return;
      }
      // Anything else: average it with the corners stored beside it, if they are close by and face the same way.
      vec4 at = texelFetch(tPos, px - top, 0), sum = vec4(me.rgb / max(me.a, 1.), 1.); vec3 n = texelFetch(tNrm, px - top, 0).xyz; int self = (px.y - top.y) * ${WIDE} + px.x;
      if (at.w > 0.) for (int i = -8; i <= 8; i++) { int j = self + i; if (i == 0 || j < 0) continue; ivec2 q = ivec2(j % ${WIDE}, j / ${WIDE}); vec4 p = texelFetch(tPos, q, 0); if (p.w == 0.) continue; float w = smoothstep(.11, .01, distance(p.xyz, at.xyz)) * smoothstep(.72, .97, dot(n, texelFetch(tNrm, q, 0).xyz)); if (w > 0.) { vec4 v = texelFetch(tOld, q + top, 0); sum += vec4(v.rgb / max(v.a, 1.), 1.) * w; } }
      gl_FragColor = vec4(sum.rgb / sum.a, 1.); return; }
    ivec4 box = ivec4(0); for (int i = 0; i < 5; i++) { vec4 c = uChart[i]; if (gl_FragCoord.x > c.x && gl_FragCoord.y > c.y && gl_FragCoord.x < c.x + c.z && gl_FragCoord.y < c.y + c.w) box = ivec4(c.xy, c.xy + c.zw - 1.); }
    vec4 s = vec4(0.); for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { ivec2 q = clamp(px + ivec2(x, y) * uSpan, box.xy, box.zw); vec4 v = texelFetch(tOld, q, 0); float w = near(x) * near(y); s += vec4(v.rgb / max(v.a, 1.), 1.) * w; }
    gl_FragColor = vec4(s.rgb / s.a, 1.); }`;

// GLSL for the walls: which texel of the light map belongs to a point in the room.
export const LIGHT_MAP = `uniform sampler2D tLight; uniform vec3 uBox; uniform float uLevel; uniform vec3 uLamps[3];
  vec2 inChart(float x, float y, float w, float h, vec2 q){ return (vec2(x, y) + clamp(q * vec2(w, h), vec2(1.), vec2(w, h) - 1.)) / vec2(${WIDE}., ${TALL + EXTRA}.); }
  vec3 roomLight(vec3 p, vec3 n, out vec3 lamp, out vec3 face){
    #ifdef LINING   // boards, cards and tiles that clad the room: whichever wall they are nearest to is the one that lights them
      if (uBox.y - p.y < min(p.z, uBox.x * .5 - abs(p.x))) { p.y = uBox.y; n = vec3(0., -1., 0.); } else { n = vec3(0.); if (p.z > uBox.x * .5 - abs(p.x)) p.x = sign(p.x) * uBox.x * .5; else p.x = clamp(p.x, -uBox.x * .5 + .17, uBox.x * .5 - .17); }
    #endif
    float side = uBox.x * .5 - abs(p.x), deep = p.z / ${DEEP}, u = p.x / uBox.x + .5; lamp = uLamps[1]; face = vec3(0., 1., 0.);
    if (p.y < .03 && n.y > .5) return texture2D(tLight, inChart(${[...CHARTS.floor].map(v => v + '.').join(', ')}, vec2(u, deep))).rgb;
    face = vec3(0., -1., 0.); if (uBox.y - p.y < .02 && n.y < -.5) return texture2D(tLight, inChart(${[...CHARTS.top].map(v => v + '.').join(', ')}, vec2(u, deep))).rgb;
    if (side < .16 && side < p.z) { bool l = p.x < 0.; face = vec3(l ? 1. : -1., 0., 0.); lamp = l ? uLamps[0] : uLamps[2]; return texture2D(tLight, l ? inChart(${[...CHARTS.left].map(v => v + '.').join(', ')}, vec2(deep, p.y / uBox.y)) : inChart(${[...CHARTS.right].map(v => v + '.').join(', ')}, vec2(deep, p.y / uBox.y))).rgb; }
    face = vec3(0., 0., 1.); return texture2D(tLight, inChart(${[...CHARTS.back].map(v => v + '.').join(', ')}, vec2(u, p.y / uBox.y))).rgb; }`;

const grid = (w, h, data, type = THREE.FloatType) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type); t.needsUpdate = true; return t; };
const paper = document.createElement('canvas'); paper.width = paper.height = 8; const sketch = paper.getContext('2d', { willReadFrequently: true });
// A material's colour from across the room.
function toneOf(m) {
  if (m.userData.tone) return m.userData.tone;
  const c = m.color ? m.color.clone() : new THREE.Color(.2, .2, .2), i = m.map?.image;
  if (i && !m.map.isRenderTargetTexture && !m.map.isDataTexture && i.width) try {
    sketch.fillStyle = '#777'; sketch.fillRect(0, 0, 8, 8); sketch.drawImage(i, 0, 0, 8, 8); const d = sketch.getImageData(0, 0, 8, 8).data, s = [0, 0, 0];
    for (let k = 0; k < 256; k++) if (k % 4 < 3) s[k % 4] += (d[k] / 255) ** 2.2 / 64;
    c.r *= s[0]; c.g *= s[1]; c.b *= s[2];
  } catch { /* a picture from elsewhere: use the plain colour */ }
  c.multiplyScalar(1 - (m.metalness || 0) * .35);
  return m.userData.tone = new THREE.Color(Math.min(c.r, .9), Math.min(c.g, .9), Math.min(c.b, .9));
}

// A big flat picture has four corners, too few to hold the light that falls across it.
function finer(g) {
  const { width, height } = g.parameters; if (width * height < .15) return g;
  const out = new THREE.PlaneGeometry(width, height, ...FLAT), p = g.attributes.position, uv = g.attributes.uv, q = out.attributes.position, w = out.attributes.uv, at = (a, k, s, t) => (a.getComponent(0, k) * (1 - s) + a.getComponent(1, k) * s) * (1 - t) + (a.getComponent(2, k) * (1 - s) + a.getComponent(3, k) * s) * t;
  for (let i = 0; i < q.count; i++) { const s = w.getX(i), t = 1 - w.getY(i); q.setXYZ(i, at(p, 0, s, t), at(p, 1, s, t), at(p, 2, s, t)); w.setXY(i, at(uv, 0, s, t), at(uv, 1, s, t)); }
  return out;
}

// Lets an ordinary three.js material read the traced light at its vertices.
export function takeLight(material) {
  if (material.userData.light || !material.isMeshStandardMaterial) return;
  const light = material.userData.light = { tLight: { value: null }, uLevel: { value: 1 } }, before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, light);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lightUv; uniform highp sampler2D tLight; varying vec3 vLight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLight = lightUv.x < 0. ? vec3(.06) : texelFetch(tLight, ivec2(lightUv), 0).rgb;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLight; uniform float uLevel;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse = material.diffuseColor * vLight * uLevel;
        reflectedLight.indirectSpecular *= uLevel * mix(.3, 1., smoothstep(0., .12, dot(vLight, vec3(.333))));`);
    if (material.userData.matter) shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', PACKED).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * packedRough, .04, 1.);');
  };
  material.customProgramCacheKey = () => `${key}|light${material.userData.matter ? '|matter' : ''}`;
  material.needsUpdate = true;
}
export const PACKED = `float packedRough = 1.;
  #ifdef USE_MAP
    { vec4 m = texture2D(map, vMapUv); diffuseColor.rgb *= pow(m.rgb, vec3(2.2)); packedRough = m.a; }
  #endif`;

export class Lab {
  constructor(renderer, { lite = false, soft = false } = {}) {
    this.renderer = renderer; this.ok = renderer.extensions.has('EXT_color_buffer_float') && !soft;
    this.goal = lite ? 72 : 260; this.bounces = lite ? 3 : 4; this.share = lite ? .12 : .4; this.jobs = new Map(); this.count = 0;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const full = { depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }' }, v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
    const order = ['back', 'floor', 'left', 'right', 'top'].map(k => new THREE.Vector4(...CHARTS[k]));
    const u = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
    this.trace = new THREE.ShaderMaterial({ ...full, fragmentShader: TRACE, uniforms: u({ tTri: null, tNode: null, tPos: null, tNrm: null, tOld: null, tGobo0: null, tGobo1: null, uRoom: new THREE.Vector3(), cBack: new THREE.Color(), cSide: new THREE.Color(), cFloor: new THREE.Color(), cTop: new THREE.Color(), uSky: new THREE.Color(), uChart: order, uFrame: 0, uTris: 0, uRects: 1, uBounce: this.bounces, uTall: TALL, uRect: v3(30), uRectColor: v3(10), uSpotPos: v3(2), uSpotDir: v3(2), uSpotColor: v3(2), uSpotCone: v3(2), uSpotMat: [new THREE.Matrix4(), new THREE.Matrix4()] }) });
    this.settle = new THREE.ShaderMaterial({ ...full, fragmentShader: SETTLE, uniforms: u({ tOld: null, tNrm: null, tPos: null, uChart: order, uTall: TALL, uSpan: 1 }) });
    if (this.ok) { this.worker = new Worker(new URL('./bvh.js', import.meta.url)); this.worker.onmessage = ({ data }) => { this.jobs.get(data.id)?.(data); this.jobs.delete(data.id); }; }
  }
  sort(tris) { const id = ++this.count; return new Promise(resolve => { this.jobs.set(id, resolve); this.worker.postMessage({ id, tris }, [tris.buffer]); }); }

  // Collects a finished set: its triangles for the rays to hit, its vertices as places to light.
  gather(root, light) {
    const tris = [], tones = [], pos = new Float32Array(WIDE * EXTRA * 4), nrm = new Float32Array(WIDE * EXTRA * 4), used = new Set(), materials = new Set(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(); let n = 0, count = 0;
    root.updateMatrixWorld(true);
    root.traverseVisible(o => {
      if (!o.isMesh || o.userData.surface || o.userData.ghost || !o.geometry.attributes.position) return;
      if (o.geometry.type === 'PlaneGeometry' && o.geometry.attributes.position.count === 4 && !o.isInstancedMesh && !o.userData.ghost) o.geometry = finer(o.geometry);
      const m = [].concat(o.material)[0], g0 = o.geometry, size = (g0.index ? g0.index.count : g0.attributes.position.count) / 3, copies = o.isInstancedMesh ? o.count : 1;
      if (m.isMeshStandardMaterial && !m.userData.room) {
        const q = g0.type === 'PlaneGeometry' && g0.parameters, flat = q && q.widthSegments === FLAT[0] && q.heightSegments === FLAT[1];
        takeLight(m); materials.add(m);
        const many = o.isInstancedMesh ? copies : g0.attributes.position.count, uv = new Float32Array(many * 2).fill(-1);
        if (n + many <= WIDE * EXTRA) {
          nm.getNormalMatrix(o.matrixWorld);
          if (o.isInstancedMesh) g0.computeBoundingSphere();
          for (let i = 0; i < many; i++, n++) {
            if (o.isInstancedMesh) { o.getMatrixAt(i, M); v.copy(g0.boundingSphere.center).applyMatrix4(M).applyMatrix4(o.matrixWorld); v.toArray(pos, n * 4); pos[n * 4 + 2] += g0.boundingSphere.radius * M.getMaxScaleOnAxis() * .5; nrm[n * 4 + 2] = .8; nrm[n * 4 + 1] = .6; }
            else { v.fromBufferAttribute(g0.attributes.position, i).applyMatrix4(o.matrixWorld); v.toArray(pos, n * 4); if (g0.attributes.normal) v.fromBufferAttribute(g0.attributes.normal, i).applyMatrix3(nm).normalize(); else v.set(0, 0, 1); v.toArray(nrm, n * 4); if (flat) nrm[n * 4 + 3] = i + 1; }
            pos[n * 4 + 3] = 1; uv[i * 2] = n % WIDE; uv[i * 2 + 1] = TALL + Math.floor(n / WIDE);
          }
        }
        if (used.has(g0)) o.geometry = g0.clone(); used.add(o.geometry);
        o.geometry.setAttribute('lightUv', o.isInstancedMesh ? new THREE.InstancedBufferAttribute(uv, 2) : new THREE.BufferAttribute(uv, 2));
      }
      if (m.transparent || !(o.castShadow || m.isMeshStandardMaterial) || size * copies > 90000 || count + size * copies > 220000) return;
      const p = g0.attributes.position, idx = g0.index, tone = toneOf(m); count += size * copies;
      for (let c = 0; c < copies; c++) {
        if (o.isInstancedMesh) { o.getMatrixAt(c, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld);
        for (let i = 0; i < size * 3; i++) { v.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(M); tris.push(v.x, v.y, v.z); if (i % 3 === 0) tones.push(tone); }
      }
    });
    return { tris: new Float32Array(tris), tones, pos, nrm, samples: n, materials: [...materials] };
  }

  async start(root, plan) {
    const g = this.gather(root), job = { plan, materials: g.materials, passes: 0, row: 0, shown: 0, tall: TALL + Math.ceil(g.samples / WIDE), done: false };
    const out = opts => new THREE.WebGLRenderTarget(WIDE, TALL + EXTRA, { depthBuffer: false, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...opts });
    job.light = out({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const r = this.renderer, keep = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha();
    r.setRenderTarget(job.light); r.setClearColor(new THREE.Color(plan.sky).addScalar(.03), 1); r.clear();
    if (this.ok) { job.sums = [out(), out()]; r.setClearColor('#000', 0); for (const t of job.sums) { r.setRenderTarget(t); r.clear(); } }
    r.setRenderTarget(null); r.setClearColor(keep, alpha);
    for (const m of g.materials) m.userData.light.tLight.value = job.light.texture;
    if (!this.ok) { job.done = true; return job; }
    const n = g.tones.length, tri = new Float32Array(Math.max(1, Math.ceil(n * 3 / WIDE)) * WIDE * 4), source = g.tris.slice(), { nodes, order } = await this.sort(g.tris);
    for (let i = 0; i < n; i++) {
      const s = order[i] * 9, o = i * 12, c = g.tones[order[i]];
      for (let k = 0; k < 3; k++) { tri[o + k] = source[s + k]; tri[o + 4 + k] = source[s + 3 + k] - source[s + k]; tri[o + 8 + k] = source[s + 6 + k] - source[s + k]; }
      tri[o + 3] = c.r; tri[o + 7] = c.g; tri[o + 11] = c.b;
    }
    job.textures = { tTri: grid(WIDE, tri.length / 4 / WIDE, tri), tNode: grid(WIDE, Math.max(1, nodes.length / 4 / WIDE), nodes.length ? nodes : new Float32Array(WIDE * 4)), tPos: grid(WIDE, EXTRA, g.pos), tNrm: grid(WIDE, EXTRA, g.nrm) };
    job.tris = n; return job;
  }
  // Traces for a slice of a frame. Returns true when there is better light to show.
  step(job, share = this.share) {
    if (job.done || !job.textures) return false;
    const r = this.renderer, u = this.trace.uniforms, p = job.plan;
    for (const k in job.textures) u[k].value = job.textures[k];
    u.uTris.value = job.tris; u.uRoom.value.set(p.W, p.H, p.D); for (const k of ['cBack', 'cSide', 'cFloor', 'cTop']) u[k].value.copy(p[k]); u.uSky.value.copy(p.sky);
    u.uRects.value = p.rects.length; p.rects.forEach((q, i) => { u.uRect.value[i * 3].copy(q.at); u.uRect.value[i * 3 + 1].copy(q.u); u.uRect.value[i * 3 + 2].copy(q.v); u.uRectColor.value[i].set(q.color.r, q.color.g, q.color.b); });
    p.spots.forEach((q, i) => { u.uSpotPos.value[i].copy(q.position); u.uSpotDir.value[i].copy(q.position).sub(q.target).normalize(); u.uSpotColor.value[i].set(q.color.r, q.color.g, q.color.b).multiplyScalar(q.power); u.uSpotCone.value[i].set(Math.cos(q.angle), Math.cos(q.angle * (1 - q.penumbra)), q.decay); u.uSpotMat.value[i].copy(q.matrix); u['tGobo' + i].value = q.map; });
    let rows = Math.max(8, Math.round(job.tall * share)), fresh = false;
    const auto = r.autoClear; r.autoClear = false; this.quad.material = this.trace;
    while (rows > 0 && !job.done) {
      const h = Math.min(rows, job.tall - job.row), [from, to] = job.sums;
      u.tOld.value = from.texture; u.uFrame.value = job.passes + 1; to.scissorTest = true; to.scissor.set(0, job.row, WIDE, h);
      r.setRenderTarget(to); r.render(this.scene, this.camera); job.row += h; rows -= h;
      if (job.row >= job.tall) { job.row = 0; job.passes++; job.sums.reverse(); if (job.passes >= this.goal) job.done = true; if (job.done || job.passes >= job.shown * 1.35 + 1) { this.show(job); fresh = true; } }
    }
    r.setRenderTarget(null); r.autoClear = auto;
    if (job.done) { for (const t of job.sums) t.dispose(); for (const t of Object.values(job.textures)) t.dispose(); job.sums = job.textures = null; }
    return fresh;
  }
  show(job) {
    job.shown = job.passes; const s = this.settle, spans = job.passes < 6 ? [1, 2, 4, 8] : job.passes < 24 ? [1, 2, 4] : job.passes < 90 ? [1, 2] : [1], r = this.renderer;
    this.spare ||= [0, 1].map(() => new THREE.WebGLRenderTarget(WIDE, TALL + EXTRA, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    let from = job.sums[0].texture; this.quad.material = s; s.uniforms.tNrm.value = job.textures.tNrm; s.uniforms.tPos.value = job.textures.tPos;
    spans.forEach((span, i) => { const to = i === spans.length - 1 ? job.light : this.spare[i % 2]; s.uniforms.tOld.value = from; s.uniforms.uSpan.value = span; r.setRenderTarget(to); r.render(this.scene, this.camera); from = to.texture; });
    this.quad.material = this.trace;
  }
  drop(job) { if (!job) return; job.light.dispose(); job.sums?.forEach(t => t.dispose()); Object.values(job.textures || {}).forEach(t => t.dispose()); job.done = true; job.sums = job.textures = null; }
}
