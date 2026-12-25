// Bearings: four hundred compass needles, all pointing at the visitor's mouse.
import * as THREE from 'three';
import { mesh, rbox } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, still }) {
  const cols = 25, rows = 16, gap = .130, W = cols * gap + .12, H = rows * gap + .12, group = new THREE.Group(), n = cols * rows, z = .078, L = .056, half = s => { const g = new THREE.BufferGeometry(), a = [0, .0115, 0], b = [0, -.0115, 0], t = [s * L, 0, -.001], k = [0, 0, .0055]; g.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [...k, ...t, ...a, ...b, ...t, ...k] : [...a, ...t, ...k, ...k, ...t, ...b], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(.5), 2)); g.computeVertexNormals(); return g; };
  group.add(mesh(rbox(W, H, .05, .010), matter.wear('satin', { color: '#101b3d', rough: 1 }), { at: [0, 0, .030] }));
  const lacquer = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .7, clearcoatRoughness: .15, side: THREE.DoubleSide }), at = i => [(i % cols + .5 - cols / 2) * gap, (rows / 2 - Math.floor(i / cols) - .5) * gap], brass = matter.wear('brushed', { color: '#d0a24e', metalness: .9 });
  const red = many(half(1), lacquer('#ff4a26'), n, (i, set) => set({ at: [...at(i), z] })), pale = many(half(-1), lacquer('#e9edf5'), n, (i, set) => set({ at: [...at(i), z] })); red.frustumCulled = pale.frustumCulled = false; group.add(red, pale);
  group.add(many(new THREE.CylinderGeometry(.0026, .0026, .034, 8).rotateX(Math.PI / 2), brass, n, (i, set) => set({ at: [...at(i), z - .010] }))); group.add(many(new THREE.SphereGeometry(.0052, 14, 10), brass, n, (i, set) => set({ at: [...at(i), z + .0065] })));
  const angle = new Float32Array(n), speed = new Float32Array(n), M = new THREE.Matrix4(), goal = { x: .7, y: .3 }; let awake = 0;
  const write = () => { for (let i = 0; i < n; i++) { const [x, y] = at(i); M.makeRotationZ(angle[i]).setPosition(x, y, z); red.setMatrixAt(i, M); pale.setMatrixAt(i, M); } red.instanceMatrix.needsUpdate = pale.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) { const [x, y] = at(i); angle[i] = Math.atan2(goal.y - y, goal.x - x); } write();
  return { group, w: W, h: H, front: .09, animated: false, casts: false, follows(p) { if (Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) > .004) awake = 2.2; goal.x = p.x; goal.y = p.y; }, update(t, dt) {
    if (still || awake <= 0) { this.animated = this.casts = false; return; } awake -= dt; this.animated = this.casts = true; const h = Math.min(dt, .03);
    // Near needles swing hardest and settle last, as real ones would.
    for (let i = 0; i < n; i++) { const [x, y] = at(i), dx = goal.x - x, dy = goal.y - y, d = Math.hypot(dx, dy); let e = Math.atan2(dy, dx) - angle[i]; e -= Math.round(e / 6.2831853) * 6.2831853; speed[i] += (e * (150 / (.55 + d)) - speed[i] * 6.5) * h; angle[i] += speed[i] * h; } write();
  } };
}
