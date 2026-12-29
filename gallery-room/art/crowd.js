// Saturday, Everyone: an evening concert under the Flatirons, painted in tens of thousands of dabs.
import * as THREE from 'three';
import { canvas, mesh, rng, makeNoise, frameGeometry, clamp, mix } from '../kit.js';
import { layPaint } from '../strokes.js';

// The cartoon: a flat gouache sketch the dabs are matched to. Never shown.
function sketch(W, H, r, n) {
  const [c, x] = canvas(W, H);
  const fill = (color, pts) => { x.fillStyle = color; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H)); x.closePath(); x.fill(); };
  let g = x.createLinearGradient(0, 0, 0, H * .58);
  for (const [t, k] of [[0, '#23408f'], [.32, '#4a7bd0'], [.6, '#9fb3dd'], [.8, '#f6c49a'], [1, '#f59b62']]) g.addColorStop(t, k);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const px = r() * W, py = H * r.range(.05, .3), l = W * r.range(.06, .2); x.globalAlpha = .4; x.fillStyle = r.pick(['#ffc7a6', '#f7a4a0', '#dcd4f0']); x.beginPath(); x.ellipse(px, py, l, H * .011, -.03, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  // Green Mountain, then the five slabs catching the last light.
  const back = [[0, .47]]; for (let i = 0; i <= 40; i++) back.push([i / 40, .33 - .19 * Math.sin((i / 40) ** .85 * 3.1) + .02 * n(i / 3, 2)]); back.push([1, .62], [0, .62]);
  fill('#4b4f94', back);
  fill('#3d4a7a', [[0, .5], [.14, .42], [.34, .4], [.62, .41], [.86, .45], [1, .43], [1, .64], [0, .64]]);
  // Each slab leans back on the mountain: a long lit face on the left, a short dark one on the right.
  for (const [a, w, top] of [[.13, .17, .235], [.235, .19, .175], [.36, .17, .15], [.465, .16, .2], [.565, .13, .27]]) {
    const peak = a + w * .66, foot = .505;
    fill('#7d4a6b', [[peak - w * .04, top + .012], [peak + w * .1, top + .05], [peak + w * .2, top + .13], [a + w * 1.02, foot], [a + w * .5, foot]]);
    fill('#cf7657', [[a, foot], [a + w * .2, foot - .1], [a + w * .36, top + .11], [peak - w * .1, top + .02], [peak, top], [peak + w * .06, top + .09], [peak - w * .02, foot]]);
    fill('#ee9a68', [[a + w * .05, foot], [a + w * .24, foot - .1], [a + w * .39, top + .115], [peak - w * .1, top + .03], [peak - w * .03, top + .02], [a + w * .46, foot]]);
    x.strokeStyle = '#9c5662'; x.lineWidth = 2; for (const q of [.3, .52, .7]) { x.beginPath(); x.moveTo((a + w * q * .9) * W, foot * H); x.lineTo((peak - w * .2 + w * q * .2) * W, (top + .06) * H); x.stroke(); }
  }
  for (let i = 0; i < 230; i++) { const u = r(), y = .49 + .045 * n(u * 4, 1) + r() * .05, s = r.range(.02, .05); fill(r.pick(['#24464a', '#1e3a52', '#2f5a4a', '#1b3145']), [[u - s * .2, y], [u, y - s * 1.6], [u + s * .2, y]]); }
  // The stage.
  const sx = .69, sw = .27, sy = .625;
  g = x.createRadialGradient((sx + sw / 2) * W, .5 * H, 4, (sx + sw / 2) * W, .5 * H, W * .26); g.addColorStop(0, 'rgba(255,214,128,.95)'); g.addColorStop(.5, 'rgba(255,140,90,.45)'); g.addColorStop(1, 'rgba(255,120,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  fill('#1c2350', [[sx - .012, sy], [sx - .012, .33], [sx + sw / 2, .285], [sx + sw + .012, .33], [sx + sw + .012, sy]]);
  fill('#ffcf6e', [[sx + .012, sy], [sx + .012, .365], [sx + sw / 2, .33], [sx + sw - .012, .365], [sx + sw - .012, sy]]);
  fill('#ff8f6b', [[sx + .012, sy], [sx + .012, .5], [sx + sw - .012, .5], [sx + sw - .012, sy]]);
  x.globalCompositeOperation = 'screen';
  for (const [u, a, k] of [[.05, -.62, '#6fa8ff'], [.11, -.24, '#ff86b4'], [.17, .2, '#ffe28a'], [.23, .55, '#7fd8ff']]) { x.save(); x.translate((sx + u) * W, .35 * H); x.rotate(a); const l = x.createLinearGradient(0, 0, 0, H * .52); l.addColorStop(0, k); l.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = l; x.globalAlpha = .75; x.beginPath(); x.moveTo(-4, 0); x.lineTo(4, 0); x.lineTo(W * .035, H * .52); x.lineTo(-W * .035, H * .52); x.fill(); x.restore(); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  const person = (px, py, s, shirt, skin, hair, arms) => {
    x.fillStyle = shirt; x.beginPath(); x.ellipse(px, py + s * 1.75, s * .98, s * 1.35, 0, 0, 7); x.fill();
    x.lineCap = 'round'; x.lineWidth = s * .42;
    for (const [q, up] of arms) { x.strokeStyle = skin; x.beginPath(); x.moveTo(px + q * s * .75, py + s * 1.1); x.lineTo(px + q * s * 1.25, py - s * up * .3); x.lineTo(px + q * s * r.range(.8, 1.5), py - s * up * 1.5); x.stroke(); }
    x.fillStyle = skin; x.beginPath(); x.ellipse(px, py, s * .58, s * .72, 0, 0, 7); x.fill();
    x.fillStyle = hair; x.beginPath(); x.ellipse(px, py - s * .16, s * .64, s * .66, 0, 0, 7); x.fill();
  };
  const band = (px, s, k) => person(px * W, .5 * H, s, k, '#5a2f3a', '#2a1a35', [[1, .2]]);
  band(sx + .07, H * .021, '#273a8c'); band(sx + .135, H * .023, '#7a2346'); band(sx + .2, H * .021, '#1e2a5a');
  // The field and everybody on it: rows grow toward us, lit from the stage side.
  g = x.createLinearGradient(0, H * .56, 0, H); g.addColorStop(0, '#d98a62'); g.addColorStop(.25, '#6a5a8c'); g.addColorStop(1, '#1d2452'); x.fillStyle = g; x.fillRect(0, H * .585, W, H);
  const shirts = ['#4a90e2', '#e2574a', '#f2b134', '#f4efe2', '#2f8f7a', '#e87fa4', '#7a62c9', '#2456a8', '#f08a3c', '#87c5ea'], skins = ['#f3bd94', '#c98a60', '#8d5a3e', '#5e3b2e', '#eab08a'], hairs = ['#2a1d2a', '#5a3524', '#c08a3e', '#1a1524', '#7b3b22'];
  const tone = new THREE.Color(), night = new THREE.Color('#1c2a6a'), warm = new THREE.Color('#ffb56b');
  const lit = (hex, px, depth) => { const d = Math.abs(px / W - .82); tone.set(hex).lerp(night, .12 + .42 * depth * clamp(d * 1.5)).lerp(warm, .4 * clamp(1 - d * 2.2) * (1 - depth * .6)); return '#' + tone.getHexString(); };
  for (let row = 0; row < 17; row++) {
    const t = row / 16, y = mix(.605, 1.0, t ** 1.35), s = H * mix(.0085, .058, t ** 1.7), step = s * 2.05;
    for (let px = -step * r(); px < W + step; px += step * r.range(.8, 1.25)) {
      const up = r() < mix(.42, .16, t) ? r.range(.8, 1.3) : 0, arms = up ? (r() < .5 ? [[1, up], [-1, up]] : [[r.pick([-1, 1]), up]]) : [];
      person(px, y * H + r.range(-.35, .35) * s, s * r.range(.88, 1.12), lit(r.pick(shirts), px, t), lit(r.pick(skins), px, t), lit(r.pick(hairs), px, t), arms);
    }
  }
  // Somebody on shoulders, somebody with a balloon.
  person(W * .36, H * .665, H * .032, '#f2b134', '#eab08a', '#5a3524', [[1, 1.4], [-1, 1.4]]);
  x.strokeStyle = '#f4efe2'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * .163, H * .74); x.quadraticCurveTo(W * .17, H * .6, W * .155, H * .5); x.stroke(); x.fillStyle = '#e8403a'; x.beginPath(); x.ellipse(W * .155, H * .455, H * .034, H * .042, 0, 0, 7); x.fill(); x.fillStyle = '#ff9a86'; x.beginPath(); x.ellipse(W * .149, H * .44, H * .009, H * .013, 0, 0, 7); x.fill();
  // String lights.
  for (const [a, b, sag] of [[[0, .3], [.45, .36], .13], [[.45, .36], [.69, .33], .09], [[0, .43], [.45, .36], .1]]) for (let i = 0; i <= 26; i++) { const t = i / 26, px = mix(a[0], b[0], t) * W, py = (mix(a[1], b[1], t) + Math.sin(t * Math.PI) * sag) * H; x.globalAlpha = .35; x.fillStyle = '#ffb35c'; x.beginPath(); x.arc(px, py, H * .013, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#fff3c9'; x.beginPath(); x.arc(px, py, H * .0062, 0, 7); x.fill(); }
  fill('#2b2447', [[.447, .66], [.449, .355], [.453, .355], [.455, .66]]);
  return x.getImageData(0, 0, W, H).data;
}

export async function build({ renderer, small }) {
  const w = 3.5, h = 2.32, r = rng(1884), n = makeNoise(12), W = 900, H = Math.round(W * h / w), data = sketch(W, H, r, n);
  const S = small ? 1800 : 3072, T = Math.round(S * h / w), k = S / W, strokes = [], col = new THREE.Color(), hsl = {};
  const lum = (a, b) => { const i = (clamp(Math.round(b), 0, H - 1) * W + clamp(Math.round(a), 0, W - 1)) * 4; return data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11; };
  const dab = (px, py, len, wide, mode) => {
    const a = clamp(Math.round(px), 0, W - 1), b = clamp(Math.round(py), 0, H - 1), i = (b * W + a) * 4;
    col.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace); col.getHSL(hsl, THREE.SRGBColorSpace);
    // Colour is split rather than blended: neighbours lean warm and cool, and a few dabs are the complement.
    if (mode === 2) col.setHSL((hsl.h + .5 + r.range(-.05, .05)) % 1, clamp(hsl.s * .9 + .1), clamp(hsl.l + r.range(-.02, .12)), THREE.SRGBColorSpace);
    else col.setHSL((hsl.h + r.range(-.045, .045) + 1) % 1, clamp(hsl.s * r.range(1, 1.45) + .06), clamp(hsl.l + r.gauss() * .055), THREE.SRGBColorSpace);
    const gx = lum(a + 3, b) - lum(a - 3, b), gy = lum(a, b + 3) - lum(a, b - 3), edge = Math.hypot(gx, gy);
    const angle = edge > 14 ? -Math.atan2(gx, -gy) : (b < H * .56 ? n(px / 130, py / 90) * 1.3 : 1.2 + n(px / 40, py / 40) * 1.4);
    strokes.push(px * k, (H - py) * k, len * k, wide * k, angle + r.range(-.25, .25), col.r, col.g, col.b);
  };
  const pass = (step, len, wide, mode, keep = 1) => { const list = []; for (let y = 0; y < H + step; y += step) for (let x = 0; x < W + step; x += step) if (r() < keep) list.push([x + r.range(-.7, .7) * step, y + r.range(-.7, .7) * step]); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } for (const [x, y] of list) dab(x, y, len * r.range(.75, 1.25), wide * r.range(.8, 1.2), mode); };
  pass(5.4, 17, 8.4, 0); pass(3.5, 8, 4.4, 0); pass(7.5, 5, 3, 2, .8); pass(2.75, 4.9, 2.9, 1);
  // A dotted border in the complements of what it touches, painted on the canvas itself.
  for (let i = 0; i < 9000; i++) { const side = r.int(0, 3), t = r(), d = r() ** 1.4 * 11; const [px, py] = side === 0 ? [t * W, d] : side === 1 ? [t * W, H - d] : side === 2 ? [d, t * H] : [W - d, t * H]; col.set(r.pick(['#1d2a78', '#27409c', '#7a2f58', '#d8692f', '#1d2a78', '#31246b'])); strokes.push(px * k, (H - py) * k, 4.6 * k, 3 * k, r() * 3, col.r, col.g, col.b); }

  const paint = layPaint(renderer, S, T, strokes, { ground: '#c9b594', relief: 1 }), group = new THREE.Group();
  group.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: paint.map, normalMap: paint.normalMap, normalScale: new THREE.Vector2(.9, .9), roughness: .5, envMapIntensity: .6 }), { cast: false, at: [0, 0, .05] }));
  // A carved, gilded frame.
  const p = [[0, .05], [.004, .062], [.02, .062], [.024, .056]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push([.03 + (1 - Math.cos(a)) * .042, .058 + Math.sin(a) * .036]); } p.push([.12, .07], [.135, .098], [.15, .098], [.165, .07], [.17, 0]);
  group.add(mesh(frameGeometry(w, h, p), new THREE.MeshStandardMaterial({ color: '#c79a4b', roughness: .36, metalness: .72 })));
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 10, 8), new THREE.MeshStandardMaterial({ color: '#dcb060', roughness: .32, metalness: .72 }), 640), M = new THREE.Matrix4(); let i = 0;
  const bw = w / 2 + .117, bh = h / 2 + .117, perimeter = 4 * (bw + bh);
  for (; i < 640; i++) { let d = i / 640 * perimeter, X, Y; if (d < 2 * bw) { X = -bw + d; Y = -bh; } else if ((d -= 2 * bw) < 2 * bh) { X = bw; Y = -bh + d; } else if ((d -= 2 * bh) < 2 * bw) { X = bw - d; Y = bh; } else { d -= 2 * bw; X = -bw; Y = bh - d; } beads.setMatrixAt(i, M.makeTranslation(X, Y, .072)); }
  beads.frustumCulled = false; group.add(beads);
  return { group, w: w + .1, h: h + .1, front: .06, animated: false, dispose: () => paint.dispose() };
}
