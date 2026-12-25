// Ember: a flame made of nine sheets of acrylic, lit along their cut edges.
import * as THREE from 'three';
import { mesh, rbox, makeNoise } from '../kit.js';

export async function build({ matter, still }) {
  const group = new THREE.Group(), n = makeNoise(9), shape = new THREE.Shape(); shape.moveTo(.02, -1); shape.bezierCurveTo(-.56, -1, -.80, -.62, -.75, -.20); shape.bezierCurveTo(-.71, .12, -.50, .28, -.43, .60); shape.bezierCurveTo(-.30, .44, -.25, .28, -.25, .10); shape.bezierCurveTo(-.02, .34, .12, .66, .03, 1.08); shape.bezierCurveTo(.44, .80, .77, .30, .78, -.20); shape.bezierCurveTo(.79, -.66, .54, -1, .02, -1);
  const line = shape.getSpacedPoints(420).slice(0, -1), tones = ['#6b0b3c', '#a3103f', '#d81f3c', '#f23d33', '#ff642c', '#ff8c2b', '#ffb23a', '#ffd76a', '#fff3cf'], edges = [], sheets = tones.length;
  tones.forEach((tone, k) => {
    // Every sheet is the one before it, smaller and leaning a little further.
    const s = 1 - k * .098, z = .07 + k * .058, pts = line.map(p => { const u = (p.y + 1) / 2.1; return new THREE.Vector2(p.x * s + Math.sin(u * 3 + k * .55) * .030 * k * u, (p.y + 1) * s * (1 - k * .012) - 1 + k * .040); }), flat = new THREE.Shape(pts), face = new THREE.ShapeGeometry(flat), p = face.attributes.position, uv = face.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
    const tint = new THREE.Color(tone), glow = new THREE.MeshPhysicalMaterial({ color: tint, emissive: tint, emissiveIntensity: .20 + k * .065, transparent: true, opacity: .42 + k * .035, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }), pane = mesh(face, glow, { at: [0, 0, z + .006] }); pane.renderOrder = 2 + k * 2; pane.userData.ghost = true; group.add(pane);
    // The cut edge: a ribbon of light a centimetre deep.
    const pos = [], idx = [], N = pts.length; pts.forEach((q, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, o = .0042; for (const [d, e] of [[0, 0], [0, 1], [.012, 1], [.012, 0]]) pos.push(q.x + nx * o * (e ? -1 : 1), q.y + ny * o * (e ? -1 : 1), z + d); const j = (i + 1) % N; for (let f = 0; f < 4; f++) { const g = (f + 1) % 4; idx.push(i * 4 + f, j * 4 + f, i * 4 + g, j * 4 + f, j * 4 + g, i * 4 + g); } });
    const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rim.setIndex(idx); rim.computeVertexNormals(); const lit = new THREE.MeshBasicMaterial({ color: tint.clone().lerp(new THREE.Color('#fff'), .12), side: THREE.DoubleSide }); edges.push([lit, lit.color.clone(), 1.7 + k * .24, glow, glow.emissiveIntensity]); const m = mesh(rim, lit, { cast: false }); m.renderOrder = 3 + k * 2; m.userData.ghost = true; group.add(m);
  });
  const steel = matter.wear('brushed', { color: '#6f7277', metalness: .9 }); group.add(mesh(rbox(1.0, .07, .62, .012), steel, { at: [.0, -1.035, .33] }));
  let level = 1; const set = t => edges.forEach(([m, home, power, glow, e], k) => { const f = still ? 1 : 1 + n(t * .9 + k * .21, k * .13) * .22 + n(t * 3.1 + k * .4, 5) * .07; m.color.copy(home).multiplyScalar(power * f * level); glow.emissiveIntensity = e * f * level; }); set(0);
  return { group, w: 1.62, h: 2.2, front: .62, animated: !still, lit(v) { level = v; set(0); }, update: set, glows: [{ at: [0, -.15, .05], aim: [0, -.15, 0], size: [1.1, 1.5], color: '#ff4a2a', power: 1.1 }, { at: [0, -.25, .66], size: [.8, 1.2], color: '#ff7a3c', power: 1.4 }] };
}
