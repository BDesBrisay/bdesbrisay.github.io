// Renewal Season: policy pages that fold themselves into birds as they cross the wall.
import * as THREE from 'three';
import { mesh, rng, makeNoise, mix, smooth, breathe } from '../kit.js';
import { PAGES, page } from '../policy.js';

// Triangles with their own corners, so every crease stays sharp. uv walks over the printed page.
function facets(list) {
  const p = [], u = []; for (const t of list) for (const [x, y, z, a = x + .5, b = y + .5] of t) { p.push(x, y, z); u.push(a, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
}
function bird(lift) {
  const nose = [.62, .10, 0], bend = [.44, .22, 0], chest = [.20, -.05, 0], keel = [.0, -.13, 0], back = [-.02, .07, .0], tail = [-.62, .20, 0], hip = [-.22, -.04, 0], y = Math.sin(lift) * .66, z = Math.cos(lift) * .66, out = [];
  for (const s of [-1, 1]) {
    const side = [.03, .04, s * .055], tip = [-.16, .07 + y, s * z], lead = [.12, .06 + y * .52, s * z * .5], rear = [-.20, .05, s * .03];
    out.push([bend, [.30, -.02, s * .035], [.36, .12, s * .02]], [nose, bend, [.42, .13, s * .012]], [chest, keel, side], [bend, chest, side], [side, keel, hip], [back, side, hip], [back, hip, tail], [side, lead, back], [lead, tip, back], [back, tip, rear], [hip, [-.4, .03, s * .025], tail]);
  }
  return facets(out);
}
function folded(open) {      // a page creased down the middle, on its way to being something else
  const a = open, c = Math.cos(a) * .36, s = Math.sin(a) * .36, v = (x, y, z, u) => [x, y, z, u, y + .5], k = open > .9 ? .18 : 0;
  return facets([[v(0, -.5, 0, .5), v(c, -.5, s, 1), v(c, .5 - k, s, 1)], [v(0, -.5, 0, .5), v(c, .5 - k, s, 1), v(0, .5, 0, .5)], [v(0, -.5, 0, .5), v(-c, .5 - k, s, 0), v(-c, -.5, s, 0)], [v(0, -.5, 0, .5), v(0, .5, 0, .5), v(-c, .5 - k, s, 0)]]);
}
export async function build({ still, small }) {
  const group = new THREE.Group(), r = rng(77), n = makeNoise(5), papers = [], flock = [], steel = new THREE.MeshStandardMaterial({ color: '#40352a', roughness: .5, metalness: .5 });
  for (let i = 0; i < PAGES.length; i++) { const t = page(PAGES[i], 60 + i); t.anisotropy = 16; papers.push(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .88 })); await breathe(); }
  const amber = new THREE.MeshStandardMaterial({ color: '#f0a01e', side: THREE.DoubleSide, roughness: .85 }), shapes = [.16, .42, .72, .98].map(bird);
  const add = (g, m, x, y, z, size, turn) => { const o = mesh(g, m, { at: [x, y, z] }); o.scale.setScalar(size); o.rotation.set(...turn); group.add(o); return o; };
  // Paperwork, pinned square to the wall in rows.
  const flat = new THREE.PlaneGeometry(.72, 1, 6, 8);
  { const p = flat.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, -.25 - p.getY(i)) ** 2 * .9 + Math.abs(p.getX(i)) ** 2 * .05); flat.computeVertexNormals(); }
  for (let c = 0; c < 4; c++) for (let q = 0; q < 6; q++) {
    const t = c / 3, x = -1.92 + c * .275 + (c > 1 ? r.range(-.02, .05) * c : 0), y = -.96 + q * .375 + (c > 1 ? r.gauss() * .02 * c : 0); if (c === 3 && r() < .25) continue;
    add(c < 2 ? flat : folded(c === 2 ? r.range(.1, .35) : r.range(.5, 1.05)), papers[(c + q * 3) % 4], x, y, .02 + (c > 1 ? c * .035 : 0), .335, [c > 2 ? r.range(-.3, .3) : 0, c > 1 ? r.range(-.2, .3) * t : 0, c > 1 ? r.gauss() * .16 * c * .6 : r.gauss() * .008]);
  }
  // Then they go.
  const total = small ? 54 : 78;
  for (let i = 0; i < total; i++) {
    const t = (i + .5) / total, x = -.86 + t * 2.85 + r.gauss() * .07, spread = mix(.95, .34, smooth(0, .9, t)), y = mix(-.12, .62, t * t) + n(t * 3, 4) * .3 + r.gauss() * spread * .62, z = mix(.10, .55, smooth(0, .6, t)) + r.range(-.05, .14), size = mix(.30, .15, t) * r.range(.85, 1.15); if (Math.abs(y) > 1.3) continue;
    const o = add(shapes[i % 4], r() < .09 ? amber : papers[i % 4], x, y, z, size, [r.range(.35, .95), r.range(-.5, .35), r.range(-.05, .55)]); o.userData.home = [y, o.rotation.z, r() * 7]; flock.push(o);
    const pin = mesh(new THREE.CylinderGeometry(.0022, .0022, z, 5).rotateX(Math.PI / 2), steel, { at: [x, y, z / 2] }); group.add(pin);
  }
  return { group, w: 4.2, h: 2.6, front: .5, casts: !still, animated: false };
}
