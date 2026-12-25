// Renewal Season: the whole wall is papered with policy pages. Toward the right they lift, fold and fly off as birds.
import * as THREE from 'three';
import { mesh, rng, makeNoise, mix, smooth, clamp, breathe, dispose } from '../kit.js';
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
  const c = Math.cos(open) * .36, s = Math.sin(open) * .36, v = (x, y, z, u) => [x, y, z, u, y + .5], k = open > .9 ? .18 : 0;
  return facets([[v(0, -.5, 0, .5), v(c, -.5, s, 1), v(c, .5 - k, s, 1)], [v(0, -.5, 0, .5), v(c, .5 - k, s, 1), v(0, .5, 0, .5)], [v(0, -.5, 0, .5), v(-c, .5 - k, s, 0), v(-c, -.5, s, 0)], [v(0, -.5, 0, .5), v(0, .5, 0, .5), v(-c, .5 - k, s, 0)]]);
}
// A sheet pinned along its top edge. curl lifts the foot; turn makes one corner go first.
function sheet(curl, turn) {
  const g = new THREE.PlaneGeometry(.72, 1, 5, 7), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = Math.max(0, .5 - y + x * turn - .25); p.setZ(i, t * t * curl); p.setY(i, y + t * t * t * curl * .5); }
  g.computeVertexNormals(); return g;
}
export async function build({ still, small }) {
  const group = new THREE.Group(), papers = [], steel = new THREE.MeshStandardMaterial({ color: '#40352a', roughness: .5, metalness: .5 });
  for (let i = 0; i < PAGES.length; i++) { const t = page(PAGES[i], 60 + i); t.anisotropy = 16; t.userData.keep = true; papers.push(t); await breathe(); }
  let flock = [];
  return {
    group, mural: true, front: .12, casts: false, animated: false, look: 1.35, aside: -.18,
    async arrange({ W, H, words, narrow }) {
      dispose(group); group.clear(); flock = [];
      const r = rng(77), n = makeNoise(5), skins = ['#ffffff', '#f3ead6', '#e6d9bd', '#fbf6ea'].flatMap(c => papers.map(map => new THREE.MeshStandardMaterial({ map, color: c, side: THREE.DoubleSide, roughness: .88 })));
      const amber = new THREE.MeshStandardMaterial({ color: '#f0a01e', side: THREE.DoubleSide, roughness: .85 }), shapes = [.10, .34, .62, .95].map(bird), sheets = [0, .12, .35, .8, 1.5].map(c => [sheet(c, .3), sheet(c, -.4)]);
      const add = (g, m, x, y, z, size, turn) => { const o = mesh(g, m, { at: [x, y, z] }); o.scale.setScalar(size); o.rotation.set(...turn); group.add(o); return o; };
      // Where the paper gives out: a ragged line leaning up and to the right. Upright, it runs up the wall instead.
      const size = narrow ? .5 : .50, sx = size * .60, sy = size * .80, edge = narrow ? (x, y) => (y / H - .50) * 2.4 + n(x * .7, y * .6) * .3 : (x, y) => (x / W + .5 - .50 - (y / H - .5) * .10) * 3.1 + n(x * .55 + 4, y * .8) * .42;
      const inWords = (x, y, m) => Math.abs(x - words.x) < words.w / 2 + m && Math.abs(y - words.y) < words.h / 2 + m;
      let at = 0; const loose = [];
      for (let y = H - sy * .42; y > size * .34; y -= sy) for (let x = -W / 2 + sx * .5, c = 0; x < W / 2 - .12; x += sx, c++) {
        const t = edge(x, y), px = x + r.gauss() * .012, py = Math.min(H - size * .52, y + r.gauss() * .012), z = .006 + r() * .012; at++;
        if (t > .62 || inWords(px, py, narrow ? .3 : size * .42)) { loose.push([px, py, t]); continue; }
        if (t > .1 && r() < (t - .1) * 1.35) { loose.push([px, py, t]); continue; }
        const lift = clamp(Math.floor(smooth(-1.1, .55, t) * 5 * r.range(.6, 1.15)), 0, 4), skin = skins[(at * 7 + c * 3 + r.int(0, 3)) % skins.length];
        if (t > .28 && r() < .55) add(folded(r.range(.25, 1.15)), skin, px, py, z + .05, size * .96, [r.range(-.25, .25), r.range(-.3, .3), r.gauss() * .2]);
        else add(sheets[lift][r.int(0, 1)], r() < .018 ? amber : skin, px, py, z, size, [0, 0, r.gauss() * (.010 + .10 * smooth(-.4, .6, t))]);
      }
      // The ones that got away. They keep to the air above the words.
      const total = small || narrow ? 46 : 104, placed = [];
      for (let i = 0, tries = 0; i < total && tries < 4000; tries++) {
        const t = r() ** 1.15, x = narrow ? r.range(-W * .46, W * .46) : mix(-.03, .485, t) * W + r.gauss() * .05, y = narrow ? mix(H * .52, H * .97, r()) : H * mix(.50, .80, smooth(0, .8, t)) + r.gauss() * H * mix(.30, .13, t);
        const z = mix(.16, 1.5, smooth(.1, 1, t)) * r.range(.7, 1.2), s = mix(.40, .21, smooth(0, .8, t)) * r.range(.78, 1.12);
        if (y > H - s * .7 || y < .3 || Math.abs(x) > W / 2 - s * .7 || inWords(x, y, s * .52) || placed.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + s) * .42)) continue;
        placed.push([x, y, s]); i++;
        const o = add(shapes[i % 4], r() < .10 ? amber : skins[r.int(0, skins.length - 1)], x, y, z, s, [r.range(.25, .95), r.range(-.6, .30), r.range(-.05, .60)]); flock.push([o, y, o.rotation.z, r() * 7]);
        // Each one hangs on a thread from the ceiling.
        group.add(mesh(new THREE.CylinderGeometry(.0014, .0014, H - y, 4), steel, { at: [x, (H + y) / 2, z], cast: false }));
      }
      await breathe();
    },
    update(t) { if (still) return; for (const [o, y, z, phase] of flock) { o.position.y = y + Math.sin(t * .7 + phase) * .012; o.rotation.z = z + Math.sin(t * .5 + phase * 2) * .05; } this.casts = this.animated = flock.length > 0; }
  };
}
