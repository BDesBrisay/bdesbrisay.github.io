// End to End: two cans and one red string, which says what it is for on the way across.
import * as THREE from 'three';
import { mesh, tube } from '../kit.js';
import { many } from '../media.js';

// "howl" in one line. Each row is the two handles and the end of a curve, on a letter ten units tall.
const WORD = [[6, 3, 13.5, 16, 12.5, 24], [12, 28.5, 7, 28, 7, 22], [7, 14, 7, 7, 7, 0], [7, 6, 10, 11.5, 14, 11.5], [18.5, 11.5, 18, 6, 18, 3.5], [18, 0, 21, -.8, 25, -.4], [27, -.2, 28, -.4, 30.5, -.4], [38.5, -.4, 38.5, 11, 32, 11], [25.5, 11, 25.5, .2, 31.5, 0], [37, 0, 42, 5, 43, 11], [42.5, 5, 43, 0, 47, 0], [51, 0, 52.3, 6, 52.3, 11], [52, 5, 52.5, 0, 56.5, 0], [61, 0, 62.5, 6, 61.8, 11], [62, 8.2, 64.5, 7.8, 66.5, 9], [72, 12, 77.5, 19, 76.5, 24.5], [76, 28.8, 71, 28.4, 71, 22], [71, 14, 70.6, 8, 71.2, 4], [71.8, 0, 75, -1, 80, 0]];
export async function build({ matter, still }) {
  const group = new THREE.Group(), z = .16, tin = matter.wear('brushed', { color: '#c9cbce', metalness: .6, rough: 1 }), thread = matter.wear('weave', { color: '#d3271d' });
  const S = .0360, base = -.46, V = (x, y) => new THREE.Vector3((x - 40) * S, base + y * S, z), curve = new THREE.CurvePath(), turns = [V(0, 0)];
  const cans = [-1, 1].map(s => { const g = new THREE.Group(), p = [[0, .004], [.150, .004], [.156, 0], [.162, .006], [.162, .018], [.156, .024]]; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([.156 + (t > .22 && t < .78 ? Math.sin(t * 74) * .0028 : 0), .024 + t * .35]); } p.push([.162, .380], [.164, .386], [.160, .392], [.154, .386], [.152, .03], [0, .03]);
    const shell = tin.clone(); shell.userData = { ...tin.userData, light: undefined }; delete shell.userData.light; shell.side = THREE.DoubleSide; g.add(mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 72), shell)); g.scale.setScalar(1.3); g.rotation.z = s * Math.PI / 2 * -1; g.position.set(s * 1.76, base - .10, z + .02); g.rotation.x = 0; group.add(g); return g; });
  curve.add(new THREE.LineCurve3(new THREE.Vector3(-1.76, base, z), V(0, 0))); for (const [a, b, c, d, e, f] of WORD) { curve.add(new THREE.CubicBezierCurve3(turns.at(-1), V(a, b), V(c, d), V(e, f))); turns.push(V(e, f)); } curve.add(new THREE.LineCurve3(turns.at(-1), new THREE.Vector3(1.76, base, z))); const string = mesh(tube(curve, .0190, 1500, 8), thread); group.add(string);
  // Steel nails hold every turn.
  const nails = curve.curves.slice(1, -1).flatMap(c => [c.getPoint(0), c.getPoint(.5)]), steel = matter.wear('brushed', { color: '#8d9096', metalness: .9 });
  group.add(many(new THREE.CylinderGeometry(.0042, .0042, z + .02, 8).rotateX(Math.PI / 2), steel, nails.length, (i, set) => set({ at: [nails[i].x, nails[i].y, (z + .02) / 2] }))); group.add(many(new THREE.CylinderGeometry(.0085, .0085, .004, 12).rotateX(Math.PI / 2), steel, nails.length, (i, set) => set({ at: [nails[i].x, nails[i].y, z + .02] })));
  const g = string.geometry, home = g.attributes.position.array.slice(), count = home.length / 3; let struck = -9, now = 0;
  return {
    group, w: 4.56, h: 1.5, front: .3, animated: false, click() { struck = now; return true; },
    update(t) { now = t; const e = t - struck; if (still || e > 3.4) { if (this.animated) { g.attributes.position.array.set(home); g.attributes.position.needsUpdate = true; this.animated = false; this.casts = false; } return; } this.animated = this.casts = true; const p = g.attributes.position.array, k = Math.exp(-e * 1.5) * .016; for (let i = 0; i < count; i++) { const s = Math.floor(i / 9) / 1500, w = Math.sin(s * 150 - e * 34) * k * Math.sin(s * Math.PI); p[i * 3 + 1] = home[i * 3 + 1] + w; p[i * 3 + 2] = home[i * 3 + 2] + w * .6; } g.attributes.position.needsUpdate = true; }
  };
}
