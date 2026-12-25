// Repaired: the wall itself has cracked from the ceiling to the floor, and somebody has mended it the way
// a tea bowl is mended, with gold. The seam runs on across the floor toward whoever is looking.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, merge, dispose, smooth } from '../kit.js';
import { plane } from '../media.js';

// A line that breaks the way stone does: split in half, push the middle aside, repeat.
function jagged(r, a, b, rough, depth) {
  let pts = [a, b];
  for (let k = 0; k < depth; k++) { const next = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], o = r.gauss() * rough * (k > 3 ? 1.25 : 1); next.push([(p[0] + q[0]) / 2 - dy * o, (p[1] + q[1]) / 2 + dx * o], q); } pts = next; }
  return pts;
}
function fracture(r, from, to, wide, stop, veins = [], level = 0) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), pts = jagged(r, from, to, .13, level ? 5 : 7), n = pts.length - 1, line = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; if (stop?.(...pts[i])) break;
    line.push([...pts[i], wide * (level ? 1 - t * .94 : .72 + .5 * Math.abs(Math.sin(t * 5.1 + 1))) * r.range(.62, 1.4) + .0012]);
    if (level < 3 && i > 2 && i < n - 2 && r() < [.085, .13, .10][level]) { const a = Math.atan2(to[1] - from[1], to[0] - from[0]) + (r() < .5 ? -1 : 1) * r.range(.45, 1.15), l = len * r.range(.16, .46) * (level ? 1 - t * .5 : 1); fracture(r, pts[i], [pts[i][0] + Math.cos(a) * l, pts[i][1] + Math.sin(a) * l], wide * [.42, .5, .55][level], stop, veins, level + 1); }
  }
  veins.push(line); return veins;
}
function draw(x, veins, S, px, py, k, style) { x.strokeStyle = style; x.lineCap = x.lineJoin = 'round'; for (const v of veins) for (let i = 1; i < v.length; i++) { x.lineWidth = Math.max(1.6, v[i][2] * S * k); x.beginPath(); x.moveTo(px(v[i - 1][0]), py(v[i - 1][1])); x.lineTo(px(v[i][0]), py(v[i][1])); x.stroke(); } }

// Blurs a finished drawing once. Blurring stroke by stroke would swamp the graphics card.
function softly(w, h, blur, paint) { const [a, p] = canvas(w, h), [b, q] = canvas(w, h); paint(p); q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.filter = `blur(${blur}px)`; q.drawImage(a, 0, 0); q.filter = 'none'; return b; }

export async function build({ matter, small }) {
  const group = new THREE.Group(); let mine = [];
  const gold = (line, size, px, glow) => {
    const made = matter.make({ size, px, wrap: false, uniforms: { line }, tools: 'uniform sampler2D line;', code: `vec2 p = u * M; float l = textureLod(line, u, 1.2).r, a = fbm(p * 34., vec2(9999.), 4), b = fbm(p * 210., vec2(9999.), 2); c = vec3(1., .70, .27) * (.92 + .22 * a); r = .20 + .14 * a + .07 * b; h = .0055 * smoothstep(.1, 1., l) + .0016 * a + .0003 * b;` }, mine);
    return matter.wear(made, { metalness: 1, alphaMap: line, alphaTest: .42, emissive: '#ff9d1e', emissiveIntensity: glow, bump: 1.5 });
  };
  return {
    group, mural: true, front: .03, look: 1.5, aside: -.2, animated: false, dispose() { mine.forEach(f => f()); mine = []; },
    async arrange({ W, H, words, narrow }) {
      this.dispose(); dispose(group); group.clear(); this.glows = [];
      const r = rng(narrow ? 9 : 27), S = (small ? 1900 : 3584) / Math.max(W, H), pw = Math.round(W * S), ph = Math.round(H * S);
      const stop = (x, y) => Math.abs(x - words.x) < words.w / 2 + .32 && Math.abs(y - words.y) < words.h / 2 + .28;
      const top = [narrow ? .5 : -W * .335, H + .02], foot = [narrow ? -.6 : -W * .09, -.02], veins = fracture(r, top, foot, .046, stop);
      const c = softly(pw, ph, 1.6, x => draw(x, veins, S, v => (v + W / 2) * S, v => (H - v) * S, 1, '#fff'));
      const line = texture(c, { srgb: false }); line.userData.keep = true; mine.push(() => line.dispose());
      // The same poured concrete as the rest of the room, chipped along the break.
      const poured = matter.get('concrete').map, face = matter.make({ size: [W, H], px: [pw, ph], wrap: false, uniforms: { line, poured }, tools: 'uniform sampler2D line, poured;', code: `
        vec2 p = u * M; vec4 k = textureLod(poured, p / 2.4, 0.); c = pow(k.rgb, vec3(2.2)); r = k.a; h = .0035 * (k.g - .8);
        vec2 j = .004 * vec2(gn(p * 22., vec2(9999.)), gn(p * 22. + 9., vec2(9999.)));
        float chip = smoothstep(.02, .30, textureLod(line, u + j * .5, 3.2).r); c *= 1. - .42 * chip; h -= .0075 * chip; r += .1 * chip;` }, mine);
      group.add(mesh(plane(W, H).translate(0, H / 2, .003), matter.wear(face, { color: '#8a857d', bump: 1.6 }), { cast: false }));
      const seam = mesh(plane(W, H).translate(0, H / 2, .0075), gold(line, [W, H], [pw, ph], .55), { cast: false }); group.add(seam);
      // Light gets out through the gold and falls on the concrete either side.
      const [g, y] = canvas(pw / 6, ph / 6), k = S / 6; y.fillStyle = '#000'; y.fillRect(0, 0, g.width, g.height); y.globalCompositeOperation = 'lighter';
      for (const [blur, wide, v] of [[4, 2.2, 90], [13, 2.4, 80], [38, 4, 70]]) y.drawImage(softly(g.width, g.height, blur * k / 77, x => draw(x, veins.filter(q => q[0]?.[2] > .006 || blur < 9), k, q => (q + W / 2) * k, q => (H - q) * k, wide, `rgb(${v},${v},${v})`)), 0, 0);
      const halo = mesh(new THREE.PlaneGeometry(W, H).translate(0, H / 2, .010), new THREE.MeshBasicMaterial({ map: texture(g, { srgb: false }), color: new THREE.Color('#ff9a2a').multiplyScalar(.42), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), { cast: false, receive: false }); halo.userData.ghost = true; group.add(halo);
      // Across the floor.
      const L = 4.2, fw = 3.4, FS = (small ? 900 : 2048) / L, main = veins.at(-1), end = main.at(-1), ox = end[0] + (narrow ? .3 : -.55);
      const run = fracture(rng(5), [end[0], -.02], [end[0] + (narrow ? .6 : -1.15), L], .044, null); const fc = softly(fw * FS, L * FS, 1.6, x => draw(x, run, FS, q => (q - ox + fw / 2) * FS, q => q * FS, 1, '#fff'));
      const under = texture(fc, { srgb: false }); under.userData.keep = true; mine.push(() => under.dispose());
      const bed = new THREE.PlaneGeometry(fw, L, 18, 24).rotateX(-Math.PI / 2).translate(ox, .004, L / 2); group.add(mesh(bed, gold(under, [fw, L], [fc.width, fc.height], .35), { cast: false }));
      // What fell out.
      const q = rng(14), bits = []; for (let i = 0; i < 34; i++) { const s = .012 + q() ** 3 * .075, b = new THREE.DodecahedronGeometry(s, 0), at = b.attributes.position; b.scale(q.range(.7, 1.4), q.range(.45, .8), q.range(.7, 1.3)); b.rotateY(q() * 6); b.rotateX(q.range(-.4, .4)); for (let v = 0; v < at.count; v++) b.attributes.uv.setXY(v, at.getX(v) + i * .31, at.getY(v) + at.getZ(v)); bits.push(b.translate(end[0] + q.gauss() * .42, s * .42, .06 + Math.abs(q.gauss()) * .24)); }
      group.add(mesh(merge(bits), matter.wear('concrete', { color: '#8a857d', bump: 1.4 })));
      for (const t of [.2, .5, .8]) { const p = main[Math.floor(main.length * t)]; this.glows.push({ at: [p[0], p[1], .30], aim: [p[0], p[1], 0], size: [.25, H * .3], color: '#ffa63a', power: 1.6 }); }
    }
  };
}
