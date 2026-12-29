// Same Moon: one negative cut down the middle, half for each of the people on the call.
import * as THREE from 'three';
import { photograph, printed, hang, plane } from '../media.js';
export async function build(tools) {
  const { map, ratio } = await photograph(tools, 'moons'), H = 1.55, W = H * ratio / 2, group = new THREE.Group(), paper = printed(tools, map, { punch: 1.35, size: [W * 2, H], rough: .45, tooth: .3, ink: 0 }); let one;
  for (const s of [0, 1]) { const sheet = plane(W, H), uv = sheet.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + s) / 2); one = hang(tools, paper, W, H, { frame: 'box', wood: 'black', pane: true, sheet }); one.group.position.x = (s - .5) * (one.w + .035); group.add(one.group); }
  return { group, w: one.w * 2 + .035, h: one.h, front: .06, animated: false };
}
