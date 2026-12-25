// Full Cycle: three brushes out of a car wash, still turning.
import * as THREE from 'three';
import { mesh, rbox, rng } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), r = rng(30), H = 1.92, count = small ? 3000 : 6400, steel = matter.wear('brushed', { color: '#b9bdc1', metalness: .9 }), paint = matter.wear('satin', { color: '#f2efe8', rough: .8 }), spins = [];
  // One bristle: a flat ribbon that droops, split at its end.
  const strand = new THREE.PlaneGeometry(.40, .015, 7, 1).translate(.20, 0, 0), p = strand.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .40; p.setXYZ(i, u * .40 * (1 - .10 * u * u), p.getY(i) * (1 - .45 * u) - .105 * u * u, u * u * .050); } strand.computeVertexNormals();
  const sets = [['#1769d6', '#1769d6', '#f6f7f9'], ['#e23a3a', '#ffcf33', '#e23a3a'], ['#13a7a0', '#f6f7f9', '#13a7a0']];
  sets.forEach((dye, k) => {
    const turn = new THREE.Group(), x = (k - 1) * .94; turn.position.set(x, 0, .50); const nylon = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: .38, sheen: .4, sheenRoughness: .4 }); nylon.userData.tone = new THREE.Color(dye[0]);
    const hair = many(strand, nylon, count, (i, set) => { const y = (i / count - .5) * H + r.gauss() * .008, a = i * 2.39996 + r.gauss() * .10, band = Math.floor(((y / H + .5) * 4.2 + a / 6.2831853) % 3 + 3) % 3, c = new THREE.Color(dye[band]).multiplyScalar(r.range(.80, 1.08)); set({ at: [Math.cos(a) * .045, y + .05, -Math.sin(a) * .045], turn: [r.gauss() * .5, a, r.gauss() * .10], size: [r.range(.86, 1.06), 1, r.pick([-1, 1])], color: c }); }); hair.userData.ghost = true; hair.frustumCulled = false; turn.add(hair); group.add(turn); spins.push([turn, [1, -1.25, .85][k]]);
    group.add(mesh(new THREE.CylinderGeometry(.040, .040, H + .22, 32), steel, { at: [x, 0, .50] })); for (const s of [-1, 1]) { group.add(mesh(new THREE.CylinderGeometry(.085, .085, .055, 40), steel, { at: [x, s * (H / 2 + .13), .50] })); group.add(mesh(rbox(.11, .06, .50, .010), paint, { at: [x, s * (H / 2 + .13), .25] })); }
    // A stand-in the traced light can see: the brush as a solid.
    group.add(mesh(new THREE.CylinderGeometry(.11, .11, H, 24, 8), matter.wear('satin', { color: dye[0] }), { at: [x, 0, .50] })); group.add(mesh(new THREE.CylinderGeometry(.062, .062, .16, 32), matter.wear('satin', { color: '#2a2c2f' }), { at: [x, H / 2 + .23, .50] }));
  });
  for (const s of [-1, 1]) group.add(mesh(rbox(2.9, .12, .05, .010), paint, { at: [0, s * (H / 2 + .13), .026] }));
  let speed = 1; return { group, w: 2.9, h: H + .5, front: .95, animated: !still, casts: false, mode(m) { speed = m === 'room' ? 1 : .35; }, update(t, dt) { for (const [g, v] of spins) g.rotation.y += Math.min(dt, .05) * v * .9 * speed; } };
}
