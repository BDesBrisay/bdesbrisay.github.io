// Whorl: a fingerprint two and a half metres tall, cut into limewood with a gouge.
import * as THREE from 'three';
import { mesh, rbox } from '../kit.js';
import { plane } from '../media.js';

export async function build({ matter, bin }) {
  const w = 1.95, h = 2.5, group = new THREE.Group();
  const wood = matter.make({ size: [w, h], px: [2400, 3072], wrap: false, tools: `
      // Each minutia is a slip in the phase, so ridges really end and really fork.
      float slip(vec2 p, vec2 at, float s){ return s * atan(p.y - at.y, p.x - at.x); }
      float ridges(vec2 p){ vec2 q = p - vec2(.03, .16); q += .035 * vec2(gn(q * 2.6 + 4., vec2(999.)), gn(q * 2.6 + 19., vec2(999.)));
        float whorl = length(vec2(q.x * 1.12 + q.y * .10, q.y * .84)), arch = -q.y * .92 + .10 * cos(q.x * 3.2), low = smoothstep(-.30, -.78, q.y + .22 * abs(q.x)); float f = mix(whorl, arch, low) * 118.;
        f += slip(p, vec2(.36, .42), 1.) + slip(p, vec2(-.42, .30), -1.) + slip(p, vec2(.22, -.18), 1.) + slip(p, vec2(-.30, -.34), -1.) + slip(p, vec2(-.12, .72), 1.) + slip(p, vec2(.48, -.42), -1.) + slip(p, vec2(.05, -.62), 1.) + slip(p, vec2(-.52, -.02), 1.) + slip(p, vec2(.30, .80), -1.) + slip(p, vec2(.03, .16), 1.);
        return f; }`, code: `
      vec2 p = (u - .5) * M; float f = ridges(p), wave = .5 + .5 * cos(f), ridge = smoothstep(.22, .66, wave), tip = length(vec2(p.x / .80, (p.y + .02) / (p.y > 0. ? 1.08 : 1.06))) + .02 * gn(p * 7., vec2(999.)), in_ = 1. - smoothstep(.965, .985, tip);
      vec3 wc; float wr, wh; oak(vec2(p.x, p.y + 4.), 1.9, 3.7, wc, wr, wh); c = mix(vec3(.80, .655, .47), vec3(.70, .54, .36), sat(.5 + .9 * fbm(vec2(p.x * 14., p.y * 1.1), vec2(999.), 5))); c *= 1. + .05 * gn(vec2(p.x * 420., p.y * 6.), vec2(9999.));
      // Little flats where the gouge was lifted and set down again.
      float along = gn(p * 11., vec2(999.)) * 3. + (atan(p.y - .16, p.x) * length(p) * 26.), chip = abs(fract(along) - .5) * 2., pore = smoothstep(.55, .8, gn(p * 95., vec2(999.)));
      float cut = 1. - ridge; c *= mix(1., .80 - .10 * chip, cut * in_); float ground_ = (1. - in_); vec3 v = cells(p * vec2(26., 19.), vec2(999.)); c *= mix(1., .86 + .12 * v.x, ground_);
      r = .60 - .12 * ridge * in_ + .05 * chip; h = in_ * (.0075 * ridge - .0010 * chip * cut - .0016 * pore * ridge) + ground_ * (.0040 + .0050 * v.x * v.x) * smoothstep(.985, 1.02, tip) - .0055 * smoothstep(.030, .0, abs(tip - .985)) + .00004 * gn(vec2(p.x * 420., p.y * 6.), vec2(9999.));` }, bin);
  group.add(mesh(rbox(w, h, .07, .006), matter.wear('wood', { color: '#cda877' }), { at: [0, 0, .04] })); group.add(mesh(plane(w - .008, h - .008, 40, 50), matter.wear(wood, { bump: 1.15 }), { cast: false, at: [0, 0, .0765] }));
  return { group, w, h, front: .08, animated: false };
}
