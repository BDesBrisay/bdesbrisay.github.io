// End to End: two tin cans on two stools, and one red string between them. On the way across, in front of the moon, it howls.
import * as THREE from 'three';
import { mesh, tube, rbox, canvas, texture, dispose, rng } from '../kit.js';
import { relief } from '../media.js';
import { makeNoise } from '../kit.js';
import { stool } from '../props.js';

// "howl" in one line. Each row is the two handles and the end of a curve, on a letter ten units tall.
const WORD = [[6, 3, 13.5, 16, 12.5, 24], [12, 28.5, 7, 28, 7, 22], [7, 14, 7, 7, 7, 0], [7, 6, 10, 11.5, 14, 11.5], [18.5, 11.5, 18, 6, 18, 3.5], [18, 0, 21, -.8, 25, -.4], [27, -.2, 28, -.4, 30.5, -.4], [38.5, -.4, 38.5, 11, 32, 11], [25.5, 11, 25.5, .2, 31.5, 0], [37, 0, 42, 5, 43, 11], [42.5, 5, 43, 0, 47, 0], [51, 0, 52.3, 6, 52.3, 11], [52, 5, 52.5, 0, 56.5, 0], [61, 0, 62.5, 6, 61.8, 11], [62, 8.2, 64.5, 7.8, 66.5, 9], [72, 12, 77.5, 19, 76.5, 24.5], [76, 28.8, 71, 28.4, 71, 22], [71, 14, 70.6, 8, 71.2, 4], [71.8, 0, 75, -1, 80, 0]];
const SEG = 1500, SIDES = 12;

export async function build({ matter, still }) {
  const group = new THREE.Group(); let string, home, cans = [], struck = -9, now = 0;
  function wrapper(k) {     // the paper label round each can
    const [c, x] = canvas(2048, 560); x.fillStyle = k ? '#e8dcc2' : '#c6281f'; x.fillRect(0, 0, 2048, 560); x.fillStyle = k ? '#c6281f' : '#f1e3c4'; x.fillRect(0, 26, 2048, 12); x.fillRect(0, 522, 2048, 12); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const cx = 340 + i * 683; x.font = '800 200px Archivo, Arial'; x.fillText(k ? 'HEAR' : 'SAY', cx, 236); x.font = '600 54px Archivo, Arial'; x.fillText(k ? 'whole howls, unsalted' : 'nothing added, nothing kept', cx, 400); }
    return new THREE.MeshStandardMaterial({ map: texture(c, { anisotropy: 16 }), roughness: .55 });
  }
  const tin = matter.wear('brushed', { color: '#d3d5d8', metalness: .85, rough: .95 }), labels = [wrapper(0), wrapper(1)];
  function can(k) {
    const g = new THREE.Group(), p = [[0, .010], [.148, .010], [.152, .002], [.158, 0], [.163, .005], [.163, .015], [.157, .021]]; for (let i = 0; i <= 70; i++) { const t = i / 70; p.push([.156 + (t < .16 || t > .84 ? Math.sin(t * 150) * .0022 : 0), .024 + t * .36]); }
    p.push([.163, .390], [.165, .396], [.161, .402], [.154, .397], [.151, .39], [.151, .03], [0, .026]);
    const shell = tin.clone(); shell.userData = { ...tin.userData }; delete shell.userData.light; shell.side = THREE.DoubleSide; g.add(mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 96), shell));
    const band = new THREE.CylinderGeometry(.1595, .1595, .235, 96, 1, true).translate(0, .204, 0); band.rotateY(.5); g.add(mesh(band, labels[k])); return g;
  }
  return {
    group, mural: true, front: .7, look: 1.5, aside: .18, animated: false, casts: false,
    arrange({ W, H, narrow, words }) {
      dispose(string || new THREE.Group()); while (group.children.length) { const c = group.children[0]; group.remove(c); } cans = [];
      const wide = narrow ? W * .74 : W * .53, S = wide / 80, cx = narrow ? 0 : W * .175, z = .78, base = narrow ? words.y + words.h / 2 + .55 : H * .27, left = narrow ? -W * .42 : -W * .37, right = narrow ? W * .42 : W * .455, top = base - .01;
      // The moon: plaster, cratered, lit from inside.
      const R = narrow ? W * .34 : Math.min(H * .40, W * .24), r = rng(19), n = makeNoise(4), holes = []; for (let i = 0; i < 150; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * R * .93; holes.push([Math.cos(a) * q, Math.sin(a) * q, R * (.012 + r() ** 5 * .12)]); }
      const high = (x, y) => { let h = .010 * n(x * 2.2, y * 2.2) + .006 * n(x * 7, y * 7) + .003 * n(x * 19, y * 19); for (const [a, b, c] of holes) { const d = Math.hypot(x - a, y - b) / c; if (d < 1.7) h += c * (d < 1 ? -.16 * (1 - d * d) + .055 * d ** 6 : .055 * Math.exp(-(d - 1) * 4.5)); } return h; };
      const g = new THREE.CircleGeometry(R, 200, 0, 6.2832), flat = relief(R * 2, R * 2, 230, 230, (x, y) => { const d = Math.min(1, Math.hypot(x, y) / R); return .02 + Math.sqrt(1 - d * d) * R * .24 + high(x, y); }); g.dispose();
      const [c, x] = canvas(1024, 1024), img = x.createImageData(1024, 1024); for (let j = 0, i = 0; j < 1024; j++) for (let q = 0; q < 1024; q++, i += 4) { const u = (q / 512 - 1) * R, v = (1 - j / 512) * R, d = Math.hypot(u, v) / R, sea = Math.max(0, n(u * 1.5 + 3, v * 1.5) * 1.5 + n(u * 5, v * 5) * .35), k = Math.max(.12, 1 - sea * .62) * (1 + high(u, v) * 9) * (1 - .38 * Math.min(1, d) ** 5); img.data[i] = 255 * Math.min(1, k); img.data[i + 1] = 236 * Math.min(1, k); img.data[i + 2] = 205 * Math.min(1, k); img.data[i + 3] = d < .996 ? 255 : 0; } x.putImageData(img, 0, 0);
      const map = texture(c), my = narrow ? base + 14 * S : H * .53; group.add(mesh(flat, new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .9, emissiveMap: map, emissive: '#ffe2b4', emissiveIntensity: .85 }), { at: [cx, my, .02], cast: false }));
      this.glows = [{ at: [cx, my, .55], aim: [cx, my, 0], size: [R * 1.7, R * 1.7], color: '#ffd9a6', power: .9 }, { at: [cx, my, .5], aim: [cx, my, 3], size: [R * 1.6, R * 1.6], color: '#ffe0b0', power: 1.5 }, { at: [right - .5, top + 1.1, 2.1], aim: [right, top, z], size: [.5, .4], color: '#ffd9c0', power: 16 }];
      // Each can lies in a small wooden cradle, its open end turned out to whoever is there.
      const wood = matter.wear('wood', { color: '#7a4b2c' }), ends = [];
      [left, right].forEach((px, k) => {
        const s = k ? 1 : -1, big = narrow ? 1 : 1.35, seat = stool({ h: top - .175 * big, r: .24, color: '#b0405f', legs: '#2a2230' }); seat.position.set(px, 0, z); if (!narrow) group.add(seat);
        const block = mesh(rbox(.30, .05, .26, .012), wood, { at: [px, top - .15 * big, z] }); group.add(block); const o = can(k); o.scale.setScalar(big); const turn = new THREE.Group(); o.rotation.z = -s * Math.PI / 2; o.position.x = -s * .20 * big; turn.add(o); turn.position.set(px, top + .012, z); turn.rotation.y = -s * .42; group.add(turn); cans.push(turn);
        turn.updateMatrixWorld(true); ends.push(new THREE.Vector3(-s * .19 * big, 0, 0).applyEuler(turn.rotation).add(turn.position));
      });
      // The string is a loose thing in the air: every loop passes in front of or behind itself.
      const V = (a, b, k) => new THREE.Vector3(cx + (a - 40) * S, base + b * S, z + Math.sin(k * 1.9) * .085), curve = new THREE.CurvePath(), start = V(0, 0, 0); let last = start;
      const sag = (a, b, d) => new THREE.CubicBezierCurve3(a, a.clone().lerp(b, .35).add(new THREE.Vector3(0, -d, 0)), a.clone().lerp(b, .72).add(new THREE.Vector3(0, -d, 0)), b);
      curve.add(sag(ends[0], start, narrow ? .02 : .05)); WORD.forEach(([a, b, d, e, f, g], i) => { const end = V(f, g, i + 1); curve.add(new THREE.CubicBezierCurve3(last, V(a, b, i + .33), V(d, e, i + .66), end)); last = end; }); curve.add(sag(last, ends[1], .02));
      const thread = matter.wear('weave', { color: '#ff2a1c', bump: 1.6, emissive: '#8a0d06', emissiveIntensity: .35 }), rad = narrow ? .012 : .0225, t = tube(curve, rad, SEG, SIDES), uv = t.attributes.uv, len = curve.getLength(); for (let i = 0; i < uv.count; i++) { const a = uv.getX(i) * len, b = uv.getY(i); uv.setXY(i, a * .8 + b * .07, b * .14); }
      string = mesh(t, thread); group.add(string); home = t.attributes.position.array.slice();
      for (const e of ends) group.add(mesh(new THREE.SphereGeometry(rad * 1.9, 20, 14), thread, { at: e.toArray() }));
    },
    click() { struck = now; return true; },
    update(t) {
      now = t; if (!string) return; const e = t - struck, p = string.geometry.attributes.position; if (still || e > 3.4) { if (this.animated) { p.array.set(home); p.needsUpdate = true; this.animated = this.casts = false; } return; }
      this.animated = this.casts = true; const k = Math.exp(-e * 1.5) * .026; for (let i = 0; i < home.length / 3; i++) { const s = Math.floor(i / (SIDES + 1)) / SEG, w = Math.sin(s * 150 - e * 34) * k * Math.sin(s * Math.PI); p.array[i * 3 + 1] = home[i * 3 + 1] + w; p.array[i * 3 + 2] = home[i * 3 + 2] + w * .6; } p.needsUpdate = true;
    }
  };
}
