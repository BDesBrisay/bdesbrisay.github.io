// Order Book: every rod is an order. Green wants to buy, red wants to sell, and nobody has moved yet.
import * as THREE from 'three';
import { mesh, rbox, rng, makeNoise, clamp } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, small }) {
  const group = new THREE.Group(), r = rng(66), n = makeNoise(66), cols = small ? 62 : 84, rows = small ? 38 : 52, gap = 3.2 / cols, W = 3.2, H = rows * gap, list = [], up = new THREE.Color();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = (i + .5) / cols * 2 - 1, v = (j + .5) / rows, side = u < 0 ? -1 : 1, d = Math.max(0, Math.abs(u) - .055), wall = Math.exp(-(((d - .32) / .045) ** 2)) * .20 + Math.exp(-(((d - .71) / .03) ** 2)) * .26, depth = d <= 0 ? .012 : .04 + d ** .85 * .30 + wall * (.7 + .3 * n(v * 6, side)) + n(i * .23, j * .19) * .05 + (r() - .5) * .025, k = clamp(1 - depth * 1.1);
    up.set(d <= 0 ? '#c9cdd2' : side < 0 ? ['#0f7a48', '#17a35f', '#5fd08c'][r.int(0, 2)] : ['#8f2219', '#c93c28', '#ee7452'][r.int(0, 2)]); list.push([(i + .5 + (j % 2) * .5 - cols / 2 - .25) * gap, (j + .5 - rows / 2) * gap, Math.max(.012, depth), up.getStyle()]);
  }
  const rod = new THREE.CylinderGeometry(gap * .37, gap * .37, 1, small ? 10 : 14).rotateX(Math.PI / 2).translate(0, 0, .5), metal = new THREE.MeshStandardMaterial({ metalness: .62, roughness: .30, envMapIntensity: 1.3 }); metal.userData.tone = new THREE.Color(.22, .22, .16);
  group.add(mesh(rbox(W + .06, H + .06, .04, .006), matter.wear('satin', { color: '#131514', rough: 1 }), { at: [0, 0, .022] })); group.add(many(rod, metal, list.length, (i, set) => set({ at: [list[i][0], list[i][1], .03], size: [1, 1, list[i][2] * 1.15], color: list[i][3] })));
  return { group, w: W + .06, h: H + .06, front: .5, animated: false };
}
