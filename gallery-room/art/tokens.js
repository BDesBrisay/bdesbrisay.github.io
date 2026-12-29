// Payout: a wall of enamel tokens hung from pins, moving whenever the door opens.
import * as THREE from 'three';
import { mesh, rbox, rng, makeNoise, clamp } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), r = rng(25), n = makeNoise(25), gap = small ? .112 : .094, cols = Math.round(3.05 / gap), rows = Math.round(1.95 / (gap * .86)), R = gap * .60, W = cols * gap + .06, H = rows * gap * .86 + .08, count = cols * rows, z = .10, gold = Math.floor(rows * .58) * cols + Math.floor(cols * .69), palette = ['#07287a', '#0a47c4', '#1f74f0', '#4fb0ff', '#d8efff'].map(q => new THREE.Color(q)), C = new THREE.Color(), O = new THREE.Object3D();
  const at = i => { const c = i % cols, w = Math.floor(i / cols); return [(c + .5 + (w % 2 ? .25 : -.25) - cols / 2) * gap, (rows / 2 - w - .5) * gap * .86 + .02, z + .010]; };
  // Each disc is domed enamel in a thin metal rim, hung from its top edge.
  const disc = new THREE.LatheGeometry([[0, .0036], [R * .5, .0033], [R * .84, .0022], [R * .87, .0014], [R * .89, .0032], [R * .97, .0034], [R, .0018], [R, -.0010], [0, -.0012]].reverse().map(q => new THREE.Vector2(...q)), small ? 28 : 40).rotateX(Math.PI / 2).translate(0, -R * .86, 0), enamel = new THREE.MeshPhysicalMaterial({ metalness: .35, roughness: .30, clearcoat: .8, clearcoatRoughness: .10, envMapIntensity: 1.4 }); enamel.userData.tone = new THREE.Color('#1550b8');
  const discs = many(disc, enamel, count, (i, set) => { const [x, y, d] = at(i), t = clamp(.46 + n.fbm(x * .9 + 2, y * 1.1, 3) * .95 + (r() - .5) * .16) * 3.999, k = Math.floor(t); C.copy(palette[k]).lerp(palette[k + 1], t - k); set({ at: [x, y + R * .86, d], color: i === gold ? '#ffb52a' : C }); }); discs.frustumCulled = false; group.add(discs);
  const steel = matter.wear('brushed', { color: '#c3c8cd', metalness: .92 }); group.add(many(new THREE.CylinderGeometry(.0030, .0030, z - .03, 8).rotateX(Math.PI / 2), steel, count, (i, set) => { const [x, y] = at(i); set({ at: [x, y + R * .80, z * .5 + .022] }); })); group.add(many(new THREE.SphereGeometry(.0050, 10, 8), steel, count, (i, set) => { const [x, y, d] = at(i); set({ at: [x, y + R * .80, d + .006] }); }));
  group.add(mesh(rbox(W, H, .045, .008), matter.wear('satin', { color: '#0a1230', rough: .9 }), { at: [0, 0, .026] })); group.add(mesh(new THREE.TorusGeometry(R * 1.02, .0035, 10, 48), new THREE.MeshStandardMaterial({ color: '#ffcf62', metalness: 1, roughness: .2 }), { at: [at(gold)[0], at(gold)[1], z + .017], cast: false }));
  // The draught: a slow front that crosses the wall and lifts the lower edges.
  const place = t => { for (let i = 0; i < count; i++) { const [x, y, d] = at(i), gust = Math.max(0, n(x * .55 - t * .42, y * .4 + t * .05) + .12), a = gust * (.30 + .20 * Math.sin(t * 5.2 + i * 1.7)) + .035; O.position.set(x, y + R * .86, d); O.rotation.set(-a, n(x * 2 - t * .6, i * .37) * gust * .30, Math.sin(t * 2.1 + i * 2.3) * gust * .06); O.updateMatrix(); discs.setMatrixAt(i, O.matrix); } discs.instanceMatrix.needsUpdate = true; }; place(4);
  return { group, w: W, h: H, front: .13, animated: !still, casts: false, update: place };
}
