// Throughput: a marble run. Steel, brass and black balls are dropped in together and arrive sorted.
import * as THREE from 'three';
import { mesh, rbox, merge, tube, rng } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, still }) {
  const group = new THREE.Group(), r = rng(5), W = 3.3, H = 2.15, z = .115, B = .040, oak = matter.wear('wood', { color: '#d9b684' }), dark = matter.wear('wood', { color: '#7a5030' }), brass = matter.wear('brushed', { color: '#c79a48', metalness: .92 });
  group.add(mesh(rbox(W, H, .05, .012), oak, { at: [0, 0, .035] }));
  // Ramps run back and forth down the board; the last three send each colour its own way.
  const ramps = [[-1.30, .82, .98, .66], [1.36, .50, -.92, .33], [-1.36, .16, .72, -.02]], wires = [], pegs = [], V = (x, y, d = 0) => new THREE.Vector3(x, y, z + d);
  const rail = pts => { for (const d of [-.026, .026]) wires.push(tube(pts.map(([x, y]) => V(x, y - B * .92, d)), .0055, 40, 8)); pts.forEach(([x, y]) => pegs.push([x, y - B * .92])); };
  ramps.forEach(([a, b, c, d]) => rail([[a, b], [a + (c - a) * .33, b + (d - b) * .33], [a + (c - a) * .66, b + (d - b) * .66], [c, d]]));
  const trays = [-1.05, 0, 1.05], kinds = [matter.wear('brushed', { color: '#e3e5e8', metalness: 1, rough: .5 }), matter.wear('brushed', { color: '#dfa640', metalness: 1, rough: .5 }), new THREE.MeshPhysicalMaterial({ color: '#141416', roughness: .12, clearcoat: 1 })];
  trays.forEach((x, k) => { rail([[x + (k === 0 ? .62 : k === 1 ? .38 : -.38), -.36 - .03 * k], [x + .02, -.52]]); group.add(mesh(rbox(.72, .035, .15, .006), dark, { at: [x, -.955, .13] })); for (const s of [-1, 1]) group.add(mesh(rbox(.03, .30, .15, .006), dark, { at: [x + s * .36, -.82, .13] })); group.add(mesh(rbox(.10, .10, .012, .004), kinds[k], { at: [x, -1.0, .212] })); });
  group.add(mesh(merge(wires), brass)); group.add(many(new THREE.CylinderGeometry(.006, .006, z - .03, 8).rotateX(Math.PI / 2), brass, pegs.length, (i, set) => set({ at: [pegs[i][0], pegs[i][1], (z + .04) / 2] })));
  // A funnel to feed them in.
  const cone = new THREE.LatheGeometry([[.030, 0], [.034, .10], [.20, .24], [.206, .24], [.040, .095], [.036, 0]].map(q => new THREE.Vector2(...q)), 56), metal = brass.clone(); metal.userData = { matter: true, tone: brass.userData.tone }; metal.metalness = .55; metal.color.set('#d9ad5c'); metal.side = THREE.DoubleSide; group.add(mesh(cone, metal, { at: [-1.30, .92, z + .10] }));
  // Where a ball is at time t: rolling is slow then fast, falling is faster.
  const path = kind => { const x = trays[kind], legs = []; let at = [-1.30, 1.10]; const fall = (px, py) => { legs.push([at, [px, py], .16 + Math.sqrt(Math.max(0, at[1] - py)) * .30, 1]); at = [px, py]; }, roll = (px, py) => { legs.push([at, [px, py], Math.abs(px - at[0]) * .62 + .12, 0]); at = [px, py]; }; for (const [a, b, c, d] of ramps) { fall(a + Math.sign(c - a) * .06, b); roll(c, d); } const s = x + (kind === 0 ? .62 : kind === 1 ? .38 : -.38); fall(s, -.36 - .03 * kind); roll(x + .02, -.52); fall(x, -.80); return { legs, time: legs.reduce((q, l) => q + l[2], 0) }; };
  const paths = [0, 1, 2].map(path), count = 15, loop = 8.4, balls = kinds.map(m => { const q = many(new THREE.SphereGeometry(B, 28, 20), m, count / 3, (i, set) => set({ at: [0, 0, z] })); q.frustumCulled = false; group.add(q); return q; }), M = new THREE.Matrix4();
  trays.forEach((x, k) => { const pile = []; for (let row = 0; row < 3; row++) for (let i = 0; i < 7 - row; i++) pile.push([x - .27 + i * .0835 + row * .042, -.895 + row * .070, z + (i % 2 ? .012 : -.006)]); group.add(many(new THREE.SphereGeometry(B, 28, 20), kinds[k], pile.length, (i, set) => set({ at: pile[i] }))); });
  const place = t => { for (let i = 0; i < count; i++) { const k = i % 3, n = Math.floor(i / 3), P = paths[k]; let s = (t + i / count * loop) % loop, q = P.legs.at(-1)[1], gone = s > P.time; if (!gone) for (const [a, b, d, drop] of P.legs) { if (s > d) { s -= d; continue; } const u = s / d, e = drop ? u * u : u * (.45 + .55 * u); q = [a[0] + (b[0] - a[0]) * (drop ? u : e), a[1] + (b[1] - a[1]) * e]; break; } M.makeTranslation(q[0], gone ? -.86 : q[1], z); balls[k].setMatrixAt(n, M); } balls.forEach(b => { b.instanceMatrix.needsUpdate = true; }); }; place(1.3);
  return { group, w: W, h: H + .25, front: .2, animated: !still, casts: !still, update: place };
}
