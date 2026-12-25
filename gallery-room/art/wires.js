// Party Line: a screenprint. The sky is one pull of a squeegee with three inks in it.
import { canvas, rng, makeNoise } from '../kit.js';
import { printed, hang } from '../media.js';

export async function build(tools) {
  const W = 2600, H = 1820, [c, x] = canvas(W, H), r = rng(52), n = makeNoise(52), M = 90;
  x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, W, H);
  const sky = x.createLinearGradient(0, M, 0, H - M); sky.addColorStop(0, '#0f5c73'); sky.addColorStop(.42, '#4aa3a2'); sky.addColorStop(.62, '#f3c46b'); sky.addColorStop(.86, '#ee6a45'); sky.addColorStop(1, '#c93f3d'); x.fillStyle = sky; x.fillRect(M, M, W - M * 2, H - M * 2 - 90);
  x.save(); x.beginPath(); x.rect(M, M, W - M * 2, H - M * 2 - 90); x.clip();
  x.fillStyle = '#fbe6b0'; x.beginPath(); x.arc(W * .30, H * .615, 175, 0, 7); x.fill();
  // Clouds are only dots.
  x.fillStyle = '#f7e8c6'; for (let y = 0; y < 190; y++) for (let i = 0; i < 270; i++) { const px = M + i * 9.4 + (y % 2) * 4.7, py = M + y * 8.2, k = n.fbm(px / 620, py / 170 + 3, 4) * 2.1 - .16 - Math.abs(py / H - .36) * 1.3; if (k > 0) { x.beginPath(); x.arc(px, py, Math.min(5.6, k * 9), 0, 7); x.fill(); } }
  const ink = '#13212b', hill = (y, a, s, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 130; i++) x.lineTo(i / 130 * W, y + n(i / 130 * 4 + s, s) * a - Math.abs(n(i * .7, s)) * 12); x.lineTo(W, H); x.fill(); };
  hill(H * .74, 120, 4, '#a5403f'); hill(H * .82, 90, 9, '#5c2a3a'); hill(H * .905, 50, 15, ink);
  // Poles march off to the left; the wires sag between them.
  const poles = [[W * .845, H * 1.0, 1], [W * .53, H * .945, .60], [W * .355, H * .92, .38], [W * .255, H * .905, .25], [W * .195, H * .90, .165]], arms = [[-.17, 0], [-.10, 0], [.10, 0], [.17, 0], [-.13, .10], [.13, .10]], tip = (p, a) => [p[0] + a[0] * 1500 * p[2], p[1] - (1420 - a[1] * 1150) * p[2]];
  x.strokeStyle = x.fillStyle = ink; x.lineCap = 'round';
  const perch = []; for (let i = 0; i < poles.length; i++) { const q = poles[i], next = i ? poles[i - 1] : [W * 1.42, H * 1.12, 1.75]; for (const [k, a] of arms.entries()) { const [ax, ay] = tip(q, a), [bx, by] = tip(next, a), sag = (190 + k * 9) * next[2]; x.lineWidth = Math.max(1.6, 6.5 * (q[2] + next[2]) / 2); x.beginPath(); for (let j = 0; j <= 40; j++) { const t = j / 40, px = ax + (bx - ax) * t, py = ay + (by - ay) * t + sag * 4 * t * (1 - t); x.lineTo(px, py); if (i === 1 && j > 4 && j < 37 || i === 0 && j < 14 && j > 2) perch.push([px, py, q[2] + (next[2] - q[2]) * t, k]); } x.stroke(); } }
  for (const [px, py, k] of poles) { x.beginPath(); x.moveTo(px - 21 * k, py); x.lineTo(px - 14 * k, py - 1560 * k); x.lineTo(px + 14 * k, py - 1560 * k); x.lineTo(px + 21 * k, py); x.fill(); for (const [y, l] of [[1400, 300], [1285, 235]]) { x.save(); x.translate(px, py - y * k); x.rotate(.012); x.fillRect(-l * k, 0, l * 2 * k, 30 * k); x.restore(); } for (const a of arms) { const [ax, ay] = tip([px, py, k], a); x.beginPath(); x.ellipse(ax, ay + 8 * k, 12 * k, 25 * k, 0, 0, 7); x.fill(); } x.lineWidth = 9 * k; x.beginPath(); x.moveTo(px - 230 * k, py - 1392 * k); x.lineTo(px, py - 1190 * k); x.lineTo(px + 230 * k, py - 1392 * k); x.stroke(); }
  const bird = (px, py, s, flip, col) => { x.save(); x.translate(px, py); x.scale(flip * s, s); x.fillStyle = col; x.beginPath(); x.moveTo(-26, 26); x.quadraticCurveTo(-20, -8, 2, -30); x.quadraticCurveTo(4, -48, 20, -48); x.quadraticCurveTo(33, -47, 35, -37); x.lineTo(48, -33); x.lineTo(34, -29); x.quadraticCurveTo(36, -8, 14, 2); x.lineTo(2, 3); x.lineTo(-18, 30); x.fill(); x.restore(); };
  let last = [0, 0]; perch.sort((a, b) => a[3] - b[3] || a[0] - b[0]).forEach(([px, py, k, wire]) => { if (Math.hypot(px - last[0], py - last[1]) < 56 * k || r() < [.35, .5, .72, .62, .8, .7][wire]) return; last = [px, py]; bird(px, py - 3 * k, 1.35 * k * r.range(.85, 1.1), r() < .5 ? -1 : 1, perch.length && r() < .035 ? '#f3c46b' : ink); });
  for (let i = 0; i < 13; i++) { const px = W * r.range(.36, .62), py = H * r.range(.14, .32), s = r.range(.5, 1.1); x.strokeStyle = ink; x.lineWidth = 9 * s; x.beginPath(); x.moveTo(px - 42 * s, py - 14 * s); x.quadraticCurveTo(px - 16 * s, py - 20 * s, px, py); x.quadraticCurveTo(px + 16 * s, py - 20 * s, px + 42 * s, py - 10 * s); x.stroke(); }
  x.restore();
  // Ink never covers paper perfectly.
  x.fillStyle = '#f3ecdc'; for (let i = 0; i < 5200; i++) { x.globalAlpha = r.range(.15, .7); const s = r() ** 3 * 4 + .6; x.fillRect(M + r() * (W - M * 2), M + r() * (H - M * 2 - 90), s, s); } x.globalAlpha = 1;
  x.fillStyle = '#4c473d'; x.font = 'italic 500 40px "Schibsted Grotesk", Arial'; x.fillText('4/50', M + 6, H - 88); x.textAlign = 'center'; x.fillText('Party Line', W / 2, H - 88);
  const w = 2.45, h = w * H / W; return { ...hang(tools, printed(tools, c, { size: [w, h], rough: .78, tooth: .8 }), w, h, { frame: 'box', wood: 'white', mat: .09, pane: true }), animated: false };
}
