// End to End: two tin cans, far too big, and one rope between them. On the way across it stands up and howls.
import * as THREE from 'three';
import { mesh, dispose, merge, rng } from '../kit.js';

// "howl" in one line. Each row is the two handles and the end of a curve, on a letter ten units tall.
const WORD = [[6, 3, 13.5, 16, 12.5, 24], [12, 28.5, 7, 28, 7, 22], [6.6, 14, 6.2, 7, 6.2, 0], [6.2, -1.5, 8, -1.5, 8, 0], [8, 6, 10.5, 11.5, 14, 11.5], [18.5, 11.5, 18, 6, 18, 3.5], [18, 0, 21, -.8, 25, -.4], [27, -.2, 28, -.4, 30.5, -.4], [38.5, -.4, 38.5, 11, 32, 11], [25.5, 11, 25.5, .2, 31.5, 0], [37, 0, 41.8, 5, 42.1, 10.4], [42.2, 12, 43.9, 12, 43.9, 10.4], [43.6, 5, 43.6, 0, 47, 0], [50.6, 0, 51.4, 5, 51.4, 10.4], [51.4, 12, 53.2, 12, 53.2, 10.4], [52.9, 5, 53, 0, 56.5, 0], [60.2, 0, 61, 5, 61, 9.8], [61, 11.6, 62.6, 11.6, 62.9, 10], [63.3, 8, 65, 8, 66.5, 9], [72, 12, 77.5, 19, 76.5, 24.5], [76, 28.8, 71, 28.4, 71, 22], [71, 14, 70.6, 8, 71.2, 4], [71.8, 0, 75, -1, 80, 0]];
const SIDES = 9;

// Three strands laid round each other, the way rope is made. Each corner remembers how far along it sits.
function rope(curve, radius, segments) {
  const length = curve.getLength(), frames = curve.computeFrenetFrames(segments), at = []; for (let i = 0; i <= segments; i++) at.push(curve.getPointAt(i / segments));
  const pos = [], nrm = [], uv = [], idx = [], along = [], turns = length / (radius * 7.4), v = new THREE.Vector3(), o = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  for (let s = 0; s < 3; s++) for (let i = 0; i <= segments; i++) {
    const a = i / segments * turns * 6.2832 + s * 2.0944, N = frames.normals[i], B = frames.binormals[i]; side.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); up.copy(N).multiplyScalar(-Math.sin(a)).addScaledVector(B, Math.cos(a)); o.copy(at[i]).addScaledVector(side, radius * .52);
    for (let j = 0; j <= SIDES; j++) { const b = j / SIDES * 6.2832; v.copy(side).multiplyScalar(Math.cos(b)).addScaledVector(up, Math.sin(b)); nrm.push(v.x, v.y, v.z); pos.push(o.x + v.x * radius * .54, o.y + v.y * radius * .54, o.z + v.z * radius * .54); uv.push(i / segments * length + j * .004, j / SIDES * radius * 3.4); along.push(i / segments); }
    if (i) for (let j = 0; j < SIDES; j++) { const q = (s * (segments + 1) + i) * (SIDES + 1) + j, p = q - SIDES - 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return [g, along];
}
// A tin can: rolled rims, pressed ribs, a stepped base. R is its radius, L its length; the base is at y = 0.
function can(R, L) {
  const p = [[0, .030], [.42, .030], [.46, .012], [.52, .012], [.56, .034], [.80, .034], [.86, .012], [.94, .010], [.99, -.012], [1.035, 0], [1.045, .03], [1.03, .065], [.985, .075]].map(([a, b]) => [a * R, b * R * 1.1]), n = 260;
  for (let i = 0; i <= n; i++) { const t = i / n, rib = t > .22 && t < .78 ? Math.sin((t - .22) / .56 * Math.PI * 22) : 0; p.push([R * (.985 + rib * .012), R * .085 + t * (L - R * .17)]); }
  for (const [a, b] of [[1.0, -.05], [1.04, -.035], [1.045, 0], [1.02, .012], [.975, 0], [.965, -.03]]) p.push([a * R, L + b * R]);
  p.push([.965 * R, .12 * R], [.9 * R, .07 * R], [0, .06 * R]); return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 128);
}

export async function build({ matter, small, still }) {
  const group = new THREE.Group(); let cord, home, along, struck = -9, now = 0;
  return {
    group, mural: true, front: 1.0, look: 1.9, aside: .15, focus: .04, animated: false, casts: false,
    arrange({ W, H, narrow, words }) {
      dispose(group); group.clear(); const wide = narrow ? W * .72 : W * .475, S = wide / 80, cx = narrow ? 0 : W * .205, z = narrow ? .8 : 1.0, base = narrow ? words.y + words.h / 2 + 1.0 : H * .40, R = narrow ? .30 : Math.max(.33, Math.min(.47, .75 - (1.58 - words.y + words.h / 2) * .403)), L = R * 2.5;
      const tin = matter.wear('brushed', { color: '#d9dbde', metalness: .94, rough: .75 }); tin.side = THREE.DoubleSide;
      // One can lies near the words with its base to the rope. The other has rolled to the far wall and faces the room.
      const spots = narrow ? [[-W * .17, 1.5, -.34, -1], [W * .20, 1.6, .40, 1]] : [[-W * .20, 1.75, .34, 1], [W * .425, 1.5, -.62, -1]], knots = [], q = rng(4);
      for (const [x, d, turn, s] of spots) {
        const hold = new THREE.Group(), body = mesh(can(R, L), tin); body.rotation.set(0, q() * 3, 0); const roll = new THREE.Group(); roll.add(body); roll.rotation.z = s * Math.PI / 2; roll.position.x = s * L * .5; hold.add(roll); hold.position.set(x, R * 1.045, d); hold.rotation.y = turn; group.add(hold);
        hold.updateMatrixWorld(true); knots.push([new THREE.Vector3(s * (L * .5 + .01), 0, 0).applyMatrix4(hold.matrix), new THREE.Vector3(s, 0, 0).applyQuaternion(hold.quaternion)]);
      }
      const rad = narrow ? .022 : .036, V = (a, b, k) => new THREE.Vector3(cx + (a - 40) * S, base + b * S, z + Math.sin(k * 1.9) * .10), curve = new THREE.CurvePath(), floor = rad * 1.05, bez = (...p) => curve.add(new THREE.CubicBezierCurve3(...p));
      // Out of the first can, down onto the floor, a loop, then up into the first letter.
      const [a, da] = knots[0], [b, db] = knots[1], start = V(0, 0, 0), f0 = a.clone().addScaledVector(da, .42).setY(floor), first = V(6, 3, .33).sub(start).normalize();
      bez(a, a.clone().addScaledVector(da, .20), f0.clone().addScaledVector(da, -.16).setY(floor), f0);
      const f1 = f0.clone().addScaledVector(da, narrow ? .10 : .34).setY(floor); f1.z += narrow ? .12 : .34; bez(f0, f0.clone().addScaledVector(da, .10), f1.clone().add(new THREE.Vector3(-.16, 0, .05)), f1);
      bez(f1, f1.clone().add(new THREE.Vector3(narrow ? .2 : .42, 0, -.13)), start.clone().addScaledVector(first, narrow ? -.4 : -.72), start);
      if (narrow) curve.curves.length = 0;
      const climb = (from, dir, x, to, into) => { const f = from.clone().addScaledVector(dir, .34).setY(floor), up = new THREE.Vector3(x, words.y, .30), top = to.clone().addScaledVector(into, .3); return [[from, from.clone().addScaledVector(dir, .16), f.clone().addScaledVector(dir, -.12).setY(floor), f], [f, f.clone().addScaledVector(dir, .20).setY(floor), up.clone().setY(words.y - 1.1), up], [up, up.clone().setY(words.y + 1.0), top, to]]; };
      if (narrow) for (const c of climb(a, da, -W * .475, start, first.clone().multiplyScalar(-1.6))) bez(...c);
      let last = start, k = 0, u = 0, v = 0; WORD.forEach(([p, d, e, f, g, h]) => { const step = (Math.hypot(p - u, d - v) + Math.hypot(e - p, f - d) + Math.hypot(g - e, h - f)) / 13, end = V(g, h, k + step); bez(last, V(p, d, k + step / 3), V(e, f, k + step / 1.5), end); last = end; k += step; u = g; v = h; });
      // And down again into the second.
      if (narrow) for (const c of climb(b, db, W * .475, last, new THREE.Vector3(1.2, .1, 0)).reverse()) bez(...c.reverse()); else {
      const g1 = b.clone().addScaledVector(db, .34).setY(floor); bez(last, last.clone().add(new THREE.Vector3(narrow ? .2 : .34, .02, 0)), g1.clone().addScaledVector(db, .5).add(new THREE.Vector3(0, .25, 0)), g1); bez(g1, g1.clone().addScaledVector(db, -.14), b.clone().addScaledVector(db, .16), b); }
      let g; [g, along] = rope(curve, rad, small ? 900 : 1500); cord = mesh(g, matter.wear('weave', { color: '#ff4a35', bump: 1.5, rough: 1 })); group.add(cord); home = g.attributes.position.array.slice();
      for (const [p, d] of knots) { const k = new THREE.TorusKnotGeometry(rad * 1.5, rad * .62, 90, 12, 2, 3); k.translate(...p.clone().addScaledVector(d, rad * 1.4).toArray()); group.add(mesh(k, matter.wear('weave', { color: '#ff4a35', bump: 1.5 }))); }
      // What holds a word up: thin steel wire to the ceiling.
      const wires = []; for (const [u, v] of [[9.5, 27.6], [14, 11.5], [32, 11], [43, 11.8], [52.3, 11.8], [61.8, 11.2], [73.5, 28]]) { const p = V(u, v, 0); wires.push(new THREE.CylinderGeometry(.0016, .0016, H - p.y, 5).translate(p.x, (H + p.y) / 2, z)); }
      group.add(mesh(merge(wires), new THREE.MeshStandardMaterial({ color: '#b9b3c9', roughness: .4, metalness: .6 }), { cast: false }));
    },
    click() { struck = now; return true; },
    update(t) {
      now = t; if (!cord) return; const e = t - struck, p = cord.geometry.attributes.position; if (still || e > 3.4) { if (this.animated) { p.array.set(home); p.needsUpdate = true; this.animated = this.casts = false; } return; }
      this.animated = this.casts = true; const k = Math.exp(-e * 1.5) * .030; for (let i = 0; i < along.length; i++) { const s = along[i], w = Math.sin(s * 120 - e * 34) * k * Math.sin(s * Math.PI); p.array[i * 3 + 1] = Math.max(.01, home[i * 3 + 1] + w); p.array[i * 3 + 2] = home[i * 3 + 2] + w * .6; } p.needsUpdate = true;
    }
  };
}
