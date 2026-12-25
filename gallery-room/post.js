// The camera's last steps: bright things spill a little light, the edges fall away, the picture is sharpened.
// While the view is still, frames shifted by a fraction of a pixel are averaged into one much finer picture.
import * as THREE from 'three';

const PASS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(renderer, { samples = 4 } = {}) {
    this.renderer = renderer;
    const target = opts => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...opts });
    this.target = target({ samples }); this.sums = [target({ depthBuffer: false, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), target({ depthBuffer: false, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })];
    this.bright = target({ depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: PASS, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) });
    this.mixer = pass('uniform sampler2D now, before; uniform float k; varying vec2 u; void main(){ gl_FragColor = mix(texture2D(before, u), texture2D(now, u), k); }', { now: null, before: null, k: 1 });
    this.pick = pass('uniform sampler2D t; varying vec2 u; void main(){ vec3 c = texture2D(t, u).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c, 24.) * smoothstep(.75, 2.4, l), 1.); }', { t: null });
    this.uniforms = { edge: { value: .4 } };
    this.final = pass(`uniform sampler2D t, glow; uniform vec2 size, half_; uniform float edge; varying vec2 u;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec3 wide(float l){ vec2 p = exp2(l) / half_; vec3 s = textureLod(glow, u, l).rgb * 2.;
          s += textureLod(glow, u + p * vec2(.75, .25), l).rgb + textureLod(glow, u + p * vec2(-.25, .75), l).rgb + textureLod(glow, u + p * vec2(-.75, -.25), l).rgb + textureLod(glow, u + p * vec2(.25, -.75), l).rgb;
          s += .5 * (textureLod(glow, u + p * vec2(1.3, 1.3), l).rgb + textureLod(glow, u + p * vec2(-1.3, 1.3), l).rgb + textureLod(glow, u + p * vec2(-1.3, -1.3), l).rgb + textureLod(glow, u + p * vec2(1.3, -1.3), l).rgb);
          return s / 8.; }
        void main(){
          vec2 px = 1. / size; vec3 c = texture2D(t, u).rgb, a = texture2D(t, u + vec2(px.x, 0.)).rgb, b = texture2D(t, u - vec2(px.x, 0.)).rgb, d = texture2D(t, u + vec2(0., px.y)).rgb, e = texture2D(t, u - vec2(0., px.y)).rgb;
          vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); c = clamp(c + (c - (a + b + d + e) * .25) * .55, lo, hi);
          c += wide(1.) * .10 + wide(2.) * .09 + wide(3.) * .07 + wide(4.) * .06 + wide(5.) * .05;
          vec2 q = u * 2. - 1.; q.x *= mix(1., size.x / size.y / 1.6, .4); c *= mix(1., smoothstep(1.9, .45, length(q * vec2(.86, .95))), edge);
          // Film holds on to colour in the middle and lets go of it in the brightest and darkest parts.
          float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, .90 + .10 * smoothstep(.0, .25, l)); c += vec3(.0011, .0012, .0014);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          // The curve is a gentle film stock; print it a little harder.
          vec3 g = max(gl_FragColor.rgb, 0.); float y = dot(g, vec3(.2126, .7152, .0722)); g = max(mix(vec3(y), g, 1.26), 0.); gl_FragColor.rgb = pow(g, vec3(1.22)) * 1.10;
          #include <colorspace_fragment>
          gl_FragColor.rgb += (h(gl_FragCoord.xy * .731) + h(gl_FragCoord.yx * 1.193) - 1.) * .006;
        }`, { t: null, glow: null, size: new THREE.Vector2(4, 4), half_: new THREE.Vector2(4, 4), edge: .4 });
    this.final.uniforms.edge = this.uniforms.edge; this.final.toneMapped = true;
  }
  resize(w, h) {
    w = Math.round(w); h = Math.round(h); this.w = w; this.h = h;
    this.target.setSize(w, h); for (const s of this.sums) s.setSize(w, h); this.bright.setSize(w >> 1, h >> 1); this.final.uniforms.size.value.set(w, h); this.final.uniforms.half_.value.set(w >> 1, h >> 1);
  }
  pass(material, target) { this.quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.scene, this.camera); }
  // n is how many frames this still picture already holds.
  render(scene, camera, n = 0) {
    const r = this.renderer, p = camera.projectionMatrix.elements, [x, y] = [p[8], p[9]];
    if (n) { const f = (b, i) => { let v = 0, k = 1 / b; for (; i; i = Math.floor(i / b), k /= b) v += k * (i % b); return v; }; p[8] += (f(2, n) - .5) * 2 / this.w; p[9] += (f(3, n) - .5) * 2 / this.h; }
    r.setRenderTarget(this.target); r.clear(); r.render(scene, camera); p[8] = x; p[9] = y;
    let out = this.target.texture;
    if (n) { const m = this.mixer.uniforms; m.now.value = out; m.before.value = this.sums[0].texture; m.k.value = 1 / n; this.pass(this.mixer, this.sums[1]); this.sums.reverse(); out = this.sums[0].texture; }
    this.pick.uniforms.t.value = this.target.texture; this.pass(this.pick, this.bright);
    this.final.uniforms.t.value = out; this.final.uniforms.glow.value = this.bright.texture; this.pass(this.final, null);
  }
}
