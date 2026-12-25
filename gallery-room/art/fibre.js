// Bundle: a line runs from every house in the village to one cable. The cable climbs, opens, and is the night sky.
import * as THREE from 'three';
import { mesh, rng, merge, tube, dispose, mix, smooth, makeNoise } from '../kit.js';
import { many } from '../media.js';
import { cottage, pine } from '../props.js';

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), cool = new THREE.Color('#cfeaff').multiplyScalar(9), warm = new THREE.Color('#ffd2a0').multiplyScalar(10), c = new THREE.Color(); let lamps = null, tips = [], power = 1;
  const light = t => { if (!lamps) return; tips.forEach((p, i) => lamps.setColorAt(i, c.copy(p.warm ? warm : cool).multiplyScalar(power * p.b * (.62 + .38 * Math.sin(t * p.s + p.phase))))); lamps.instanceColor.needsUpdate = true; };
  return {
    group, mural: true, front: .3, look: 1.7, aside: .2, focus: -.12, animated: !still,
    arrange({ W, H, words, narrow }) {
      dispose(group); group.clear(); tips = [];
      const r = rng(31), n = makeNoise(8), k = narrow ? .8 : 1, cx = narrow ? .1 : W * .20, root = new THREE.Vector3(cx, 0, 1.25), strands = [], homes = [];
      // The village sits along the foot of the wall, on a low bank.
      const spots = narrow ? [[-.78, 1.0], [-.42, .75], [.44, .8], [.80, 1.05]] : [[-.10, 1.15], [.05, .72], [.17, 1.3], [.55, 1.35], [.68, .75], [.84, 1.2]];
      const walls = ['#e9e1cf', '#b6503a', '#d9c99c', '#7fa0a8', '#efe9dc', '#c98a4a'], roofs = ['#46525f', '#3a3f4a', '#5a4238', '#46525f', '#6a3a30', '#3a4a52'];
      const bank = x => .06 + .07 * n(x * .9, 3) + .05;
      { const g = new THREE.PlaneGeometry(W, 2.1, 90, 26).rotateX(-Math.PI / 2).translate(0, 0, 1.05), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, bank(x) * smooth(2.1, 1.35, z) - .004 + .006 * n(x * 9, z * 9)); } g.computeVertexNormals(); group.add(mesh(g, matter.wear('weave', { color: '#27463f', rough: 1.1 }))); }
      spots.forEach(([u, z], i) => { const w = r.range(.42, .58) * k, home = cottage({ w, h: r.range(.28, .40) * k, d: .42 * k, wall: walls[i % 6], roof: roofs[i % 6], door: ['#a8402c', '#e6b84a', '#2f6d6a'][i % 3], seed: i * 7 + 3 }), x = u * W / 2; home.position.set(x, bank(x) - .012, z); home.rotation.y = (cx - x) * .10 + r.range(-.12, .12); group.add(home); homes.push([x, z + .24 * k]); });
      for (let i = 0, tries = 0; i < (narrow ? 7 : 17) && tries < 300; tries++) { const x = r.range(narrow ? -W / 2 : -W * .10, W / 2) * .97, z = r.range(.28, 1.0); if (homes.some(q => Math.abs(q[0] - x) < .42 * k) || Math.abs(x - cx) < .3) continue; const tree = pine({ h: r.range(.42, .92) * k, seed: tries }); tree.position.set(x, bank(x) - .01, z); group.add(tree); i++; }
      // The cable, bound twice, standing where the lines meet.
      const rubber = matter.wear('hide', { color: '#16181b' }), brass = matter.wear('brushed', { color: '#c9a050', metalness: .9 }), collar = H * .30;
      group.add(mesh(tube([new THREE.Vector3(cx, .02, root.z), new THREE.Vector3(cx + .012, collar * .5, root.z), new THREE.Vector3(cx, collar, root.z)], .045, 40, 18), rubber)); for (const y of [.10, collar * .55, collar - .02]) group.add(mesh(new THREE.CylinderGeometry(.054, .054, .05, 32), brass, { at: [cx, y, root.z] }));
      // Stars: thick along one band, thin everywhere else, and faint behind the words.
      const total = small ? 420 : 900, near = (x, y, m) => Math.abs(x - words.x) < words.w / 2 + m && Math.abs(y - words.y) < words.h / 2 + m;
      for (let i = 0; i < total; i++) {
        const band = i % 5 < 3, u = r(), x = band ? mix(-W * .5, W * .5, u) : r.range(-W * .49, W * .49), y = band ? H * mix(.98, .60, narrow ? .4 : u) + r.gauss() * H * .085 : mix(H * .34, H * .99, r() ** .8);
        if (y > H - .03 || y < H * .30 || Math.abs(x) > W * .495) continue; const hidden = near(x, y, .14); if (hidden && r() < .72) continue;
        const strung = !hidden && i % 2 === 0, z = strung ? .05 + r() ** 2 * 1.1 : .02, b = hidden ? .10 : r.range(.25, .7) + (r() < .07 ? 1.3 : 0); tips.push({ at: [x, y, z], b, warm: r() < .22, phase: r() * 9, s: r.range(.4, 1.7), size: (hidden ? .55 : 1) * r.range(.5, 1) * (b > 1.3 ? 1.9 : 1) });
        if (!strung) continue;
        const a = r() * 6.28, q = Math.sqrt(r()) * .040, start = new THREE.Vector3(cx + Math.cos(a) * q, collar - .02, root.z + Math.sin(a) * q), rise = y - collar;
        strands.push(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(start, new THREE.Vector3(cx + (x - cx) * .02, collar + Math.max(.25, rise * .55), root.z), new THREE.Vector3(mix(cx, x, .55), y + .12 * Math.abs(x - cx) * .3, mix(root.z, z, .6)), new THREE.Vector3(x, y, z)), 22, .0017, 4));
      }
      const fibre = new THREE.MeshPhysicalMaterial({ color: '#cfe4ee', roughness: .15, transparent: true, opacity: .40, emissive: '#6fb6d6', emissiveIntensity: .10 }); group.add(mesh(merge(strands), fibre, { cast: false }));
      lamps = many(new THREE.SphereGeometry(.0095, 8, 6), new THREE.MeshBasicMaterial(), tips.length, (i, set) => set({ at: tips[i].at, size: tips[i].size, color: '#fff' }), { cast: false }); lamps.userData.ghost = true; group.add(lamps);
      // One lit line from every door to the cable.
      const lines = homes.map(([x, z], i) => { const y = v => bank(v) + .012, p = []; for (let j = 0; j <= 14; j++) { const t = j / 14, X = mix(x, cx, t), Z = mix(z, root.z, t) + Math.sin(t * Math.PI) * (.34 + .07 * i); p.push(new THREE.Vector3(X, bank(X) * smooth(2.1, 1.35, Z) + .012, Z)); } return tube(p, .0055, 70, 7); });
      group.add(mesh(merge(lines), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe2ff').multiplyScalar(2.6) }), { cast: false }));
      this.glows = [{ at: [cx, H * .72, 1.0], aim: [cx, H * .72, 0], size: [W * .5, H * .3], color: '#a9d4ff', power: .8 }, { at: [cx, H * .9, 1.4], aim: [cx, 0, 1.2], size: [W * .5, .6], color: '#9cc8ff', power: 2.6 }]; light(2);
    },
    lit(v) { power = v; }, update(t) { light(t); }
  };
}
