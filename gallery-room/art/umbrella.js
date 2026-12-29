// Act of God: an umbrella pasted together from policy pages, and the rain it was not written for.
import * as THREE from 'three';
import { mesh, tube, rng } from '../kit.js';
import { many } from '../media.js';
import { PAGES, page } from '../policy.js';

export async function build({ matter }) {
  const group = new THREE.Group(), r = rng(19), R = 1.02, ribs = 8, brass = matter.wear('brushed', { color: '#cfa04a', metalness: .92 }), steel = matter.wear('brushed', { color: '#8f9296', metalness: .9 }), whole = new THREE.Group(); whole.position.set(0, .30, .72); whole.rotation.set(.30, .12, -.13); group.add(whole);
  // The canopy: cloth pulled tight between eight ribs, sagging a little between them.
  const point = (a, t) => { const seg = a / (Math.PI * 2) * ribs, f = Math.abs(seg - Math.round(seg)) * 2, pull = 1 - f * f * .115 * t ** 1.5, bend = 1.32 * t, x = Math.sin(bend) / Math.sin(1.32) * R * pull; return new THREE.Vector3(Math.cos(a) * x, (Math.cos(bend) - 1) * .62 + f * f * .035 * t, Math.sin(a) * x); };
  for (let s = 0; s < ribs; s++) { const p = [], u = [], idx = [], A = 14, T = 22, tex = page(PAGES[s % 4], 90 + s); tex.anisotropy = 16; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; for (let j = 0; j <= T; j++) for (let i = 0; i <= A; i++) { const v = point((s + i / A) / ribs * Math.PI * 2, j / T); p.push(v.x, v.y, v.z); u.push((i / A - .5) * j / T * 1.35 + .5, 1.08 - j / T * 1.15); if (i < A && j < T) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals(); whole.add(mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .82, side: THREE.DoubleSide, color: s % 4 === 2 ? '#ffd58a' : '#ffffff' }))); }
  for (let s = 0; s < ribs; s++) { const a = s / ribs * Math.PI * 2; whole.add(mesh(tube(Array.from({ length: 12 }, (_, i) => point(a, i / 11).add(new THREE.Vector3(0, -.010, 0))), .0055, 40, 6), steel)); const mid = point(a, .52); whole.add(mesh(tube([new THREE.Vector3(0, -.62, 0), mid], .0045, 4, 6), steel)); whole.add(mesh(new THREE.SphereGeometry(.013, 12, 10), brass, { at: point(a, 1).toArray() })); }
  whole.add(mesh(new THREE.CylinderGeometry(.011, .011, 1.75, 16), steel, { at: [0, -.80, 0] }), mesh(new THREE.CylinderGeometry(.004, .012, .13, 16), brass, { at: [0, .07, 0] }), mesh(new THREE.CylinderGeometry(.026, .026, .05, 20), brass, { at: [0, -.62, 0] }));
  whole.add(mesh(tube([new THREE.Vector3(0, -1.50, 0), new THREE.Vector3(0, -1.72, 0), new THREE.Vector3(.035, -1.83, 0), new THREE.Vector3(.12, -1.86, 0), new THREE.Vector3(.19, -1.80, 0), new THREE.Vector3(.205, -1.71, 0)], .021, 60, 14), matter.wear('wood', { color: '#8a5630', rough: .7 })));
  // Brass rain on fine wires. It stops where the paper starts.
  const drops = []; for (let i = 0; i < 150; i++) { const x = r.range(-1.95, 1.95), z = r.range(.12, 1.25), d = Math.hypot(x, (z - .72)), under = d < R * 1.04; const y = under ? .48 + (1 - (d / R) ** 2) * .16 + r() * .55 : r.range(-1.30, 1.05); drops.push([x, y, z, r.range(.7, 1.3)]); }
  const drop = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, i) => { const t = i / 15; return new THREE.Vector2(Math.sin(t * Math.PI) * .0135 * (1 - t * .55) + .0003, t * .075 - .02); }), 18), gold = new THREE.MeshStandardMaterial({ color: '#f0bd58', metalness: 1, roughness: .14, envMapIntensity: 1.6 }); gold.userData.tone = new THREE.Color('#8f7436');
  group.add(many(drop, gold, drops.length, (i, set) => set({ at: drops[i].slice(0, 3), size: drops[i][3] }))); group.add(many(new THREE.CylinderGeometry(.0009, .0009, 1, 4).translate(0, .5, 0), steel, drops.length, (i, set) => set({ at: [drops[i][0], drops[i][1] + .05, drops[i][2]], size: [1, 2.6 - drops[i][1], 1] })));
  return { group, w: 3.9, h: 2.7, front: 1.1, animated: false };
}
