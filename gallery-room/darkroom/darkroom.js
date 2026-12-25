// The darkroom: makes the "photographs" that hang in the gallery. Not loaded by the gallery itself.
// Open darkroom/?name=crt&w=1200&n=64 to expose one: w is the width in pixels, n the number of passes.
import { SCENES } from './scenes.js';

const ask = new URLSearchParams(location.search), name = ask.get('name') || 'crt', scene = SCENES[name], W = +(ask.get('w') || 900), H = Math.round(W / scene.ratio), N = +(ask.get('n') || 48);
const out = document.getElementById('print'); out.width = W; out.height = H;
const gpu = document.createElement('canvas'); gpu.width = W; gpu.height = H; const gl = gpu.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform vec2 res; uniform int frame; uniform sampler2D prev, pic; out vec4 result;
#define PI 3.14159265
#define sat(x) clamp(x, 0., 1.)
uint st; float rnd(){ st = st * 747796405u + 2891336453u; uint w = ((st >> ((st >> 28u) + 4u)) ^ st) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
uint mixin(uint a){ a ^= a >> 16; a *= 0x7feb352du; a ^= a >> 15; a *= 0x846ca68bu; return a ^ (a >> 16); }
float h1(vec3 p){ uvec3 q = uvec3(ivec3(floor(p)) + 32768); return float(mixin(q.x + mixin(q.y + mixin(q.z)))) / 4294967296.; } float h1(vec2 p){ return h1(vec3(p, 7.)); } float h1(float p){ return h1(vec3(p, 3., 7.)); }
float vn(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + 1.), f.x), f.y), f.z) * 2. - 1.; }
float fbm(vec3 p, int n){ float s = 0., a = .5; for (int i = 0; i < n; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float box(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float box2(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
float cyl(vec3 p, float r, float h){ vec2 d = vec2(length(p.xz) - r, abs(p.y) - h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, d = b - a; return length(q - d * sat(dot(q, d) / dot(d, d))) - r; }
float cone(vec3 p, vec3 a, vec3 b, float r, float s){ vec3 q = p - a, d = b - a; float t = sat(dot(q, d) / dot(d, d)); return (length(q - d * t) - mix(r, s, t)) * .8; }
float ball(vec3 p, vec3 r){ float k = length(p / r), g = length(p / (r * r)); return k * (k - 1.) / max(g, 1e-4); }
float torus(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; } float sx(float a, float b, float k){ return -sm(-a, -b, k); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
struct Mat { vec3 c; float r, metal, spec; vec3 glow; bool lamp; };
void lens(vec2 uv, vec3 from, vec3 to, float fov, float focus, float wide, out vec3 ro, out vec3 rd){ vec3 f = normalize(to - from), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f); float k = tan(radians(fov) * .5), a = rnd() * 2. * PI, q = sqrt(rnd()) * wide; vec3 e = from + (r * cos(a) + u * sin(a)) * q, at = from + (f + (r * uv.x + u * uv.y) * k) * focus; ro = e; rd = normalize(at - e); }
vec3 square(vec3 p, vec3 c, vec3 u, vec3 v, vec3 glow, out vec3 l, out float d){ vec3 q = c + u * (rnd() * 2. - 1.) + v * (rnd() * 2. - 1.) - p; d = length(q); l = q / d; vec3 n = cross(u, v); float A = length(n) * 4.; return glow * max(0., -dot(l, normalize(n))) * A / (d * d * PI); }
`;
const TRACE = `
bool wet = false; float field(vec3 p){
#ifdef WATER
  return min(map(p), wet ? -water(p) : water(p));
#else
  return map(p);
#endif
}
#ifndef STEPS
#define STEPS 150
#endif
#ifndef STRIDE
#define STRIDE .92
#endif
#ifndef BOUNCES
#define BOUNCES 5
#endif
#ifndef FINE
#define FINE .0003
#endif
float march(vec3 o, vec3 d, float far){ float t = 0., s; for (int i = 0; i < STEPS; i++) { s = field(o + d * t); if (s < FINE * (1. + t)) return t; t += s * STRIDE; if (t > far) return -1.; } return s < .02 * (1. + t) ? t : -1.; }
vec3 slope(vec3 p, float e){ vec2 k = vec2(1, -1); return normalize(k.xyy * field(p + k.xyy * e) + k.yyx * field(p + k.yyx * e) + k.yxy * field(p + k.yxy * e) + k.xxx * field(p + k.xxx * e)); }
vec3 around(vec3 n, float z){ float a = rnd() * 2. * PI, s = sqrt(max(0., 1. - z * z)); vec3 t = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))); return t * cos(a) * s + cross(n, t) * sin(a) * s + n * z; }
vec3 path(vec3 o, vec3 d){
  vec3 L = vec3(0), T = vec3(1); bool direct = true; wet = false;
  for (int b = 0; b < BOUNCES; b++) {
    float t = march(o, d, FAR); if (t < 0.) { L += T * sky(d, direct, b); break; }
    vec3 p = o + d * t; float e = FINE * 2. * (1. + t); vec3 n = slope(p, e); if (dot(n, d) > 0.) n = -n;
#ifdef WATER
    if (abs(water(p)) < map(p)) { float eta = wet ? 1.333 : 1. / 1.333, c = -dot(n, d), f0 = .0204; vec3 r = refract(d, n, eta); float cc = wet && r != vec3(0) ? -dot(r, n) : c, F = r == vec3(0) ? 1. : f0 + (1. - f0) * pow(1. - cc, 5.); if (rnd() < F) d = reflect(d, n), o = p + n * e * 3.; else d = r, wet = !wet, o = p - n * e * 3.; direct = true; continue; }
#endif
    Mat m = Mat(vec3(.5), .5, 0., .04, vec3(0), false); look(p, n, m); if (dot(n, d) > -.02) n = normalize(n - d * (dot(n, d) + .02)); if (!m.lamp || direct) L += T * m.glow; if (m.lamp) break;
    float a = m.r * m.r, x = rnd(), z = sqrt((1. - x) / (1. + (a * a - 1.) * x)); vec3 h = around(n, z); float c = max(0., -dot(d, h)); vec3 F0 = mix(vec3(m.spec), m.c, m.metal), F = F0 + (max(vec3(1. - m.r), F0) - F0) * pow(1. - c, 5.); float pf = m.metal > .5 ? 1. : clamp((F.r + F.g + F.b) / 3., .06, .95) * step(.0001, m.spec);
    if (rnd() < pf) { d = reflect(d, h); if (dot(d, n) <= 0.) break; T *= F / pf; direct = true; o = p + n * e * 2.; }
    else { T *= m.c * (1. - F) / (1. - pf); vec3 l; float far = 0.; vec3 E = lamp(p, n, l, far); o = p + n * e * 2.; float k = dot(n, l); if (k > 0. && E.r + E.g + E.b > 0. && !wet) { float s = march(o, l, far - e * 8.); if (s < 0.) L += T * E * k; } d = around(n, sqrt(rnd())); direct = false; }
    if (b > 2) { float q = max(T.r, max(T.g, T.b)); if (rnd() > q) break; T /= q; }
  }
  return min(L, vec3(CLAMP));
}
void main(){ st = mixin(uint(gl_FragCoord.x) + mixin(uint(gl_FragCoord.y) + mixin(uint(frame)))); vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) - 1., uv = ((gl_FragCoord.xy + j * .75) * 2. - res) / res.y; vec3 o, d; cam(uv, o, d); vec3 c = path(o, d); if (any(isnan(c)) || any(isinf(c))) c = vec3(0); result = texelFetch(prev, ivec2(gl_FragCoord.xy), 0) + vec4(c, pow(dot(c, vec3(.3, .59, .11)), 2.)); }`;
const FLAT = `void main(){ st = mixin(uint(gl_FragCoord.x) + mixin(uint(gl_FragCoord.y) + mixin(uint(frame)))); vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) - 1., uv = ((gl_FragCoord.xy + j * .75) * 2. - res) / res.y; result = texelFetch(prev, ivec2(gl_FragCoord.xy), 0) + vec4(paint(uv), 0.); }`;
// Cleans the grain out by averaging each spot with others that look like it, as far as its own noise allows (non-local means).
const CLEAN = `uniform float count; vec4 at(ivec2 p){ p = clamp(p, ivec2(0), ivec2(res) - 1); vec4 v = texelFetch(prev, p, 0) / count; float y = dot(v.rgb, vec3(.3, .59, .11)); return vec4(v.rgb, max(0., v.a - y * y) / count); }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 me[25]; float mv = 0.; for (int i = 0; i < 25; i++) { me[i] = at(p + ivec2(i % 5 - 2, i / 5 - 2)); mv += me[i].a / 25.; } vec4 s = vec4(0); for (int y = -7; y <= 7; y++) for (int x = -7; x <= 7; x++) { float d = 0.; for (int i = 0; i < 25; i += 2) { vec4 q = at(p + ivec2(x, y) + ivec2(i % 5 - 2, i / 5 - 2)); vec3 e = me[i].rgb - q.rgb; float a = max(me[i].a, mv * .5), b = q.a; d += (dot(e, e) / 3. - (a + min(a, b))) / (1e-7 + .30 * (a + b)); } float w = exp(-max(0., d / 13.)); s += vec4(at(p + ivec2(x, y)).rgb, 1.) * w; } result = vec4(s.rgb / s.a, 1.) * vec4(vec3(1.), 1.); }`;
const PRINT = `uniform sampler2D soft; void main(){ st = mixin(uint(gl_FragCoord.x) + mixin(uint(gl_FragCoord.y) + 99u)); vec2 q = gl_FragCoord.xy / res; vec4 v = texelFetch(prev, ivec2(gl_FragCoord.xy), 0); vec3 c = v.rgb / v.a, glow = vec3(0); for (int i = 2; i < 8; i++) glow += textureLod(soft, q, float(i)).rgb / 6.; c = mix(c, glow, GLOW) * EXPOSE; vec2 k = (q - .5) * vec2(res.x / res.y, 1.); c *= 1. - VIGNETTE * dot(k, k);
  c = max(vec3(0), c); c = pow(c * (c * 2.51 + .03) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2)); float g = (rnd() + rnd() + rnd() - 1.5) * .5, y = dot(c, vec3(.3, .59, .11));
#ifdef MONO
  c = mix(vec3(.030, .028, .026), vec3(.975, .965, .94), sat(MONO(y)));
#else
  c = grade(c);
#endif
  c += g * GRAIN * (1.1 - y * .7); result = vec4(c, 1.); }`;

const program = source => { const p = gl.createProgram(); for (const [type, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, source]]) { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(o), at = +(log.match(/0:(\d+)/) || [])[1]; throw new Error(log.slice(0, 400) + '\n' + (s.split('\n')[at - 1] || '').slice(0, 300)); } gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
const target = (kind, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips ? 9 : 1, kind, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mips ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
const DEFAULTS = { FAR: '40.', CLAMP: '14.', GLOW: '.05', EXPOSE: '1.', VIGNETTE: '.35', GRAIN: '.05' }, defines = { ...DEFAULTS, ...scene.set }, top = HEAD + Object.entries(defines).map(([k, v]) => `#define ${k} ${v}\n`).join('');
try {
  await document.fonts.load('600 20px "Schibsted Grotesk"'); const pic = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pic); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); const drawn = scene.pic ? await scene.pic() : Object.assign(document.createElement('canvas'), { width: 2, height: 2 }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawn); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);
  const expose = program(top + scene.glsl + (scene.flat ? FLAT : TRACE)), sums = [target(gl.RGBA32F), target(gl.RGBA32F)], soft = target(gl.RGBA16F, true), copy = program(HEAD + 'void main(){ vec4 v = texelFetch(prev, ivec2(gl_FragCoord.xy), 0); result = vec4(min(v.rgb / v.a, 60.), 1.); }'), clean = program(HEAD + (scene.flat ? `uniform float count; void main(){ result = vec4(texelFetch(prev, ivec2(gl_FragCoord.xy), 0).rgb / count, 1.); }` : CLEAN)), print = program(top.replace('#version 300 es\n', '#version 300 es\n') + 'vec3 grade(vec3 c){ ' + (scene.grade || 'return c;') + ' }\n' + PRINT);
  const use = p => { gl.useProgram(p); gl.uniform2f(gl.getUniformLocation(p, 'res'), W, H); gl.uniform1i(gl.getUniformLocation(p, 'prev'), 0); gl.uniform1i(gl.getUniformLocation(p, 'pic'), 1); gl.uniform1i(gl.getUniformLocation(p, 'soft'), 2); gl.viewport(0, 0, W, H); }, began = performance.now(); use(expose); const at = gl.getUniformLocation(expose, 'frame'), rows = Math.max(1, Math.round(W * H / 700000)); gl.enable(gl.SCISSOR_TEST);
  for (let i = 0; i < N; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, sums[1].f); gl.bindTexture(gl.TEXTURE_2D, sums[0].t); gl.uniform1i(at, i); for (let r = 0; r < rows; r++) { const y = Math.floor(H * r / rows); gl.scissor(0, y, W, Math.floor(H * (r + 1) / rows) - y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); } sums.reverse(); if (i % 4 === 3) await new Promise(q => setTimeout(q, 0)); }
  use(clean); gl.uniform1f(gl.getUniformLocation(clean, 'count'), N); gl.bindFramebuffer(gl.FRAMEBUFFER, sums[1].f); gl.bindTexture(gl.TEXTURE_2D, sums[0].t); for (let r = 0; r < rows * 4; r++) { const y = Math.floor(H * r / rows / 4); gl.scissor(0, y, W, Math.floor(H * (r + 1) / rows / 4) - y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); } sums.reverse();
  gl.disable(gl.SCISSOR_TEST); use(copy); gl.bindFramebuffer(gl.FRAMEBUFFER, soft.f); gl.bindTexture(gl.TEXTURE_2D, sums[0].t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, soft.t); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); use(print); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, sums[0].t); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const x = out.getContext('2d'); x.drawImage(gpu, 0, 0); if (scene.after) await scene.after(x, W, H); window.took = Math.round(performance.now() - began); window.done = true;
} catch (e) { window.failed = e.message; window.done = true; console.error(e.message); }
