// Bundle: an architect's model of a whole village, cut in layers and lit from inside. A line runs from every door to
// one cable. The cable climbs, opens, and is the night sky. The dark floor in front is the lake.
import * as THREE from 'three';
import { mesh, rng, merge, tube, dispose, mix, smooth, makeNoise, breathe } from '../kit.js';
import { many } from '../media.js';

const T = .05, DEEP = 2.75, NX = 132, NZ = 46;
const slab = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Cuts the land into boards: each one ends where the ground passes its height (marching squares).
function boards(W, land, levels) {
  const field = new Float32Array((NX + 1) * (NZ + 1)), X = i => (i / NX - .5) * W, Z = j => j / NZ * DEEP, F = (i, j) => field[j * (NX + 1) + i], top = [], side = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) field[j * (NX + 1) + i] = land(X(i), Z(j)) / T;
  for (let k = 1; k <= levels; k++) {
    const y0 = (k - 1) * T, y1 = k * T;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(p => F(...p)); if (Math.max(...v) < k || Math.min(...v) >= k + 1.35) continue;      // nothing here, or buried under the next board
      const poly = [], cut = []; for (let e = 0; e < 4; e++) { const a = v[e] - k, b = v[(e + 1) % 4] - k, [ai, aj] = c[e], [bi, bj] = c[(e + 1) % 4]; if (a >= 0) poly.push([X(ai), Z(aj)]); if (a >= 0 !== b >= 0) { const t = a / (a - b), q = [mix(X(ai), X(bi), t), mix(Z(aj), Z(bj), t)]; poly.push(q); cut.push([q, a >= 0]); } }
      for (let q = 2; q < poly.length; q++) for (const p of [poly[0], poly[q], poly[q - 1]]) top.push(p[0], y1, p[1]);
      const wall = (a, b) => side.push(a[0], y0, a[1], a[0], y1, a[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], b[0], y0, b[1]);
      if (cut.length >= 2) for (let q = 0; q < cut.length; q += 2) { const [a, b] = [cut[q], cut[(q + 1) % cut.length]]; if (a[1]) wall(a[0], b[0]); else wall(b[0], a[0]); }
    }
  }
  return [top, side].map((list, s) => { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < list.length; i += 3) uv.push(s ? list[i] + list[i + 2] : list[i], s ? list[i + 1] : list[i + 2]); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; });
}

// One house, a hand's width across: gable, eaves, chimney, framed windows on two sides, a door with a step.
function house(r, w, out) {
  const d = w * r.range(.78, 1.15), h = w * r.range(.58, .82), peak = w * r.range(.42, .60), a = Math.atan2(peak, w / 2), slope = Math.hypot(peak, w / 2) + w * .10, f = d / 2, sink = .16;
  const g = new THREE.Shape([[-w / 2, -sink], [w / 2, -sink], [w / 2, h], [0, h + peak], [-w / 2, h]].map(p => new THREE.Vector2(...p))), part = { wall: [new THREE.ExtrudeGeometry(g, { depth: d, bevelEnabled: false }).translate(0, 0, -f)], roof: [], trim: [], glow: [], door: [] }, t = w * .035;
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) part.roof.push(new THREE.BoxGeometry(slope / 6 * 1.12, t, d + w * .20).translate(-slope * (k + .5) / 6, t * .55, 0).rotateZ(.035).rotateZ(a).translate(0, h + peak, 0).applyMatrix4(s > 0 ? new THREE.Matrix4().makeRotationY(Math.PI) : new THREE.Matrix4()));
  part.wall.push(slab(w * .13, w * .40, w * .13, w * .24, h + peak * .80, -d * .18)); part.trim.push(slab(w * .17, w * .035, w * .17, w * .24, h + peak * .80 + w * .20, -d * .18));
  const pane = (x, y, a, b, turn) => { const put = g => (turn ? g.translate(0, 0, w / 2).rotateY(turn) : g.translate(0, 0, f)); part.glow.push(put(new THREE.PlaneGeometry(a, b).translate(x, y, .002))); for (const [px, py, pw, ph] of [[0, b / 2, a + t, t * .5], [0, -b / 2, a + t * 1.6, t * .7], [-a / 2, 0, t * .5, b], [a / 2, 0, t * .5, b], [0, 0, t * .3, b], [0, b * .12, a, t * .3]]) part.trim.push(put(slab(pw, ph, t * .7, x + px, y + py, t * .2))); };
  const s = r() < .5 ? -1 : 1, dx = s * w * .23; pane(-s * w * .19, h * .55, w * .30, h * .40); pane(0, h + peak * .30, w * .18, w * .18); pane(d * -.2, h * .56, d * .24, h * .38, Math.PI / 2); pane(d * .22, h * .56, d * .24, h * .38, Math.PI / 2); pane(d * -.2, h * .56, d * .24, h * .38, -Math.PI / 2); pane(d * .22, h * .56, d * .24, h * .38, -Math.PI / 2);
  part.door.push(slab(w * .17, h * .62, t * .6, dx, h * .31, f + t * .2)); part.trim.push(slab(w * .34, t * .8, w * .16, dx, h * .69, f + w * .07), slab(w * .24, t, w * .14, dx, t * .4, f + w * .07));
  for (const list in part) for (const g of part[list]) out(list, g);
  return { d, h };
}

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), cool = new THREE.Color('#cfeaff').multiplyScalar(9), warm = new THREE.Color('#ffd2a0').multiplyScalar(10), c = new THREE.Color(); let lamps = null, tips = [], power = 1;
  const light = t => { if (!lamps) return; tips.forEach((p, i) => lamps.setColorAt(i, c.copy(p.warm ? warm : cool).multiplyScalar(power * p.b * (.62 + .38 * Math.sin(t * p.s + p.phase))))); lamps.instanceColor.needsUpdate = true; };
  return {
    group, mural: true, front: .9, look: 1.9, aside: .19, focus: -.34, animated: !still,
    async arrange({ W, H, words, narrow }) {
      dispose(group); group.clear(); tips = [];
      const r = rng(31), n = makeNoise(8), cx = narrow ? W * .415 : W * .19, big = narrow ? .8 : 1;
      // The land: a shore that wanders, low under the words, a hill to the right of the cable.
      const shore = x => 2.05 + .34 * n(x * .62 + 2, 5) + .10 * n(x * 2.1, 9), hill = x => mix(.22, .62, smooth(-W * .16, W * .08, x)) + .46 * Math.exp(-(((x - W * .37) / (W * .13)) ** 2)) + .16 * Math.exp(-(((x + W * .46) / (W * .10)) ** 2)), edge = words.x + words.w / 2,
        // However short the window is, the rooftops stay under the plaque.
        room = Math.max(.08, (words.y - words.h / 2 - .46) / 1.15), rise = narrow ? x => .20 + .16 * smooth(-.6, 1.6, x) : x => Math.min(hill(x), mix(room, 2, smooth(edge, edge + 1.6, x)));
      const land = (x, z) => { const v = (shore(x) - z) / shore(x); return v <= 0 ? v * .6 : (.045 + rise(x) * v ** 1.15 * (1 + .30 * n(x * 1.3 + 7, z * 1.5)) + .05 * n(x * 2.7, z * 2.9 + 3) * smooth(0, .25, v)) * big; }, ground = (x, z) => Math.max(0, Math.floor(land(x, z) / T) * T);
      const card = matter.wear('paper', { color: '#e3e6e8' }), cutEdge = matter.wear('paper', { color: '#b9c0c7' }), [top, side] = boards(W, land, 26); cutEdge.side = THREE.DoubleSide; group.add(mesh(top, card), mesh(side, cutEdge)); await breathe();

      // Houses, bigger toward the water, all looking out over it.
      const parts = { wall: [], roof: [], trim: [], glow: [], door: [] }, homes = [], lit = [], root = new THREE.Vector3(cx, ground(cx, 1.05), 1.05);
      for (let i = 0, tries = 0; i < (narrow ? 13 : 27) && tries < 4000; tries++) {
        const x = r.range(narrow ? -W * .47 : -W * .47, W * .47), z = r.range(.22, shore(x) - .24), w = mix(.17, .29, z / 2) * r.range(.88, 1.14) * big; if (!narrow && x < -W * .06 && (r() < .72 || z < .7)) continue;
        if (Math.hypot(x - cx, z - root.z) < .30 || homes.some(q => Math.hypot(q.x - x, (q.z - z) * .9) < (q.w + w) * .86)) continue;
        const y = Math.max(...[[0, 0], [-w * .4, 0], [w * .4, 0], [0, w * .4], [0, -w * .4]].map(([a, b]) => ground(x + a, z + b))), turn = -x * .10 + r.range(-.38, .38), m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z), one = house(r, w, (list, g) => parts[list].push(g.applyMatrix4(m)));
        homes.push({ x, y, z, w, turn, ...one }); i++; lit.push([x + Math.sin(turn) * w, z + Math.cos(turn) * w, w * 2.7, 1]); if (i % 4 === 0) await breathe();
      }
      const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45a').multiplyScalar(3.0) });
      group.add(mesh(merge(parts.wall), matter.wear('paper', { color: '#f4f2ec' })), mesh(merge(parts.roof), matter.wear('satin', { color: '#7c8a99', rough: 1.8 })), mesh(merge(parts.trim), matter.wear('satin', { color: '#ffffff', rough: 1.8 })), mesh(merge(parts.door), matter.wear('satin', { color: '#c2543a' })), mesh(merge(parts.glow), amber, { cast: false }));

      // Trees, the way model makers do them: turned cones on pins.
      const tree = merge([0, 1, 2, 3].map(k => new THREE.ConeGeometry(.23 - k * .045, .34, 14, 1).translate(0, .30 + k * .185, 0)).concat(new THREE.CylinderGeometry(.025, .025, .2, 6).translate(0, .06, 0))), woods = [];
      for (let tries = 0; woods.length < (narrow ? 60 : 150) && tries < 6000; tries++) { const x = r.range(-W * .492, W * .492), z = r.range(.08, shore(x) - .1), h = mix(.16, .36, r() ** 1.4) * big; if (n(x * 1.1 + 20, z * 1.3) < -.10 && r() < .85 || Math.hypot(x - cx, z - root.z) < .2 || homes.some(q => Math.hypot(q.x - x, q.z - z) < q.w * .8 + h * .2 || (z > q.z && Math.abs(q.x - x) < q.w * .55 && z - q.z < .5)) || woods.some(q => Math.hypot(q[0] - x, q[2] - z) < h * .30)) continue; if (!narrow && x < -W * .05 && z < .5 && h > .24) continue; woods.push([x, ground(x, z), z, h]); }
      group.add(many(tree, matter.wear('satin', { color: '#fff', rough: 2 }), woods.length, (i, set) => { const [x, y, z, h] = woods[i]; set({ at: [x, y, z], size: [h, h, h], color: ['#5d8a7a', '#6f9a87', '#4d7a70', '#86a998'][i % 4] }); }));

      // One lit line from every door, down through the village to the cable.
      const lines = homes.map((q, i) => { const p = [], sx = q.x + Math.sin(q.turn) * q.w * .62, sz = q.z + Math.cos(q.turn) * q.w * .62; for (let j = 0; j <= 18; j++) { const t = j / 18, e = t * t * (3 - 2 * t), x = mix(sx, root.x, e) + Math.sin(t * Math.PI) * n(i * 3.1, 2) * .22, z = mix(sz, root.z, t) + Math.sin(t * Math.PI) * (.20 + .16 * n(i * 1.7, 8)); p.push(new THREE.Vector3(x, Math.max(ground(x, z), ground(x - .03, z), ground(x + .03, z)) + .010, z)); } return tube(p, .0042, 90, 6); });
      group.add(mesh(merge(lines), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe2ff').multiplyScalar(2.4) }), { cast: false }));
      // Street lamps along the shore, and the pools of light under them and under the windows.
      const poles = [], bulbs = []; for (let x = -W * .46; x < W * .47; x += narrow ? .5 : .62) { const z = shore(x) - .17, y = ground(x, z); poles.push(new THREE.CylinderGeometry(.004, .006, .22, 8).translate(x, y + .11, z)); bulbs.push([x, y + .225, z]); lit.push([x, z, .34, .9]); }
      group.add(mesh(merge(poles), new THREE.MeshStandardMaterial({ color: '#30363c', roughness: .5 })), many(new THREE.SphereGeometry(.012, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(7) }), bulbs.length, (i, set) => set({ at: bulbs[i] }), { cast: false }));
      const spill = new THREE.PlaneGeometry(W, DEEP, NX, NZ).rotateX(-Math.PI / 2).translate(0, 0, DEEP / 2), sp = spill.attributes.position, tone = new Float32Array(sp.count * 3); for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); let s = 0; for (const [a, b, w, k] of lit) { const d = ((x - a) ** 2 + (z - b) ** 2) / (w * w * .12); if (d < 9) s += k * Math.exp(-d); } s = Math.min(s, 1.6) * (land(x, z) > T ? 1 : 0); tone.set([s, s * .56, s * .20], i * 3); sp.setY(i, Math.max(ground(x, z), ground(x + .04, z), ground(x, z - .04)) + .006); }
      spill.setAttribute('color', new THREE.BufferAttribute(tone, 3)); const pools = mesh(spill, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(.34, .34, .34), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), { cast: false, receive: false }); pools.userData.ghost = true; group.add(pools);

      // The cable, bound with brass, standing where the lines meet.
      const rubber = matter.wear('hide', { color: '#1a1d21' }), brass = matter.wear('brushed', { color: '#d0a655', metalness: .9 }), foot = root.y, collar = H * (narrow ? .50 : .33);
      group.add(mesh(tube([new THREE.Vector3(cx, foot - .05, root.z), new THREE.Vector3(cx + .008, mix(foot, collar, .5), root.z), new THREE.Vector3(cx, collar, root.z)], .030, 40, 18), rubber), mesh(new THREE.CylinderGeometry(.09, .11, .06, 40), brass, { at: [cx, foot + .02, root.z] })); for (const y of [mix(foot, collar, .5), collar - .02]) group.add(mesh(new THREE.CylinderGeometry(.037, .037, .05, 32), brass, { at: [cx, y, root.z] }));
      // Stars: thick along one band, thin everywhere else, faint behind the words, and on over the ceiling and the side walls.
      const strands = [], total = small ? 460 : 1000, near = (x, y, m) => Math.abs(x - words.x) < words.w / 2 + m && Math.abs(y - words.y) < words.h / 2 + m, low = narrow ? .56 : .33;
      for (let i = 0; i < total; i++) {
        const band = i % 5 < 3, u = r(), x = band ? mix(-W * .5, W * .5, u) : r.range(-W * .49, W * .49), y = band ? H * mix(.98, .62, narrow ? .4 : u) + r.gauss() * H * .085 : mix(H * low, H * .99, r() ** .8);
        if (y > H - .03 || y < H * low || Math.abs(x) > W * .495) continue; const hidden = near(x, y, .16); if (hidden && r() < .86) continue;
        const strung = !hidden && i % 2 === 0 && (narrow || x > words.x + words.w / 2 || y > words.y + words.h / 2 + .10), z = strung ? .05 + r() ** 2 * 1.1 : .02, b = hidden ? .08 : r.range(.25, .7) + (r() < .07 ? 1.3 : 0); tips.push({ at: [x, y, z], b, warm: r() < .22, phase: r() * 9, s: r.range(.4, 1.7), size: (hidden ? .5 : 1) * r.range(.5, 1) * (b > 1.3 ? 1.9 : 1) });
        if (!strung) continue;
        const a = r() * 6.28, q = Math.sqrt(r()) * .027, start = new THREE.Vector3(cx + Math.cos(a) * q, collar - .02, root.z + Math.sin(a) * q), up = y - collar;
        strands.push(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(start, new THREE.Vector3(cx + (x - cx) * .02, collar + Math.max(.25, up * .55), root.z), new THREE.Vector3(mix(cx, x, .55), y + .12 * Math.abs(x - cx) * .3, mix(root.z, z, .6)), new THREE.Vector3(x, y, z)), 22, .0017, 4));
      }
      for (let i = 0; i < (small ? 160 : 460); i++) { const z = r() ** .8 * 4.6, f = i % 3, at = f ? [(f === 1 ? -1 : 1) * (W / 2 - .02), H * mix(.36, .99, r() ** .7), z] : [r.range(-W * .49, W * .49), H - .02, z]; tips.push({ at, b: r.range(.18, .6) + (r() < .05 ? 1 : 0), warm: r() < .2, phase: r() * 9, s: r.range(.4, 1.7), size: r.range(.5, 1.1) }); }
      const fibre = new THREE.MeshPhysicalMaterial({ color: '#cfe4ee', roughness: .15, transparent: true, opacity: .40, emissive: '#6fb6d6', emissiveIntensity: .10 }); group.add(mesh(merge(strands), fibre, { cast: false }));
      lamps = many(new THREE.SphereGeometry(.0095, 8, 6), new THREE.MeshBasicMaterial(), tips.length, (i, set) => set({ at: tips[i].at, size: tips[i].size, color: '#fff' }), { cast: false }); lamps.userData.ghost = true; group.add(lamps);
      this.glows = [{ at: [cx, H * .72, 1.0], aim: [cx, H * .72, 0], size: [W * .5, H * .3], color: '#a9d4ff', power: .8 }, { at: [cx, H * .9, 1.6], aim: [cx, 0, 1.0], size: [W * .6, .7], color: '#9cc8ff', power: 3.4 }]; light(2);
    },
    lit(v) { power = v; }, update(t) { light(t); }
  };
}
