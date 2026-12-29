// Query: a great deal of sea, and one bottle with a note in it.
import * as THREE from 'three';
import { canvas, makeNoise, clamp, mix, smooth, mesh } from '../kit.js';
import { oil, many } from '../media.js';

export async function build(tools) {
  const W = 1500, H = 960, [c, x] = canvas(W, H), n = makeNoise(210), img = x.createImageData(W, H), d = img.data, hz = .235, C = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), deep = C('#06243a'), body = C('#0f5a72'), thin = C('#3fa99c'), foam = C('#eaf3ea'), high = C('#2c4a63'), low = C('#f2b981'), rose = C('#c98486'), put = (i, a, b, k) => { for (let q = 0; q < 3; q++) d[i + q] = mix(a[q], b[q], k); };
  // A swell that stretches and flattens towards the horizon.
  const wave = (X, Z) => { const a = Math.sin(Z * 1.25 + n(X * .35, Z * .22) * 2.6) * .5 + Math.sin(Z * 2.9 + X * .5 + n(X * .8, Z * .6) * 2) * .24 + n.fbm(X * 1.1, Z * 1.6, 4) * .52; return 1 - Math.abs(a) * 1.05; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W, v = j / H, p = (j * W + i) * 4; d[p + 3] = 255; if (v < hz) { const t = v / hz, cloud = clamp(n.fbm(u * 3.2, v * 15 + 4, 4) * 1.5 + .12); put(p, high, rose, smooth(.15, .75, t)); put(p, [d[p], d[p + 1], d[p + 2]], low, smooth(.55, 1, t) * (1 - Math.abs(u - .66) * .9)); put(p, [d[p], d[p + 1], d[p + 2]], [58, 66, 88], cloud * .62 * (1 - t * .4)); continue; }
    const k = (v - hz) / (1 - hz), Z = 7.5 / (k + .055), X = (u - .5) * (.7 + Z * .9), e = .012 + Z * .012, s = wave(X, Z), slope = (wave(X, Z + e) - s) / e, near = smooth(0, .5, k); put(p, deep, body, clamp(.42 + slope * .30 * near + (1 - near) * .22)); const crest = smooth(.72, .98, s) * near; put(p, [d[p], d[p + 1], d[p + 2]], thin, crest * .72); put(p, [d[p], d[p + 1], d[p + 2]], foam, smooth(.945, 1, s + n(X * 9, Z * 9) * .10) * near * .85); const path = Math.exp(-(((u - .66) / (.05 + k * .22)) ** 2)) * smooth(.05, .8, n(X * 5, Z * 9) + .45 - k * .5) * (1 - k * .8); put(p, [d[p], d[p + 1], d[p + 2]], low, path * .8); }
  x.putImageData(img, 0, 0);
  // The bottle, riding up the face of a wave.
  x.save(); x.translate(W * .335, H * .665); x.rotate(-.62); const g = x.createLinearGradient(0, -22, 0, 24); g.addColorStop(0, '#d9f2cf'); g.addColorStop(.35, '#4f9a72'); g.addColorStop(1, '#0f3d35'); x.fillStyle = '#04202c88'; x.beginPath(); x.ellipse(-4, 27, 84, 13, 0, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.moveTo(-66, -20); x.lineTo(16, -20); x.quadraticCurveTo(34, -18, 40, -8); x.lineTo(74, -7); x.lineTo(74, 8); x.lineTo(40, 9); x.quadraticCurveTo(34, 20, 16, 22); x.lineTo(-66, 22); x.quadraticCurveTo(-78, 0, -66, -20); x.fill(); x.fillStyle = '#c98f55'; x.fillRect(72, -7, 16, 14); x.fillStyle = '#fbf1d6'; x.beginPath(); x.roundRect(-48, -9, 66, 20, 8); x.fill(); x.fillStyle = '#d94a35'; x.fillRect(-20, -9, 9, 20); x.fillStyle = '#ffffffcc'; x.fillRect(-52, -17, 60, 4); x.restore(); x.strokeStyle = '#eef6ee'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(W * .335 - 80, H * .665 + 66); x.quadraticCurveTo(W * .335 - 10, H * .665 + 54, W * .335 + 70, H * .665 - 6); x.stroke();
  const paint = await oil(tools, c, { seed: 31, px: tools.small ? 2048 : 3584, ground: '#12394a', relief: 1.45, jitter: .075, flow: (u, v, q) => v < hz ? q(u * 2, v * 6) * .35 : q(u * 3, v * 5) * .75, layers: [[7000, .060, .017], [30000, .030, .0085], [90000, .015, .0038]] });
  // Seen through a porthole: a round panel, a cast brass ring and its bolts.
  const w = 2.85, h = w * H / W, R = .86, at = [-.30, -.02], group = new THREE.Group(), round = new THREE.RingGeometry(.0001, R, 120, 18), uv = round.attributes.uv, p = round.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at[0] + p.getX(i)) / w + .5, (at[1] + p.getY(i)) / h + .5);
  const brass = tools.matter.wear('cast', { color: '#c4934c', metalness: .86, rough: .62 }), ring = [[.17, 0], [.17, .05], [.155, .075], [.13, .085], [.05, .085], [.035, .098], [.015, .098], [.002, .085], [-.004, .03]].map(([a, b]) => new THREE.Vector2(R + a, b));
  group.add(mesh(round, paint, { cast: false, at: [0, 0, .032] }), mesh(new THREE.LatheGeometry(ring, 160).rotateX(Math.PI / 2), brass));
  group.add(many(new THREE.SphereGeometry(.026, 24, 12, 0, 7, 0, Math.PI / 2).rotateX(Math.PI / 2), brass, 10, (i, set) => { const a = (i + .5) / 10 * Math.PI * 2; set({ at: [Math.cos(a) * (R + .092), Math.sin(a) * (R + .092), .084], size: [1, 1, .7] }); }));
  return { group, w: (R + .17) * 2, h: (R + .17) * 2, front: .10, animated: false };
}
