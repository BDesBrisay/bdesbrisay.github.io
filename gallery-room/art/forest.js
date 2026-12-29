// Candlestick Forest: a price chart that has been left to grow for a year.
import * as THREE from 'three';
import { canvas, rng, makeNoise, mix } from '../kit.js';
import { oil, hang, plane } from '../media.js';

export async function build(tools) {
  const W = 1200, H = 760, [c, x] = canvas(W, H), r = rng(19), n = makeNoise(19);
  const sky = x.createLinearGradient(0, 0, 0, H * .66); sky.addColorStop(0, '#1d3b46'); sky.addColorStop(.45, '#5f8f83'); sky.addColorStop(.8, '#d8cf9a'); sky.addColorStop(1, '#f2d9a0'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = '#f9eec6'; x.beginPath(); x.arc(W * .66, H * .47, 40, 0, 7); x.fill();
  const water = x.createLinearGradient(0, H * .64, 0, H); water.addColorStop(0, '#cfc592'); water.addColorStop(.25, '#5d7f70'); water.addColorStop(1, '#12262a'); x.fillStyle = water; x.fillRect(0, H * .64, W, H * .36);
  // Three rows of trunks, the far ones lost in mist. Each row is one random walk.
  const rows = [{ k: 46, base: .645, tall: .16, wide: .3, mist: .66 }, { k: 26, base: .69, tall: .25, wide: .34, mist: .34 }, { k: 13, base: .79, tall: .40, wide: .36, mist: .04 }];
  for (const [i, q] of rows.entries()) {
    let v = .42; const step = W / q.k;
    for (let j = 0; j < q.k; j++) {
      const go = r.gauss() * .15 + .012 + (j % 7 === 5 ? -.12 : 0), next = Math.min(.95, Math.max(.12, v + go)), up = next >= v, cx = (j + .5) * step + r.gauss() * 3, base = H * q.base, lift = H * q.tall, top = base - lift * (.35 + Math.max(v, next)), foot = base - lift * Math.min(v, next) * .55, w = step * q.wide * (i === 2 ? 1 : 1.1);
      const lit = up ? ['#6fc07e', '#1f7f55', '#0c3b30'] : ['#e58a5c', '#b23f2b', '#4f1a1b'], fog = (a, k) => { x.globalAlpha = k; x.fillStyle = a; };
      const grad = x.createLinearGradient(cx - w, 0, cx + w, 0); grad.addColorStop(0, lit[2]); grad.addColorStop(.55, lit[1]); grad.addColorStop(1, lit[0]);
      const draw = flip => { const y0 = flip ? base + (base - foot) * .4 : top, hh = (foot - top) * (flip ? .8 : 1); x.fillStyle = '#1b2622'; x.fillRect(cx - w * .10, flip ? base : top - lift * .2, w * .2, flip ? lift * .95 : base - top + lift * .2); x.fillStyle = grad; x.fillRect(cx - w, y0, w * 2, hh); };
      x.globalAlpha = .34; draw(true); x.globalAlpha = 1; draw(false);
      fog(i ? '#b9c3a0' : '#dfd3a0', q.mist); x.fillRect(cx - w - 2, top - lift * .22, w * 2 + 4, base - top + lift * .24); x.globalAlpha = 1; v = next;
    }
    const m = x.createLinearGradient(0, H * (q.base - .09), 0, H * (q.base + .04)); m.addColorStop(0, '#e9dcaa00'); m.addColorStop(.7, `rgba(233,220,170,${.55 - i * .2})`); m.addColorStop(1, '#e9dcaa00'); x.fillStyle = m; x.fillRect(0, H * (q.base - .09), W, H * .13);
  }
  x.globalAlpha = .5; for (let i = 0; i < 90; i++) { const y = H * mix(.68, 1, r() ** .8), l = r.range(20, 160) * (y / H); x.fillStyle = r() > .5 ? '#e6d8a2' : '#0d2024'; x.fillRect(r() * W, y, l, r.range(1, 3.5)); } x.globalAlpha = 1;
  const material = await oil(tools, c, { seed: 4, px: tools.small ? 2048 : 3584, ground: '#7a6a45', relief: 1.25, jitter: .075, flow: (u, v, q) => v > .64 ? q(u * 3, v * 9) * .25 : v < .5 ? q(u * 2.2, v * 2.6) * 1.4 : Math.PI / 2 + q(u * 5, v * 3) * .4, layers: [[9000, .055, .016], [30000, .030, .0085], [70000, .017, .0045]] });
  // One forest over three tall canvases.
  const w = 1.03, h = w * 3 * H / W, group = new THREE.Group(); let one;
  for (let s = 0; s < 3; s++) { const sheet = plane(w, h), uv = sheet.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + s) / 3); one = hang(tools, material, w, h, { frame: 'tray', wood: 'black', sheet }); one.group.position.x = (s - 1) * (one.w + .07); group.add(one.group); }
  return { group, w: one.w * 3 + .14, h: one.h, front: .06, animated: false };
}
