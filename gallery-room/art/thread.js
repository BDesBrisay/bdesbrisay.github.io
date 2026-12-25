// Last Mile: a valley in string art. Straight threads between two rows of pins make the
// curved mountains; one warm thread runs from the tower to each house.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, mix, makeNoise } from '../kit.js';

export async function build() {
  const w = 3.5, h = 2.3, r = rng(20), group = new THREE.Group(), threads = [], lines = [], pins = [], windows = [];
  const pin = (x, y, s = 1) => pins.push([x, y, s]);
  const thread = (a, b, color, z = .03, z2 = z, list = threads) => list.push([a[0], a[1], z, b[0], b[1], z2, color]);
  const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

  const C = c => new THREE.Color(c), snow = C('#e9e4ff');
  // One face of a mountain: threads hatched between its outline and its ridge, snow at the top.
  const facet = (top, foot, spine, n, shift, near, far, z, cap) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = lerp(top, foot, t), b = lerp(top, spine, Math.min(1, Math.max(0, t + shift * (.3 + t))));
      thread(a, b, t < cap + r() * .07 ? snow : near.clone().lerp(far, t), z + r() * .003);
      pin(...a, .55); if (i % 2 === 0) pin(...b, .45);
    }
    thread(top, foot, near, z + .004); thread(top, spine, near, z + .004); thread(foot, spine, far, z + .002);
  };
  const peak = (x, top, left, right, bend, base, n, light, dark, z, cap) => {
    const P = [x, top], S = [x + bend, base];
    facet(P, [Math.max(-1.69, x - left), base], S, n, .16, C(light[0]), C(light[1]), z, cap);
    facet(P, [Math.min(1.69, x + right), base], S, n, -.13, C(dark[0]), C(dark[1]), z + .002, cap * .6);
  };
  peak(.2, .5, .74, .7, .1, -.3, 40, ['#5f55c4', '#3a3391'], ['#3e3796', '#2a2570'], .010, .16);
  peak(-1.06, .56, .62, .72, .12, -.3, 42, ['#6f64d6', '#443c9f'], ['#473f9f', '#2f2a7a'], .012, .18);
  peak(.98, .72, .8, .7, -.12, -.36, 52, ['#8d82f2', '#5a50b8'], ['#5349ae', '#352f86'], .018, .2);
  peak(1.5, .22, .52, .19, .06, -.4, 32, ['#a59cf8', '#6b61c6'], ['#6157bd', '#3f3894'], .024, .1);
  peak(-1.5, .14, .19, .66, -.04, -.4, 30, ['#a59cf8', '#6b61c6'], ['#6157bd', '#3f3894'], .024, .08);

  // Hills in the foreground: chords between two arcs fold into a rolling edge.
  const hill = (x0, x1, y0, rise, n, a, b, z) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = mix(x0, x1, t), v = mix(x0, x1, Math.min(1, t * .72 + .28));
      const p = [u, y0 + Math.sin(t * Math.PI) * rise], q = [v, y0 - .34];
      thread(p, q, C(a).lerp(C(b), t), z + r() * .004); pin(...p, .6); if (i % 2) pin(...q, .5);
    }
  };
  hill(-1.62, .34, -.62, .2, 74, '#2f8f9a', '#1f5a77', .026);
  hill(-.3, 1.62, -.72, .24, 74, '#246d84', '#37a39a', .03);

  // The tower.
  const T = [-.56, .92], feet = [[-.7, -.44], [-.42, -.44]], white = C('#fff7ea');
  for (const f of feet) for (let k = 0; k < 3; k++) thread(T, [f[0] + (k - 1) * .008, f[1]], white, .046);
  let before = null;
  for (let i = 0; i <= 13; i++) {
    const t = 1 - (1 - i / 13) ** 1.25, a = lerp(feet[0], T, t), b = lerp(feet[1], T, t);
    pin(...a, .7); pin(...b, .7); thread(a, b, white, .045);
    if (before) { thread(before[0], b, white, .047); thread(before[1], a, white, .044); }
    before = [a, b];
  }
  for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) {
    // Signal arcs at the mast, strung as short chords.
    let last = null;
    for (let i = 0; i <= 7; i++) { const a = (i / 7 - .5) * 1.15 + (s > 0 ? 0 : Math.PI), p = [T[0] + Math.cos(a) * k * .085, T[1] + Math.sin(a) * k * .085]; pin(...p, .5); if (last) thread(last, p, C('#ffd58a'), .04); last = p; }
  }

  // Houses, scattered along both hills.
  const homes = [];
  for (let tries = 0; homes.length < 38 && tries < 4000; tries++) {
    const x = r.range(-1.56, 1.58), y = r.range(-.98, -.42), s = r.range(.06, .092) * (1 - (y + .42) * .55);
    if (Math.abs(x + .56) < .24 && y > -.62) continue;
    if (homes.every(q => Math.hypot((q[0] - x) * .8, (q[1] - y) * 1.25) > .152)) homes.push([x, y, s]);
  }
  for (const [x, y, s] of homes) {
    const P = [[x - s / 2, y], [x - s / 2, y + s * .72], [x, y + s * 1.24], [x + s / 2, y + s * .72], [x + s / 2, y]];
    P.forEach((p, i) => { pin(...p, .62); for (let k = 0; k < 2; k++) thread(p, P[(i + 1) % 5], C('#ffeccb'), .038 + k * .003); });
    thread(P[1], P[3], C('#ffeccb'), .039);
    windows.push([x, y + s * .36, s * .34]);
    thread(T, P[2], C('#ffb648'), .058, .044, lines);
  }
  // A few stars, pinned bare.
  for (let i = 0; i < 90; i++) pin(r.range(-1.68, 1.68), r.range(.2, 1.1), r.range(.35, .8));

  // ---- board ----
  const [c, x] = canvas(1024, 672), n = makeNoise(6), img = x.createImageData(1024, 672);
  for (let j = 0, i = 0; j < 672; j++) for (let k = 0; k < 1024; k++, i += 4) {
    const g = 1 + n(k / 240, j / 5) * .1 + n(k / 60, j / 1.6) * .09 + n(k / 500, j / 90) * .12, lift = 1 - j / 672;
    img.data[i] = (17 + lift * 6) * g; img.data[i + 1] = (18 + lift * 7) * g; img.data[i + 2] = (48 + lift * 24) * g; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  group.add(mesh(new THREE.BoxGeometry(w, h, .05).translate(0, 0, -.0251 + .05), [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: '#14152f', roughness: .7 })).concat(new THREE.MeshStandardMaterial({ map: texture(c), roughness: .78 }), new THREE.MeshBasicMaterial())));
  const face = .05;

  // ---- instances ----
  const cord = (list, radius, lit) => {
    const geo = new THREE.CylinderGeometry(radius, radius, 1, 5, 1, true).translate(0, .5, 0);
    const time = { value: 0 }, power = { value: 1 };
    const mat = new THREE.MeshStandardMaterial({ roughness: .85 });
    mat.onBeforeCompile = s => {
      s.uniforms.time = time; s.uniforms.power = power;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 meta; varying vec3 cordAt;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ncordAt = vec3(position.y, uv.x, meta.x); vec3 cordScale = vec3(length(instanceMatrix[1].xyz), meta.y, 0.); cordAt.y += position.y * cordScale.x * 60.; ')
        .replace('#include <common>', '#include <common>\nvarying float cordSeed;').replace('cordAt = vec3(', 'cordSeed = meta.y; cordAt = vec3(');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 cordAt; varying float cordSeed; uniform float time, power;')
        // Two-ply twist, only visible with your nose to it.
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .72 + .42 * smoothstep(-.6, .7, sin(cordAt.y * 6.2831 * 2.));')
        .replace('#include <emissivemap_fragment>', lit ? `#include <emissivemap_fragment>
          { float go = fract(time * .16 + cordSeed); float d = (go * 1.7 - cordAt.x) * cordAt.z;
            totalEmissiveRadiance += vec3(1., .62, .2) * (.16 + 2.4 * exp(-d * d * 90.) + .7 * smoothstep(.55, 0., d) * step(0., d)) * power; }` : '#include <emissivemap_fragment>');
    };
    const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), meta = new Float32Array(list.length * 2);
    list.forEach(([ax, ay, az, bx, by, bz, color], i) => {
      const a = new THREE.Vector3(ax, ay, az + face), d = new THREE.Vector3(bx, by, bz + face).sub(a), len = d.length();
      m.setMatrixAt(i, M.compose(a, q.setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, len, 1)));
      m.setColorAt(i, color); meta[i * 2] = len; meta[i * 2 + 1] = (i * .618) % 1;
    });
    geo.setAttribute('meta', new THREE.InstancedBufferAttribute(meta, 2));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.userData = { time, power };
    group.add(m);
    return m;
  };
  cord(threads, .0017, false);
  const live = cord(lines, .0021, true);

  const nail = new THREE.CylinderGeometry(.0038, .0038, .062, 8).rotateX(Math.PI / 2).translate(0, 0, .031), head = new THREE.CylinderGeometry(.0072, .0072, .003, 12).rotateX(Math.PI / 2).translate(0, 0, .063);
  const brass = new THREE.MeshStandardMaterial({ color: '#d7a650', roughness: .3, metalness: .55 });
  for (const g of [nail, head]) {
    const m = new THREE.InstancedMesh(g, brass, pins.length), M = new THREE.Matrix4();
    pins.forEach(([px, py, s], i) => m.setMatrixAt(i, M.makeScale(s, s, 1).setPosition(px, py, face)));
    m.castShadow = g === head; m.frustumCulled = false; group.add(m);
  }
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fff' }), lamps = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), lampMat, windows.length), M = new THREE.Matrix4(), col = new THREE.Color();
  windows.forEach(([px, py, s], i) => { lamps.setMatrixAt(i, M.makeScale(s, s, 1).setPosition(px, py, face + .003)); lamps.setColorAt(i, col.set('#ffb648')); });
  lamps.frustumCulled = false; group.add(lamps);

  return {
    group, w, h, front: .1,
    lit(v) { live.userData.power.value = v; },
    update(t) {
      live.userData.time.value = t;
      // A window brightens when the light on its thread arrives.
      windows.forEach((_, i) => { const go = (t * .16 + (i * .618) % 1) % 1, on = go > .59 ? Math.exp(-(go - .59) * 5) : 0; lamps.setColorAt(i, col.setRGB(1.05 + on * 2, .5 + on * 1.25, .14 + on * .6)); });
      lamps.instanceColor.needsUpdate = true;
    }
  };
}
