// Thirty Minutes or Less: a car packed from soap bubbles, largest first, smallest in the gaps.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, clamp, mix } from '../kit.js';

export async function build({ still }) {
  const w = 3.5, h = 2.2, r = rng(30), group = new THREE.Group();
  // ---- the car, as painted regions ----
  const G = 420, GH = Math.round(G * h / w), [c, x] = canvas(G, GH), k = G / w;
  x.setTransform(k, 0, 0, -k, G / 2, GH / 2);
  const body = new Path2D('M-1.36 -.52 C-1.42 -.36 -1.42 -.14 -1.3 -.05 C-1.12 .03 -.98 .05 -.86 .09 C-.72 .34 -.52 .55 -.22 .59 C.1 .63 .42 .6 .6 .47 C.78 .33 .9 .17 .98 .06 C1.14 .04 1.3 .0 1.37 -.12 C1.44 -.26 1.42 -.44 1.36 -.53 Z');
  x.fillStyle = '#f00'; x.fill(body);
  x.fillStyle = '#0f0';
  x.fill(new Path2D('M-.7 .11 C-.58 .32 -.44 .45 -.2 .48 L-.08 .48 L-.08 .11 Z')); x.fill(new Path2D('M.02 .11 L.02 .48 C.26 .49 .4 .46 .5 .38 C.64 .27 .72 .18 .78 .11 Z'));
  for (const px of [-.82, .84]) { x.fillStyle = '#000'; x.beginPath(); x.arc(px, -.52, .345, 0, 7); x.fill(); x.fillStyle = '#00f'; x.beginPath(); x.arc(px, -.55, .275, 0, 7); x.fill(); x.fillStyle = '#0ff'; x.beginPath(); x.arc(px, -.55, .12, 0, 7); x.fill(); }
  x.fillStyle = '#ff0'; x.beginPath(); x.arc(-1.27, -.16, .075, 0, 7); x.fill(); x.fillStyle = '#f0f'; x.beginPath(); x.arc(1.33, -.17, .06, 0, 7); x.fill();
  const px = x.getImageData(0, 0, G, GH).data;
  const kind = (X, Y) => { const i = (Math.round((h / 2 - Y) * k) * G + Math.round((X + w / 2) * k)) * 4; if (!(px[i + 3] > 128)) return 0; const R = px[i] > 128, g = px[i + 1] > 128, b = px[i + 2] > 128; return R && g ? 5 : R && b ? 6 : g && b ? 4 : R ? 1 : g ? 2 : b ? 3 : 0; };
  // Room to the edge of a region, marched along sixteen directions.
  const room = (X, Y, q, max) => { for (let d = .006; d < max; d += .006) for (let i = 0; i < 16; i++) { const a = i * .3927; if (kind(X + Math.cos(a) * d, Y + Math.sin(a) * d) !== q) return d; } return max; };
  const packed = [], grid = new Map(), cell = .14, key = (a, b) => a * 1000 + b;
  const free = (X, Y, max) => { let best = max; const a = Math.floor(X / cell), b = Math.floor(Y / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(key(a + i, b + j)) || []) best = Math.min(best, Math.hypot(p[0] - X, p[1] - Y) - p[2]); return best; };
  const tints = { 1: ['#0486a0', '#0a6fb0', '#0d9f98'], 2: ['#dff6ff', '#c9ecff'], 3: ['#1d1440', '#131c4a'], 4: ['#e9f3ff'], 5: ['#ffd451'], 6: ['#ff5b5b'] };
  const biggest = { 1: .125, 2: .12, 3: .062, 4: .06, 5: .05, 6: .04 };
  const add = (X, Y, q, tint, fill) => { packed.push([X, Y, q, tint, fill]); const id = key(Math.floor(X / cell), Math.floor(Y / cell)); if (!grid.has(id)) grid.set(id, []); grid.get(id).push([X, Y, q]); };
  for (const [floor, tries] of [[.075, 1500], [.045, 4200], [.026, 9000], [.014, 17000], [.0085, 22000]]) for (let i = 0; i < tries; i++) {
    const X = r.range(-1.46, 1.46), Y = r.range(-.86, .66), q = kind(X, Y); if (!q) continue;
    const f = free(X, Y, biggest[q]); if (f < floor) continue;
    const s = Math.min(f, room(X, Y, q, biggest[q]) + .004); if (s < floor) continue;
    add(X, Y, s * .985, r.pick(tints[q]), q === 3 ? .8 : q === 2 ? .16 : q === 5 || q === 6 ? .8 : .74);
  }
  // Foam under the car and suds left behind.
  for (let i = 0; i < 5200; i++) { const X = r.range(-1.62, 1.62), Y = -.87 - Math.abs(r.gauss()) * .05, s = r.range(.008, .046) * (1.1 - Math.abs(X) * .45); if (Y > -1.02 && Y - s > -1.06 && free(X, Y, .06) > s) add(X, Y, s, '#ffffff', .22); }
  for (let i = 0; i < 260; i++) { const X = r.range(-1.68, 1.68), Y = r.range(-.7, 1.03), s = r() ** 3 * .036 + .006; if (!kind(X, Y) && free(X, Y, .1) > s + .012) add(X, Y, s, '#e8fbff', .05); }

  // ---- lacquer panel, with each bubble's shadow and the light it focuses ----
  const [p, y] = canvas(1536, Math.round(1536 * h / w)), z = 1536 / w, ph = p.height;
  const g = y.createLinearGradient(0, 0, 0, ph); g.addColorStop(0, '#f7b8b4'); g.addColorStop(.62, '#f59a9e'); g.addColorStop(.8, '#ee7f8d'); g.addColorStop(1, '#f49ba0');
  y.fillStyle = g; y.fillRect(0, 0, 1536, ph);
  for (const [X, Y, q] of packed) { const cx = (X + w / 2 + q * .22) * z, cy = (h / 2 - Y + q * .34) * z, s = q * z; const o = y.createRadialGradient(cx, cy, s * .3, cx, cy, s * 1.16); o.addColorStop(0, 'rgba(120,22,60,.05)'); o.addColorStop(.72, 'rgba(120,22,60,.26)'); o.addColorStop(1, 'rgba(120,22,60,0)'); y.fillStyle = o; y.beginPath(); y.arc(cx, cy, s * 1.16, 0, 7); y.fill(); }
  y.globalCompositeOperation = 'screen';
  for (const [X, Y, q] of packed) { if (q < .015) continue; const cx = (X + w / 2 + q * .5) * z, cy = (h / 2 - Y + q * .66) * z, s = q * z * .42; const o = y.createRadialGradient(cx, cy, 0, cx, cy, s); o.addColorStop(0, 'rgba(255,240,225,.6)'); o.addColorStop(1, 'rgba(255,240,225,0)'); y.fillStyle = o; y.beginPath(); y.arc(cx, cy, s, 0, 7); y.fill(); }
  group.add(mesh(new THREE.BoxGeometry(w, h, .06).translate(0, 0, .03), new THREE.MeshPhysicalMaterial({ map: texture(p), roughness: .5, clearcoat: .5, clearcoatRoughness: .3 })));

  // ---- soap ----
  const time = { value: 0 }, level = { value: 1 };
  const film = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { time, level },
    vertexShader: `attribute vec4 tint; attribute float seed; varying vec2 u; varying vec4 t; varying float s; varying vec3 look;
      void main(){ u = position.xy; t = tint; s = seed; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); look = p.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform float time, level; varying vec2 u; varying vec4 t; varying float s; varying vec3 look;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float pane(vec2 q, vec2 a, vec2 b){ vec2 e = smoothstep(a - .025, a + .025, q) * smoothstep(b + .025, b - .025, q); return e.x * e.y; }
      void main(){
        float rr = dot(u, u); if (rr > 1.) discard;
        float nz = sqrt(1. - rr); vec3 N = vec3(u, nz); vec3 v = normalize(look);
        vec2 q = u + v.xy * .35;                                   // reflections slide as the viewer moves
        float f = pow(1. - nz, 2.1);
        // Thin film: colour from the thickness of the soap, which drains downward and swirls.
        float swirl = n(q * 2.1 + vec2(s * 40., time * .06 + s * 9.)) + .5 * n(q * 5. + vec2(time * .05, s * 70.));
        float thick = 170. + 250. * (.5 - .5 * u.y) + 120. * swirl;
        vec3 phase = 12.566 * 1.33 * thick * sqrt(1. - rr * .56) / vec3(650., 540., 450.);
        vec3 rain = .5 - .5 * cos(phase); rain = mix(vec3(dot(rain, vec3(.33))), rain, 1.35);
        vec3 col = t.rgb * t.a * (.8 + .5 * f + .42 * u.y); float a = t.a * (.74 + .26 * f);
        col += rain * (.05 + .62 * f) * (1. - .35 * t.a); a = max(a, .1 + .5 * f);
        // The window the light comes through, once on the front and once, upside down, on the far wall.
        vec2 b = vec2(q.x / nz * .55, q.y / nz * .55) + vec2(.34, -.36);
        float win = pane(b, vec2(-.17), vec2(-.012)) + pane(b, vec2(.012, -.17), vec2(.17, -.012)) + pane(b, vec2(-.17, .012), vec2(-.012, .17)) + pane(b, vec2(.012), vec2(.17));
        float low = smoothstep(.17, .0, length((q - vec2(.42, -.5)) * vec2(1., 1.5) * mat2(.77, .64, -.64, .77)));
        col += win * .92 + low * .42; a = max(a, max(win * .92, low * .5));
        float rim = smoothstep(.86, .985, sqrt(rr)); col += rim * .34 * (.6 + .4 * rain); a = max(a, rim * .6);
        float edge = smoothstep(1., .965, sqrt(rr));
        gl_FragColor = vec4(col * level, a) * edge;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const drift = 26, total = packed.length + drift, geo = new THREE.PlaneGeometry(2, 2), tint = new Float32Array(total * 4), seed = new Float32Array(total), col = new THREE.Color();
  packed.sort((a, b) => a[2] - b[2]);
  const soap = new THREE.InstancedMesh(geo, film, total), M = new THREE.Matrix4(), put = (i, X, Y, Z, s, sx = 1, sy = 1) => soap.setMatrixAt(i, M.makeScale(s * sx, s * sy, s).setPosition(X, Y, Z));
  packed.forEach(([X, Y, q, t, fill], i) => { put(i, X, Y, .062 + q * .8, q); col.set(t); tint.set([col.r, col.g, col.b, fill], i * 4); seed[i] = r(); });
  const loose = [];
  for (let i = 0; i < drift; i++) { const j = packed.length + i; loose.push({ j, X: r.range(-1.3, 1.3), t: r(), v: r.range(.026, .06), s: r.range(.018, .07), Z: r.range(.2, .55), a: r() * 6 }); tint.set([.9, .98, 1, .04], j * 4); seed[j] = r(); }
  geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 4)); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  soap.frustumCulled = false; group.add(soap);
  const update = t => {
    time.value = t;
    for (const b of loose) {
      const life = (b.t + t * b.v) % 1, pop = clamp((life - .965) / .035), grow = clamp(life / .06), wob = Math.sin(t * 2.6 + b.a) * .035;
      put(b.j, b.X + Math.sin(t * .5 + b.a) * .09 + life * .16, mix(-.35, 1.75, life), b.Z, b.s * grow * (pop > 0 ? (pop < .5 ? 1 + pop * .5 : 0) : 1), 1 + wob, 1 - wob);
    }
    soap.instanceMatrix.needsUpdate = true;
  };
  update(still ? 3 : 0);
  return { group, w, h, front: .1, update, lit(v) { level.value = .25 + .75 * v; } };
}
