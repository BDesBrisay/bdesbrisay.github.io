// After the Rinse. The photograph is made in darkroom/ and mounted behind acrylic, edge to edge.
import * as THREE from 'three';
import { mesh, rbox } from '../kit.js';
import { photograph, printed, plane, glass } from '../media.js';
export async function build(tools) {
  const { map, ratio } = await photograph(tools, 'beads'), w = 3.0, h = w / ratio, group = new THREE.Group(); group.add(mesh(rbox(w - .16, h - .16, .05, .004), tools.matter.wear('satin', { color: '#1b1c1f' }), { at: [0, 0, .026] }), mesh(rbox(w, h, .016, .002), new THREE.MeshPhysicalMaterial({ color: '#dfe9ec', roughness: .06, clearcoat: 1 }), { at: [0, 0, .059] }), mesh(plane(w - .003, h - .003), printed(tools, map, { punch: 1.35, size: [w, h], rough: .6, tooth: .1, ink: 0 }), { cast: false, at: [0, 0, .0675] }), glass(w, h, .0685)); return { group, w, h, front: .07, animated: false };
}
