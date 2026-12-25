// Site Meeting: sixty hard hats, still warm. Fifty-nine built it and one is here to check.
import * as THREE from 'three';
import { mesh, rbox, merge, rng } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter }) {
  const group = new THREE.Group(), r = rng(60), cols = 12, rows = 5, gx = .285, gy = .355, n = cols * rows, white = 31;
  // The shell: a dome longer than it is wide, three raised ribs, and a brim that dips at the front.
  const g = new THREE.SphereGeometry(1, 56, 30, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const rib = Math.max(Math.exp(-((v.x / .10) ** 4)), .72 * Math.exp(-(((Math.abs(v.x) - .36) / .055) ** 4))) * Math.min(1, v.y * 2.1); p.setXYZ(i, v.x * .108 * (1 + .02 * rib), v.y * .108 + rib * .0065, v.z * .134 * (1 + .015 * rib)); } g.computeVertexNormals();
  const ring = [], ru = [], ri = []; const S = 72; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, f = Math.max(0, Math.sin(a)) ** 3, out = .012 + .046 * f; for (const [k, y] of [[0, .002], [1, -.003 - .010 * f], [1.0, -.0085 - .010 * f], [0, -.006]]) { ring.push(Math.cos(a) * (.106 + out * k), y, Math.sin(a) * (.132 + out * k)); ru.push(a, k); } if (i < S) for (let k = 0; k < 3; k++) { const q = i * 4 + k; ri.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } } const brim = new THREE.BufferGeometry(); brim.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3)); brim.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2)); brim.setIndex(ri); brim.computeVertexNormals();
  const shell = merge([g, brim]), plastic = new THREE.MeshPhysicalMaterial({ roughness: .34, clearcoat: .45, clearcoatRoughness: .22, side: THREE.DoubleSide }), at = i => [(i % cols + .5 - cols / 2) * gx, (rows / 2 - Math.floor(i / cols) - .5) * gy], tones = ['#f2a614', '#f2a614', '#ee9b12', '#e8791c', '#f0b52a', '#dd6a1a'], turn = Array.from({ length: n }, () => [r.gauss() * .07, r.gauss() * .12]);
  group.add(many(shell, plastic, n, (i, set) => { const [x, y] = at(i), wear = 1 - r() * .16; set({ at: [x + r.gauss() * .004, y, .118], turn: [Math.PI / 2 - .62 + turn[i][0], 0, turn[i][1]], size: 1.0, color: i === white ? '#f6f5f0' : new THREE.Color(r.pick(tones)).multiplyScalar(wear) }); }));
  // Two boards of coat pegs per row, the way a site cabin does it.
  const pine = matter.wear('wood', { color: '#c49a63' }), rails = []; for (let j = 0; j < rows; j++) rails.push(rbox(cols * gx + .08, .075, .024, .004).translate(0, (rows / 2 - j - .5) * gy + .055, .013)); group.add(mesh(merge(rails), pine)); group.add(many(new THREE.CylinderGeometry(.009, .011, .10, 12).rotateX(Math.PI / 2 - .2), matter.wear('wood', { color: '#8a6138' }), n, (i, set) => { const [x, y] = at(i); set({ at: [x, y + .055, .065] }); }));
  return { group, w: cols * gx + .1, h: rows * gy + .04, front: .28, animated: false };
}
