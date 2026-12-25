// Bundle: one cable, opened like a flower head. Every fibre ends in its own small light.
import * as THREE from 'three';
import { mesh, rng, merge, tube } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), r = rng(31), count = small ? 220 : 420, steel = matter.wear('brushed', { color: '#b9bcc0', metalness: .92 }), rubber = matter.wear('hide', { color: '#1a1a1c' }), root = new THREE.Vector3(0, .62, .16);
  // The cable drops out of the ceiling and ends in a turned collar.
  group.add(mesh(tube([new THREE.Vector3(.0, 3.4, .10), new THREE.Vector3(.0, 1.9, .12), new THREE.Vector3(0, .9, .16)], .062, 60, 20), rubber));
  const profile = [[.0, 0], [.074, 0], [.080, .012], [.080, .10], [.072, .108], [.072, .13], [.082, .138], [.082, .20], [.070, .235], [.06, .24]].map(([a, b]) => new THREE.Vector2(a, b)); group.add(mesh(new THREE.LatheGeometry(profile, 48), steel, { at: [0, .60, .16] }));
  const tips = [], strands = [];
  for (let i = 0; i < count; i++) {
    const u = (i + .5) / count, a = i * 2.39996, out = Math.sqrt(u), len = 1.05 + .55 * r(), sx = Math.cos(a) * out, sz = Math.sin(a) * out * .45 + .16, drop = .9 + r() * .55;
    const start = new THREE.Vector3(root.x + sx * .055, root.y, root.z + Math.sin(a) * out * .055), mid = new THREE.Vector3(sx * len * .62, root.y + .18 - out * .10 - drop * .22, root.z + Math.max(-.1, sz * .5)), end = new THREE.Vector3(sx * len * 1.28 + r.gauss() * .04, root.y - drop * (1.18 - out * .52) + r.gauss() * .05, Math.max(.05, root.z + sz * .72));
    const curve = new THREE.CubicBezierCurve3(start, new THREE.Vector3(start.x + sx * .05, root.y - .22, start.z), mid, end); strands.push(new THREE.TubeGeometry(curve, 18, .0021, 4)); tips.push({ at: end.toArray(), phase: r() * 9, warm: r() < .3 });
  }
  const fibre = new THREE.MeshPhysicalMaterial({ color: '#dbe9ee', roughness: .12, transparent: true, opacity: .62, emissive: '#7fc7d6', emissiveIntensity: .10 }), all = mesh(merge(strands), fibre, { cast: true }); group.add(all);
  const cool = new THREE.Color('#bdf3ff').multiplyScalar(11), warm = new THREE.Color('#ffc98a').multiplyScalar(13), c = new THREE.Color();
  const lamps = many(new THREE.SphereGeometry(.0085, 10, 8), new THREE.MeshBasicMaterial(), count, (i, set) => set({ at: tips[i].at, color: '#fff' }), { cast: false }); lamps.userData.ghost = true; group.add(lamps);
  let power = 1; const light = t => { tips.forEach((p, i) => lamps.setColorAt(i, c.copy(p.warm ? warm : cool).multiplyScalar(power * (.35 + .65 * Math.max(0, Math.sin(t * .9 + p.phase)) ** 2)))); lamps.instanceColor.needsUpdate = true; }; light(2);
  return { group, w: 3.2, h: 2.5, front: .4, animated: !still, glows: [{ at: [0, -.35, .5], aim: [0, -.35, 0], size: [2.2, .9], color: '#bfefff', power: 1.3 }], lit(v) { power = v; }, update(t) { light(t); } };
}
