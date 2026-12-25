// Surfaces, computed on the graphics card at millimetre scale. Each one is a short piece of GLSL that
// says, for a point on a repeating tile, its colour, its roughness and its height in metres.
// Geometry that wears them carries UVs in metres.
import * as THREE from 'three';

const TOOLS = `precision highp float; uniform float S; uniform vec2 M, texel; uniform vec4 P; uniform int part; varying vec2 vu;
  uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
  float h1(vec2 p){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); return float(pcg(q.x + pcg(q.y))) / 4294967295.; }
  vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 517.)); }
  vec2 gr(vec2 i, vec2 per){ float a = h1(mod(i, per)) * 6.2831853; return vec2(cos(a), sin(a)); }
  // Gradient noise that repeats every per cells, about -1 to 1.
  float gn(vec2 p, vec2 per){ vec2 i = floor(p), f = p - i, w = f*f*f*(f*(f*6.-15.)+10.);
    return 1.5 * mix(mix(dot(gr(i, per), f), dot(gr(i+vec2(1,0), per), f-vec2(1,0)), w.x), mix(dot(gr(i+vec2(0,1), per), f-vec2(0,1)), dot(gr(i+vec2(1,1), per), f-vec2(1,1)), w.x), w.y); }
  float fbm(vec2 p, vec2 per, int n){ float s = 0., a = .5; for (int i = 0; i < n; i++) { s += a * gn(p, per); p = p * 2. + 17.; per *= 2.; a *= .5; } return s; }
  // Distance to the nearest and second nearest point, and the id of the nearest.
  vec3 cells(vec2 p, vec2 per){ vec2 i = floor(p), f = p - i; float a = 9., b = 9., id = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, per), o = h2(c + 91.) * .86 + .07; float d = length(g + o - f); if (d < a) { b = a; a = d; id = h1(c + 7.); } else if (d < b) b = d; }
    return vec3(a, b, id); }
  float sat(float x){ return clamp(x, 0., 1.); }
  // One board of oak: q.x across (0-1), q.y along, both in metres times one; id picks the tree.
  void oak(vec2 q, float wide, float id, out vec3 c, out float r, out float h){
    vec2 o = vec2(id * 37., id * 91.); float cx = (h1(vec2(id * 971., 3.)) - .5) * wide * 3.2, yo = h1(vec2(id * 613., 8.)) * 3.;
    float warp = fbm(vec2(q.x * 9., q.y * 1.3) + o, vec2(9999.), 4);
    float ring = length(vec2(q.x - cx + warp * .012, (q.y - yo) * .035)) + fbm(vec2(q.x * 30., q.y * 2.) + o, vec2(9999.), 3) * .0018;
    float g = fract(ring * 175.), late = smoothstep(.35, .95, g) * (1. - smoothstep(.95, 1., g));
    float fine = gn(vec2(q.x * 520., q.y * 7.) + o, vec2(99999.)), pore = smoothstep(.28, .62, gn(vec2(q.x * 760., q.y * 20.) + o * 3., vec2(99999.))) * (.35 + .65 * (1. - late));
    float ray = smoothstep(.55, .8, gn(vec2(q.x * 130., q.y * 60.) + o, vec2(9999.)));
    c = mix(vec3(.70, .52, .335), vec3(.50, .335, .19), late * .75 + .1 * fine); c *= .93 + .1 * fine + .16 * warp; c = mix(c, vec3(.80, .64, .45), ray * .18); c *= 1. - .42 * pore;
    r = .40 + .14 * pore - .05 * late + .04 * fine; h = -.00007 * pore + .00002 * late; }
  `;
const PLANK = `float w = P.x, n = S / w; vec2 m = u * S; float col = floor(m.x / w), id = col, off = h1(vec2(col, 5.)), y = fract(u.y + off) * P.y; float k = floor(y); y = fract(y) * S / P.y; id = h1(vec2(col, k + 40.)) * 50.;
    vec2 q = vec2(m.x - (col + .5) * w, y); oak(q, w, id, c, r, h); float tone = h1(vec2(id * 77., 2.)), e = min(w * .5 - abs(q.x), min(y, S / P.y - y));
    c *= .80 + .34 * tone; c = mix(c, c * vec3(1.06, .97, .88), h1(vec2(id * 31., 4.)));`;

const RECIPES = {
  plaster: { size: 2.4, px: 2048, code: `float roll = fbm(u * 380., vec2(380.), 3), big = fbm(u * 5., vec2(5.), 4), lap = gn(vec2(u.x * 11., u.y * 1.), vec2(11., 1.));
      h = .0011 * big + .00016 * roll + .00006 * gn(u * vec2(900., 260.), vec2(900., 260.)); c = vec3(.92 + .15 * big + .05 * roll + .025 * lap); r = .80 + .08 * roll;` },
  lime: { size: 3.2, px: 2048, code: `vec2 q = u + .02 * vec2(gn(u * 9., vec2(9.)), gn(u * 9. + 40., vec2(9.))); float a = fbm(q * 4., vec2(4.), 6), b = fbm(q * 13. + 9., vec2(13.), 5), brush = fbm(q * vec2(24., 150.), vec2(24., 150.), 3) * .5 + fbm(q * vec2(140., 26.), vec2(140., 26.), 3) * .5;
      c = vec3(.86 + .26 * a + .15 * b + .07 * brush); c = mix(c, c * vec3(1.05, 1., .93), sat(a + .4)); r = .74 + .16 * b; h = .0016 * a + .0005 * b + .00022 * brush + .00005 * fbm(u * 600., vec2(600.), 2);` },
  satin: { size: 1.6, px: 1024, code: `float s = gn(u * vec2(520., 7.), vec2(520., 7.)) + .6 * gn(u * vec2(260., 4.), vec2(260., 4.)); h = .00005 * s + .0003 * fbm(u * 6., vec2(6.), 3); c = vec3(.97 + .025 * s); r = .36 + .05 * s;` },
  planks: { size: 2.24, px: 2048, args: [.16, 2, 0, 0], code: `${PLANK} float gap = 1. - smoothstep(.0006, .0016, e); c *= 1. - .85 * gap; r += .4 * gap; h -= .0009 * (1. - smoothstep(.0, .003, e)); r += .10 * fbm(u * 7., vec2(7.), 4); r -= .04;` },
  strip: { size: 1.92, px: 2048, args: [.06, 2, 0, 0], code: `${PLANK} float gap = 1. - smoothstep(.0005, .0014, e), wear = sat(.5 + 1.1 * fbm(u * 5., vec2(5.), 5)), scuff = smoothstep(.42, .7, fbm(u * vec2(60., 160.), vec2(60., 160.), 3));
      c = mix(c * vec3(1.02, .84, .62), c, wear * .7); c *= 1. - .85 * gap; c *= 1. - .16 * scuff; r = mix(.30, .62, wear) + .2 * scuff + .3 * gap; h -= .0008 * (1. - smoothstep(0., .0022, e));` },
  parquet: { size: 1.8, px: 2048, code: `float n = 5., w = .09; vec2 m = u * S / w, i = floor(m), f = m - i; float d = mod(i.x - i.y, 2. * n); vec2 q; float id, along;
      if (d < n) { along = d + f.x; q = vec2((f.y - .5) * w, along * w); id = h1(mod(vec2(i.x - d, i.y), 20.)); } else { along = 2. * n - 1. - d + f.y; q = vec2((f.x - .5) * w, along * w); id = h1(mod(vec2(i.x, i.y - (2. * n - 1. - d)), 20.) + 300.); }
      oak(q, w, id * 50., c, r, h); float e = min(w * .5 - abs(q.x), min(q.y, n * w - q.y)); c *= (d < n ? .96 : .82) * (.84 + .3 * h1(vec2(id * 900., 1.))); float gap = 1. - smoothstep(.0005, .0013, e); c *= 1. - .8 * gap; r += .35 * gap - .06; h -= .0006 * (1. - smoothstep(0., .002, e));` },
  resin: { size: 3, px: 2048, code: `float big = fbm(u * 7., vec2(7.), 4), dust = smoothstep(.55, .8, gn(u * 700., vec2(700.))), s = 0.; for (int i = 0; i < 3; i++) { float a = float(i) * 1.1 + .3; s += smoothstep(.72, .9, gn(u * vec2(30. + 40. * float(i), 900.) + a, vec2(30. + 40. * float(i), 900.))); }
      c = vec3(.95 + .07 * big + .05 * dust); r = .16 + .07 * sat(big + .3) + .10 * dust + .05 * s; h = .00035 * big + .00002 * dust;` },
  slab: { size: 3, px: 2048, code: `vec2 q = u + .012 * vec2(gn(u * 14., vec2(14.)), gn(u * 14. + 3., vec2(14.))); float a = fbm(q * 5., vec2(5.), 6), b = fbm(q * 40., vec2(40.), 4); vec3 v = cells(u * 170., vec2(170.)), k = cells(q * 3., vec2(3.));
      c = vec3(.80 + .30 * a + .10 * b); c = mix(c, c * mix(vec3(.6, .57, .54), vec3(1.2, 1.17, 1.12), v.z), smoothstep(.34, .22, v.x) * .55 * step(.55, fract(v.z * 7.3))); float crack = 1. - smoothstep(0., .0035, abs(k.y - k.x) + max(0., gn(u * 6., vec2(6.))) * .05); c *= 1. - .55 * crack;
      vec2 j = min(u, 1. - u) * S; float cut = 1. - smoothstep(.0022, .003, min(j.x, j.y)); c *= 1. - .8 * cut; r = .26 + .20 * sat(.5 + a) + .10 * b + .5 * max(cut, crack); h = -.004 * cut - .0006 * crack + .0002 * a;` },
  concrete: { size: 2.4, px: 2048, code: `float a = fbm(u * vec2(4., 3.), vec2(4., 3.), 6), b = fbm(u * 60., vec2(60.), 4), run = fbm(u * vec2(46., 3.), vec2(46., 3.), 4); vec3 v = cells(u * 64., vec2(64.)), z = cells(u * 21. + .5, vec2(21.));
      c = vec3(.80 + .30 * a + .11 * b + .14 * run); c = mix(c, c * vec3(1.05, .99, .9), sat(run + .2)); r = .78 + .1 * b; h = .0010 * a + .00012 * b;
      float hole = smoothstep(.16, .09, v.x / (.35 + v.z)) * step(.62, v.z) + smoothstep(.15, .1, z.x / (.3 + z.z * .5)) * step(.86, z.z); c *= 1. - .55 * sat(hole); h -= .0028 * sat(hole);
      vec2 j = min(u, 1. - u) * S; float cut = 1. - smoothstep(.002, .004, min(j.x, j.y)); float seam = exp(-min(j.x, j.y) / .02); c *= 1. - .75 * cut; c *= 1. - .12 * seam; h -= .006 * cut;
      vec2 t = abs(u - .5) - vec2(.3, .28); float d = length(t) * S, tie = 1. - smoothstep(.012, .0135, d); c *= 1. - .72 * tie; c *= 1. + .12 * exp(-abs(d - .019) / .003); h -= .012 * tie;` },
  glaze: { size: .96, px: 2048, args: [8, 0, 0, 0], code: `vec2 m = u * P.x, i = floor(m), f = m - i; vec2 id = h2(i + 11.), tilt = h2(i + 71.) - .5; vec2 e2 = min(f, 1. - f) - .012 * h2(i + 5.); e2 += .006 * vec2(gn(m * 7., P.xx * 7.), gn(m * 7. + 9., P.xx * 7.)); float e = min(e2.x, e2.y), wob = fbm(m * 2., P.xx * 2., 4), on = smoothstep(.016, .026, e);
      c = vec3(.80 + .24 * id.x + .16 * wob); c *= mix(vec3(1.), vec3(1.03, .95, .96), id.y); c *= .86 + .14 * smoothstep(.02, .11, e); vec3 k = cells(m * 9., P.xx * 9.); c *= 1. - .05 * smoothstep(.06, .0, k.y - k.x);
      c = mix(vec3(.60, .56, .53) * (.9 + .2 * gn(u * 500., vec2(500.))), c, on); r = mix(.92, .13 + .06 * wob, on); h = on * (.0022 + dot(tilt, f - .5) * .0035 + .0007 * wob) - .0007 * on * (1. - smoothstep(.02, .10, e));` },
  mosaic: { size: 1.2, px: 2048, args: [12, 0, 0, 0], code: `vec2 m = u * P.x, i = floor(m), f = m - i; float id = h1(i + 3.); vec2 e2 = min(f, 1. - f); float e = min(e2.x, e2.y), on = smoothstep(.02, .035, e), a = fbm(m, P.xx, 5), s = gn(u * 420., vec2(420.));
      c = vec3(.70 + .34 * id + .16 * a + .10 * s); c = mix(vec3(.26, .25, .24) * (.9 + .2 * s), c, on); r = mix(.9, .42 + .14 * a, on); h = on * (.0016 + .00025 * a + dot(h2(i) - .5, f - .5) * .0008);` },
  wood: { size: 1, px: 1024, code: `vec2 q = vec2(u.y, u.x); float warp = fbm(vec2(q.x * 5., q.y * 1.), vec2(5., 1.), 4), g = sin((q.x * 34. + warp * 9.) * 6.2831853 * .5 + 2. * gn(q * vec2(12., 2.), vec2(12., 2.))), fine = gn(q * vec2(620., 9.), vec2(620., 9.)), pore = smoothstep(.3, .62, gn(q * vec2(900., 22.), vec2(900., 22.)));
      c = vec3(.86 + .11 * g + .08 * fine + .1 * warp) * (1. - .30 * pore); c = mix(c, c * vec3(1.05, .97, .88), .5 + .5 * g); r = .44 + .12 * pore - .04 * g; h = -.00006 * pore + .00002 * g;` },
  weave: { size: .16, px: 1024, args: [72, 0, 0, 0], code: `vec2 m = u * P.x, i = floor(m), f = m - i - .5; float over = mod(i.x + i.y, 2.), a = over > .5 ? f.x : f.y, l = over > .5 ? f.y : f.x; float t = sqrt(max(0., 1. - 3.6 * a * a)) * (.55 + .45 * cos(l * 3.14159)), tw = sin((l * 9. + a * 7.) * 2.), id = h1(i + (over > .5 ? 0. : 80.)), fz = gn(u * 900., vec2(900.));
      c = vec3(.50 + .42 * t + .05 * tw + .10 * id + .10 * fz); r = .88; h = .00042 * t + .00004 * tw + .00005 * fz;` },
  hide: { size: .4, px: 1024, code: `vec3 v = cells(u * 90. + .2 * vec2(gn(u * 30., vec2(30.)), 0.), vec2(90.)), k = cells(u * 26., vec2(26.)); float cr = smoothstep(0., .22, v.y - v.x), big = fbm(u * 5., vec2(5.), 4); c = vec3(.86 + .10 * cr + .10 * big); r = .46 - .10 * cr + .08 * big; h = .00022 * cr + .0002 * smoothstep(0., .1, k.y - k.x) + .0006 * big;` },
  brushed: { size: .5, px: 1024, code: `float s = gn(u * vec2(7., 900.), vec2(7., 900.)) + .6 * gn(u * vec2(24., 480.), vec2(24., 480.)), b = fbm(u * 6., vec2(6.), 4); c = vec3(.94 + .04 * s + .06 * b); r = .27 + .07 * s + .10 * sat(b + .2); h = .000010 * s;` },
  cast: { size: .5, px: 1024, code: `float a = fbm(u * 9., vec2(9.), 5), b = fbm(u * 120., vec2(120.), 3); vec3 v = cells(u * 80., vec2(80.)); c = vec3(.86 + .22 * a + .08 * b); r = .40 + .22 * sat(a + .4) + .08 * b; h = .0010 * a + .00016 * b - .0003 * smoothstep(.2, .1, v.x) * step(.8, v.z);` },
  paper: { size: .5, px: 1024, code: `float a = fbm(u * 160., vec2(160.), 3), f = 0.; for (int i = 0; i < 3; i++) { vec2 q = mat2(1., float(i) - 1., 1. - float(i), 1.) * u; f = max(f, smoothstep(.66, .9, gn(q * vec2(20., 260.), vec2(20., 260.)))); } c = vec3(.955 + .035 * a - .02 * f); r = .90; h = .00007 * a + .00004 * f;` },
  linen: { size: .24, px: 1024, args: [120, 0, 0, 0], code: `vec2 m = u * P.x; m += .25 * vec2(gn(u * vec2(4., 60.), vec2(4., 60.)), gn(u * vec2(60., 4.), vec2(60., 4.))); vec2 i = floor(m), f = m - i - .5; float over = mod(i.x + i.y, 2.), a = over > .5 ? f.x : f.y, l = over > .5 ? f.y : f.x, t = sqrt(max(0., 1. - 3.4 * a * a)) * (.6 + .4 * cos(l * 3.14159)), th = gn(vec2(over > .5 ? i.x : i.y, 0.) * .37 + vec2(0., over > .5 ? 0. : 7.), vec2(999.));
      c = vec3(.78 + .2 * t + .07 * th); r = .9; h = .00013 * t * (1. + .5 * th);` },
  marble: { size: 2, px: 2048, code: `vec2 q = u + .06 * vec2(fbm(u * 3., vec2(3.), 5), fbm(u * 3. + 9., vec2(3.), 5)); float v = 0., a = 1.; for (int i = 0; i < 4; i++) { float k = 2. + 3. * float(i); v += a * pow(1. - abs(gn(q * k + float(i) * 5., vec2(k))), 14. + 9. * float(i)); a *= .62; } float cl = fbm(q * 4., vec2(4.), 5); c = vec3(.90 + .08 * cl) - vec3(.36, .35, .33) * sat(v * .75); r = .20 + .06 * v; h = 0.;` }
};

export class Matter {
  constructor(renderer, lite) {
    this.renderer = renderer; this.lite = lite; this.made = {};
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  get(name) { return this.made[name] ||= this.make(RECIPES[name]); }
  // Runs a recipe. Artworks bring their own: size and px may be [across, up], uniforms may hold pictures.
  make({ size, px, code, args = [0, 0, 0, 0], tools = '', uniforms = {}, wrap = true }, bin) {
    const [w, h] = [].concat(size, size), [nx, ny] = [].concat(px, px).map(v => this.lite ? Math.round(v / 2) : v), r = this.renderer;
    const material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { S: { value: w }, M: { value: new THREE.Vector2(w, h) }, texel: { value: new THREE.Vector2(1 / nx, 1 / ny) }, P: { value: new THREE.Vector4(...args) }, part: { value: 0 }, ...Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) },
      vertexShader: 'varying vec2 vu; void main(){ vu = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `${TOOLS} ${tools}
        void surf(vec2 u, out vec3 c, out float r, out float h){ ${wrap ? 'u = fract(u);' : ''} c = vec3(1.); r = .5; h = 0.; ${code} }
        void main(){ vec3 c; float r, h;
          if (part == 0) { vec4 s = vec4(0.); for (int i = 0; i < 4; i++) { surf(vu + (vec2(i & 1, i >> 1) - .5) * .5 * texel, c, r, h); s += vec4(clamp(c, 0., 1.), clamp(r, .04, 1.)); } s /= 4.; gl_FragColor = vec4(pow(s.rgb, vec3(1. / 2.2)), s.a); }
          else { float a, b, d, e; surf(vu - vec2(texel.x, 0.), c, r, a); surf(vu + vec2(texel.x, 0.), c, r, b); surf(vu - vec2(0., texel.y), c, r, d); surf(vu + vec2(0., texel.y), c, r, e); vec2 k = .5 / (texel * M); gl_FragColor = vec4(normalize(vec3((a - b) * k.x, (d - e) * k.y, 1.)) * .5 + .5, 1.); }
        }`
    });
    this.quad.material = material;
    const out = [0, 1].map(part => {
      const t = new THREE.WebGLRenderTarget(nx, ny, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      // Stored already gamma-coded, so the shader that reads it squares it back; the alpha channel is roughness.
      if (wrap) { t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.repeat.set(1 / w, 1 / h); }
      t.texture.anisotropy = 16; t.texture.userData.keep = true;
      // A whole wall is baked in strips, waiting for each: one long job would make the browser give up on the page.
      material.uniforms.part.value = part; const strips = Math.ceil(nx * ny / 1.2e6), auto = r.autoClear, gl = r.getContext(), dot = new Uint8Array(4);
      if (strips < 4) { r.setRenderTarget(t); r.render(this.scene, this.camera); return t; }
      t.texture.generateMipmaps = false; t.scissorTest = true; r.autoClear = false;
      for (let i = 0; i < strips; i++) { const y = Math.floor(ny * i / strips), h = Math.floor(ny * (i + 1) / strips) - y; t.scissor.set(0, y, nx, h); if (i === strips - 1) t.texture.generateMipmaps = true; r.setRenderTarget(t); r.render(this.scene, this.camera); gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); }
      t.scissorTest = false; r.autoClear = auto; return t;
    });
    // Its average colour, for light bouncing off it.
    const dot = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false }), b = new Uint8Array(256), tone = [0, 0, 0];
    material.uniforms.part.value = 0; r.setRenderTarget(dot); r.render(this.scene, this.camera); r.readRenderTargetPixels(dot, 0, 0, 8, 8, b); r.setRenderTarget(null); dot.dispose(); material.dispose();
    for (let i = 0; i < 256; i++) if (i % 4 < 3) tone[i % 4] += (b[i] / 255) ** 2.2 / 64;
    bin?.push(() => out.forEach(t => t.dispose()));
    return { map: out[0].texture, normalMap: out[1].texture, tone: new THREE.Color(...tone) };
  }
  // A material wearing one of the surfaces above, or one just made. Colour multiplies it; rough shifts it.
  wear(kind, { color = '#fff', rough = 1, bump = 1, ...rest } = {}) {
    const m = typeof kind === 'string' ? this.get(kind) : kind, out = new (rest.clearcoat || rest.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, map: m.map, normalMap: m.normalMap, roughness: rough, ...rest });
    out.normalScale.set(bump, bump); out.userData.matter = true; out.userData.tone = m.tone.clone().multiply(out.color);
    return out;
  }
}
