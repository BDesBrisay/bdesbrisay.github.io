// Four of Five: a sunrise built of timber. Every ray is a board, and the boards run on over the walls and the ceiling.
// Five steps lead up past the sun. The first four are done, and the dingo is looking at the last one.
import * as THREE from 'three';
import { mesh, rng, merge, dispose, clamp, smooth, rbox, canvas, texture, breathe } from '../kit.js';

// From the sun outward: pale woods first, then red, then nearly black. That is also what keeps the words readable.
const WOODS = ['#f0cb8e', '#dfa45c', '#c67a3c', '#a4532a', '#77361f', '#4f2517', '#331a12'];
// The dingo, in a box 200 wide with its feet on y = 0. [wood, grain angle, front, thickness, points]
const DINGO = [
  [4, .4, -.055, .05, [[60, 88], [84, 80], [82, 56], [66, 38], [70, 4], [82, 4], [84, 0], [64, 0], [58, 38], [66, 58]]], [4, 1.4, -.055, .05, [[140, 74], [152, 70], [150, 36], [152, 5], [162, 4], [163, 0], [146, 0], [142, 36]]],
  [1, .3, .03, .06, [[44, 104], [44, 90], [28, 85], [10, 92], [-2, 108], [14, 106]]], [0, .7, .03, .06, [[-2, 108], [10, 92], [4, 95], [-14, 113]]],
  [2, .05, .06, .14, [[52, 107], [86, 104], [92, 84], [62, 82]]], [1, -.08, .065, .15, [[86, 104], [120, 111], [126, 88], [92, 84]]], [1, .02, .06, .14, [[62, 82], [92, 84], [98, 66], [72, 72]]], [0, .04, .055, .13, [[92, 84], [126, 88], [126, 64], [98, 66]]],
  [2, 1.1, .085, .12, [[44, 104], [52, 107], [62, 82], [72, 72], [66, 58], [50, 66], [42, 86], [44, 90]]], [1, 1.35, .08, .07, [[50, 66], [66, 58], [54, 38], [40, 38]]], [2, 1.6, .075, .06, [[40, 38], [54, 38], [52, 6], [42, 6]]], [0, .1, .08, .07, [[42, 6], [52, 6], [60, 4], [61, 0], [41, 0]]],
  [2, .9, .075, .15, [[120, 111], [139, 128], [148, 110], [126, 88]]], [1, 1.2, .09, .15, [[126, 88], [148, 110], [146, 84], [140, 66], [126, 64]]], [0, 1.1, .08, .14, [[148, 110], [160, 106], [152, 84], [140, 66], [146, 84]]], [2, 1.5, .08, .06, [[126, 64], [140, 66], [137, 36], [128, 36]]], [1, 1.6, .075, .06, [[128, 36], [137, 36], [137, 6], [129, 6]]], [0, .1, .08, .07, [[129, 6], [137, 6], [146, 4], [147, 0], [128, 0]]],
  [4, 1.3, -.01, .04, [[161, 137], [170, 159], [171, 132]]], [1, .5, .085, .15, [[139, 128], [147, 139], [163, 138], [171, 130], [160, 118], [148, 110]]], [2, 1.35, .07, .04, [[147, 139], [152, 163], [163, 138]]], [3, 1.35, .076, .02, [[151, 141], [153, 155], [159, 140]]],
  [0, -.3, .075, .11, [[171, 130], [190, 119], [188, 113], [172, 113], [160, 118]]], [0, -.1, .07, .10, [[160, 118], [172, 113], [188, 113], [182, 107], [160, 106], [148, 110]]], [6, 0, .085, .10, [[190, 119], [193, 115], [188, 112], [185, 115.6]]]
];
// Cuts a flat polygon down to a rectangle, one side at a time.
const clip = (pts, x0, y0, x1, y1) => { for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const out = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = (p[k] - v) * s, b = (q[k] - v) * s; if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push(p.map((n, j) => n + (q[j] - n) * t)); } }); pts = out; if (pts.length < 3) return []; } return pts; };

export async function build({ matter, small }) {
  const group = new THREE.Group();
  return {
    group, mural: true, front: .9, look: 1.75, aside: .262, focus: -.17, animated: false,
    async arrange({ W, H, narrow, words }) {
      dispose(group); group.clear(); // On a tall screen the steps are fixed to the wall, clear of the words below them.
      const r = rng(11), lift = narrow ? words.y + words.h / 2 + .22 : 0, sx = narrow ? W * .10 : W * .235, sy = narrow ? lift + 1.52 : 1.98, R = narrow ? .92 : 1.02, DEPTH = 4.6, N = 34;
      // Every face of the room laid out flat beside the back wall, so that a ray keeps its line as it turns the corner.
      const faces = [
        [[-W / 2, 0, W / 2, H], (x, y, h) => [x, y, h], h => [0, 0, 1]],
        [[-W / 2, H, W / 2, H + DEPTH], (x, y, h) => [x, H - h, y - H], () => [0, -1, 0]],
        [[W / 2, 0, W / 2 + DEPTH, H], (x, y, h) => [W / 2 - h, y, x - W / 2], () => [-1, 0, 0]],
        [[-W / 2 - DEPTH, 0, -W / 2, H], (x, y, h) => [-W / 2 + h, y, -W / 2 - x], () => [1, 0, 0]]
      ], bins = WOODS.map(() => ({ pos: [], uv: [], tone: [] }));
      const put = (bin, pts, h, face) => {       // pts: [x, y, u, v, height share]
        const c = clip(pts, ...face[0]); if (c.length < 3) return; const P = c.map(p => face[1](p[0], p[1], h * p[4]));
        for (let i = 2; i < c.length; i++) for (const k of [0, i - 1, i]) { bin.pos.push(...P[k]); bin.uv.push(c[k][2], c[k][3]); const s = .22 + .78 * c[k][4]; bin.tone.push(s, s, s); }
      };
      for (let i = 0; i < N; i++) {
        // Boards of uneven width, each cut into lengths, no two joints in line.
        const wob = k => Math.sin(k * 2.4) * .035 + Math.sin(k * 5.1) * .02, a = (i + wob(i % N)) / N * 6.2832 + .05, b = (i + 1 + wob((i + 1) % N)) / N * 6.2832 + .05, mid = (a + b) / 2, half = (b - a) / 2;
        let from = R * .72, piece = 0; while (from < 11) {
          const to = from + r.range(.75, 1.25) * (1 + piece * .28), far = (from + to) / 2 - R, left = narrow ? 1.3 * Math.max(0, -Math.sin(mid)) : Math.cos(mid) < 0 ? .75 * -Math.cos(mid) : 0, tone = clamp(Math.round(.2 + far * (.95 + left) + r.gauss() * .45 + (i % 2) * .5), 0, sx + Math.cos(mid) * from < -W / 2 ? 4 + i % 2 : 6), low = Math.min(sx + Math.cos(mid) * from, sx + Math.cos(mid) * to), h = (.022 + r() * .055 + (i % 2) * .02) * (narrow ? .25 : .14 + .86 * smooth(-W * .16, W * .06, low)), bin = bins[tone], off = r() * 9, across = r() * 3, gap = .0025, cham = Math.min(.005, h * .4);
          const at = (q, s) => { const e = s * half * q, w = e; return [sx + Math.cos(mid) * q - Math.sin(mid) * w, sy + Math.sin(mid) * q + Math.cos(mid) * w, q + off, w + across]; };
          const steps = Math.max(1, Math.round((to - from) / .22));
          for (const face of faces) {
            for (let k = 0; k < steps; k++) {
              const q0 = from + gap + (to - from - gap * 2) * k / steps, q1 = from + gap + (to - from - gap * 2) * (k + 1) / steps, edge = (q, e) => 1 - e / (half * q);
              const cols = q => [[-edge(q, gap), 0], [-edge(q, gap), .001], [-edge(q, gap), 1 - cham / h], [-edge(q, gap + cham), 1], [0, 1], [edge(q, gap + cham), 1], [edge(q, gap), 1 - cham / h], [edge(q, gap), 0]].map(([s, v]) => [...at(q, s), v]), A = cols(q0), B = cols(q1);
              for (let j = 2; j < 6; j++) put(bin, [A[j], B[j], B[j + 1], A[j + 1]], h, face);
              // The sides are upright, so they are drawn as thin leaning strips the clipper can still hold.
              const lean = (p, q, s) => { const e = .0004 * s, o = n => [n[0] - Math.sin(mid) * e, n[1] + Math.cos(mid) * e, n[2], n[3] + h, 0]; return s > 0 ? [p, q, o(q), o(p)] : [o(p), o(q), q, p]; };
              put(bin, lean(A[2], B[2], -1), h, face); put(bin, lean(A[6], B[6], 1), h, face);
              if (k === 0 || k === steps - 1) { const C = k ? B : A, d = k ? 1 : -1, o = n => [n[0] + Math.cos(mid) * .0004 * d, n[1] + Math.sin(mid) * .0004 * d, n[2] + h * d, n[3], 0]; for (let j = 2; j < 6; j++) put(bin, d > 0 ? [C[j], o(C[j]), o(C[j + 1]), C[j + 1]] : [o(C[j]), C[j], C[j + 1], o(C[j + 1])], h, face); }
            }
          }
          from = to; piece++;
        }
        if (i % 6 === 5) await breathe();
      }
      const timber = WOODS.map((color, i) => matter.wear('wood', { color, rough: i > 4 ? .95 : 1.05, bump: 1.2 }));
      bins.forEach((bin, i) => { if (!bin.pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bin.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(bin.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(bin.tone, 3)); g.computeVertexNormals(); const o = mesh(g, matter.wear('wood', { color: WOODS[i], rough: i > 4 ? .95 : 1.05, bump: 1.2, vertexColors: true, side: THREE.DoubleSide })); o.userData.lining = .14; group.add(o); });

      // The sun is the lamp. Alabaster, brightest just above the middle, set in a dark ring.
      const [c, x] = canvas(1024, 1024), g = x.createRadialGradient(512, 430, 40, 512, 512, 512); g.addColorStop(0, '#ffe08a'); g.addColorStop(.45, '#ffc458'); g.addColorStop(.82, '#ffa03c'); g.addColorStop(1, '#f06a1c'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
      const disc = mesh(new THREE.CircleGeometry(R + .01, 128), new THREE.MeshBasicMaterial({ map: texture(c), color: new THREE.Color(1.75, 1.42, 1.05) }), { at: [sx, sy, .15], cast: false, receive: false }); disc.userData.ghost = true; group.add(disc);
      group.add(mesh(new THREE.LatheGeometry([[R - .014, .149], [R - .014, .158], [R, .165], [R + .022, .165], [R + .028, .156], [R + .028, .02]].map(p => new THREE.Vector2(...p)), 160).rotateX(Math.PI / 2), matter.wear('brushed', { color: '#d9a552', metalness: .9 }), { at: [sx, sy, 0] }));
      this.glows = [{ at: [sx, sy, .30], aim: [sx, sy, 4], size: [R * 1.5, R * 1.5], color: '#ffb35c', power: 3.0 }, { at: [sx, sy, .95], aim: [sx, sy, 0], size: [R * 1.7, R * 1.7], color: '#ffb768', power: 2.2 }];

      // Five solid oak steps. A brass tick is let into each one that is finished, and an empty ring into the last.
      const run = narrow ? .72 : .84, rise = narrow ? .15 : .19, depth = narrow ? .52 : .95, z = depth / 2 + (narrow ? .10 : .30), x0 = narrow ? -run * 2.5 : sx + .18 - run * 3.5, tops = [1, 2, 3, 4, 5.9].map(k => k * rise), brass = matter.wear('brushed', { color: '#e0b160', metalness: .92 }), stroke = [];
      tops.forEach((top, i) => {
        const wide = i === 4 && !narrow ? Math.max(run, W / 2 - .10 - (x0 + run * 4)) : run; const mx = x0 + run * i + wide / 2;
        group.add(mesh(rbox(wide - .006, top - .052, depth - .03, .004), timber[i % 2 ? 4 : 3], { at: [mx, (top - .052) / 2 + lift, z - .010] }), mesh(rbox(wide - .004, .048, depth, .006), timber[i === 4 ? 0 : 1], { at: [mx, lift + top - .024, z] }));
        const y = lift + (i ? top - .052 - Math.min(.085, (top - .052) / 2) : (top - .052) / 2), f = z - .010 + (depth - .03) / 2, s = narrow ? .045 : .060;
        if (i < 4) stroke.push(new THREE.CatmullRomCurve3([[-1, 0], [-.35, -.72], [1.1, .95]].map(([a, b]) => new THREE.Vector3(mx + a * s, y + b * s, f + .001)), false, 'catmullrom', 0)); else group.add(mesh(new THREE.TorusGeometry(s * 1.15, .008, 12, 64), brass, { at: [mx, y, f + .001] }));
      });
      const ticks = []; for (const s of stroke) { const p = s.points; for (const [a, b] of [[p[0], p[1]], [p[1], p[2]]]) { const l = a.distanceTo(b), bar = new THREE.CapsuleGeometry(.0095, l, 6, 14).rotateZ(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2).translate((a.x + b.x) / 2, (a.y + b.y) / 2, a.z); ticks.push(bar); } } group.add(mesh(merge(ticks), brass));

      // The dingo: twenty-six blocks of wood, fitted together like a puzzle.
      const k = (narrow ? .84 : 1.0) / 163, dx = x0 + run * 3.5 - 101 * k, dy = lift + tops[3] + .0045, dz = z + .06, beast = WOODS.map(() => []);
      for (const [wood, angle, front, thick, pts] of DINGO) {
        const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a * k, b * k))), bevel = .0055, e = new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel - .0009, bevelSegments: 4, steps: 1 }), p = e.attributes.position, uv = e.attributes.uv, ca = Math.cos(angle), sa = Math.sin(angle), o = r() * 5;
        for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); uv.setXY(i, (a * ca + b * sa) * 1.6 + o, (b * ca - a * sa) * 1.6 + p.getZ(i) + o); } beast[wood].push(e.translate(dx, dy, dz + front - thick + bevel));
      }
      beast.forEach((list, i) => list.length && group.add(mesh(merge(list), matter.wear('wood', { color: ['#ecc78c', '#b0602b', '#8a401d', '#6e2a1c', '#46200f', 0, '#140b08'][i], rough: .9, bump: 1.2 }))));
      group.add(mesh(new THREE.SphereGeometry(.0105, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#140b08', roughness: .1, clearcoat: 1 }), { at: [dx + 167 * k, dy + 125 * k, dz + .086] }));
    }
  };
}
