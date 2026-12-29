// Repaired: a poured concrete room has cracked, from the ceiling, down the wall and across the floor, and somebody
// has mended it the way a tea bowl is mended, with gold. The seams join up into shards, as a real break does.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, dispose } from '../kit.js';
import { plane } from '../media.js';

// A line that breaks the way stone does: split in half, push the middle aside, repeat.
function jagged(r, a, b, rough, depth) {
  let pts = [a, b];
  for (let k = 0; k < depth; k++) { const next = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], o = r.gauss() * rough * (k > 3 ? 1.1 : 1); next.push([(p[0] + q[0]) / 2 - dy * o, (p[1] + q[1]) / 2 + dx * o], q); } pts = next; }
  return pts;
}
// A seam through the given corners, thick in the middle of a run and pinched where it turns.
function seam(r, corners, wide, taper = 0) {
  const line = []; corners.slice(1).forEach((q, i) => { const run = jagged(r, corners[i], q, .085, 6); line.push(...(i ? run.slice(1) : run)); });
  const n = line.length - 1; return line.map(([x, y], i) => { const t = i / n; return [x, y, wide * (1 - taper * t ** 1.6) * (.72 + .28 * Math.sin(i * .19 + corners[0][0] * 5) + .22 * Math.sin(i * .53)) + .0016]; });
}
const draw = (x, veins, px, py, k, style) => { x.strokeStyle = style; x.lineCap = x.lineJoin = 'round'; for (const v of veins) for (let i = 1; i < v.length; i++) { x.lineWidth = Math.max(1.3, v[i][2] * k); x.beginPath(); x.moveTo(px(v[i - 1][0]), py(v[i - 1][1])); x.lineTo(px(v[i][0]), py(v[i][1])); x.stroke(); } };
// Blurs a finished drawing once. Blurring stroke by stroke would swamp the graphics card.
function softly(w, h, blur, paint) { const [a, p] = canvas(w, h), [b, q] = canvas(w, h); paint(p); q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.filter = `blur(${blur}px)`; q.drawImage(a, 0, 0); q.filter = 'none'; return b; }

export async function build({ matter, small }) {
  const group = new THREE.Group(); let mine = [];
  const gold = (line, size, px, glow, cut = .45) => {
    // Lacquer dusted with gold: a rounded bead, brighter where it was brushed on thick.
    const made = matter.make({ size, px, wrap: false, uniforms: { line }, tools: 'uniform sampler2D line;', code: `vec2 p = u * M; float l = textureLod(line, u, 1.4).r, a = fbm(p * 26., vec2(9999.), 4), b = fbm(p * 190., vec2(9999.), 2); c = vec3(1., .74, .33) * (.90 + .24 * a); r = .24 + .14 * a + .08 * b; h = .0080 * smoothstep(.05, 1., l) + .0010 * a + .0003 * b;` }, mine);
    return matter.wear(made, { metalness: 1, alphaMap: line, alphaTest: cut, emissive: '#ff9a24', emissiveIntensity: glow, bump: 1.4 });
  };
  return {
    group, mural: true, front: .03, look: 1.5, aside: -.21, focus: .05, animated: false, dispose() { mine.forEach(f => f()); mine = []; },
    async arrange({ W, H, narrow }) {
      this.dispose(); dispose(group); group.clear(); this.glows = [];
      const r = rng(27), S = (small ? 1900 : 3584) / Math.max(W, H), pw = Math.round(W * S), ph = Math.round(H * S), X = v => narrow ? v * W * 1.5 + W * .42 : v * W, Y = v => narrow ? H * (.52 + v * .48) : v * H, at = list => list.map(([a, b]) => [X(a), Y(b)]);
      // One break from ceiling to floor. The others leave it and come back, or run out to an edge.
      const main = seam(r, at([[-.335, 1.01], [-.300, .84], [-.318, .69], [-.235, .53], [-.218, .36], [-.150, .20], [-.138, -.01]]), .040);
      const veins = [main,
        seam(r, at([[-.300, .84], [-.195, .765], [-.120, .62], [-.235, .53]]), .020), seam(r, at([[-.120, .62], [-.030, .575], [.035, .50]]), .013, .92),
        seam(r, at([[-.318, .69], [-.420, .625], [-.505, .645]]), .018), seam(r, at([[-.420, .625], [-.385, .43], [-.300, .315], [-.218, .36]]), .019), seam(r, at([[-.300, .315], [-.345, .16], [-.330, -.01]]), .015),
        seam(r, at([[-.195, .765], [-.150, .90], [-.165, 1.01]]), .011), seam(r, at([[-.150, .20], [-.055, .165], [.015, .055], [.03, -.01]]), .012, .5), seam(r, at([[-.385, .43], [-.455, .36], [-.505, .375]]), .009)];
      const c = softly(pw, ph, 1.4, x => draw(x, veins, v => (v + W / 2) * S, v => (H - v) * S, S, '#fff'));
      const line = texture(c, { srgb: false }); line.userData.keep = true; mine.push(() => line.dispose());
      // The same poured concrete as the rest of the room. Each shard has settled a hair out of line with its neighbours.
      const poured = matter.get('concrete').map, face = matter.make({ size: [W, H], px: [pw, ph], wrap: false, uniforms: { line, poured }, tools: 'uniform sampler2D line, poured;', code: `
        vec2 p = u * M; vec4 k = textureLod(poured, p / 2.4, 0.); c = pow(k.rgb, vec3(2.2)); r = k.a; h = .0035 * (k.g - .8);
        vec2 j = .003 * vec2(gn(p * 22., vec2(9999.)), gn(p * 22. + 9., vec2(9999.)));
        float chip = smoothstep(.03, .34, textureLod(line, u + j * .5, 2.6).r), stain = textureLod(line, u + j, 5.6).r; c *= (1. - .40 * chip) * (1. - .22 * smoothstep(.02, .3, stain)); h -= .0060 * chip; r += .08 * chip;` }, mine);
      group.add(mesh(plane(W, H).translate(0, H / 2, .003), matter.wear(face, { color: '#9a958d', bump: 1.6 }), { cast: false }));
      group.add(mesh(plane(W, H).translate(0, H / 2, .0075), gold(line, [W, H], [pw, ph], .42), { cast: false }));
      const halo = (veins, w, h, px, py, place, k = .34) => { const q = S / 6, [g, y] = canvas(w * q, h * q); y.fillStyle = '#000'; y.fillRect(0, 0, g.width, g.height); y.globalCompositeOperation = 'lighter'; for (const [blur, wide, v] of [[5, 1.6, 70], [16, 2.2, 74], [46, 4, 66]]) y.drawImage(softly(g.width, g.height, blur * q / 77, x => draw(x, veins, v => px(v) * q, v => py(v) * q, wide * q, `rgb(${v},${v},${v})`)), 0, 0); const m = mesh(place(new THREE.PlaneGeometry(w, h)), new THREE.MeshBasicMaterial({ map: texture(g, { srgb: false }), color: new THREE.Color('#ff9a2a').multiplyScalar(k), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), { cast: false, receive: false }); m.userData.ghost = true; group.add(m); };
      halo(veins, W, H, v => v + W / 2, v => H - v, g => g.translate(0, H / 2, .010));

      // Across the floor, from where the wall seams meet it. x is across the room, y is metres out from the wall.
      const q = rng(5), L = 4.4, a = main.at(-1)[0], b = veins[5].at(-1)[0], e = X(.03), F = (small ? 1400 : 2816) / W;
      const floor = narrow ? [seam(q, [[a, -.02], [a - .3, 1.2], [a + .2, 2.4], [a - .2, L]], .034)] : [seam(q, [[a, -.02], [a - .28, .62], [a - .10, 1.25], [a - .85, 2.1], [a - .95, L]], .036), seam(q, [[b, -.02], [b - .1, .55], [a - .28, .62]], .014), seam(q, [[a - .10, 1.25], [a + .75, 1.55], [a + 1.25, 2.3], [a + 1.2, L]], .017), seam(q, [[e, -.02], [e + .12, .8], [a + .75, 1.55]], .011), seam(q, [[a - .85, 2.1], [b - .7, 1.75], [-W / 2, 1.95]], .015)];
      const fc = softly(W * F, L * F, 1.3, x => draw(x, floor, v => (v + W / 2) * F, v => v * F, F * 1.5, '#fff')), under = texture(fc, { srgb: false, anisotropy: 16 }); under.userData.keep = true; mine.push(() => under.dispose());
      const flat = g => g.rotateX(-Math.PI / 2).translate(0, 0, L / 2); group.add(mesh(flat(new THREE.PlaneGeometry(W, L, 36, 24)).translate(0, .004, 0), gold(under, [W, L], [fc.width, fc.height], .36, .2), { cast: false }));
      halo(floor, W, L, v => v + W / 2, v => v, g => flat(g).translate(0, .006, 0), .20);

      // The gold carries a little light of its own.
      for (const t of narrow ? [.3, .7] : [.18, .5, .82]) { const p = main[Math.floor(main.length * t)]; this.glows.push({ at: [p[0], p[1], .30], aim: [p[0], p[1], 0], size: [.25, H * .28], color: '#ffa63a', power: 1.2 }); }
    }
  };
}
