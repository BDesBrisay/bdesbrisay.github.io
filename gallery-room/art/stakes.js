// Highest Stake Wins: enamel signs for words people search for, and under each one the tokens staked on it.
import * as THREE from 'three';
import { mesh, rbox, rng, canvas, texture } from '../kit.js';
import { many } from '../media.js';

const WORDS = [['pizza', 31, '#c9302a'], ['cheap flights', 18, '#1f5fbf'], ['shoes', 44, '#1c1f28'], ['lawyer near me', 58, '#1f6b4a'], ['cat videos', 9, '#d98a1f'], ['vpn', 37, '#5a2f86'], ['how to nap', 3, '#c9c0a8']];
export async function build({ matter }) {
  const group = new THREE.Group(), r = rng(7), W = 3.9, H = 2.95, step = W / 7, y0 = -H / 2 + .1, oak = matter.wear('wood', { color: '#6a4326' }), brass = matter.wear('brushed', { color: '#e0a83c', metalness: .92, rough: .9 }), blue = new THREE.MeshPhysicalMaterial({ color: '#2a63f0', roughness: .3, clearcoat: 1 });
  group.add(mesh(rbox(W + .1, .07, .44, .008), oak, { at: [0, y0 - .035, .22] })); const T = .0325, R = .205, coins = [], spots = []; await document.fonts.load('800 90px Archivo').catch(() => {});
  WORDS.forEach(([word, n, color], i) => {
    const x = (i - 3) * step; for (let k = 0; k < n; k++) { const at = [x + r.gauss() * .0045, y0 + T * (k + .5), .145 + r.gauss() * .004]; coins.push(at); if (k === n - 1) spots.push(at); }
    const top = y0 + T * n, light = color === '#c9c0a8', [c, q] = canvas(900, 360); q.fillStyle = color; q.fillRect(0, 0, 900, 360); q.strokeStyle = q.fillStyle = light ? '#2a261e' : '#fff6e2'; q.lineWidth = 9; q.beginPath(); q.roundRect(24, 24, 852, 312, 34); q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle'; let size = 190; q.font = `800 ${size}px Archivo, Arial`; size = Math.min(size, size * 740 / q.measureText(word).width); q.font = `800 ${size}px Archivo, Arial`; q.fillText(word, 450, 186);
    const w = step - .05, h = w * .4, y = top + .16 + h / 2, slab = rbox(w, h, .022, .008); group.add(mesh(slab, new THREE.MeshPhysicalMaterial({ color, roughness: .25, clearcoat: 1 }), { at: [x, y, .13] }), mesh(new THREE.PlaneGeometry(w - .012, h - .012), new THREE.MeshPhysicalMaterial({ map: texture(c, { anisotropy: 16 }), roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }), { at: [x, y, .1415], cast: false }), mesh(new THREE.CylinderGeometry(.006, .006, .17, 10), brass, { at: [x, top + .08, .125] }));
  });
  const edge = []; for (let i = 0; i <= 1; i++) void i; const pr = [[0, -T / 2 + .002], [R * .86, -T / 2 + .002], [R * .88, -T / 2], [R - .003, -T / 2], [R, -T / 2 + .004], [R, T / 2 - .004], [R - .003, T / 2], [R * .88, T / 2], [R * .86, T / 2 - .002], [0, T / 2 - .002]].map(p => new THREE.Vector2(...p)); void edge;
  const disc = new THREE.LatheGeometry(pr, 72), p = disc.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); if (d > R - .001) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - (Math.round(a / 6.2832 * 72) % 2 ? .012 : 0); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } disc.computeVertexNormals();
  const isBlue = coins.map(() => r() < .16); for (const [mat, pick] of [[brass, false], [blue, true]]) { const list = coins.filter((_, i) => isBlue[i] === pick); group.add(many(disc, mat, list.length, (i, set) => set({ at: list[i], turn: [r.gauss() * .008, r() * 6, r.gauss() * .008] }))); }
  // A few that did not make the pile.
  for (let i = 0; i < 5; i++) { const m = mesh(disc, i % 2 ? blue : brass, { at: [(i - 2) * .72 + .28, y0 + R * .98, .30 + .02 * i] }); m.rotation.set(1.42, 0, r.range(-.2, .2)); m.scale.setScalar(.8); m.position.y = y0 + R * .79; m.position.z = .40; group.add(m); }
  return { group, w: W + .1, h: H, front: .34, animated: false, casts: false };
}
