// Fifty-One Percent: a flag made of ballots and newsprint, sealed in hot wax.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, rbox, breathe } from '../kit.js';
import { plane } from '../media.js';

export async function build({ matter, bin }) {
  const W = 2600, H = 1560, w = 3.0, h = w * H / W, [c, x] = canvas(W, H), [k, y] = canvas(W / 2, H / 2), r = rng(51), n = makeNoise(51), names = ['Measure 4, library roof', 'Bike lane, Pearl Street', 'School board, seat 3', 'Water district', 'Measure 11, dog park', 'City council, at large', 'Bond for the bridge', 'County clerk'];
  x.fillStyle = '#d9cdb2'; x.fillRect(0, 0, W, H); y.fillStyle = '#444'; y.fillRect(0, 0, W / 2, H / 2); y.scale(.5, .5);
  const scrap = (px, py, a, bw, bh, col, kind, lift) => {
    for (const q of [x, y]) { q.save(); q.translate(px, py); q.rotate(a); q.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.lineTo(i * bw / 2 + r.gauss() * 5, j * bh / 2 + r.gauss() * 4); q.closePath(); q.clip(); }
    y.fillStyle = `rgb(${lift},${lift},${lift})`; y.fillRect(-bw, -bh, bw * 2, bh * 2); x.fillStyle = col; x.fillRect(-bw, -bh, bw * 2, bh * 2); x.fillStyle = '#1d1a18';
    if (kind === 0) { x.font = '700 24px "Schibsted Grotesk", Arial'; const t = r.pick(names); x.fillText(t, -bw / 2 + 18, -bh / 2 + 36); for (let i = 0; i < 6; i++) { const v = -bh / 2 + 66 + i * 34; x.lineWidth = 2.5; x.strokeStyle = '#1d1a18'; x.beginPath(); x.ellipse(-bw / 2 + 34, v, 13, 9, 0, 0, 7); x.stroke(); if (r() < .3) { x.fill(); } x.font = '400 20px "Schibsted Grotesk", Arial'; x.fillText(['Yes', 'No', 'Undecided', 'Write-in', 'Yes, but', 'None of these'][i], -bw / 2 + 60, v + 7); } }
    else { x.globalAlpha = .72; for (let col_ = 0; col_ < bw / 116; col_++) for (let l = 0; l < bh / 11; l++) { let at = -bw / 2 + 12 + col_ * 116; const end = at + 100 - (l % 9 === 8 ? 44 : 0); while (at < end) { const s = r.range(5, 20); x.fillRect(at, -bh / 2 + 12 + l * 11, Math.min(s, end - at), 4.4); at += s + 4; } } x.globalAlpha = 1; if (r() < .4) { x.font = '800 48px "Schibsted Grotesk", Arial'; x.fillStyle = col; x.fillRect(-bw / 2, -bh / 2, bw, 64); x.fillStyle = '#1d1a18'; x.fillText(r.pick(['Turnout up', 'Too close', 'Recount', 'It passed']), -bw / 2 + 14, -bh / 2 + 50); } }
    for (const q of [x, y]) q.restore();
  };
  for (let i = 0; i < 210; i++) { scrap(r() * W, r() * H, r.gauss() * .12, r.range(200, 330), r.range(200, 300), r.pick(['#ece2c9', '#e2d5b6', '#f1ead8', '#d8ccb0']), i % 2, 70 + i / 210 * 60); if (i % 20 === 0) await breathe(); }
  // Stripes: more paper, dyed. You can still read it.
  const sh = H / 13, cw = W * .40, ch = sh * 7; x.globalCompositeOperation = 'multiply';
  for (let s = 0; s < 13; s++) { const red = s % 2 === 0; for (let px = s < 7 ? cw : 0; px < W;) { const l = r.range(120, 330), v = s * sh + sh / 2; x.save(); x.translate(px + l / 2, v + r.gauss() * 3); x.rotate(r.gauss() * .008); x.fillStyle = red ? r.pick(['#c8332a', '#b62823', '#d3483a', '#a9221f']) : r.pick(['#f6eedb', '#efe3c6', '#faf4e6']); x.globalAlpha = red ? .90 : .55; x.fillRect(-l / 2 - 5, -sh / 2 - 2, l + 10, sh + 3); x.restore(); y.fillStyle = `rgba(255,255,255,${.05 + r() * .10})`; y.fillRect(px, s * sh + 3, l, sh - 6); px += l; } }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { x.globalAlpha = .93; x.fillStyle = r.pick(['#1f3766', '#263f74', '#192d57', '#2d4a80']); x.fillRect(i * cw / 6 - 3 + r.gauss() * 3, j * sh - 2, cw / 6 + 7, sh + 5); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  const star = (q, px, py, s, a) => { q.beginPath(); for (let i = 0; i < 10; i++) { const t = a + i * Math.PI / 5 - Math.PI / 2, m = i % 2 ? s * .42 : s; q.lineTo(px + Math.cos(t) * m, py + Math.sin(t) * m); } q.fill(); };
  for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) { const px = (i + (j % 2 ? 1 : .5)) * cw / 6, py = (j + .75) * ch / 9.5, a = r.gauss() * .14; x.fillStyle = '#f3ead4'; star(x, px, py, 40, a); y.fillStyle = '#d5d5d5'; star(y, px, py, 40, a); }
  const face = matter.make({ size: [w, h], px: [3072, 1844], wrap: false, uniforms: { pic: texture(c), high: texture(k, { srgb: false }) }, tools: 'uniform sampler2D pic, high;', code: `
      vec2 p = u * M; float pool = fbm(p * 5., vec2(999.), 5), brush = fbm(vec2(p.x * 9., p.y * 60.), vec2(999.), 4), bead = smoothstep(.62, .85, gn(p * 34., vec2(999.))); vec2 bend = .0010 * vec2(gn(p * 40., vec2(999.)), gn(p * 40. + 5., vec2(999.)));
      c = texture2D(pic, u + bend).rgb; float thick = sat(.30 + .55 * pool); c = mix(c, vec3(.86, .74, .50), thick * .20); c *= .97 + .05 * brush; float drip = smoothstep(.6, .9, gn(vec2(p.x * 16., p.y * 1.3), vec2(999.))) * smoothstep(.8, 0., u.y); c = mix(c, vec3(.90, .81, .60), drip * .22 + bead * .12);
      r = .34 + .10 * brush; h = .0050 * texture2D(high, u).r + .0016 * pool + .0009 * brush + .0011 * bead + .0024 * drip;` }, bin), group = new THREE.Group();
  group.add(mesh(rbox(w, h, .055, .006), matter.wear('wood', { color: '#8f6b44' }), { at: [0, 0, .038] })); group.add(mesh(plane(w - .006, h - .006, 48, 30), matter.wear(face, { bump: 1.2, clearcoat: .55, clearcoatRoughness: .30 }), { cast: false, at: [0, 0, .0665] }));
  return { group, w, h, front: .07, animated: false };
}
