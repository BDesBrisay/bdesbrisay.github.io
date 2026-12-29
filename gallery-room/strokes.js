// Paint, laid on by the GPU: every stroke is a quad with bristle marks and a raised edge.
// The same strokes are drawn twice, once for colour and once for height, and the height
// becomes a normal map so the gallery light rakes across the ridges.
import * as THREE from 'three';

const VERT = `attribute vec4 place; attribute vec4 paint; varying vec2 u; varying vec3 c; varying float s; varying float r; uniform vec2 size;
  void main(){ float a = paint.x; u = position.xy * 2.; c = vec3(paint.y, paint.z, paint.w); s = fract(place.x * 7.13 + place.y * 3.71 + a * 5.3); r = place.z / place.w;
    vec2 p = position.xy * place.zw; p = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)) + place.xy;
    gl_Position = vec4(p / size * 2. - 1., 0., 1.); }`;
const SHAPE = `varying vec2 u; varying vec3 c; varying float s; varying float r;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float cover(){ vec2 q = vec2(max(abs(u.x) * r - (r - 1.), 0.), u.y); float d = length(q);
    d += (n(vec2(u.x * 1.4 + s * 40., u.y * 5. + s * 9.)) - .5) * .38; return 1. - smoothstep(.72, .94, d); }
  float bristle(){ return n(vec2(u.x * r * .35 + s * 31., u.y * 6.5 + s * 17.)); }`;

export function layPaint(renderer, width, height, strokes, { ground = '#ffffff', relief = 1 } = {}) {
  const count = strokes.length / 8, g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  const place = new Float32Array(count * 4), paint = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) { place[i * 4 + k] = strokes[i * 8 + k]; paint[i * 4 + k] = strokes[i * 8 + 4 + k]; }
  g.setAttribute('place', new THREE.InstancedBufferAttribute(place, 4)); g.setAttribute('paint', new THREE.InstancedBufferAttribute(paint, 4));
  g.instanceCount = count;
  const size = { value: new THREE.Vector2(width, height) }, scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const base = { vertexShader: VERT, uniforms: { size }, transparent: true, depthTest: false, depthWrite: false };
  const colour = new THREE.ShaderMaterial({ ...base, fragmentShader: `${SHAPE} void main(){ float b = bristle(); gl_FragColor = vec4(c * (.86 + .26 * b), cover() * .97); }` });
  const body = new THREE.ShaderMaterial({ ...base, fragmentShader: `${SHAPE} void main(){ float e = smoothstep(.35, .8, abs(u.y)) * .28; gl_FragColor = vec4(vec3(clamp(.28 + .5 * bristle() + e + .14 * s, 0., 1.)), cover()); }` });
  const all = new THREE.Mesh(g, colour); all.frustumCulled = false; scene.add(all);
  const target = opts => { const t = new THREE.WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, ...opts }); t.texture.anisotropy = 16; return t; };
  const map = target({ colorSpace: THREE.SRGBColorSpace }), rough = target({ generateMipmaps: false, minFilter: THREE.LinearFilter }), normal = target();
  const keepColour = renderer.getClearColor(new THREE.Color()), keepAlpha = renderer.getClearAlpha();
  renderer.setRenderTarget(map); renderer.setClearColor(ground, 1); renderer.clear(); renderer.render(scene, cam);
  all.material = body;
  renderer.setRenderTarget(rough); renderer.setClearColor('#303030', 1); renderer.clear(); renderer.render(scene, cam);
  const slope = new THREE.ShaderMaterial({
    depthTest: false, uniforms: { t: { value: rough.texture }, px: { value: new THREE.Vector2(1 / width, 1 / height) }, k: { value: relief * 2.4 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 u;
      float at(float a, float b){ return texture2D(t, u + vec2(a, b) * px * 1.35).r; }
      void main(){ float x = (at(-1., -1.) + 2. * at(-1., 0.) + at(-1., 1.) - at(1., -1.) - 2. * at(1., 0.) - at(1., 1.)) * .32, y = (at(-1., -1.) + 2. * at(0., -1.) + at(1., -1.) - at(-1., 1.) - 2. * at(0., 1.) - at(1., 1.)) * .32;
        gl_FragColor = vec4(normalize(vec3(x * k, y * k, 1.)) * .5 + .5, 1.); }`
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), slope); sheet.frustumCulled = false;
  const pass = new THREE.Scene(); pass.add(sheet);
  renderer.setRenderTarget(normal); renderer.render(pass, cam);
  renderer.setRenderTarget(null); renderer.setClearColor(keepColour, keepAlpha);
  rough.dispose(); g.dispose(); colour.dispose(); body.dispose(); slope.dispose(); sheet.geometry.dispose();
  return { map: map.texture, normalMap: normal.texture, dispose() { map.dispose(); normal.dispose(); } };
}
