// Repaired: a cracked slab of concrete, mended the way a tea bowl is, with gold.
import * as THREE from 'three';
import { canvas, texture, mesh, normalMap, rng, rbox, makeNoise } from '../kit.js';
import { plane } from '../media.js';

export async function build({ matter, bin }) {
  const w = 2.75, h = 1.95, d = .13, group = new THREE.Group(), r = rng(61), n = makeNoise(61), [c, x] = canvas(2200, 1560), S = 2200 / w, veins = [];
  // One crack from the top edge, forking on its way to the corner.
  const run = (px, py, a, len, wide, depth) => { const pts = [[px, py, wide]]; let v = a; for (let i = 0; i < len; i++) { v = a + n(i * .19, depth * 9 + px) * 1.15 + r.gauss() * .30; const step = r.range(.018, .045); px += Math.cos(v) * step; py += Math.sin(v) * step; pts.push([px, py, wide * (depth ? 1 - i / len : 1) * r.range(.55, 1.45) + .0010]); if (depth < 3 && r() < (depth ? .05 : .13) && i > 3) run(px, py, v + (r() < .5 ? -1 : 1) * r.range(.5, 1.1), Math.round(len * r.range(.25, .5)), wide * .55, depth + 1); if (Math.abs(px) > w / 2 + .03 || Math.abs(py) > h / 2 + .03) break; } veins.push(pts); };
  run(-.50, h / 2 + .02, -1.02, 96, .0098, 0);
  x.fillStyle = '#000'; x.fillRect(0, 0, 2200, 1560); x.lineCap = 'round'; x.lineJoin = 'round';
  const ink = (k, style) => { x.strokeStyle = style; for (const v of veins) for (let i = 1; i < v.length; i++) { x.lineWidth = Math.max(1.5, v[i][2] * 2 * S * k); x.beginPath(); x.moveTo((v[i - 1][0] + w / 2) * S, (h / 2 - v[i - 1][1]) * S); x.lineTo((v[i][0] + w / 2) * S, (h / 2 - v[i][1]) * S); x.stroke(); } };
  x.filter = 'blur(2.2px)'; ink(1, '#fff'); x.filter = 'none';
  const line = texture(c, { srgb: false }), [q, y] = canvas(2200, 1560); y.fillStyle = '#000'; y.fillRect(0, 0, 2200, 1560); y.filter = 'blur(5px)'; y.drawImage(c, 0, 0); y.globalCompositeOperation = 'lighter'; y.filter = 'blur(2px)'; y.globalAlpha = .5; y.drawImage(c, 0, 0);
  const face = matter.make({ size: [w, h], px: [3072, 2176], wrap: false, uniforms: { line }, tools: 'uniform sampler2D line;', code: `
      vec2 p = u * M; float a = fbm(p * 1.4, vec2(999.), 6), b = fbm(p * 24., vec2(999.), 4), pour = fbm(vec2(p.x * .8, p.y * 5.), vec2(999.), 5); vec3 v = cells(p * 24., vec2(999.)), g = cells(p * 70., vec2(999.));
      c = vec3(.43, .425, .41) * (1. + .30 * a + .11 * b + .16 * pour); c *= mix(vec3(1.), vec3(1.05, .98, .90), sat(pour + .2)); c = mix(c, c * mix(vec3(.62), vec3(1.25), g.z), smoothstep(.30, .22, g.x) * .35 * step(.5, fract(g.z * 7.)));
      float hole = smoothstep(.17, .10, v.x / (.3 + v.z)) * step(.55, v.z), l = texture2D(line, u).r, chip = smoothstep(.015, .25, textureLod(line, u + .003 * vec2(gn(p * 60., vec2(999.)), gn(p * 60. + 9., vec2(999.))), 2.5).r); c *= 1. - .55 * hole; c *= 1. - .34 * chip;
      r = .74 + .1 * b; h = .00030 * a + .00008 * b - .0032 * hole - .0026 * chip;` }, bin);
  group.add(mesh(rbox(w, h, d, .012), matter.wear('concrete', { color: '#a19e98' }), { at: [0, 0, d / 2 + .02] })); group.add(mesh(plane(w - .02, h - .02, 60, 44), matter.wear(face, { bump: 1.3 }), { cast: false, at: [0, 0, d + .0205] }));
  const gold = new THREE.MeshStandardMaterial({ color: '#f0b440', metalness: 1, roughness: .24, envMapIntensity: 1.8, normalMap: normalMap(q, 5), alphaMap: line, alphaTest: .42 }); gold.normalScale.set(1.2, 1.2); gold.userData.tone = new THREE.Color('#a08a5c'); group.add(mesh(plane(w - .02, h - .02, 60, 44), gold, { cast: false, at: [0, 0, d + .0225] })); group.children.at(-1).userData.ghost = false;
  const steel = matter.wear('brushed', { color: '#54575b', metalness: .9 }); for (const s of [-.95, .95]) group.add(mesh(rbox(.12, .035, d + .06, .005), steel, { at: [s, -h / 2 - .018, (d + .06) / 2] }), mesh(rbox(.12, .07, .014, .004), steel, { at: [s, -h / 2 + .012, d + .053] }));
  return { group, w, h: h + .06, front: d + .03, animated: false };
}
