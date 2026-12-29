// Four of Five: a dingo in wood veneer. Every piece has its own species and grain direction.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, frameGeometry, breathe } from '../kit.js';

const WOODS = {
  indigo: ['#2b2760', .16], purple: ['#4d2f63', .18], plum: ['#6f3659', .18], rose: ['#8f3f45', .2], padauk: ['#b34f2c', .22], amber: ['#d07a3a', .2],
  apricot: ['#eba268', .18], maple: ['#edcf9f', .13], holly: ['#f5ead2', .08], cherry: ['#a85a35', .2], walnut: ['#5b3a27', .26], wenge: ['#2f1f1a', .3], oak: ['#c1935c', .3], teak: ['#96643a', .26]
};
// The dingo, in a box 200 wide with its feet on y = 0. [species, grain angle, points]
const P = {
  dingo: [
    ['cherry', .4, [[60, 88], [84, 80], [82, 56], [66, 38], [70, 4], [82, 4], [84, 0], [64, 0], [58, 38], [66, 58]]],
    ['cherry', 1.4, [[140, 74], [152, 70], [150, 36], [152, 5], [162, 4], [163, 0], [146, 0], [142, 36]]],
    ['apricot', .3, [[44, 104], [44, 90], [28, 85], [10, 92], [-2, 108], [14, 106]]],
    ['holly', .7, [[-2, 108], [10, 92], [4, 95], [-14, 113]]],
    ['amber', .05, [[52, 107], [86, 104], [92, 84], [62, 82]]],
    ['apricot', -.08, [[86, 104], [120, 111], [126, 88], [92, 84]]],
    ['maple', .02, [[62, 82], [92, 84], [98, 66], [72, 72]]],
    ['holly', .04, [[92, 84], [126, 88], [126, 64], [98, 66]]],
    ['amber', 1.1, [[44, 104], [52, 107], [62, 82], [72, 72], [66, 58], [50, 66], [42, 86], [44, 90]]],
    ['apricot', 1.35, [[50, 66], [66, 58], [54, 38], [40, 38]]],
    ['amber', 1.6, [[40, 38], [54, 38], [52, 6], [42, 6]]],
    ['holly', .1, [[42, 6], [52, 6], [60, 4], [61, 0], [41, 0]]],
    ['amber', .9, [[120, 111], [139, 128], [148, 110], [126, 88]]],
    ['apricot', 1.2, [[126, 88], [148, 110], [146, 84], [140, 66], [126, 64]]],
    ['holly', 1.1, [[148, 110], [160, 106], [152, 84], [140, 66], [146, 84]]],
    ['amber', 1.5, [[126, 64], [140, 66], [137, 36], [128, 36]]],
    ['apricot', 1.6, [[128, 36], [137, 36], [137, 6], [129, 6]]],
    ['holly', .1, [[129, 6], [137, 6], [146, 4], [147, 0], [128, 0]]],
    ['cherry', 1.3, [[161, 137], [170, 159], [171, 132]]],
    ['apricot', .5, [[139, 128], [147, 139], [163, 138], [171, 130], [160, 118], [148, 110]]],
    ['amber', 1.35, [[147, 139], [152, 163], [163, 138]]],
    ['rose', 1.35, [[151, 141], [153, 155], [159, 140]]],
    ['maple', -.3, [[171, 130], [190, 119], [188, 113], [172, 113], [160, 118]]],
    ['holly', -.1, [[160, 118], [172, 113], [188, 113], [182, 107], [160, 106], [148, 110]]],
    ['wenge', 0, [[190, 119], [193, 115], [188, 112], [185, 115.6]]]
  ],
  eye: [167, 125]
};

export async function build({ small }) {
  const w = 3.1, h = 2.3, S = small ? 1700 : 2600, T = Math.round(S * h / w), r = rng(5), n = makeNoise(17);
  const tiles = {};
  for (const [name, [hex, figure]] of Object.entries(WOODS)) {
    const N = 512, [c, x] = canvas(N, N), img = x.createImageData(N, N), col = new THREE.Color(hex).convertLinearToSRGB(), o = r() * 99, wide = r.range(9, 17);
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i += 4) {
      // Wrapped in both directions so the pattern repeats without a seam.
      const a = k / N * 6.2832, warp = n(Math.cos(a) * .55 + o, Math.sin(a) * .55 + Math.abs(j - N / 2) / 70) * 3.2;
      const ring = Math.sin(Math.abs(j - N / 2) / wide * 2 + warp * 2.4), pore = n(k / 46 + o, j / 1.25), fine = n(k / 120, j / 3 + o);
      const v = 1 + figure * (ring * .34 + fine * .5) + pore * figure * .55;
      img.data[i] = col.r * 255 * v; img.data[i + 1] = col.g * 255 * v; img.data[i + 2] = col.b * 255 * v; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0); tiles[name] = c;
    await breathe();
  }
  const [c, x] = canvas(S, T), [f, m] = canvas(S / 2, T / 2);
  m.fillStyle = 'rgb(0,72,0)'; m.fillRect(0, 0, S, T);
  const k = S / 3100;                                    // drawn in millimetres
  x.scale(k, k); m.scale(k / 2, k / 2);
  const patterns = Object.fromEntries(Object.entries(tiles).map(([name, t]) => [name, x.createPattern(t, 'repeat')]));
  const trace = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.closePath(); };
  // One piece of veneer: fill, a scorched edge for shading, then the glue line.
  const piece = (wood, angle, pts, { scorch = r.range(0, .3), from } = {}) => {
    trace(m, pts); m.fillStyle = 'rgb(0,118,0)'; m.fill();
    trace(x, pts);
    patterns[wood].setTransform(new DOMMatrix().translate(r() * 900, r() * 900).rotate(angle * 57.2958 + r.range(-3, 3)).scale(r.range(.9, 1.25)));
    x.fillStyle = patterns[wood]; x.fill();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)];
    const g = from ? x.createRadialGradient(...from[0], from[1], ...from[0], from[2]) : x.createLinearGradient(a[0], a[1], a[0] + (b[0] - a[0]) * .25, b[1]);
    g.addColorStop(from ? 0 : .35, 'rgba(48,20,8,0)'); g.addColorStop(1, `rgba(48,20,8,${scorch})`);
    x.fillStyle = g; x.fill();
    x.strokeStyle = 'rgba(26,12,8,.62)'; x.lineWidth = 2.1; x.lineJoin = 'round'; x.stroke();
  };
  const W = 3100, H = 2300, sun = [2040, 1165], R = 505;

  // Sky: a sunburst, each ray cut into three lengths, warmest near the sun.
  const rays = 30, reach = 3400, rings = [R, 830, 1330, reach], bands = [['apricot', 'amber', 'maple'], ['padauk', 'rose', 'amber'], ['plum', 'purple', 'indigo']];
  for (let i = 0; i < rays; i++) {
    const a = i / rays * 6.2832 + .06, b = (i + 1) / rays * 6.2832 + .06, at = (t, q) => [sun[0] + Math.cos(t) * q, sun[1] + Math.sin(t) * q];
    for (let j = 0; j < 3; j++) {
      const o = i % 2 ? 60 : -40, q0 = j ? rings[j] + o : rings[0] - 6, q1 = j < 2 ? rings[j + 1] + o : reach;
      piece(bands[j][(i * 2 + j) % 3 === 0 ? 2 : i % 2], (a + b) / 2, [at(a, q0), at(a, q1), at(b, q1), at(b, q0)], { scorch: .24, from: [sun, q0, Math.min(q1, q0 + 900)] });
    }
    if (i % 8 === 7) await breathe();
  }
  // The sun: four quarters of maple inside a brass ring that is four fifths complete.
  const disc = (ctx, q) => { ctx.beginPath(); ctx.arc(...sun, q, 0, 7); };
  x.save(); disc(x, R - 4); x.clip();
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .6; piece(i % 2 ? 'holly' : 'maple', a + .78, [sun, [sun[0] + Math.cos(a) * 900, sun[1] + Math.sin(a) * 900], [sun[0] + Math.cos(a + .78) * 1200, sun[1] + Math.sin(a + .78) * 1200], [sun[0] + Math.cos(a + 1.5708) * 900, sun[1] + Math.sin(a + 1.5708) * 900]], { scorch: .06 }); }
  x.restore();
  const brass = (draw, width) => {
    x.strokeStyle = 'rgba(26,12,8,.7)'; x.lineWidth = width + 5; x.lineCap = 'butt'; draw(x); x.stroke();
    x.strokeStyle = '#dcae58'; x.lineWidth = width; draw(x); x.stroke();
    m.strokeStyle = 'rgb(0,78,235)'; m.lineWidth = width; m.lineCap = 'butt'; draw(m); m.stroke();
  };
  x.strokeStyle = 'rgba(26,12,8,.6)'; x.lineWidth = 40; disc(x, R); x.stroke();
  patterns.wenge.setTransform(new DOMMatrix()); x.strokeStyle = patterns.wenge; x.lineWidth = 34; disc(x, R); x.stroke();
  brass(ctx => { ctx.beginPath(); ctx.arc(...sun, R, -1.5708, -1.5708 + 6.2832 * .8); }, 26);

  // Dunes behind the stairs.
  const dune = (y, amp, wood, shift) => {
    const top = u => y + Math.sin(u / 520 + shift) * amp + Math.sin(u / 210 + shift * 2) * amp * .25;
    for (let u = -200; u < W; u += 420) { const pts = []; for (let i = 0; i <= 12; i++) pts.push([u + i * 35, top(u + i * 35)]); pts.push([u + 420, H + 20], [u, H + 20]); piece(wood[((u + 200) / 420) % wood.length | 0], -.06 + Math.cos(u / 520 + shift) * .22, pts, { scorch: .4 }); }
  };
  dune(1500, 70, ['cherry', 'padauk', 'cherry'], .4); dune(1690, 60, ['walnut', 'cherry', 'teak'], 2.2);
  await breathe();

  // Five steps. The first four carry a brass tick; the fifth has only the drill mark.
  const left = 190, run = 545, tops = [2010, 1860, 1710, 1560, 1290];
  for (let i = 0; i < 5; i++) {
    const a = left + i * run, b = i === 4 ? W + 20 : a + run, y = tops[i];
    piece(['oak', 'teak', 'oak', 'teak', 'maple'][i], 0, [[a, y], [b, y], [b, y + 64], [a, y + 64]], { scorch: .05 });
    piece(i % 2 ? 'wenge' : 'walnut', 1.5708, [[a, y + 64], [b, y + 64], [b, H + 20], [a, H + 20]], { scorch: .5 });
    const tx = a + (Math.min(b, W) - a) / 2, ty = y + 190;
    if (i < 4) brass(ctx => { ctx.beginPath(); ctx.moveTo(tx - 52, ty + 2); ctx.lineTo(tx - 14, ty + 42); ctx.lineTo(tx + 58, ty - 46); }, 17);
    else { x.strokeStyle = 'rgba(240,206,150,.5)'; x.lineWidth = 3; x.setLineDash([14, 12]); x.beginPath(); x.arc(tx, ty, 58, 0, 7); x.stroke(); x.setLineDash([]); }
  }
  piece('wenge', 0, [[-20, 2150], [left, 2150], [left, H + 20], [-20, H + 20]], { scorch: .2 });

  // The dingo, on the fourth step.
  const s = 3.3, ox = left + 3 * run - 92, oy = tops[3], map = ([px, py]) => [ox + px * s, oy - py * s];
  for (const [wood, angle, pts] of P.dingo) piece(wood, -angle, pts.map(map), { scorch: .22 });
  const [ex, ey] = map(P.eye); x.fillStyle = '#1c100c'; x.beginPath(); x.ellipse(ex, ey, 10, 8, .4, 0, 7); x.fill(); x.fillStyle = '#f5ead2'; x.beginPath(); x.arc(ex + 3, ey - 3, 2.6, 0, 7); x.fill();

  const group = new THREE.Group(), finish = texture(f, { srgb: false });
  group.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: texture(c, { anisotropy: 16 }), roughnessMap: finish, metalnessMap: finish, roughness: 1, metalness: 1, clearcoat: .05, clearcoatRoughness: .5 }), { cast: false, at: [0, 0, .05] }));
  group.add(mesh(frameGeometry(w, h, [[0, .05], [0, .068], [.022, .068], [.022, .058], [.028, .058], [.028, .074], [.07, .074], [.076, .068], [.076, 0]]), new THREE.MeshStandardMaterial({ color: '#2b1b15', roughness: .38 })));
  return { group, w, h, front: .06, animated: false };
}
