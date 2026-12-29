// One Is Free: five voting booths in a school gym. Drawn, their curtains are the flag. One of them is open and lit,
// with a ballot on the shelf and a pencil on a string.
import * as THREE from 'three';
import { canvas, texture, mesh, rbox, merge, tube, dispose, mix } from '../kit.js';
import { plane } from '../media.js';

const N = 5, HOIST = .5385;      // five booths; the blue is seven stripes of thirteen deep
const RED = '#b3202c', WHITE = '#f3efe4', BLUE = '#1d2f66';

// Blue cloth with fifty stars, five rows of six and four of five, each with its line of stitching.
function canton(ratio) {
  const w = 2048, h = Math.round(w / ratio), [c, x] = canvas(w, h); x.fillStyle = BLUE; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; const k = (i * 7919) % (w * 97) / 97, y = (i * 104729) % (h * 89) / 89; i % 4 < 2 ? x.fillRect(k, y, 14, 1.5) : x.fillRect(k, y, 1.5, 14); }
  const R = h * .054, star = (a, b, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .385 : r; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); };
  for (let row = 0; row < 9; row++) for (let k = 0, n = row % 2 ? 5 : 6; k < n; k++) { const a = w * (row % 2 ? k + 1 : k + .5) / 6, b = h * (row + 1) / 10; x.fillStyle = '#f8f5ec'; star(a, b, R); x.fill(); x.strokeStyle = 'rgba(80,84,110,.55)'; x.lineWidth = 2; x.setLineDash([7, 6]); star(a, b, R * .84); x.stroke(); x.setLineDash([]); }
  return texture(c, { srgb: false, anisotropy: 16 });
}
function ballot() {
  const [c, x] = canvas(1024, 1448); x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, 1024, 1448); x.fillStyle = '#15171c'; x.textBaseline = 'alphabetic'; const F = 'Archivo, Arial, sans-serif';
  for (let i = 0; i < 24; i++) { x.fillRect(22, 60 + i * 56, 26, 14); x.fillRect(976, 60 + i * 56, 26, 14); }
  x.font = `800 62px ${F}`; x.fillText('OFFICIAL BALLOT', 92, 122); x.font = `500 27px ${F}`; x.fillText('Your town. The next election, and all the small ones after it.', 92, 168); x.fillRect(92, 194, 840, 5); x.fillText('Fill in the oval completely. Use the pencil. It is on a string.', 92, 240);
  let y = 286; const race = (title, lines, on) => { x.fillStyle = '#dfe4ec'; x.fillRect(92, y, 840, 62); x.fillStyle = '#15171c'; x.font = `800 32px ${F}`; x.fillText(title, 112, y + 42); y += 62; lines.forEach((l, i) => { y += 66; x.lineWidth = 4; x.strokeStyle = '#15171c'; x.beginPath(); x.ellipse(142, y - 12, 27, 16, 0, 0, 7); x.stroke(); if (i === on) { x.fillStyle = '#3a3d45'; x.beginPath(); x.ellipse(143, y - 12, 25, 14, .05, 0, 7); x.fill(); x.fillStyle = '#15171c'; } x.font = `600 33px ${F}`; x.fillText(l, 200, y); }); y += 54; };
  race('QUESTION 1: THE CROSSWALK', ['Paint it', 'Keep talking about painting it'], 0); race('QUESTION 2: THE BIKE LANE', ['For', 'Against', 'For, but not on my street'], -1); race('QUESTION 3: WHO SHOULD FIX IT', ['Somebody', 'Somebody else', 'Me, apparently'], -1);
  return texture(c, { anisotropy: 16 });
}

export async function build({ matter, small }) {
  const group = new THREE.Group();
  return {
    group, mural: true, front: 1.0, look: 1.62, aside: .300, focus: -.165, animated: false,
    async arrange({ W, H, narrow, words }) {
      dispose(group); group.clear(); const lift = narrow ? words.y + words.h / 2 + .30 : 0, stage = new THREE.Group(), all = group; stage.position.y = lift; await document.fonts.load('800 62px Archivo').catch(() => {});
      const bw = narrow ? W * .186 : Math.min(.84, W * .100), full = bw * N, x0 = narrow ? -full / 2 : W * .465 - full, top = narrow ? 2.02 : Math.min(H * .675, 3.05), low = narrow ? .36 : .56, tall = top - low, FZ = narrow ? .80 : .98, open = 3, stripe = tall / 13, back = .10;
      // Curtains. The cloth hangs in deep soft pleats, tighter at the rail than at the hem, and every stripe is its own piece.
      const stars = matter.wear('weave', { color: '#fff', side: THREE.DoubleSide, bump: .8 }); stars.map = canton(bw * 2 / (tall * HOIST)); stars.map.channel = 1; stars.userData.tone = new THREE.Color(BLUE);
      const bolts = { red: [], white: [] }, nx = small ? 64 : 110;
      for (let b = 0; b < N; b++) {
        const pulled = b === open, left = x0 + b * bw + .035, wide = (bw - .07) * (pulled ? .23 : 1), folds = pulled ? 5.5 : 6.5, deep = pulled ? .052 : .030, phase = b * 1.7;
        const shape = (u, v) => { const loose = mix(1, .62, v), w = Math.sin(u * folds * 6.2832 + phase + Math.sin(v * 3 + b) * .35), sway = Math.sin(v * 2.2 + b * 2.1) * .008, tie = pulled ? 1 - .42 * Math.exp(-(((v - .42) / .16) ** 2)) : 1; return [left + (u * tie + (1 - tie) * .15) * wide + Math.cos(u * folds * 6.2832 + phase) * (pulled ? .012 : .010) * loose + sway * u, top - v * tall + (v > .999 ? Math.sin(u * 9 + b) * .004 : 0), FZ + w * deep * loose * tie + (1 - tie) * -.02]; };
        const cloth = (u0, u1, v0, v1, bin, lift = 0) => {
          const cols = Math.max(3, Math.round(nx * (u1 - u0))), rows = 4, P = [], uv = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = mix(u0, u1, i / cols), v = mix(v0, v1, j / rows), p = shape(u, v); P.push(p[0], p[1], p[2] + lift); uv.push(u * bw * 1.1, v * tall); }
          for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, c = a + cols + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); bolts[bin].push(g);
        };
        for (let s = 0; s < 13; s++) { if (b > 1 || s > 6) cloth(0, 1, s / 13, (s + 1) / 13, s % 2 ? 'white' : 'red'); }
        // The blue is one piece, with its half of the fifty stars printed across the folds.
        if (b < 2) { const cols = nx, rows = 36, P = [], uv = [], uv1 = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols, v = j / rows * HOIST; P.push(...shape(u, v)); uv.push(u * bw * 1.1, v * tall); uv1.push((b + u) / 2, 1 - j / rows); if (i && j) { const a = (j - 1) * (cols + 1) + i - 1, c = a + cols + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setIndex(idx); g.computeVertexNormals(); const o = mesh(g, stars); o.material.shadowSide = THREE.DoubleSide; group.add(o); }
      }
      for (const [k, color] of [['red', RED], ['white', WHITE]]) { const m = matter.wear('weave', { color, side: THREE.DoubleSide, bump: .8, emissive: color, emissiveIntensity: .07 }); m.shadowSide = THREE.DoubleSide; group.add(mesh(merge(bolts[k]), m)); }

      // The booths: birch ply sides and back, a bright steel frame, a rail with rings, a number over each.
      const steel = matter.wear('brushed', { color: '#d5d8dc', metalness: .92 }), ply = matter.wear('wood', { color: '#dcb27e' }), edge = matter.wear('wood', { color: '#b98852' }), tubes = [], bar = (a, b, r = .014) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); tubes.push(new THREE.CylinderGeometry(r, r, l, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(.5).toArray())); };
      const roof = top + .20; for (let b = 0; b <= N; b++) { const x = x0 + b * bw; for (const z of [back, FZ + .06]) { bar([x, 0, z], [x, roof, z], .016); tubes.push(new THREE.CylinderGeometry(.030, .034, .018, 24).translate(x, .009, z)); } bar([x, roof, back], [x, roof, FZ + .06]); const sd = FZ - back - .06, sh = roof - low + .02; for (const q of [-1, 1]) group.add(mesh(plane(sd, sh).rotateY(q * Math.PI / 2), ply, { at: [x + q * .009, (roof + low) / 2, (FZ + back) / 2 - .01] })); group.add(mesh(rbox(.018, sh, .012, .003), edge, { at: [x, (roof + low) / 2, (FZ + back) / 2 - .01 + sd / 2] })); }
      bar([x0, roof, FZ + .06], [x0 + full, roof, FZ + .06], .016); bar([x0, roof, back], [x0 + full, roof, back]); bar([x0, top + .035, FZ], [x0 + full, top + .035, FZ], .011); bar([x0, .16, back], [x0 + full, .16, back], .010);
      group.add(mesh(rbox(full, .012, FZ - back + .06, .003), edge, { at: [x0 + full / 2, roof + .012, (FZ + back) / 2 + .03] })); group.add(mesh(merge(tubes), steel));
      const rings = []; for (let b = 0; b < N; b++) for (let k = 0; k < 9; k++) { const u = (k + .5) / 9 * (b === open ? .23 : 1); rings.push(new THREE.TorusGeometry(.020, .0028, 8, 24).rotateY(Math.PI / 2 - .3).translate(x0 + b * bw + .035 + u * (bw - .07), top + .022, FZ)); } group.add(mesh(merge(rings), steel));
      for (let b = 0; b < N; b++) { const [c, x] = canvas(256, 256); x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1d2f66'; x.font = '800 176px Archivo, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b + 1, 128, 140); const s = narrow ? .052 : .064; group.add(mesh(new THREE.CylinderGeometry(s, s, .012, 48).rotateX(Math.PI / 2), steel, { at: [x0 + (b + .5) * bw, roof, FZ + .082] }), mesh(new THREE.CircleGeometry(s * .92, 48), new THREE.MeshStandardMaterial({ map: texture(c), roughness: .85 }), { at: [x0 + (b + .5) * bw, roof, FZ + .0895], cast: false })); }

      // Inside the open one: a back board, a sloping shelf, the ballot, a pencil, and a lamp under the roof.
      const cx = x0 + (open + .5) * bw, desk = narrow ? .92 : 1.10; for (let b = 0; b < N; b++) group.add(mesh(plane(bw - .02, roof - low), ply, { at: [x0 + (b + .5) * bw, (roof + low) / 2, back + .012] }));
      const shelf = new THREE.Group(); shelf.position.set(cx, desk, .52); shelf.rotation.x = .52; shelf.add(mesh(rbox(bw - .05, .026, .46, .005), edge), mesh(plane(bw - .06, .45).rotateX(-Math.PI / 2), ply, { at: [0, .0134, 0] }), mesh(rbox(bw - .05, .030, .016, .004), edge, { at: [0, .020, .222] })); const paper = mesh(new THREE.PlaneGeometry(.255, .36, 8, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ballot(), roughness: .85 }), { at: [bw * .06, .0155, -.005] }); paper.rotation.y = -.05; shelf.add(paper);
      const pencil = new THREE.Group(); pencil.add(mesh(new THREE.CylinderGeometry(.0042, .0042, .15, 6).rotateZ(Math.PI / 2), matter.wear('satin', { color: '#e3a51c' })), mesh(new THREE.ConeGeometry(.0042, .018, 6).rotateZ(Math.PI / 2).translate(-.084, 0, 0), ply), mesh(new THREE.CylinderGeometry(.0044, .0044, .014, 12).rotateZ(Math.PI / 2).translate(.082, 0, 0), steel), mesh(new THREE.CylinderGeometry(.0043, .0043, .014, 12).rotateZ(Math.PI / 2).translate(.096, 0, 0), matter.wear('satin', { color: '#d77f86' }))); pencil.position.set(bw * .26, .020, .06); pencil.rotation.y = .95; shelf.add(pencil); group.add(shelf); shelf.updateMatrixWorld(true);
      const tip = new THREE.Vector3(.1, 0, 0).applyMatrix4(pencil.matrixWorld); group.add(mesh(tube([tip, tip.clone().add(new THREE.Vector3(.02, -.01, .03)), new THREE.Vector3(cx + bw * .44, desk - .10, .72), new THREE.Vector3(cx + bw * .47, desk + .12, .40), new THREE.Vector3(cx + bw * .475, desk + .24, .30)], .0016, 80, 6), matter.wear('weave', { color: '#e9e4d6' })));
      const hood = mesh(rbox(bw * .6, .035, .10, .008), matter.wear('satin', { color: '#f0ede4' }), { at: [cx, roof - .05, .34] }); group.add(hood); const bulb = mesh(rbox(bw * .52, .010, .05, .004), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdca6').multiplyScalar(4) }), { at: [cx, roof - .072, .34], cast: false }); bulb.userData.ghost = true; group.add(bulb);
      this.glows = [{ at: [cx, roof - .09, .40], aim: [cx, 0, .52], size: [bw * .6, .22], color: '#ffc877', power: 34 }, { at: [x0 + full * .30, low + .55, .5], aim: [x0 + full * .30, 0, .6], size: [full * .5, .3], color: '#ffcf8c', power: 4.6 }, { at: [x0 + full * .5, H - .5, 3.4], aim: [x0 + full * .5, .8, 1], size: [2.4, .5], color: '#fff2dc', power: 1.6 }, { at: [W * .1, H - 1.0, 2.2], aim: [W * .1, H, 2.2], size: [W * .6, .8], color: '#dfeaf6', power: .8 }, { at: [cx, desk + .55, .62], aim: [cx, desk + .7, 0], size: [bw * .5, .5], color: '#ffc877', power: 5.5 }];

      if (narrow) { stage.add(...group.children.slice()); all.add(stage); stage.add(mesh(rbox(full + .16, .07, FZ + .16, .008), edge, { at: [0, -.036, (FZ + .16) / 2] })); for (const g of this.glows) { g.at[1] += g.at[1] < H - 1.2 ? lift : 0; g.aim[1] += lift; } }
      // The lines on the gym floor, and the ball nobody put away.
      const line = (points, w, color) => { const P = [], idx = []; points.forEach(([x, z], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); P.push(x - dz / l * w / 2, .0025, z + dx / l * w / 2, x + dz / l * w / 2, .0025, z - dx / l * w / 2); if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1), 2)); g.setIndex(idx); const m = mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .3, transparent: true, opacity: .80, side: THREE.DoubleSide }), { cast: false }); m.userData.ghost = true; group.add(m); };
      line([[-W / 2, 1.62], [W / 2, 1.62]], .05, '#e9e6dc'); const arc = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI; arc.push([(narrow ? 0 : -W * .19) + Math.cos(a) * 1.5, 1.62 + Math.sin(a) * 1.5]); } line(arc, .05, '#2b57a8');
      const R = .121, bx = narrow ? -W * .36 : -W * .315, ball = new THREE.Group(); ball.add(mesh(new THREE.SphereGeometry(R, 64, 48), matter.wear('hide', { color: '#c4602a', bump: 1.4 }))); const seams = [new THREE.TorusGeometry(R, .0030, 8, 120), new THREE.TorusGeometry(R, .0030, 8, 120).rotateY(Math.PI / 2)]; for (const s of [-1, 1]) seams.push(new THREE.TorusGeometry(R * .80, .0030, 8, 100).rotateX(Math.PI / 2).translate(0, s * R * .60, 0).rotateZ(Math.PI / 2)); ball.add(mesh(merge(seams), matter.wear('satin', { color: '#1a1412', rough: 1.6 }))); ball.position.set(bx, R, 1.15); ball.rotation.set(.5, .6, .35); group.add(ball);
    }
  };
}
