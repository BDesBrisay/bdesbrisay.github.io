// Haystack: ninety thousand straws in one blue, and a needle that is somewhere else each visit.
import * as THREE from 'three';
import { mesh, rng, makeNoise, clamp, smooth, mix, tube, merge } from '../kit.js';
import { layPaint } from '../strokes.js';

export async function build({ renderer, small, tell }) {
  const w = 3.6, h = 2.35, r = rng(29), n = makeNoise(29), S = small ? 2048 : 3584, T = Math.round(S * h / w), strokes = [], c = new THREE.Color();
  // The stack: a dome with a conical cap, in the units of the canvas.
  const cx = .1, foot = -.72, dome = (x, y) => { const t = (y - foot) / 1.5; if (t < 0 || t > 1) return -1; const half = t < .42 ? .92 + .13 * Math.sin(t * 3.6) : 1.1 * (1 - ((t - .42) / .58) ** 1.5) ** .82; return half - Math.abs(x - cx) + n(x * 9, y * 9) * .02; };
  const put = (x, y, angle, len, wide, light, hue = 0) => {
    c.setHSL(.618 + hue, clamp(.92 - Math.max(0, light - .55) * .5), clamp(light, .05, .86), THREE.SRGBColorSpace);
    strokes.push((x / w + .5) * S, (y / h + .5) * T, len / w * S, wide / w * S, angle, c.r, c.g, c.b);
  };
  const layers = small ? [[26000, .15, .012], [30000, .1, .0075]] : [[24000, .17, .013], [36000, .115, .0082], [34000, .075, .0058]];
  layers.forEach(([count, len, wide], layer) => {
    for (let i = 0; i < count; i++) {
      const x = r.range(-w / 2 - .05, w / 2 + .05), y = r.range(-h / 2 - .05, h / 2 + .05), d = dome(x, y), top = (y - foot) / 1.5;
      let angle, light, hue = r.range(-.012, .014);
      if (d > 0) {
        const u = (x - cx) / (.98 * (1 - top * .6)), cap = top > .46;
        // Thatch falls away from the peak; the body is packed in loose courses.
        angle = cap ? Math.atan2(-1.05, u * 1.15) + r.gauss() * .16 : Math.PI / 2 + u * .5 + r.gauss() * .42 + n(x * 3, y * 3) * .7;
        light = .39 - u * .2 + (cap ? .06 : 0) - smooth(.4, .47, top) * (1 - smooth(.47, .54, top)) * .13 - (1 - smooth(0, .24, top)) * .1 + n(x * 5, y * 9) * .05;
      } else if (y < foot + .12 + n(x * 1.3, 4) * .03) {
        // The field, with the stack's long shadow running off to the right.
        angle = .06 + n(x * 1.6, y * 3) * .5 + r.gauss() * .13;
        const sh = smooth(.16, 0, Math.abs(y - foot + .1 + (x - cx) * .12)) * smooth(cx - .9, cx + .2, x) * smooth(1.9, 1.1, x);
        light = .56 + n(x * 2, y * 7) * .07 - sh * .3 - smooth(foot, -h / 2, y) * .1;
      } else {
        angle = n(x * .62 + 3, y * .8) * 2.3 + .22 + r.gauss() * .1;
        light = .76 + y * .05 + n(x * 1.1, y * 1.6) * .1 - x * .02; hue -= .012;
      }
      put(x, y, angle, len * r.range(.6, 1.3) * (d > 0 ? .95 : 1.1), wide * r.range(.7, 1.3), light + r.gauss() * (.05 + layer * .014), hue);
    }
  });
  const paint = layPaint(renderer, S, T, strokes, { ground: '#0a1c7a', relief: 1.15 }), group = new THREE.Group();
  group.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paint.map, normalMap: paint.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .74, envMapIntensity: .4 }), { cast: false, at: [0, 0, .061] }));
  group.add(mesh(new THREE.BoxGeometry(w, h, .06).translate(0, 0, .03), new THREE.MeshStandardMaterial({ color: '#dcd8cd', roughness: .9 })));

  // The needle, tucked under nothing: it is only hard to see.
  const angle = Math.random() * Math.PI, pick = () => { for (;;) { const x = mix(-1.55, 1.55, Math.random()), y = mix(-.95, .95, Math.random()); if (Math.abs(x) + Math.abs(y) > .55) return [x, y]; } }, [nx, ny] = pick();
  const L = .096, shaft = new THREE.CylinderGeometry(.0014, .0002, L, 8).translate(0, -L / 2 + .02, 0), eye = [];
  for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832; eye.push(new THREE.Vector3(Math.sin(a) * .0021, .0265 + Math.cos(a) * .0072, 0)); }
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc545', roughness: .22, metalness: .6, emissive: '#7a4a00', emissiveIntensity: .35 });
  const needle = mesh(merge([shaft, tube(eye, .0009, 40, 6, true)]), gold, { at: [nx, ny, .067] }); needle.rotation.z = angle; group.add(needle);
  let found = 0;
  return {
    group, w, h, front: .065, needle: [nx, ny],
    click(p) {
      if (Math.hypot(p.x - nx, p.y - ny) > .075) return false;
      if (!found) tell('You found the needle. Presearch paid people in PRE tokens for searching; this one pays in bragging rights.');
      found = performance.now(); return true;
    },
    update(t) { const k = found ? Math.max(0, 1 - (performance.now() - found) / 1600) : 0; gold.emissiveIntensity = .35 + k * 4; needle.scale.setScalar(1 + k * .8); needle.rotation.z = angle + k * k * 9; this.animated = k > 0; },
    animated: false, dispose: () => paint.dispose()
  };
}
