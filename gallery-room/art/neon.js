// After Hours: one bent tube for the price, one straight tube for the rule.
import * as THREE from 'three';
import { mesh, tube, merge, mix } from '../kit.js';

const PRICE = [[-2.5, -.62], [-2.18, -.34], [-1.98, -.5], [-1.72, -.06], [-1.52, -.24], [-1.36, -.1], [-1.1, -.66], [-.9, -.46], [-.72, -.74], [-.4, .1], [-.2, -.1], [.02, .36], [.2, .2], [.42, .62], [.62, .28], [.78, .42], [1.0, .1], [1.24, .74], [1.42, .56], [1.74, 1.02], [1.92, .84], [2.42, 1.16]];
const RULE = .08;

function bent(points, radius, z) {
  const out = [];
  points.forEach((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b) { out.push(new THREE.Vector3(p[0], p[1], z)); return; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const r = Math.min(radius, la * .42, lb * .42);
    const s = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], e = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
    for (let k = 0; k <= 7; k++) { const t = k / 7, u = 1 - t; out.push(new THREE.Vector3(u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1], z)); }
  });
  return out;
}

export async function build() {
  const group = new THREE.Group();
  const price = bent(PRICE, .075, .13);
  price.unshift(new THREE.Vector3(-2.52, -.64, .02)); price.push(new THREE.Vector3(2.44, 1.17, .02));
  const rule = [new THREE.Vector3(-2.62, RULE, .02), new THREE.Vector3(-2.6, RULE, .06), new THREE.Vector3(2.6, RULE, .06), new THREE.Vector3(2.62, RULE, .02)];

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
  group.add(mesh(tube(price, .0165, 900, 14), gas('#c9ffd9', '#0fe05a', 1.5, true), { cast: false, receive: false }));
  group.add(mesh(tube(rule, .0105, 80, 12), gas('#fff6e4', '#ffd9a0', .8, false), { cast: false, receive: false }));

  // Light on the plaster: brightness falls off with distance to the nearest glass.
  const gw = 420, gh = 260, W = 12, H = 7.4;
  const field = new Uint16Array(gw * gh * 4), half = THREE.DataUtils.toHalfFloat;
  const near = (pts, x, y) => {
    let best = 9, sum = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      if (l2 < 1e-7) continue;
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / l2)), qx = x - a.x - t * dx, qy = y - a.y - t * dy, d2 = qx * qx + qy * qy;
      best = Math.min(best, d2); sum += Math.sqrt(l2) / (d2 + .05);
    }
    return [best, sum];
  };
  const coarse = price.filter((_, i) => i % 2 === 0);
  for (let j = 0, k = 0; j < gh; j++) for (let i = 0; i < gw; i++, k += 4) {
    const x = (i + .5) / gw * W - W / 2, y = (j + .5) / gh * H - H / 2;
    const [a, A] = near(coarse, x, y), [b, B] = near(rule, x, y);
    field[k] = half(A * .0125 + .0075 / (a + .011));
    field[k + 1] = half(B * .0042 + .0018 / (b + .006));
    field[k + 3] = half(1);
  }
  const glow = new THREE.DataTexture(field, gw, gh, THREE.RGBAFormat, THREE.HalfFloatType);
  glow.magFilter = glow.minFilter = THREE.LinearFilter; glow.needsUpdate = true;
  const wash = mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { glow: { value: glow }, power },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D glow; uniform float power; varying vec2 u;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      void main(){ vec2 g = texture2D(glow, u).rg;
        vec3 c = vec3(.018, .40, .13) * g.r + vec3(.34, .24, .13) * g.g;
        c *= .94 + .12 * h(floor(u * vec2(1900., 1070.)));
        vec2 rim = min(u, 1. - u); c *= smoothstep(0., .3, rim.x) * smoothstep(0., .3, rim.y);   // gone before the plane ends
        gl_FragColor = vec4(c * power, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h(gl_FragCoord.xy) - .5) / 200.;
      }`
  }), { cast: false, receive: false, at: [0, 0, .004] });
  group.add(wash);

  // Hardware: posts, electrode caps, cable and transformer.
  const dark = new THREE.MeshStandardMaterial({ color: '#101211', roughness: .5 }), parts = [], glass = [];
  const post = (x, y, z) => { glass.push(new THREE.CylinderGeometry(.006, .009, z, 10).rotateX(Math.PI / 2).translate(x, y, z / 2)); parts.push(new THREE.CylinderGeometry(.017, .017, .01, 14).rotateX(Math.PI / 2).translate(x, y, .005)); };
  for (const i of [2, 6, 10, 14, 18]) post((PRICE[i][0] + PRICE[i + 1][0]) / 2, (PRICE[i][1] + PRICE[i + 1][1]) / 2, .115);
  for (const x of [-2.2, -.95, .3, 1.55, 2.3]) post(x, RULE, .05);
  for (const p of [[-2.52, -.64], [2.44, 1.17], [-2.62, RULE], [2.62, RULE]]) parts.push(new THREE.CylinderGeometry(.027, .027, .05, 16).rotateX(Math.PI / 2).translate(p[0], p[1], .025));
  const cable = (a, b, sag) => { const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20; p.push(new THREE.Vector3(mix(a[0], b[0], t) + Math.sin(t * 3.1) * sag, mix(a[1], b[1], t), .014)); } return tube(p, .006, 50, 6); };
  parts.push(cable([2.62, RULE], [2.86, 6], .05), cable([2.44, 1.17], [2.78, 6], -.03));
  group.add(mesh(merge(parts), dark), mesh(merge(glass), new THREE.MeshStandardMaterial({ color: '#7f9088', roughness: .2, transparent: true, opacity: .55 }), { cast: false }));

  let level = 1;
  return {
    group, w: 5.3, h: 2.1, front: .14,
    lit(v) { level = v; },
    update(t) {
      time.value = t;
      // Neon catches in stutters, then holds.
      const strike = level >= 1 ? 1 : level < .12 ? 0 : (Math.sin(t * 61) + Math.sin(t * 37) > (1 - level) * 1.5 - .4 ? 1 : .12);
      power.value = strike * (1 + .012 * Math.sin(t * 7.3) + .01 * Math.sin(t * 19));
    }
  };
}
