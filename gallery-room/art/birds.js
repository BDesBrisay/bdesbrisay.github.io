// Renewal Season: policy pages in a strict grid. Column by column they lift, fold in half, and leave as birds,
// up over the words and out across the ceiling toward whoever is looking.
import * as THREE from 'three';
import { mesh, rng, mix, smooth, clamp, breathe, dispose } from '../kit.js';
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
export async function build({ small }) {
  const group = new THREE.Group(), papers = [];
  for (let i = 0; i < PAGES.length; i++) { const t = page(PAGES[i], 60 + i); t.anisotropy = 16; t.userData.keep = true; papers.push(t); await breathe(); }
  return {
    group, mural: true, front: .12, animated: false, look: 1.35, aside: -.2, focus: .06,
    async arrange({ W, H, words, narrow }) {
      dispose(group); group.clear();
      const r = rng(77), skins = ['#ffffff', '#fbf6ea', '#f4ecdb'].flatMap(c => papers.map(map => new THREE.MeshStandardMaterial({ map, color: c, side: THREE.DoubleSide, roughness: .9 })));
      const amber = new THREE.MeshStandardMaterial({ color: '#f0a01e', side: THREE.DoubleSide, roughness: .85 }), thread = new THREE.MeshStandardMaterial({ color: '#b89a6a', roughness: .8 });
      const add = (g, m, at, size, turn = [0, 0, 0]) => { const o = mesh(g, m, { at }); o.scale.setScalar(size); o.rotation.set(...turn); group.add(o); return o; };
      const cranes = [.10, .34, .62, .95].map(bird), curls = [0, .10, .30, .70, 1.25, 1.9].map(c => sheet(c, .22));
      // The grid: the same margin on every side, the same gap between every page.
      const edge = narrow ? .22 : .30, gap = narrow ? .022 : .028, rows = narrow ? 9 : 9, tall = narrow ? W - edge * 2 : 0;
      const size = narrow ? ((tall + gap) / 8 - gap) / .72 : (H - edge * 2 + gap) / rows - gap, dx = size * .72 + gap, dy = size + gap, cols = narrow ? 8 : Math.round((W * .535 - edge) / dx);
      const count = narrow ? Math.floor((H - words.y - words.h / 2 - .35) / dy) : rows, gold = narrow ? ['1,2', '5,4'] : ['2,1', '5,6', '8,3'];
      for (let j = 0; j < count; j++) for (let i = 0; i < cols; i++) {
        // How far along each page is, from lying flat (0) to gone (1).
        const t = narrow ? 1.05 - (j + .5) / count * 1.25 + (i / cols - .5) * .5 : (i + .5) / cols * 1.16 - (j / (rows - 1)) * .20, x = -W / 2 + edge + size * .36 + i * dx, y = H - edge - size / 2 - j * dy, skin = gold.includes(`${i},${j}`) ? amber : skins[(i * 5 + j * 7) % skins.length];
        if (t > .985) continue;
        if (t > .86) add(folded(mix(.35, 1.05, (t - .86) / .125)), skin, [x, y, .06 + (t - .86) * 1.1], size, [0, -.18, -.10 * (t - .86) * 8]);
        else add(curls[clamp(Math.round(smooth(.34, .88, t) * 5), 0, 5)], skin, [x, y, .006], size);
        if (i % 4 === 0) await breathe();
      }
      // The flock follows one rising curve: out of the grid's upper corner, over the words, toward the viewer.
      const start = narrow ? new THREE.Vector3(-W * .1, H * .80, .3) : new THREE.Vector3(-W * .02, H * .60, .25), path = new THREE.CatmullRomCurve3(narrow
        ? [start, new THREE.Vector3(.2, H * .88, .9), new THREE.Vector3(W * .3, H * .93, 1.6), new THREE.Vector3(W * .46, H * .97, 2.6)]
        : [start, new THREE.Vector3(W * .075, H * .80, .55), new THREE.Vector3(W * .20, H * .90, 1.1), new THREE.Vector3(W * .36, H * .915, 1.9), new THREE.Vector3(W * .50, H * .90, 3.0)]);
      const total = small || narrow ? 26 : 46, placed = [], at = new THREE.Vector3(), way = new THREE.Vector3();
      const blocked = (x, y, z, s) => { const k = 9 / (9 - z), sx = x * k, sy = 1.5 + (y - 1.5) * k; return Math.abs(sx - words.x) < words.w / 2 + s && Math.abs(sy - words.y) < words.h / 2 + s * .62; };
      for (let i = 0, tries = 0; i < total && tries < 5000; tries++) {
        const t = r() ** .92, loose = mix(.62, .20, smooth(0, .45, t)); path.getPoint(t, at); path.getTangent(t, way);
        const x = at.x + r.gauss() * loose * .42, y = at.y + r.gauss() * loose * (t < .3 ? .95 : .55), z = Math.max(.2, at.z + r.gauss() * .22), s = mix(.42, .30, t) * r.range(.88, 1.1);
        if (y > H - s * .55 || Math.abs(x) > W / 2 - s * .6 || blocked(x, y, z, s * .55) || placed.some(p => Math.hypot(p[0] - x, p[1] - y, (p[2] - z) * .6) < (p[3] + s) * .46)) continue;
        placed.push([x, y, z, s]); i++;
        add(cranes[i % 4], i % 9 === 4 ? amber : skins[i % skins.length], [x, y, z], s, [r.range(.15, .55), -Math.atan2(way.z, way.x) * .8 + r.range(-.2, .2), Math.atan2(way.y, Math.hypot(way.x, way.z)) * .7 + r.range(-.12, .12)]);
        group.add(mesh(new THREE.CylinderGeometry(.0007, .0007, H - y, 4), thread, { at: [x, (H + y) / 2, z], cast: false }));
      }
    }
  };
}
