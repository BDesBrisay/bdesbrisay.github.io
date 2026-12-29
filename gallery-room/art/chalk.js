// Show Your Work: a slate where five bad questions turn into one good one.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, rbox } from '../kit.js';
import { hang } from '../media.js';

export async function build(tools) {
  const { matter, bin } = tools, W = 2600, H = 1720, w = 2.9, h = w * H / W, [c, x] = canvas(W, H), r = rng(70), n = makeNoise(70), chalk = '#fff';
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  // Ghosts of last week, never quite wiped off.
  x.filter = 'blur(7px)'; x.fillStyle = '#ffffff20'; x.font = 'italic 500 120px "Schibsted Grotesk", Arial'; ['due Monday', 'x = 14', 'photosynthesis', '1848'].forEach((t, i) => { x.save(); x.translate(200 + i * 560, 420 + (i % 3) * 460); x.rotate(-.06); x.fillText(t, 0, 0); x.restore(); }); for (let i = 0; i < 15; i++) { x.strokeStyle = `rgba(255,255,255,${r.range(.03, .10)})`; x.lineWidth = r.range(90, 190); x.beginPath(); const a = r() * H; x.moveTo(-100, a); x.bezierCurveTo(W * .3, a + r.gauss() * 260, W * .6, a + r.gauss() * 260, W + 100, a + r.gauss() * 200); x.stroke(); } x.filter = 'none';
  const write = (t, px, py, s, col = chalk, a = 0) => { x.save(); x.translate(px, py); x.rotate(a - .008); x.fillStyle = col; x.font = `italic 500 ${s}px "Schibsted Grotesk", Arial`; let at = 0; for (const l of t) { x.save(); x.translate(at, r.gauss() * s * .016); x.rotate(r.gauss() * .022); x.fillText(l, 0, 0); x.restore(); at += x.measureText(l).width; } x.restore(); return at; };
  const stroke = (pts, wide = 9, col = chalk) => { x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { x.lineWidth = wide * r.range(.7, 1.2); x.beginPath(); x.moveTo(...pts[i - 1]); x.lineTo(...pts[i]); x.stroke(); } }, curve = (f, m = 60) => Array.from({ length: m + 1 }, (_, i) => f(i / m));
  write('Topic: volcanoes', 130, 200, 96); stroke(curve(t => [130 + t * 700, 236 + n(t * 5, 1) * 8]), 8);
  ['volcano', 'volcano facts', 'why volcano', 'biggest volcano ever', 'can you stop a volcano'].forEach((t, i) => { const py = 400 + i * 150, l = write(t, 170, py, 82); stroke(curve(q => [150 + q * (l + 40), py - 30 + n(q * 7, i * 3) * 15]), 10); stroke(curve(q => [165 + q * (l + 10), py - 14 + n(q * 7, i * 3 + 9) * 17]), 8); });
  // The good one, boxed twice.
  const gold = '#ffd400'; write('What tells us a volcano', 150, 1280, 112, gold); write('is about to erupt?', 150, 1420, 112, gold); for (const g of [0, 15]) stroke(curve(t => { const q = t * 4, i = Math.floor(q) % 4, f = q % 1, P = [[90 - g, 1150 - g], [1480 + g, 1130 - g], [1500 + g, 1490 + g], [80 - g, 1500 + g]], A = P[i], B = P[(i + 1) % 4]; return [A[0] + (B[0] - A[0]) * f + n(t * 20, g) * 9, A[1] + (B[1] - A[1]) * f + n(t * 20, g + 5) * 9]; }, 120), 8, gold);
  // And the drawing that goes with it.
  const X = 1950, Y = 1240; stroke(curve(t => [1470 + t * 440 + n(t * 9, 2) * 12, Y - 640 * t ** 2.1]), 12); stroke(curve(t => [2030 + t * 440 + n(t * 9, 6) * 12, Y - 640 * (1 - t) ** 2.1]), 12); stroke(curve(t => [1390 + t * 1130, Y + 12 + n(t * 6, 8) * 9]), 10); for (const s of [-1, 1]) stroke(curve(t => [X + 20 + s * (26 + 30 * Math.max(0, t - .7)), Y - 60 - t * 580]), 8, '#ff5a3c'); stroke(curve(t => [X + 20 + Math.cos(t * 6.3) * 190, Y + 150 + Math.sin(t * 6.3) * 88]), 10, '#ff5a3c'); for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = r() ** .5; stroke([[X + 20 + Math.cos(a) * d * 160, Y + 150 + Math.sin(a) * d * 66], [X + 50 + Math.cos(a) * d * 160, Y + 138 + Math.sin(a) * d * 66]], 7, '#ff5a3c'); }
  for (let i = 0; i < 7; i++) stroke(curve(t => [X + 20 + (i - 3) * 34 + Math.sin(t * 7 + i) * (20 + t * 46) + (i - 3) * t * 46, Y - 660 - t * (190 + (i % 3) * 60)], 34), 8);
  const note = (t, px, py, tx, ty) => { write(t, px, py, 64); stroke(curve(q => [px - 24 + (tx - px + 24) * q, py - 20 + (ty - py + 20) * q + Math.sin(q * 3.1) * 22], 24), 6); }; note('gas', 2270, 470, 2070, 540); note('swelling', 2270, 830, 2200, 1010); note('small quakes', 2150, 1520, 2060, 1420);
  const face = matter.make({ size: [w, h], px: [3072, 2032], wrap: false, uniforms: { mark: texture(c) }, tools: 'uniform sampler2D mark;', code: `
      vec2 p = u * M; vec3 m = texture2D(mark, u).rgb; float on = max(m.r, max(m.g, m.b)), grain = .5 + .5 * gn(p * 640., vec2(9999.)), coarse = .5 + .5 * gn(p * 210., vec2(9999.)), dust = fbm(p * vec2(2., 3.), vec2(999.), 5), cleft = fbm(p * vec2(5., 16.), vec2(999.), 5);
      // Chalk only catches the high points of the slate.
      float held = smoothstep(.36, .74, on * (.36 + .52 * grain + .42 * coarse)) * smoothstep(.03, .30, on) + on * .10; vec3 slate = vec3(.030, .036, .038) * (1. + .5 * cleft + .22 * grain) + vec3(.020) * sat(.5 + dust); vec3 tint = m / max(on, .001);
      c = mix(slate, tint * vec3(.86, .86, .83), sat(held) * .92); r = .80 + .1 * held; h = .0004 * cleft + .00007 * grain + .00022 * held * grain;` }, bin);
  const out = hang(tools, matter.wear(face), w, h, { frame: 'gilt', wood: 'oak' }), oak = matter.wear('wood', { color: '#a87b48' }); out.group.add(mesh(rbox(1.5, .03, .13, .008), oak, { at: [-.3, -out.h / 2 - .005, .10] }), mesh(rbox(1.5, .022, .016, .005), oak, { at: [-.3, -out.h / 2 + .016, .157] }));
  [['#f6f3ea', -.72, .10], ['#f6f3ea', -.55, .055], ['#ffd23c', -.33, .085], ['#ff6a4a', -.12, .07]].forEach(([col, px, l], i) => { const s = mesh(new THREE.CylinderGeometry(.0085, .0085, l, 16).rotateZ(Math.PI / 2), matter.wear('paper', { color: col, bump: 2 }), { at: [px, -out.h / 2 + .019, .10 + (i % 2) * .02] }); s.rotation.y = r.range(-.4, .4); out.group.add(s); });
  out.group.add(mesh(rbox(.20, .055, .065, .012), matter.wear('wood', { color: '#6a4a2e' }), { at: [.18, -out.h / 2 + .052, .10] }), mesh(rbox(.20, .026, .067, .008), matter.wear('weave', { color: '#4c4a48' }), { at: [.18, -out.h / 2 + .022, .10] }));
  return { ...out, h: out.h + .06, front: .1, animated: false };
}
