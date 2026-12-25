// Core Sample: a drill core through everything a web page stands on.
import * as THREE from 'three';
import { canvas, texture, mesh, makeNoise, rbox } from '../kit.js';

export async function build({ matter }) {
  const group = new THREE.Group(), R = .27, n = makeNoise(6), z = .40;
  const layers = [['AWS', 'concrete', { color: '#a5a29c' }, .44], ['DynamoDB', 'marble', { color: '#f1eee8', rough: 1.1 }, .30], ['Node.js', 'brushed', { color: '#9a9da2', metalness: .92 }, .15], ['GraphQL', 'wood', { color: '#5a3520', rough: .8 }, .36], ['TypeScript', 'slab', { color: '#7d8894' }, .27], ['React.js', 'brushed', { color: '#c99a49', metalness: .92 }, .19], ['CSS', null, { color: '#1b57a6' }, .24], ['UI/UX', 'wood', { color: '#dcc193' }, .28], ['Pixels', 'lit', {}, .11]];
  const total = layers.reduce((s, l) => s + l[3], 0), brass = matter.wear('brushed', { color: '#c49645', metalness: .9 }); let y = -total / 2, glows = [];
  layers.forEach(([name, kind, o, h], i) => {
    // The breaks between layers are natural ones, so they are never quite level.
    const g = new THREE.CylinderGeometry(R, R, h - .005, 120, 12), p = g.attributes.position, uv = g.attributes.uv, line = (a, k) => n(Math.cos(a) * .9 + k * 3.1, Math.sin(a) * .9 + k) * (k === 0 || k === layers.length || kind === 'lit' || layers[k - 1]?.[1] === 'lit' ? 0 : .055);
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), Z = p.getZ(j), a = Math.atan2(Z, x), t = p.getY(j) / (h - .005) + .5, d = Math.hypot(x, Z) / R, low = line(a, i) * d, high = line(a, i + 1) * d; p.setY(j, p.getY(j) + low * (1 - t) + high * t); if (d > .5) uv.setXY(j, a * R + i * .7, p.getY(j) + i * .37); else uv.setXY(j, x, Z); }
    if (kind === 'wood') for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j), uv.getX(j));
    g.computeVertexNormals();
    // Stitch the seam at the back so it cannot be seen.
    const m = kind === 'lit' ? new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff0ff').multiplyScalar(2.6) }) : kind ? matter.wear(kind, o) : new THREE.MeshPhysicalMaterial({ ...o, roughness: .05, clearcoat: 1, clearcoatRoughness: .03, emissive: '#0c3f9c', emissiveIntensity: .25 });
    const one = mesh(g, m, { at: [0, y + h / 2, z] }); one.rotation.y = Math.PI / 2; group.add(one); if (kind === 'lit') glows.push({ at: [0, y + h / 2, z + R + .02], size: [.4, .1], color: '#dff0ff', power: 4 }, { at: [0, y + h / 2, z - R - .02], aim: [0, y + h / 2, 0], size: [.4, .1], color: '#dff0ff', power: 6 });
    const [c, x] = canvas(720, 130); x.fillStyle = '#c9a052'; x.fillRect(0, 0, 720, 130); x.fillStyle = '#2b1d08'; x.font = '600 74px "Schibsted Grotesk", Arial'; x.textBaseline = 'middle'; x.fillText(name, 40, 70);
    group.add(mesh(rbox(.42, .074, .008, .002), brass, { at: [.70, y + h / 2, .010] })); group.add(mesh(new THREE.PlaneGeometry(.41, .066), new THREE.MeshStandardMaterial({ map: texture(c), color: '#a08c70', roughness: .5, metalness: .3 }), { cast: false, at: [.70, y + h / 2, .0150] }));
    group.add(mesh(new THREE.BoxGeometry(.49 - .27 + .02, .0045, .0045), brass, { at: [.385, y + h / 2, .008] })); y += h;
  });
  // A steel cradle holds it off the wall.
  const steel = matter.wear('brushed', { color: '#6d7075', metalness: .9 });
  for (const at of [-total / 2 - .02, total / 2 + .02]) { group.add(mesh(new THREE.CylinderGeometry(R + .02, R + .02, .03, 80), steel, { at: [0, at, z] })); group.add(mesh(rbox(.12, .03, z, .004), steel, { at: [0, at, z / 2] })); }
  group.add(mesh(rbox(.16, total + .3, .022, .004), steel, { at: [0, 0, .011] }));
  return { group, w: 1.7, h: total + .16, front: .5, animated: false, glows };
}
