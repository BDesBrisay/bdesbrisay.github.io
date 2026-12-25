// One Pull: every colour in the bucket, dragged across the panel once with a squeegee as wide as it is.
import * as THREE from 'three';
import { mesh, rbox } from '../kit.js';
import { plane } from '../media.js';

export async function build({ matter, bin }) {
  const w = 2.9, h = 2.0, paint = matter.make({ size: [w, h], px: [3584, 2472], wrap: false, tools: `
      // The blade skips and drags, so everything is long one way and short the other.
      float drag(vec2 p, float s, float k){ return fbm(vec2(p.x * k, p.y * s), vec2(9999.), 5); }
      vec3 ink(float t){ t = fract(t) * 6.; vec3 a = vec3(.015, .055, .19), b = vec3(.02, .36, .50), d = vec3(.93, .93, .89), e = vec3(.92, .33, .43), g = vec3(.98, .70, .16), q = vec3(.40, .74, .78);
        return t < 1. ? mix(a, b, smoothstep(.55, 1., t)) : t < 2. ? mix(b, d, smoothstep(.7, 1., t - 1.)) : t < 3. ? mix(d, e, smoothstep(.72, 1., t - 2.)) : t < 4. ? mix(e, g, smoothstep(.75, 1., t - 3.)) : t < 5. ? mix(g, q, smoothstep(.75, 1., t - 4.)) : mix(q, a, smoothstep(.7, 1., t - 5.)); }`, code: `
      vec2 p = u * M; p.y += .012 * gn(vec2(p.x * 1.6, p.y * 2.), vec2(999.)); float chat = gn(vec2(p.x * 9., p.y * .9), vec2(999.)), base = drag(p + 7., 2.4, .28), fine = drag(p + 3., 34., .55), hair = drag(p + 19., 190., .9);
      vec3 lower = ink(.12 + base * .95 + fine * .16), mid = ink(.40 + drag(p + 31., 3.4, .35) * 1.15 + fine * .26 + hair * .10), top = ink(.70 + drag(p + 53., 4.6, .5) * 1.05 + hair * .20 + .05 * chat);
      float skipA = smoothstep(-.05, .10, drag(p + 71., 7., 1.1) + .34 * hair + .10 * chat + .03), skipB = smoothstep(.02, .13, drag(p + 97., 11., 1.7) + .42 * hair + .14 * chat - .24 * smoothstep(.35, 1., u.x) + .05), tear = smoothstep(.30, .52, gn(p * vec2(26., 46.), vec2(9999.)) + .6 * chat);
      skipB *= 1. - .85 * tear; c = mix(lower, mid, skipA); c = mix(c, top, skipB); c *= .93 + .16 * hair + .06 * fine; float ridge = abs(hair); float lip = smoothstep(.985, 1., u.x) + smoothstep(.012, 0., u.x) * .4;
      r = .30 + .16 * (1. - skipB) + .1 * tear; h = .0016 * skipA + .0022 * skipB + .0011 * hair + .0007 * fine + .0009 * chat * skipB + .0045 * lip * (.6 + .6 * gn(p * vec2(8., 40.), vec2(999.)));` }, bin), group = new THREE.Group();
  group.add(mesh(rbox(w, h, .06, .004), matter.wear('linen', { color: '#e9e2d4' }), { at: [0, 0, .045] })); group.add(mesh(plane(w - .004, h - .004, 48, 34), matter.wear(paint, { bump: 1.25, clearcoat: .5, clearcoatRoughness: .22 }), { cast: false, at: [0, 0, .0762] }));
  return { group, w, h, front: .08, animated: false };
}
