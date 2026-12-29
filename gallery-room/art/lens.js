// Point of View: some three hundred small glass machines, each hung at its own distance. From where the visitor stands
// they line up into a magnifying glass. Take a step in any direction, or look at the floor, and they are only a crowd.
import * as THREE from 'three';
import { mesh, rbox, rng, dispose, merge, mix } from '../kit.js';
import { many } from '../media.js';

const EYE = new THREE.Vector3(0, 1.5, 9);        // where the camera stands (main.js)

export async function build({ matter, small }) {
  const group = new THREE.Group(); let lit = [], power = 1;
  return {
    group, mural: true, front: 1.4, look: 2.35, aside: -.235, focus: .06, animated: false,
    lit(v) { power = v; for (const [m, k] of lit) m.color.copy(k).multiplyScalar(v); },
    arrange({ W, H, narrow, words }) {
      dispose(group); group.clear(); lit = []; const r = rng(12), cx = narrow ? -.12 : -W * .205, R = narrow ? 1.18 : H * .315, cy = narrow ? words.y + words.h / 2 + 1.78 : H * .565, gap = narrow ? .108 : .122, box = gap * .80, spots = [];
      // The drawing, laid out neatly on the picture plane: three rings of the rim, then the handle.
      for (let k = 0; k < 3; k++) { const q = R - k * gap, n = Math.round(6.2832 * q / gap); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * .5) / n * 6.2832; spots.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q, a]); } }
      const d = -Math.PI / 4, long = narrow ? 7 : 11; for (let i = 0; i < long; i++) for (let k = -2; k <= 2; k++) { if (i < 1 && Math.abs(k) > 1) continue; const q = R + gap * (1 + i), o = k * gap; spots.push([cx + Math.cos(d) * q - Math.sin(d) * o, cy + Math.sin(d) * q + Math.cos(d) * o, d]); }
      // Then every one of them slides along its own line of sight. Its size shrinks to match, so nothing gives it away.
      const eye = EYE, at = spots.map(([x, y, a], i) => { const t = mix(.045, narrow ? .34 : .50, r()), k = 1 - t; return { x, y, p: new THREE.Vector3(x, y, 0).lerp(eye, t), k, a, seed: r() }; });
      const glassy = new THREE.MeshPhysicalMaterial({ color: '#2b62ff', roughness: .16, clearcoat: 1, clearcoatRoughness: .06 }); glassy.userData.tone = new THREE.Color('#3a6cff');
      const glow = { value: 1 }; this.lit = v => { power = v; glow.value = v; for (const [m, c] of lit) m.color.copy(c).multiplyScalar(v); };
      glassy.onBeforeCompile = shader => { shader.uniforms.glow = glow; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vIn = position * ' + (1 / box * 2).toFixed(3) + ';'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform float glow;').replace('#include <opaque_fragment>', `
        { // A small lamp inside frosted glass: hottest in the middle of each face, deep blue at the edges.
          vec3 q = abs(vIn); float edge = q.x + q.y + q.z - max(q.x, max(q.y, q.z)), core = exp(-edge * edge * 1.15), rim = smoothstep(1.55, 1.95, edge); vec3 tint = diffuseColor.rgb;
          outgoingLight = outgoingLight * .55 + glow * (tint * (.50 + 1.9 * core) + vec3(.75, .88, 1.) * pow(core, 3.) * 1.0 + vec3(.25, .45, 1.) * rim * .8); }
        #include <opaque_fragment>`); }; glassy.customProgramCacheKey = () => 'lens';
      const c = new THREE.Color(); group.add(many(rbox(box, box, box, box * .09, 3), glassy, at.length, (i, set) => { const q = at[i], hue = q.seed; c.set(hue < .62 ? '#2a5dff' : hue < .88 ? '#2f8dff' : '#5a48ff').multiplyScalar(mix(.75, 1.2, (q.seed * 7.3) % 1)); set({ at: q.p.toArray(), size: q.k, turn: [0, 0, q.a], color: c }); }));
      // Each hangs from the ceiling on its own steel thread, and is joined to its nearest neighbours by a lit one.
      const up = [], links = [], bar = (a, b, w) => { const l = a.distanceTo(b), g = new THREE.CylinderGeometry(w, w, l, 5, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); return g.translate(a.x, a.y, a.z); };
      at.forEach((q, i) => { up.push(bar(q.p, new THREE.Vector3(q.p.x, H, q.p.z), .0009)); const near = at.map((o, j) => [q.p.distanceTo(o.p), j]).filter(([, j]) => j > i && Math.hypot(at[j].x - q.x, at[j].y - q.y) < gap * 3.2).sort((a, b) => a[0] - b[0]); for (const [l, j] of near.slice(0, 2)) if (l < 1.3) links.push(bar(q.p, at[j].p, .0020)); });
      const thread = mesh(merge(up), new THREE.MeshBasicMaterial({ color: '#8fa9e8', transparent: true, opacity: .11, depthWrite: false }), { cast: false }), web = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5f8dff').multiplyScalar(.9) }); thread.userData.ghost = true; group.add(thread); lit.push([web, web.color.clone()]); group.add(mesh(merge(links), web, { cast: false }));
      // What was being looked for: one gold token, exactly in the middle of the glass.
      const size = narrow ? .21 : .30, p = new THREE.Vector3(cx, cy, 0).lerp(eye, .16), coin = new THREE.Group(), gold = matter.wear('brushed', { color: '#f2b73f', metalness: .96, rough: .8, emissive: '#c67a10', emissiveIntensity: .30 }), profile = [[0, .020], [.76, .020], [.80, .034], [.96, .034], [1, .024], [1, -.024], [.96, -.034], [.80, -.034], [.76, -.020], [0, -.020]].map(([a, b]) => new THREE.Vector2(a * size, b * size * 3.2)).reverse();
      coin.add(mesh(new THREE.LatheGeometry(profile, 128).rotateX(Math.PI / 2), gold)); const reeds = many(new THREE.BoxGeometry(size * .022, size * .02, size * .13), gold, 110, (i, set) => { const a = i / 110 * 6.2832; set({ at: [Math.cos(a) * size, Math.sin(a) * size, 0], turn: [0, 0, a + Math.PI / 2] }); }); coin.add(reeds);
      // Struck into it: the same magnifying glass, very small.
      const s = size * .34, relief = size * .075; coin.add(mesh(new THREE.TorusGeometry(s, size * .058, 16, 80), gold, { at: [-size * .10, size * .10, relief] }), mesh(new THREE.CapsuleGeometry(size * .062, size * .34, 8, 20).rotateZ(Math.PI / 4), gold, { at: [size * .33, -size * .33, relief] })); coin.position.copy(p); coin.rotation.set(-.05, .30, 0); group.add(coin);
      const wire = mesh(bar(p.clone().add(new THREE.Vector3(0, size, 0)), new THREE.Vector3(p.x, H, p.z), .0016), matter.wear('brushed', { color: '#d9b566', metalness: .9 }), { cast: false }); group.add(wire);
      this.glows = [{ at: [cx, cy, .9], aim: [cx, cy, 0], size: [R * 1.8, R * 1.8], color: '#3a6bff', power: 1.7 }, { at: [cx * .8, cy, 1.7], aim: [cx * .8, 0, 1.9], size: [R * 1.4, 1.2], color: '#3a6bff', power: 1.7 }, { at: [cx * .8, cy, 1.8], aim: [-W / 2, cy, 1.4], size: [1.6, R * 1.2], color: '#3a6bff', power: 1.4 }, { at: [cx * .8, cy + .4, 1.8], aim: [cx, H, 1.6], size: [R * 1.4, 1.2], color: '#3a6bff', power: 1.2 }];
    }
  };
}
