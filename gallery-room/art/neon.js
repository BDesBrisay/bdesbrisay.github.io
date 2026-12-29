// After Hours: one bent tube for the price, one straight tube for the rule. Both run right round the room, in along
// the left wall, across the back and out along the right, so whoever is looking stands inside the chart.
import * as THREE from 'three';
import { mesh, tube, merge, dispose, clamp, smooth } from '../kit.js';

// [where along the back wall (0 to 1; past either end it turns the corner, in metres), how high].
const PRICE = [[-4.5, 0.50], [-3.95, 0.92], [-3.4, 0.24], [-2.9, 0.60], [-2.55, 0.36], [-1.95, 0.84], [-1.6, 0.60], [-1.05, 0.80], [-.55, 0.32], [-.2, 0.54], [.045, 0.14], [.085, 0.46], [.12, 0.28], [.165, 0.78], [.20, 0.54], [.235, 0.72], [.285, 0.22], [.32, 0.40], [.355, 0.18], [.42, 0.92], [.455, 0.68], [.50, 1.30], [.535, 1.01], [.575, 1.68], [.615, 1.18], [.645, 1.42], [.69, 0.96], [.745, 2.27], [.785, 1.93], [.85, 2.97], [.885, 2.63], [.955, 3.34], [1.25, 2.99], [1.7, 3.62], [2.2, 3.36], [2.9, 3.86], [3.4, 3.70], [4.5, 4.40]];
const RULE = .80, SIDE = 4.5;

function bent(points, radius) {
  const out = [];
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b) { out.push(new THREE.Vector2(p[0], p[1])); return; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const r = Math.min(radius, la * .42, lb * .42);
    const s = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], e = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
    for (let k = 0; k <= 7; k++) { const t = k / 7, u = 1 - t; out.push(new THREE.Vector2(u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1])); }
  });
  return out;
}

export async function build() {
  const group = new THREE.Group();
  const power = { value: 1 }, time = { value: 0 };
  const gas = (core, edge, strength, run) => new THREE.ShaderMaterial({
    uniforms: { power, time, core: { value: new THREE.Color(core) }, edge: { value: new THREE.Color(edge) }, strength: { value: strength } },
    vertexShader: 'varying vec3 n; varying vec3 v; varying float along; void main(){ along = uv.x; vec4 p = modelViewMatrix * vec4(position,1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float power, time, strength; uniform vec3 core, edge; varying vec3 n; varying vec3 v; varying float along;
      void main(){ float f = clamp(dot(normalize(n), normalize(v)), 0., 1.);
        float tick = ${run ? 'exp(-pow((fract(time * .11) * 1.5 - .2 - along) * 26., 2.)) * .55' : '0.'};
        vec3 c = mix(edge, core, smoothstep(.25, .95, f)) * strength * (1. + tick);
        gl_FragColor = vec4(mix(vec3(.035,.04,.038) * (.4 + f), c, power), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dark = new THREE.MeshStandardMaterial({ color: '#101211', roughness: .5 }), clear = new THREE.MeshStandardMaterial({ color: '#7f9088', roughness: .2, transparent: true, opacity: .55 });
  let level = 1;
  return {
    group, mural: true, front: .14, look: 1.9, aside: .14, focus: -.06,
    lit(v) { level = v; },
    arrange({ W, H, narrow }) {
      dispose(group); group.clear();
      const half = W / 2, up = narrow ? .62 : 1, lift = narrow ? H * .52 : 0;
      // s runs along the three walls as if they were one; out is the distance from the wall.
      const place = (s, y, out) => { const r = .16, over = Math.abs(s) - half; if (over <= -r) return new THREE.Vector3(s, y, out); const g = Math.sign(s); if (over >= r) return new THREE.Vector3(g * (half - out), y, over); const a = (over + r) / (2 * r) * Math.PI / 2, R = r; return new THREE.Vector3(g * (half - R + (R - out) * Math.sin(a)), y, R - (R - out) * Math.cos(a)); };
      const flat = bent(PRICE.map(([u, y]) => [u < 0 ? -half + u : u > 1 ? half + u - 1 : -half + u * W, lift + y * up * (narrow ? 1 : H / 5)]), .07), rule = lift + RULE * up * (narrow ? 1 : H / 5);
      const price = flat.map(p => place(p.x, p.y, .12)), line = []; for (let i = 0; i <= 160; i++) line.push(place((i / 80 - 1) * (half + SIDE), rule, .055));
      group.add(mesh(tube(price, .021, 1500, 14), gas('#d4ffe0', '#12e85e', 1.7, true), { cast: false, receive: false }), mesh(tube(line, .012, 300, 12), gas('#fff6e4', '#ffd9a0', .9, false), { cast: false, receive: false }));

      // Light on the plaster: brightness falls off with distance to the nearest glass.
      const L = W + SIDE * 2, gw = 560, gh = 180, field = new Uint16Array(gw * gh * 4), num = THREE.DataUtils.toHalfFloat, coarse = flat.filter((_, i) => i % 2 === 0);
      for (let j = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++, k += 4) {
        const x = (i + .5) / gw * L - L / 2, y = (j + .5) / gh * H; let best = 9, sum = 0;
        for (let q = 1; q < coarse.length; q++) { const a = coarse[q - 1], b = coarse[q], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; if (l2 < 1e-7 || Math.abs(x - a.x) > 3.2) continue; const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / l2), ox = x - a.x - t * dx, oy = y - a.y - t * dy, d2 = ox * ox + oy * oy; best = Math.min(best, d2); sum += Math.sqrt(l2) / (d2 + .05); }
        const fade = smooth(L / 2, L / 2 - .5, Math.abs(x)), g = Math.abs(y - rule);
        field[k] = num((sum * .0135 + .0085 / (best + .011)) * fade); field[k + 1] = num((.030 / (g + .10) + .0016 / (g * g + .006)) * .32 * fade); field[k + 3] = num(1);
      }
      const glow = new THREE.DataTexture(field, gw, gh, THREE.RGBAFormat, THREE.HalfFloatType); glow.magFilter = glow.minFilter = THREE.LinearFilter; glow.needsUpdate = true;
      const wash = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { glow: { value: glow }, power },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform sampler2D glow; uniform float power; varying vec2 u;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          void main(){ vec2 g = texture2D(glow, u).rg, q = u * vec2(${L.toFixed(2)}, ${H.toFixed(2)});
            vec3 c = vec3(.018, .40, .13) * g.r + vec3(.34, .24, .13) * g.g;
            // The trowel marks in the plaster catch it.
            c *= .74 + .34 * n(q * vec2(2.3, 2.9)) + .16 * n(q * vec2(9., 14.)) + .08 * n(q * vec2(90., 60.));
            gl_FragColor = vec4(c * power, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) / 200.;
          }`
      });
      const piece = (from, to, g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (from + (to - from) * uv.getX(i) + L / 2) / L); const m = mesh(g, wash, { cast: false, receive: false }); m.userData.ghost = true; group.add(m); };
      piece(-half, half, new THREE.PlaneGeometry(W, H).translate(0, H / 2, .004));
      piece(-half - SIDE, -half, new THREE.PlaneGeometry(SIDE, H).rotateY(Math.PI / 2).translate(-half + .004, H / 2, SIDE / 2));
      piece(half, half + SIDE, new THREE.PlaneGeometry(SIDE, H).rotateY(-Math.PI / 2).translate(half - .004, H / 2, SIDE / 2));

      // Hardware: glass posts, electrode caps, and the leads up to the ceiling.
      const parts = [], glass = [], post = (s, y, out) => { if (Math.abs(s) > half - .1) return; const a = place(s, y, 0), b = place(s, y, out), c = place(s, y, .012); for (const [p, q, r, list] of [[a, b, .006, glass], [a, c, .014, parts]]) list.push(tube([p, q], r, 1, 10)); };
      for (let i = 1; i < PRICE.length - 1; i += 3) { const [u, y] = PRICE[i], [v, z] = PRICE[i + 1], S = u => u < 0 ? -half + u : u > 1 ? half + u - 1 : -half + u * W; post((S(u) + S(v)) / 2, lift + (y + z) / 2 * up * (narrow ? 1 : H / 5), .10); }
      for (let s = -half - SIDE + .3; s < half + SIDE; s += 1.02) if (Math.abs(Math.abs(s) - half) > .2) post(s, rule, .045);
      group.add(mesh(merge(parts), dark), mesh(merge(glass), clear, { cast: false }));
      // The glass lights the room as well as the wall behind it.
      const green = '#2bff7e'; this.glows = [{ at: [-half + .5, 1.0, 1.6], aim: [0, 0, 2.2], size: [1.6, .2], color: green, power: 3.2 }, { at: [half - .5, 3.0, 1.6], aim: [0, 0, 2.2], size: [1.6, .2], color: green, power: 3.6 }, { at: [W * .12, 1.7, .4], aim: [W * .1, 0, 1.6], size: [W * .5, .2], color: green, power: 3.0 }, { at: [-W * .25, 1.0, .4], aim: [-W * .25, 0, 1.4], size: [W * .4, .2], color: green, power: 2.4 }, { at: [W * .22, H - 1.1, 1.3], aim: [W * .22, H, 1.3], size: [W * .5, .5], color: green, power: 2.6 }];
    },
    update(t) {
      time.value = t;
      // Neon catches in stutters, then holds.
      const strike = level >= 1 ? 1 : level < .12 ? 0 : (Math.sin(t * 61) + Math.sin(t * 37) > (1 - level) * 1.5 - .4 ? 1 : .12);
      power.value = strike * (1 + .012 * Math.sin(t * 7.3) + .01 * Math.sin(t * 19));
    }
  };
}
