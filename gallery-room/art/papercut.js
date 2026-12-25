// Private Channel: nine sheets of cut paper in a deep, backlit box.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, mix, breathe } from '../kit.js';

const W = 3.1, H = 2.36, PX = 1536, PY = Math.round(PX * H / W), MOON = [.5, .335];

// A wolf mid-howl, facing right, in a 100-unit box with its feet at y = 0 (up is positive).
const WOLF = 'M79 113 L72 111 L64 104 L58 99 C55 101 50 103 44 102 L36 103 L43 95 L45 91 C41 88 38 84 36 79 L31 77 L34 73 C31 69 29 65 28 61 L23 58 L26 55 C22 48 18 41 15 33 C12 27 10 21 9 15 C3 14 -5 13 -12 9 C-19 5 -25 3 -29 -1 C-20 -1 -13 0 -6 1 C0 0 6 0 11 0 L33 0 C36 1 37 3 35 5 L29 6 C32 12 37 17 42 20 C43 14 43 8 43 3 L43 0 L55 0 C57 1 58 3 56 5 L52 6 C52 14 53 22 56 30 C60 38 63 46 63 54 L67 52 L65 58 C66 63 66 67 65 71 L69 71 L66 76 C67 81 69 85 72 89 L78 98 L77 101 L72 98 L77 106 Z';

export async function build({ still }) {
  const group = new THREE.Group(), r = rng(77), n = makeNoise(4), power = { value: 1 }, sheets = [];
  const fibre = (() => { const [c, x] = canvas(512, 512), img = x.createImageData(512, 512), q = rng(2); for (let i = 0; i < img.data.length; i += 4) { const k = (i / 4) % 512, j = (i / 4 / 512) | 0, v = 128 + n(k / 3, j / 3) * 26 + n(k / 26, j / 26) * 20 + (q() - .5) * 26; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); return c; })();
  const wolf = new Path2D(WOLF), mx = MOON[0] * PX, my = MOON[1] * PY;

  const pine = (x, px, py, s) => {
    x.moveTo(px - s * .025, py + 40); x.lineTo(px - s * .02, py - s * .12);
    const tiers = 9, L = [], R = [];
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, wide = s * .24 * (1 - t) ** .85 * r.range(.8, 1.15) + s * .012, y = py - s * (.1 + .84 * t);
      L.push([px - wide, y + s * .035 * r.range(.5, 1.6)], [px - wide * .42, y - s * .022]);
      R.push([px + wide * r.range(.86, 1.1), y + s * .035 * r.range(.5, 1.6)], [px + wide * .42, y - s * .022]);
    }
    for (const p of L) x.lineTo(...p);
    x.lineTo(px, py - s);
    for (const p of R.reverse()) x.lineTo(...p);
    x.lineTo(px + s * .02, py - s * .12); x.lineTo(px + s * .025, py + 40); x.closePath();
  };
  const ridge = (x, base, amp, scale, seed, bias = () => 0) => {
    x.moveTo(-20, PY + 20);
    const at = u => base - amp * (n(u * scale + seed, seed) + .45 * n(u * scale * 2.6 + seed, 3 + seed) + .2 * n(u * scale * 7 + seed, 9)) - bias(u);
    for (let i = -20; i <= PX + 20; i += 6) x.lineTo(i, at(i / PX) * PY);
    x.lineTo(PX + 20, PY + 20); x.closePath();
    return u => at(u) * PY;
  };

  // colours: [near the moon, far from it]
  async function sheet(z, colours, cut, reach = .95) {
    const [mask, m] = canvas(PX, PY);
    m.fillStyle = '#fff'; m.beginPath(); cut(m); m.fill('nonzero');
    const [c, x] = canvas(PX, PY);
    const g = x.createRadialGradient(mx, my, PY * .12, mx, my, PY * reach);
    g.addColorStop(0, colours[0]); g.addColorStop(1, colours[1]);
    x.fillStyle = g; x.fillRect(0, 0, PX, PY);
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = .32; x.fillStyle = x.createPattern(fibre, 'repeat'); x.fillRect(0, 0, PX, PY);
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0);
    // The cut edge catches the lamp: a thin bright rim where the sheet stops.
    const [e, y] = canvas(PX, PY);
    y.drawImage(mask, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = colours[2] || colours[0]; y.fillRect(0, 0, PX, PY);
    y.globalCompositeOperation = 'destination-out'; const dx = 1.6; y.drawImage(mask, dx, dx * 1.2);
    y.clearRect(0, 0, PX, 4); y.clearRect(0, 0, 4, PY);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = .55; x.drawImage(e, 0, 0);
    const [sh, s] = canvas(PX / 4, PY / 4); s.filter = 'blur(7px)'; s.drawImage(mask, 0, 0, PX / 4, PY / 4); s.filter = 'none';
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0a0a2a'; s.fillRect(0, 0, PX, PY);
    const order = sheets.length * 2 + 2;
    const mat = (map, opacity) => { const q = new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }); sheets.push(q); return q; };
    const under = mesh(new THREE.PlaneGeometry(W, H), mat(texture(sh), .5), { cast: false, receive: false, at: [0, -.012, z - .022] });
    const top = mesh(new THREE.PlaneGeometry(W, H), mat(texture(c), 1), { cast: false, receive: false, at: [0, 0, z] });
    under.renderOrder = order; top.renderOrder = order + 1;
    group.add(under, top);
    await breathe();
  }

  // The lamp and the moon.
  const [b, x] = canvas(768, 584), bx = MOON[0] * 768, by = MOON[1] * 584;
  let g = x.createRadialGradient(bx, by, 20, bx, by, 520);
  for (const [t, c] of [[0, '#ffe9dc'], [.16, '#ffc9bd'], [.34, '#f58d97'], [.58, '#b45c93'], [1, '#3f3f86']]) g.addColorStop(t, c);
  x.fillStyle = g; x.fillRect(0, 0, 768, 584);
  const back = new THREE.MeshBasicMaterial({ map: texture(b) }); back.userData.hot = 1.1; sheets.push(back);
  group.add(mesh(new THREE.PlaneGeometry(W, H), back, { cast: false, receive: false, at: [0, 0, .02] }));
  const [d, y] = canvas(640, 640);
  g = y.createRadialGradient(290, 290, 60, 320, 320, 300); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#ffeedd');
  y.fillStyle = g; y.beginPath(); y.arc(320, 320, 300, 0, 7); y.fill();
  y.globalCompositeOperation = 'source-atop'; y.fillStyle = '#f6d3c4';
  for (const [cx, cy, s] of [[230, 220, 62], [380, 300, 88], [270, 410, 50], [430, 440, 36], [190, 330, 30], [345, 165, 27]]) { y.globalAlpha = .5; y.beginPath(); y.arc(cx, cy, s, 0, 7); y.fill(); }
  const disc = new THREE.MeshBasicMaterial({ map: texture(d), transparent: true, depthWrite: false }); disc.userData.hot = 1.35; sheets.push(disc);
  const moon = mesh(new THREE.PlaneGeometry(.78, .78), disc, { cast: false, receive: false, at: [(MOON[0] - .5) * W, (.5 - MOON[1]) * H, .05] }); moon.renderOrder = 1;
  group.add(moon);

  // Three skies, each with a wobbling hole around the moon: the howl, going up.
  const sky = (radius, wob, seed) => m => {
    m.rect(-10, -10, PX + 20, PY + 20);
    for (let i = 160; i >= 0; i--) { const a = i / 160 * 6.2832, q = PY * (radius + wob * n(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + seed) + wob * .5 * Math.sin(a * 9 + seed)); m[i === 160 ? 'moveTo' : 'lineTo'](mx + Math.cos(a) * q * 1.12, my + Math.sin(a) * q); }
    m.closePath();
  };
  await sheet(.085, ['#ffb3a8', '#a75a96', '#ffe3d6'], sky(.29, .035, 1));
  await sheet(.13, ['#ee8296', '#74509a', '#ffc4c0'], sky(.4, .05, 5));
  await sheet(.175, ['#bd6fa3', '#4a4b9a', '#f3a7bd'], sky(.53, .06, 9));

  // Far range.
  await sheet(.215, ['#9a62a8', '#4347a0', '#e09ac4'], m => { const at = ridge(m, .73, .11, 2.6, 3.3); for (let i = 0; i < 46; i++) { const u = r(); pine(m, u * PX, at(u) + 14, r.range(60, 105)); } });

  // Two cliffs, one wolf on each.
  const cliff = side => m => {
    const f = u => side < 0 ? u : PX - u, edge = PX * .335, top = PY * (side < 0 ? .665 : .635);
    m.moveTo(f(-20), PY + 20); m.lineTo(f(-20), top - 52);
    const steps = [[.05, -40], [.1, -14], [.16, -6], [.24, 0], [.31, 2], [.335, 10], [.325, 42], [.3, 60], [.296, 120], [.262, 158], [.268, 220], [.232, 262], [.236, 330], [.2, 380], [.205, PY]];
    for (const [u, v] of steps) m.lineTo(f(u * PX), top + v + r.range(-4, 4));
    m.closePath();
  };
  const place = (m, px, py, s, flip) => { const T = new DOMMatrix().translate(px, py).scale(flip ? -s : s, -s), p = new Path2D(); p.addPath(wolf, T); m.fill(p); };
  await sheet(.262, ['#5b4b9e', '#2f3a8c', '#c583c4'], m => {
    cliff(-1)(m); m.fill(); m.beginPath(); cliff(1)(m); m.fill(); m.beginPath();
    place(m, PX * .225, PY * .668, 2.55, false); place(m, PX * .772, PY * .638, 2.35, true);
  }, .8);
  await sheet(.31, ['#3f4597', '#26347f', '#7d86dc'], m => { const at = ridge(m, .93, .07, 3.1, 8.1, u => .2 * Math.abs(u - .5) ** 1.6); for (let i = 0; i < 40; i++) { const u = r(); pine(m, u * PX, at(u) + 20, r.range(110, 200) * (.75 + Math.abs(u - .5))); } });
  await sheet(.36, ['#2b3f94', '#1a2766', '#5f80dc'], m => {
    ridge(m, 1.0, .05, 2.2, 5.5, u => .34 * Math.abs(u - .5) ** 1.5);
    for (const [u, s] of [[.03, 560], [.1, 420], [.165, 300], [.225, 210], [.985, 600], [.915, 440], [.845, 330], [.79, 230], [.3, 150], [.73, 160]]) pine(m, u * PX, PY * 1.0 - 10, s * 1.25);
  });
  await sheet(.41, ['#16225a', '#0c1436', '#3d5cc0'], m => {
    ridge(m, 1.05, .035, 3.2, 1.7, u => .42 * Math.abs(u - .5) ** 1.4);
    // Bare branches lean in at both edges.
    const branch = (px, py, a, len, wide) => { if (len < 13) return; const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len, nx = -Math.sin(a), ny = Math.cos(a); m.moveTo(px + nx * wide, py + ny * wide); m.lineTo(ex + nx * wide * .68, ey + ny * wide * .68); m.lineTo(ex - nx * wide * .68, ey - ny * wide * .68); m.lineTo(px - nx * wide, py - ny * wide); m.closePath(); branch(ex, ey, a + r.range(-.32, .16), len * r.range(.74, .86), wide * .7); if (r() < .85) branch(ex, ey, a + r.range(.3, .75), len * r.range(.5, .7), wide * .5); if (r() < .6) branch(ex, ey, a - r.range(.3, .75), len * r.range(.45, .66), wide * .48); };
    branch(-14, PY * .62, -1.12, 150, 21); branch(PX + 14, PY * .56, -2.05, 160, 21);
  });

  // The box.
  const wood = new THREE.MeshStandardMaterial({ color: '#10131f', roughness: .5 }), t = .05, depth = .47;
  for (const [bw, bh, px, py] of [[W + 2 * t, t, 0, H / 2 + t / 2], [W + 2 * t, t, 0, -H / 2 - t / 2], [t, H, -W / 2 - t / 2, 0], [t, H, W / 2 + t / 2, 0]]) group.add(mesh(new THREE.BoxGeometry(bw, bh, depth), wood, { at: [px, py, depth / 2] }));

  for (const m of sheets) m.color.setScalar(m.userData.hot || 1);
  let level = 1;
  return {
    group, w: W, h: H, front: .42,
    lit(v) { level = v; },
    update(time) {
      const breath = still ? 1 : 1 + .035 * Math.sin(time * .9);
      for (const m of sheets) m.color.setScalar((m.userData.hot ? m.userData.hot * breath : mix(1, breath, .4)) * (.12 + .88 * level));
    }
  };
}
