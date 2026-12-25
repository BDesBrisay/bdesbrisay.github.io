// Two Hundred Sponges: exactly that, dyed and stood in rows.
import * as THREE from 'three';
import { mesh, rbox, rng, makeNoise } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, bin }) {
  const cols = 20, rows = 10, gx = .160, gy = .205, group = new THREE.Group(), r = rng(200), n = makeNoise(200);
  const cell = matter.make({ size: .20, px: 1536, code: `float big = 0., mid = 0.; vec3 a = cells(u * 7. + .15 * vec2(gn(u * 9., vec2(9.)), gn(u * 9. + 4., vec2(9.))), vec2(7.)), b = cells(u * 19. + .2 * gn(u * 22., vec2(22.)), vec2(19.)), d = cells(u * 52., vec2(52.)); big = smoothstep(.36, .20, a.x / (.5 + .7 * a.z)) * step(.35, a.z); mid = smoothstep(.40, .24, b.x / (.55 + .6 * b.z)) * step(.25, b.z); float fine = smoothstep(.42, .25, d.x), f = gn(u * 300., vec2(300.));
      float deep = max(big, max(mid * .7, fine * .28)); c = vec3(1.) * (1. - .70 * big) * (1. - .50 * mid) * (1. - .20 * fine) * (1. + .06 * f); r = .95; h = -.0042 * big - .0020 * mid - .0006 * fine + .00012 * f;` }, bin);
  const g = rbox(.142, .186, .078, .015, 5), pts = g.attributes.position; for (let i = 0; i < pts.count; i++) { const x = pts.getX(i), y = pts.getY(i), z = pts.getZ(i); pts.setXYZ(i, x + n(y * 26, z * 26) * .0022, y + n(x * 26, z * 26 + 5) * .0022, z + n(x * 21, y * 21) * .0030); } g.computeVertexNormals();
  const wet = matter.wear(cell, { bump: 1.1 }), palette = ['#ffe14d', '#ffc23a', '#ff9a4a', '#ff7d7d', '#f58db4', '#c593d6', '#7fb6e6', '#59cbd0', '#8fdcae'], a = new THREE.Color(), b = new THREE.Color(), O = new THREE.Vector3();
  // Four cuts of the same sponge, so no two neighbours share their holes.
  const all = Array.from({ length: cols * rows }, (_, i) => i); for (let q = 0; q < 4; q++) { const own = all.filter(i => (i * 7 + Math.floor(i / cols) * 3) % 4 === q), h = g.clone(), uv = h.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + q * .053, uv.getY(i) + q * .031); group.add(many(h, wet, own.length, (k, set) => { const i = own[k], c = i % cols, w = Math.floor(i / cols), t = Math.min(.999, Math.max(0, (c / cols * .72 + w / rows * .30) + n(c * .3, w * .3) * .10)) * (palette.length - 1), m = Math.floor(t); a.set(palette[m]).lerp(b.set(palette[m + 1]), t - m).offsetHSL(0, 0, r.gauss() * .022); set({ at: [(c + .5 - cols / 2) * gx + r.gauss() * .0016, (rows / 2 - w - .5) * gy + r.gauss() * .0016, .062 + r() * .012], turn: [r.gauss() * .014, r.gauss() * .02, r.gauss() * .014 + (k % 2 ? Math.PI : 0)], color: a.getStyle() }); })); }
  group.add(mesh(rbox(cols * gx + .02, rows * gy + .02, .024, .004), matter.wear('satin', { color: '#f3efe8' }), { at: [0, 0, .013] }));
  return { group, w: cols * gx + .02, h: rows * gy + .02, front: .12, animated: false };
}
