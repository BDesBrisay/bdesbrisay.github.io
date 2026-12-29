// Howl, Seven Seconds: a spectrogram, woven. Time runs left to right, pitch from bottom to top.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, clamp, smooth, makeNoise } from '../kit.js';
import { plane, many } from '../media.js';

export async function build({ matter, bin }) {
  const w = 2.9, h = 2.0, nx = 232, ny = 200, r = rng(7), n = makeNoise(7), [c, x] = canvas(nx, ny), img = x.createImageData(nx, ny), wool = ['#1c1430', '#35204f', '#6b2a63', '#b13a5c', '#e2674a', '#f0a64c', '#f6e3b8'].map(q => new THREE.Color(q)), k = new THREE.Color();
  // A howl climbs, holds with a tremble, and slides away. Its overtones do the same, higher up.
  for (let i = 0; i < nx; i++) { const t = i / nx * 7, on = smooth(.55, 1.1, t) * (1 - smooth(5.6, 6.5, t)), f0 = 26 + 24 * smooth(.5, 1.8, t) - 5 * smooth(2.4, 3.6, t) + 6 * smooth(3.7, 4.3, t) - 27 * smooth(4.9, 6.4, t) + Math.sin(t * 17) * .9 * smooth(1.6, 2.6, t); for (let j = 0; j < ny; j++) { const f = ny - j; let v = .10 + .06 * n(i * .05, j * .08) + .10 * Math.exp(-f / 14) + (r() - .5) * .05; for (let q = 1; q < 8; q++) { const d = Math.abs(f - f0 * q) / (1.7 + q * .45); v += on * Math.exp(-d * d) * [0, 1, .86, .62, .70, .42, .26, .16][q]; v += on * Math.exp(-d * .28) * .055; } v = clamp(v) * (wool.length - 1); const a = Math.min(wool.length - 2, Math.floor(v)), step = Math.round((v - a) * 3) / 3; k.copy(wool[a]).lerp(wool[a + 1], step); const p = (j * nx + i) * 4; k.convertLinearToSRGB(); img.data[p] = k.r * 255; img.data[p + 1] = k.g * 255; img.data[p + 2] = k.b * 255; img.data[p + 3] = 255; } }
  x.putImageData(img, 0, 0); const yarn = texture(c); yarn.magFilter = THREE.NearestFilter; yarn.generateMipmaps = false; yarn.minFilter = THREE.NearestFilter;
  const cloth = matter.make({ size: [w, h], px: [3072, 2400], wrap: false, uniforms: { yarn }, args: [nx, ny * 1.0, 0, 0], tools: 'uniform sampler2D yarn;', code: `
      vec2 q = u * P.xy; q.x += .10 * gn(q * vec2(.6, .14), vec2(999.)); vec2 i = floor(q), f = q - i - .5; float over = mod(i.x + i.y, 2.); vec3 dye = texture2D(yarn, (i + .5) / P.xy).rgb;
      // Weft-faced: thick wool goes over and under a warp that hardly shows.
      float t = sqrt(max(0., 1. - 3.7 * f.y * f.y)), dive = .5 + .5 * cos((f.x + over) * 3.14159 * 1.) , ply = sin((q.x * 3.2 + f.y * 4.4) * 6.2831853), hair = gn(u * M * vec2(700., 1600.), vec2(9999.));
      c = dye * (.52 + .46 * t) * (.88 + .12 * dive) * (1. + .10 * ply * t + .12 * hair) * (.93 + .14 * h1(i)); r = .95; h = .0021 * t * (.72 + .28 * dive) + .00025 * ply * t + .00020 * hair;` }, bin);
  const group = new THREE.Group(), g = plane(w, h, 90, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setZ(i, .055 + (.5 - Y / h) * .012 + Math.sin(X * 3.3 + 1) * .010 * (.5 - Y / h) + n(X * 1.6, Y * 1.1) * .012); } g.computeVertexNormals();
  const wear = matter.wear(cloth, { bump: 1.2, sheen: .6, sheenRoughness: .6, sheenColor: '#d9a8b8' }); wear.side = THREE.DoubleSide; group.add(mesh(g, wear));
  const oak = matter.wear('wood', { color: '#b98a55' }); group.add(mesh(new THREE.CylinderGeometry(.027, .027, w + .3, 28).rotateZ(Math.PI / 2), oak, { at: [0, h / 2 + .02, .055] })); for (const s of [-1, 1]) group.add(mesh(new THREE.SphereGeometry(.038, 24, 18), oak, { at: [s * (w / 2 + .15), h / 2 + .02, .055] }));
  const tufts = 176; group.add(many(new THREE.CylinderGeometry(.0052, .0026, .20, 7, 3).translate(0, -.10, 0), matter.wear('weave', { color: '#e9dcc0' }), tufts, (i, set) => { const X = (i + .5) / tufts * w - w / 2; set({ at: [X, -h / 2 + .006, .060 + Math.sin(X * 3.3 + 1) * .010], turn: [r.gauss() * .07 - .05, 0, r.gauss() * .10], size: [1, r.range(.82, 1.15), 1], color: r() < .5 ? '#fff' : '#e8d6b4' }); }));
  return { group, w: w + .4, h: h + .34, front: .08, animated: false };
}
