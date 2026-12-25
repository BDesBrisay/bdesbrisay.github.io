// As Built, As Found: one drawing of a beam, and one of what the beam had become.
import * as THREE from 'three';
import { canvas, rng, makeNoise } from '../kit.js';
import { printed, hang } from '../media.js';

function print(found) {
  const W = 1500, H = 2050, [c, x] = canvas(W, H), r = rng(found ? 9 : 4), n = makeNoise(found ? 9 : 4);
  x.fillStyle = '#efe9d9'; x.fillRect(0, 0, W, H);
  // The solution goes on with a wide brush, and stops where the brush stopped.
  for (let i = 0; i < 26; i++) { const y = 95 + i * 72, a = 70 + r() * 55, b = W - 70 - r() * 55; const g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, '#0f3d7acc'); g.addColorStop(.06, '#0c3269'); g.addColorStop(.94, '#0c3269'); g.addColorStop(1, '#0f3d7ab0'); x.fillStyle = g; x.beginPath(); x.moveTo(a, y); for (let q = 0; q <= 30; q++) x.lineTo(a + (b - a) * q / 30, y - 6 + n(q * .7, i) * 9); for (let q = 30; q >= 0; q--) x.lineTo(a + (b - a) * q / 30 + (q === 30 ? r() * 40 : 0), y + 82 + n(q * .8, i + 50) * 10); x.fill(); }
  const img = x.getImageData(0, 0, W, H), d = img.data; for (let i = 0, p = 0; i < H; i++) for (let j = 0; j < W; j++, p += 4) { const k = 1 + n.fbm(j / 210, i / 210, 4) * .28 + (r() - .5) * .05; d[p] *= k; d[p + 1] *= k; d[p + 2] *= .5 + k * .5; } x.putImageData(img, 0, 0);
  const wob = found ? 3.2 : 0; let wide = 3; const W2 = 1.75; x.strokeStyle = '#eef2ee'; x.fillStyle = '#eef2ee'; x.lineCap = 'round'; x.lineJoin = 'round';
  const line = (...p) => { x.lineWidth = wide * W2; x.beginPath(); for (let i = 0; i + 3 < p.length; i += 2) { const [ax, ay, bx, by] = p.slice(i, i + 4), k = Math.ceil(Math.hypot(bx - ax, by - ay) / 24); for (let j = 0; j <= k; j++) x.lineTo(ax + (bx - ax) * j / k + n(ax + j * .3, ay) * wob, ay + (by - ay) * j / k + n(ay + j * .3, ax + 7) * wob); } x.stroke(); };
  const say = (t, a, b, size = 34, font = '500') => { x.font = `${font} ${size}px "Schibsted Grotesk", Arial`; x.fillText(t, a, b); };
  const sag = found ? 26 : 0, L = 210, Rr = 1290, top = 760, bot = 1010, under = a => bot + sag * Math.sin((a - L) / (Rr - L) * Math.PI);
  // Two columns, one beam, and the steel inside.
  wide = 5; for (const s of [L, Rr - 200]) { line(s, 1700, s, bot, s, bot); line(s + 200, 1700, s + 200, bot); line(s - 70, 1700, s + 270, 1700, s + 270, 1790, s - 70, 1790, s - 70, 1700); line(s, top, s, 470); line(s + 200, top, s + 200, 470); }
  line(L, top, Rr, top); for (let a = L; a < Rr - 1; a += 60) line(a, under(a), a + 60, under(a + 60));
  wide = 2.4; for (const y of [top + 34, bot - 34, bot - 62]) for (let a = L + 24; a < Rr - 60; a += 60) line(a, y + (y > top + 60 ? under(a) - bot : 0), a + 60, y + (y > top + 60 ? under(a + 60) - bot : 0));
  for (let a = L + 40; a < Rr - 20; a += a < L + 330 || a > Rr - 330 ? 36 : 74) line(a, top + 26, a, under(a) - 26);
  for (const s of [L + 34, L + 100, L + 166, Rr - 166, Rr - 100, Rr - 34]) line(s, 480, s, 1690);
  for (const s of [L, Rr - 200]) for (let y = 1050; y < 1690; y += 62) line(s + 24, y, s + 176, y);
  wide = 2; line(L, 640, L + 0, 700); line(L + 200, 672, Rr - 200, 672); for (const a of [L + 200, Rr - 200]) { line(a, 650, a, 694); line(a - 11, 683, a + 11, 661); }
  x.textAlign = 'center'; say('6 100', W / 2, 655, 36); x.textAlign = 'left'; line(1370, top, 1370, bot); line(1350, top, 1390, top); line(1350, bot, 1390, bot); x.save(); x.translate(1420, 915); x.rotate(-Math.PI / 2); say('600', -28, 0, 34); x.restore();
  say(found ? 'As found' : 'As built', 170, 330, 92, '300'); say(found ? 'Beam B4, looking north, Tuesday' : 'Beam B4, elevation, 1:20', 174, 392, 34);
  if (found) {
    // What the site had done to it since.
    x.save(); for (let i = 0; i < 5; i++) { let a = 560 + i * 95 + r.gauss() * 20, b = under(a); wide = 6 - i % 3 * 1.6; const pts = [a, b]; for (let k = 0; k < 13 - i % 3 * 3; k++) { a += r.gauss() * 11 + (750 - a) * .03; b -= 14; pts.push(a, b); } line(...pts); } x.restore();
    x.globalAlpha = .28; for (let i = 0; i < 60; i++) { const a = 1010 + r.gauss() * 60, b = under(a); x.fillRect(a, b, r.range(1, 5), r.range(60, 420) * Math.exp(-((a - 1010) ** 2) / 9000)); } x.globalAlpha = 1;
    x.strokeStyle = '#f4b63f'; x.fillStyle = '#f4b63f'; wide = 7; x.lineWidth = 7; x.beginPath(); for (let a = 0; a < 7.1; a += .1) x.lineTo(735 + Math.cos(a) * (270 + a * 5), 925 + Math.sin(a) * (165 + a * 3)); x.stroke(); line(905, 1085, 985, 1210); x.font = 'italic 600 52px "Schibsted Grotesk", Arial'; x.fillText('26 mm. Call me.', 830, 1275);
  } else { wide = 2; line(735, 1015, 850, 1180, 1010, 1180); say('4 bars, 28 mm', 860, 1165, 34); say('Cover 40', 860, 1222, 34); }
  return c;
}
export async function build(tools) {
  const group = new THREE.Group(), w = 1.42, h = w * 2050 / 1500;
  [false, true].forEach((found, i) => { const one = hang(tools, printed(tools, print(found), { size: [w, h], tooth: .7 }), w, h, { frame: 'box', wood: 'oak', mat: .05 }); one.group.position.x = (i ? 1 : -1) * .89; group.add(one.group); });
  return { group, w: 3.4, h: h + .18, front: .06, animated: false };
}
