// Public Comment: nineteen horns on one stem, all with the floor.
import * as THREE from 'three';
import { mesh, rng } from '../kit.js';

export async function build({ matter }) {
  const group = new THREE.Group(), r = rng(19), dyes = ['#c62f28', '#f1e6cd', '#1f4d8f', '#e9a628', '#c62f28', '#f1e6cd', '#2f7f73'], Z = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), steel = matter.wear('brushed', { color: '#8d9196', metalness: .9 });
  for (let i = 0; i < 19; i++) {
    const a = i * 2.39996 + .4, d = .285 * Math.sqrt(i + .25), x = Math.cos(a) * d * 1.18, y = Math.sin(a) * d * .88, R = r.range(.175, .235) * (i ? 1 : 1.25), L = r.range(.46, .60), dye = dyes[i % 7], horn = new THREE.Group();
    // The flare follows a real horn: slow, then all at once.
    const out = []; for (let k = 0; k <= 20; k++) { const t = k / 20; out.push(new THREE.Vector2(.022 + (R - .022) * (.36 * t + .64 * t ** 4.2), t * L)); } const lip = [new THREE.Vector2(R + .006, L + .002), new THREE.Vector2(R + .007, L + .008), new THREE.Vector2(R + .001, L + .011), new THREE.Vector2(R - .006, L + .006)], inside = out.map(p => new THREE.Vector2(Math.max(.004, p.x - .005), p.y)).reverse();
    const paint = new THREE.MeshPhysicalMaterial({ color: dye, roughness: .42, clearcoat: .6, clearcoatRoughness: .16 }), dark = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(dye).lerp(new THREE.Color(i % 7 === 1 || i % 7 === 5 ? '#c4402f' : '#f3e8d0'), i % 7 === 1 || i % 7 === 5 ? .85 : .82), roughness: .5 }); for (const m of [paint, dark]) m.side = THREE.DoubleSide;
    const spin = g => g.rotateX(Math.PI / 2); horn.add(mesh(spin(new THREE.LatheGeometry([...out, ...lip.slice(0, 2)], 44)), paint)); horn.add(mesh(spin(new THREE.LatheGeometry([...lip.slice(1), ...inside], 44)), dark)); horn.add(mesh(spin(new THREE.CylinderGeometry(.034, .034, .07, 32)).translate(0, 0, -.02), steel)); horn.add(mesh(new THREE.SphereGeometry(.024, 24, 16), matter.wear('satin', { color: '#121213' }), { at: [0, 0, L * .30] }));
    dir.set(x * .62 + r.gauss() * .10, y * .72 + r.gauss() * .10, 1).normalize(); horn.quaternion.setFromUnitVectors(Z, dir); const depth = .62 - d * .26; horn.position.set(x - dir.x * L * .55, y - dir.y * L * .55, Math.max(.06, depth - L * .45)); group.add(horn);
    const back = horn.position.clone(), stem = new THREE.Vector3(x * .25, y * .25, .02), len = back.distanceTo(stem), rod = mesh(new THREE.CylinderGeometry(.013, .013, len, 14), steel); rod.position.copy(back).lerp(stem, .5); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back.clone().sub(stem).normalize()); group.add(rod);
  }
  group.add(mesh(new THREE.CylinderGeometry(.36, .36, .03, 80).rotateX(Math.PI / 2), steel, { at: [0, 0, .016] })); return { group, w: 3.0, h: 2.25, front: .85, animated: false };
}
