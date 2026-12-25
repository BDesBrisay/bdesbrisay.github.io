// Eighty-Four Photographs of One Bridge: each print is its own small render, taken from a
// slightly different spot and a slightly later hour as the grid moves right.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, mix, smooth, merge, makeNoise, breathe } from '../kit.js';

const COLS = 12, ROWS = 7, CARD = [.342, .398], SHOT = .301, STEP = [.326, .346];

function bridge() {
  const world = new THREE.Scene(), r = rng(3), steel = [], stone = [];
  const beam = (a, b, t) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const g = new THREE.BoxGeometry(t, t, len);
    const m = new THREE.Matrix4().lookAt(A, B, Math.abs(B.y - A.y) > len * .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
    m.setPosition(A.add(B).multiplyScalar(.5));
    steel.push(g.applyMatrix4(m));
  };
  const lo = 14, hi = 19, towers = [-88, 26], top = 47;
  for (const z of [-5.5, 5.5]) {
    beam([-190, lo, z], [170, lo, z], .75); beam([-190, hi, z], [170, hi, z], .85);
    for (let x = -190; x < 170; x += 6) { beam([x, lo, z], [x, hi, z], .34); beam((x / 6) % 2 ? [x, lo, z] : [x, hi, z], (x / 6) % 2 ? [x + 6, hi, z] : [x + 6, lo, z], .3); }
    const sag = x => {
      const [a, b] = towers;
      if (x >= a && x <= b) { const t = (x - (a + b) / 2) / ((b - a) / 2); return mix(hi + 2.5, top, t * t); }
      return x > b ? mix(top, hi, Math.min(1, (x - b) / 95)) : mix(top, hi, Math.min(1, (a - x) / 95));
    };
    for (let x = -183; x < 121; x += 3) beam([x, sag(x), z], [x + 3, sag(x + 3), z], .62);
    for (let x = -180; x < 118; x += 6) if (sag(x) - hi > .8) beam([x, hi, z], [x, sag(x), z], .13);
  }
  for (let x = -190; x < 170; x += 6) { beam([x, lo, -5.5], [x, lo, 5.5], .4); beam([x, lo, -5.5], [x + 6, lo, 5.5], .2); }
  steel.push(new THREE.BoxGeometry(360, .5, 13).translate(-10, hi + .5, 0));
  for (const x of towers) {
    for (const z of [-6.6, 6.6]) for (const dx of [-1.5, 1.5]) beam([x + dx * 1.25, 4, z], [x + dx * .8, top + 1.5, z], 1.05);
    for (const z of [-6.6, 6.6]) for (let y = 6; y < top; y += 4) { beam([x - 1.6, y, z], [x + 1.6, y + 4, z], .32); beam([x + 1.6, y, z], [x - 1.6, y + 4, z], .32); }
    for (const dx of [-1.5, 1.5]) for (const [a, b] of [[5, 13], [21, 30], [30, 39], [39, 47]]) { beam([x + dx, a, -6.6], [x + dx, b, 6.6], .5); beam([x + dx, b, -6.6], [x + dx, a, 6.6], .5); beam([x + dx, b, -6.6], [x + dx, b, 6.6], .8); }
    stone.push(new THREE.BoxGeometry(9, 9, 22).translate(x, .2, 0), new THREE.BoxGeometry(11, 3, 24).translate(x, -1.6, 0));
  }
  const paint = new THREE.MeshStandardMaterial({ color: '#a8432f', roughness: .7 }), concrete = new THREE.MeshStandardMaterial({ color: '#9d968c', roughness: .95 });
  const span = new THREE.Group();
  span.add(new THREE.Mesh(merge(steel), paint), new THREE.Mesh(merge(stone), concrete));
  span.rotation.y = -.42; span.position.set(8, 0, -26);
  world.add(span);

  const lampGeo = [], glow = new THREE.MeshBasicMaterial({ color: '#ffcf87' });
  for (let x = -186; x < 166; x += 12) lampGeo.push(new THREE.SphereGeometry(.42, 8, 6).translate(x, hi + 5, 5.8));
  for (const x of towers) lampGeo.push(new THREE.SphereGeometry(.8, 8, 6).translate(x, top + 3, 0));
  const lamps = new THREE.Mesh(merge(lampGeo), glow);
  span.add(lamps);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 500).rotateX(-Math.PI / 2).translate(0, -.6, -240), new THREE.ShaderMaterial({
    uniforms: { deep: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, glint: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p,1.); }',
    fragmentShader: `uniform vec3 deep, sky, sun, glint; varying vec3 p;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec3 v = normalize(cameraPosition - p); float d = length(cameraPosition - p);
        vec2 q = p.xz * vec2(.28, .75); vec3 N = normalize(vec3(n(q) - .5 + .5 * (n(q * 3.1) - .5), 4.2, n(q + 31.) - .5 + .5 * (n(q * 2.7 + 9.) - .5)));
        float f = pow(1. - max(dot(v, N), 0.), 4.); vec3 r = reflect(-v, N);
        vec3 c = mix(deep, sky, .12 + .8 * f) + glint * pow(max(dot(r, normalize(sun)), 0.), 90.) * 2.2;
        gl_FragColor = vec4(mix(c, sky, smoothstep(120., 460., d) * .75), 1.); }`
  }));
  world.add(water);

  const n = makeNoise(8);
  const land = new THREE.PlaneGeometry(420, 70, 160, 26).rotateX(-Math.PI / 2), lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i); lp.setXYZ(i, x, -1.6 + smooth(-36, 6, z) * 2.4 + n(x / 5, z / 4) * .5 + n(x / 1.7, z / 1.6) * .22, z + 22); }
  land.computeVertexNormals();
  world.add(new THREE.Mesh(land, new THREE.MeshStandardMaterial({ color: '#6f6656', roughness: 1 })));
  const rocks = [];
  for (let i = 0; i < 130; i++) {
    const s = .25 + r() ** 3 * 1.7, g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const q = 1 + .28 * n(p.getX(k) * 2.2 + i, p.getY(k) * 2.2 + p.getZ(k)); p.setXYZ(k, p.getX(k) * q, p.getY(k) * q * .62, p.getZ(k) * q); }
    g.computeVertexNormals();
    rocks.push(g.translate(r.range(-60, 60), r.range(-.8, -.1), r.range(-9, 5)));
  }
  world.add(new THREE.Mesh(merge(rocks), new THREE.MeshStandardMaterial({ color: '#5d5a58', roughness: 1, flatShading: true })));
  const hills = [];
  for (let k = 0; k < 3; k++) {
    const shape = new THREE.Shape(); shape.moveTo(-520, -4);
    for (let x = -520; x <= 520; x += 6) shape.lineTo(x, 9 + k * 11 + 20 * Math.abs(n(x / 130 + k * 7, k * 3)) + 5 * n(x / 26, k * 5));
    shape.lineTo(520, -4);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial()); m.position.z = -250 - k * 70; hills.push(m); world.add(m);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { hi: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, disc: { value: new THREE.Color() }, night: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 hi, low, sun, disc; uniform float night; varying vec3 d;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ return n(p) * .5 + n(p * 2.1) * .27 + n(p * 4.3) * .15 + n(p * 9.) * .08; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
        vec3 c = mix(low, hi, pow(y, .55)); float s = max(dot(v, normalize(sun)), 0.);
        c += disc * (pow(s, 900.) * 6. + pow(s, 14.) * .35);
        vec2 q = v.xz / (y + .16) * 1.4; float cl = smoothstep(.5, .78, fb(q + 4.)) * smoothstep(.02, .2, y);
        c = mix(c, mix(low * 1.18, disc * .9 + low * .4, s * .6), cl * .72 * (1. - night * .6));
        c += night * step(.9975, h(floor(v.xy * 260.))) * .8;
        gl_FragColor = vec4(c, 1.); }`
  }));
  world.add(dome);
  const sun = new THREE.DirectionalLight('#fff', 3), air = new THREE.HemisphereLight('#fff', '#665', 1);
  world.add(sun, air);
  world.fog = new THREE.Fog('#fff', 60, 520);

  // hour: 0 is noon, 1 is night
  const key = [
    { t: 0, hi: '#2f74c4', low: '#bcd9ee', sun: '#fff4e0', power: 3.6, air: 1.3 },
    { t: .42, hi: '#4a7fc0', low: '#f3dcb8', sun: '#ffdfa6', power: 3.4, air: 1 },
    { t: .66, hi: '#5a5fae', low: '#ff9d6b', sun: '#ff9a4a', power: 3, air: .75 },
    { t: .82, hi: '#3a2f7d', low: '#d85f95', sun: '#ff5f6b', power: 1.1, air: .5 },
    { t: 1, hi: '#0b1033', low: '#3b2f6b', sun: '#6d7cff', power: .35, air: .28 }
  ].map(k => ({ ...k, hi: new THREE.Color(k.hi), low: new THREE.Color(k.low), sun: new THREE.Color(k.sun) }));
  const c = new THREE.Color();
  world.hour = h => {
    let i = 0; while (i < key.length - 2 && h > key[i + 1].t) i++;
    const a = key[i], b = key[i + 1], t = Math.min(1, (h - a.t) / (b.t - a.t)), u = dome.material.uniforms;
    u.hi.value.lerpColors(a.hi, b.hi, t); u.low.value.lerpColors(a.low, b.low, t); u.disc.value.lerpColors(a.sun, b.sun, t).multiplyScalar(h > .85 ? .15 : 1);
    u.sun.value.set(mix(-.2, 1.15, h), Math.max(-.12, mix(1.15, -.06, h / .8)), -1); u.night.value = smooth(.84, 1, h);
    sun.position.copy(u.sun.value); sun.position.z = mix(.9, -.25, h); sun.position.y = Math.max(.16, sun.position.y);
    sun.color.copy(u.disc.value).lerp(c.set('#fff'), .3); sun.intensity = mix(a.power, b.power, t);
    air.intensity = mix(a.air, b.air, t) * 1.5; air.color.copy(u.hi.value).lerp(u.low.value, .6); air.groundColor.copy(u.low.value).multiplyScalar(.45);
    world.fog.color.copy(u.low.value).lerp(u.hi.value, .12);
    hills.forEach((m, k) => m.material.color.copy(u.hi.value).multiplyScalar(.42).lerp(u.low.value, .34 + k * .2));
    const w = water.material.uniforms; w.deep.value.copy(u.hi.value).multiplyScalar(.32); w.sky.value.copy(u.low.value); w.sun.value.copy(u.sun.value); w.glint.value.copy(u.disc.value);
    lamps.visible = h > .7; glow.color.set('#ffcf87').multiplyScalar(smooth(.7, .85, h) * 3.2);
  };
  return world;
}

function markup(r) {
  const cell = 256, H = Math.round(cell * CARD[1] / CARD[0]), [c, x] = canvas(COLS * cell, ROWS * H);
  const wax = (col, row, draw, color = '#ff5a1f', width = 7) => {
    x.save(); x.beginPath(); x.rect(col * cell, row * H, cell, H); x.clip(); x.translate(col * cell, row * H);
    x.strokeStyle = x.fillStyle = color; x.lineCap = x.lineJoin = 'round';
    for (let i = 0; i < 9; i++) { x.save(); x.translate(r.range(-.8, .8), r.range(-.8, .8)); x.globalAlpha = .36; x.lineWidth = width * r.range(.5, .9); draw(x); x.restore(); }
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .5;
    for (let i = 0; i < 500; i++) x.fillRect(r() * cell, r() * H, 1.4, 1.4);
    x.restore();
  };
  const ring = (cx, cy, a, b, turn = 0) => k => { k.beginPath(); for (let i = 0; i <= 46; i++) { const t = i / 40 * 6.283 + turn, g = 1 + i * .0022; k.lineTo(cx + Math.cos(t) * a * g, cy + Math.sin(t) * b * g); } k.stroke(); };
  const word = (s, px, py, size = 34) => k => { k.font = `700 ${size}px "Marker Felt", "Segoe Print", "Comic Sans MS", cursive`; k.globalAlpha *= .9; k.fillText(s, px, py); };
  // The crack, then the inspector's circle around it.
  x.save(); x.translate(7 * cell, 5 * H); x.strokeStyle = '#1c1310'; x.lineJoin = 'round';
  for (const [w, off] of [[3.4, 0], [1.4, 3]]) { x.lineWidth = w; x.beginPath(); let px = 128, py = 62; x.moveTo(px + off, py); for (let i = 0; i < 13; i++) { px += r.range(-13, 13); py += r.range(7, 13); x.lineTo(px + off, py); } x.stroke(); }
  x.lineWidth = 1.3; x.beginPath(); x.moveTo(128, 118); x.lineTo(146, 130); x.lineTo(152, 146); x.stroke(); x.restore();
  wax(7, 5, ring(132, 122, 62, 78, -.8));
  wax(7, 5, word('2 mm', 164, 226, 31));
  wax(8, 5, k => { k.beginPath(); k.moveTo(150, 128); k.lineTo(26, 120); k.moveTo(58, 96); k.lineTo(24, 120); k.lineTo(56, 148); k.stroke(); });
  wax(8, 5, word('recheck', 74, 98, 34));
  wax(4, 3, ring(134, 158, 70, 44, .4)); wax(4, 3, word('rust', 92, 74, 34));
  wax(2, 4, k => { k.beginPath(); k.moveTo(172, 200); k.lineTo(192, 222); k.lineTo(230, 166); k.stroke(); });
  wax(10, 3, k => { k.beginPath(); k.moveTo(166, 198); k.lineTo(188, 222); k.lineTo(228, 164); k.stroke(); });
  wax(6, 1, word('bolts ok', 66, 214, 32));
  const ink = '#31406b', say = (col, row, s) => wax(col, row, word(s, 24, H - 17, 27), ink, 3);
  say(0, 0, 'noon'); say(3, 1, 'span 2'); say(5, 3, '3:40'); say(7, 6, 'pier, west'); say(9, 2, 'sundown'); say(11, 5, 'lights on'); say(1, 5, 'walk starts');
  return texture(c);
}

export async function build({ renderer, small }) {
  const r = rng(84), group = new THREE.Group(), world = bridge(), size = small ? 224 : 320;
  await breathe();
  const shot = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: 4 });
  const atlas = new THREE.WebGLRenderTarget(COLS * size, ROWS * size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, colorSpace: THREE.SRGBColorSpace });
  atlas.texture.anisotropy = 8; atlas.scissorTest = true;
  const lab = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const film = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { t: { value: shot.texture }, gain: { value: 1 }, tint: { value: new THREE.Color() }, seed: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform float gain, seed; uniform vec3 tint; varying vec2 u;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23)) + seed) * 43758.5); }
      void main(){ vec3 c = texture2D(t, u).rgb * gain * tint;
        vec2 q = u - .5; c *= 1. - dot(q, q) * .75;
        c = (c * (2.2 * c + .05)) / (c * (2.1 * c + .62) + .13);          // film shoulder
        c = mix(c, vec3(.05, .035, .06), .07);                             // instant prints never reach black
        c += (h(floor(u * 300.)) - .5) * .02;
        gl_FragColor = vec4(c, 1.); }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), film); quad.frustumCulled = false; lab.add(quad);
  const eye = new THREE.PerspectiveCamera(17.5, 1, .5, 1500);
  eye.rotation.order = 'YXZ';

  const cards = { p: [], n: [], u: [], c: [] }, prints = { p: [], n: [], u: [] }, notes = { p: [], n: [], u: [] };
  const N = 8;
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const cx = (col - (COLS - 1) / 2), cy = ((ROWS - 1) / 2 - row);
    const hour = Math.min(1, Math.max(0, (col + r.range(-.35, .35)) / (COLS - 1)));
    world.hour(hour);
    eye.position.set(mix(-9, 9, col / (COLS - 1)) + r.range(-.5, .5), 2.1 + r.range(-.2, .2), 34 + r.range(-.8, .8));
    eye.rotation.set((cy * 8.4 + 17.2 + r.range(-1.2, 1.2)) * Math.PI / 180, (-cx * 9.2 + r.range(-1.3, 1.3)) * Math.PI / 180, r.range(-.03, .03));
    eye.updateMatrixWorld();
    renderer.setRenderTarget(shot); renderer.clear(); renderer.render(world, eye);
    film.uniforms.gain.value = r.range(.86, 1.16) * mix(.5, 1.55, smooth(.7, 1, hour));
    film.uniforms.tint.value.setRGB(1 + r.range(-.03, .06), 1 + r.range(-.03, .02), 1 + r.range(-.05, .06)); film.uniforms.seed.value = r() * 9;
    atlas.viewport.set(col * size, (ROWS - 1 - row) * size, size, size); atlas.scissor.copy(atlas.viewport);
    renderer.setRenderTarget(atlas); renderer.render(lab, flat);
    renderer.setRenderTarget(null);

    // Prints lap like shingles, right over left and top over bottom, each with its own curl.
    const px = cx * STEP[0] + r.range(-.011, .011), py = cy * STEP[1] + r.range(-.011, .011), a = r.range(-.055, .055), curl = r() ** 2 * .024 + .003, tone = r.range(.84, 1);
    const at = (lx, ly, up) => {
      const s = lx / CARD[0] + .5, t = .5 - ly / CARD[1];
      return [px + lx * Math.cos(a) - ly * Math.sin(a), py + lx * Math.sin(a) + ly * Math.cos(a), .006 + .009 * (1 - s) + .013 * t + curl * t * t * t + up];
    };
    const face = (out, x0, y0, w, h, up, uv) => {
      for (let j = 0; j < N; j++) for (let i = 0; i < 2; i++) {
        const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([m, k]) => ({ v: at(x0 + w * m / 2, y0 + h * k / N, up), uv: uv(m / 2, k / N) }));
        const e = new THREE.Vector3().subVectors(new THREE.Vector3(...P[1].v), new THREE.Vector3(...P[0].v)), f = new THREE.Vector3().subVectors(new THREE.Vector3(...P[3].v), new THREE.Vector3(...P[0].v));
        const nn = e.cross(f).normalize();
        for (const k of [0, 1, 2, 0, 2, 3]) { out.p.push(...P[k].v); out.n.push(nn.x, nn.y, nn.z); out.u.push(...P[k].uv); out.c?.push(tone, tone, tone * .985); }
      }
    };
    const left = -CARD[0] / 2, base = -CARD[1] / 2, m = (CARD[0] - SHOT) / 2;
    face(cards, left, base, CARD[0], CARD[1], 0, (s, t) => [s, t]);
    face(prints, left + m, CARD[1] / 2 - m - SHOT, SHOT, SHOT, .0009, (s, t) => [(col + .004 + s * .992) / COLS, (ROWS - 1 - row + .004 + t * .992) / ROWS]);
    face(notes, left, base, CARD[0], CARD[1], .0017, (s, t) => [(col + s) / COLS, (ROWS - 1 - row + t) / ROWS]);
    if (col % 4 === 3) await breathe();
  }
  shot.dispose(); film.dispose();
  world.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });

  const shape = ({ p, n, u, c }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  };
  // Card stock: slightly yellowed, with a worn, darker edge so each print separates from the next.
  const [stock, sx] = canvas(256, 298);
  sx.fillStyle = '#efebe1'; sx.fillRect(0, 0, 256, 298);
  for (const [o, a] of [[0, .5], [1, .3], [2, .16], [4, .08], [7, .05]]) { sx.strokeStyle = `rgba(96, 82, 70, ${a})`; sx.lineWidth = o ? 2 : 3; sx.strokeRect(o, o, 256 - 2 * o, 298 - 2 * o); }
  group.add(mesh(shape(cards), new THREE.MeshStandardMaterial({ map: texture(stock), vertexColors: true, roughness: .8, side: THREE.DoubleSide })));
  group.add(mesh(shape(prints), new THREE.MeshPhysicalMaterial({ map: atlas.texture, roughness: .45, clearcoat: .3, clearcoatRoughness: .3 }), { cast: false }));
  group.add(mesh(shape(notes), new THREE.MeshStandardMaterial({ map: markup(r), transparent: true, roughness: .6, depthWrite: false }), { cast: false }));
  return {
    group, w: COLS * STEP[0] + .02, h: ROWS * STEP[1] + .05, front: .05, animated: false, dispose() { atlas.dispose(); }
  };
}
