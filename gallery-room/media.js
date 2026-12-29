// Ways of making pictures: oil paint, baked surfaces, printed sheets, reliefs, frames, glass.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, clamp, frameGeometry, breathe } from './kit.js';
import { layPaint } from './strokes.js';
import { FLAT } from './light.js';

// Enough corners for the traced light to fall across it properly.
export const plane = (w, h, nx = FLAT[0], ny = FLAT[1]) => new THREE.PlaneGeometry(w, h, nx, ny);

// Repaints a drawn picture in oils. Each layer is [strokes, length, width], as shares of the picture's width.
export async function oil({ renderer, bin }, source, { px = 3072, layers, seed = 1, flow = () => 0, follow = 1, jitter = .05, relief = 1.1, ground = '#6a5a48' }) {
  const sw = source.width, sh = source.height, d = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, sw, sh).data, r = rng(seed), n = makeNoise(seed), py = Math.round(px * sh / sw), strokes = [];
  const lum = (x, y) => { x = clamp(x | 0, 0, sw - 1); y = clamp(y | 0, 0, sh - 1); const i = (y * sw + x) * 4; return (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; };
  for (const [index, [count, len, wide]] of layers.entries()) {
    const reach = Math.max(1.5, wide * sw * .7), last = index === layers.length - 1;
    for (let i = 0; i < count; i++) {
      const u = r(), v = r(), x = u * sw, y = v * sh, gx = lum(x + reach, y) - lum(x - reach, y), gy = lum(x, y + reach) - lum(x, y - reach), g = Math.hypot(gx, gy);
      // Fine brushes only go where there is something to describe.
      if (index && r() > .22 + g * (last ? 9 : 5)) continue;
      const free = flow(u, v, n) + r.gauss() * .16, edge = Math.atan2(gx, gy), k = clamp(g * 6 * follow), a = Math.atan2(Math.sin(free) * (1 - k) + Math.sin(edge) * k * Math.sign(Math.cos(edge - free) || 1), Math.cos(free) * (1 - k) + Math.cos(edge) * k * Math.sign(Math.cos(edge - free) || 1));
      const at = (clamp(y | 0, 0, sh - 1) * sw + clamp(x | 0, 0, sw - 1)) * 4, t = 1 + r.gauss() * jitter, warm = r.gauss() * jitter * .5, short = 1 - k * .35;
      strokes.push(u * px, (1 - v) * py, len * px * r.range(.6, 1.25) * short, wide * px * r.range(.7, 1.3), a, clamp((d[at] / 255) ** 2.2 * (t + warm)), clamp((d[at + 1] / 255) ** 2.2 * t), clamp((d[at + 2] / 255) ** 2.2 * (t - warm)));
      if (i % 4000 === 0) await breathe();
    }
  }
  const paint = layPaint(renderer, px, py, strokes, { ground, relief }); bin.push(() => paint.dispose());
  paint.map.userData.keep = paint.normalMap.userData.keep = true;
  const material = new THREE.MeshPhysicalMaterial({ map: paint.map, normalMap: paint.normalMap, roughness: .60, clearcoat: .14, clearcoatRoughness: .42 });
  const [c, x] = canvas(1, 1); x.drawImage(source, 0, 0, 1, 1); const [R, G, B] = x.getImageData(0, 0, 1, 1).data; material.userData.tone = new THREE.Color().setRGB(R / 255, G / 255, B / 255, THREE.SRGBColorSpace);
  return material;
}

// A printed or drawn sheet, with the tooth of the paper showing in raking light.
export function printed({ matter, bin }, picture, { rough = .85, tooth = 1, size = [1, 1], px, ink = .06, punch = 1, ...rest } = {}) {
  const pic = picture.isTexture ? picture : texture(picture, { anisotropy: 16 }), [w, h] = size, n = px || Math.min(3584, Math.max(1024, pic.image.width));
  const sheet = matter.make({ size, px: [n, Math.round(n * h / w)], wrap: false, uniforms: { pic }, args: [rough, ink, punch, 0], tools: 'uniform sampler2D pic;', code: `vec2 p = u * M; float a = fbm(p * 420., vec2(9999.), 3), f = smoothstep(.55, .9, gn(p * vec2(60., 700.), vec2(9999.))); c = pow(texture2D(pic, u).rgb, vec3(P.z)) * (1. + (P.z - 1.) * .5); float dark = 1. - dot(c, vec3(.333)); c *= 1. + .035 * a; r = P.x - P.y * dark; h = .000045 * a + .00003 * f + .00002 * dark;` }, bin);
  return matter.wear(sheet, { bump: tooth, ...rest });
}
export async function photograph({ item, small }, name) {
  const img = new Image(); img.src = `./gallery-room/photos/${name}.webp`; await img.decode();
  const t = texture(img, { anisotropy: 16 }); t.needsUpdate = true; return { map: t, ratio: img.naturalWidth / img.naturalHeight };
}

// Ink that never glares: it takes the light in the room, but not the shine of the lamps.
export function matte(material, sheen = 0) {
  material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directSpecular *= ${sheen.toFixed(2)}; reflectedLight.indirectSpecular *= ${sheen.toFixed(2)};`); };
  material.customProgramCacheKey = () => 'matte' + sheen; return material;
}

// Glass: nothing but its reflections.
export function glass(w, h, z, rough = .03) {
  const m = mesh(plane(w, h, 1, 1), new THREE.MeshStandardMaterial({ color: '#000', roughness: rough, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), { cast: false, receive: false, at: [0, 0, z] });
  // Gallery glass shows the room faintly and never a bare bulb.
  m.material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.; reflectedLight.indirectSpecular *= .07;'); };
  m.userData.ghost = true; m.renderOrder = 4; return m;
}

const PROFILES = {
  thin: [[0, .030], [.002, .046], [.004, .048], [.020, .048], [.022, .046], [.022, 0]],
  box: [[0, .034], [.0, .052], [.003, .055], [.036, .055], [.039, .052], [.039, 0]],
  gilt: [[0, .034], [.006, .044], [.012, .046], [.016, .040], [.026, .040], [.040, .050], [.058, .070], [.076, .078], [.088, .076], [.094, .068], [.104, .070], [.112, .066], [.120, .050], [.124, .024], [.126, 0]],
  tray: [[.012, .004], [.012, .062], [.014, .064], [.030, .064], [.032, .062], [.032, 0]]
};
const SKINS = { oak: ['wood', { color: '#b98a56' }], walnut: ['wood', { color: '#5b3a24', rough: .9 }], ash: ['wood', { color: '#d9bf98' }], black: ['satin', { color: '#1a1817', rough: .9 }], white: ['satin', { color: '#e9e4da', rough: 1.1 }], gilt: ['cast', { color: '#c99a45', metalness: .82, rough: .75 }], steel: ['brushed', { color: '#a9abad', metalness: .9 }] };
export const skin = ({ matter }, name, extra) => { const [kind, o] = SKINS[name]; return matter.wear(kind, { ...o, ...extra }); };
// Hangs a flat picture in a frame. Returns the group and its outside size.
export function hang(tools, material, w, h, { frame = 'box', wood = 'black', mat = 0, matColor = '#ece7dc', pane = false, z = .034, sheet } = {}) {
  const group = new THREE.Group(), W = w + mat * 2, H = h + mat * 2, border = Math.max(...PROFILES[frame].map(p => p[0]));
  group.add(mesh(sheet || plane(w, h), material, { cast: false, at: [0, 0, z] }));
  if (mat) {
    const card = tools.matter.wear('paper', { color: matColor });
    // The board lies just behind the picture; the raised lip around it is the cut edge.
    group.add(mesh(plane(W, H), card, { cast: false, at: [0, 0, z - .0008] }), mesh(frameGeometry(w, h, [[0, z + .0005], [.0035, z + .004], [.007, z]]), card, { cast: false }));
  }
  const rim = skin(tools, wood); rim.shadowSide = THREE.DoubleSide; group.add(mesh(frameGeometry(W, H, PROFILES[frame]), rim));
  if (frame === 'tray') group.add(mesh(new THREE.BoxGeometry(w - .002, h - .002, z - .006).translate(0, 0, z / 2 - .001), new THREE.MeshStandardMaterial({ color: '#d8d0c2', roughness: .9 })));
  if (pane) group.add(glass(W, H, .045));
  return { group, w: W + border * 2, h: H + border * 2, front: .06 };
}

// A surface raised by a function of its position, with smooth normals. f(x, y) in metres gives metres.
export function relief(w, h, nx, ny, f) {
  const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, nrm = g.attributes.normal, e = w / nx * .5;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), dx = (f(x + e, y) - f(x - e, y)) / (2 * e), dy = (f(x, y + e) - f(x, y - e)) / (2 * e), l = Math.hypot(dx, dy, 1);
    p.setZ(i, f(x, y)); nrm.setXYZ(i, -dx / l, -dy / l, 1 / l);
  }
  return g;
}

// Many copies of one thing. each(i, set) calls set({ at, turn: [x, y, z], size, color }).
const O = new THREE.Object3D(), C = new THREE.Color();
export function many(geometry, material, count, each, { cast = true } = {}) {
  const m = new THREE.InstancedMesh(geometry, material, count); m.castShadow = cast; m.receiveShadow = true;
  for (let i = 0; i < count; i++) each(i, o => {
    O.position.set(...o.at); O.rotation.set(...(o.turn || [0, 0, 0])); Array.isArray(o.size) ? O.scale.set(...o.size) : O.scale.setScalar(o.size ?? 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
    if (o.color !== undefined) m.setColorAt(i, C.set(o.color));
  });
  m.computeBoundingSphere(); m.computeBoundingBox(); return m;
}
// Blurs numbers on a grid, for softening height maps.
export function soften(a, w, h, r, times = 2) {
  let b = new Float32Array(a.length);
  for (let t = 0; t < times; t++) for (const [n, m, s, q] of [[h, w, 1, w], [w, h, w, 1]]) {
    for (let j = 0; j < n; j++) { let sum = 0; const at = i => a[j * q + clamp(i, 0, m - 1) * s]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < m; i++) { b[j * q + i * s] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } }
    [a, b] = [b, a];
  }
  return a;
}
