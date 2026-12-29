// Ask Around: one lit question at the top, and a cord from it to every house that keeps a piece of the answer.
import * as THREE from 'three';
import { mesh, rbox, rng, merge, tube, canvas, texture } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, still }) {
  const group = new THREE.Group(), r = rng(60), W = 3.9, H = 3.1, walls = [], roofs = [], doors = [], cords = [], panes = [], top = H / 2 - .20, cols = 12, rows = 5; await document.fonts.load('600 120px Archivo').catch(() => {});
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i - (cols - 1) / 2 + (j % 2 ? .25 : -.25)) * (W / cols) * .97, y = top - .78 - j * .455, w = r.range(.15, .19), h = r.range(.11, .16), d = .11, z = .055 + (j % 2) * .02;
    walls.push(rbox(w, h, d, .004).translate(x, y, z)); const gable = new THREE.Shape([[-w / 2 - .012, 0], [w / 2 + .012, 0], [0, w * r.range(.40, .62)]].map(p => new THREE.Vector2(...p))); roofs.push(new THREE.ExtrudeGeometry(gable, { depth: d + .02, bevelEnabled: false }).translate(x, y + h / 2, z - d / 2 - .004)); const s = r() < .5 ? -1 : 1; doors.push(rbox(.030, .062, .008, .002).translate(x + s * w * .24, y - h / 2 + .031, z + d / 2 + .002)); panes.push([x - s * w * .18, y + .008, z + d / 2 + .002, r() * 9]);
    const from = new THREE.Vector3(x * .40, top - .15, .10), roof = new THREE.Vector3(x, y + h / 2 + .06, z + d / 2 + .02), mid = .5 + r() * .2; cords.push(tube(new THREE.CubicBezierCurve3(from, new THREE.Vector3(x * .42, top - .15 - (top - y) * mid, .16 + r() * .10), new THREE.Vector3(x, y + .42, .17 + r() * .08), roof), .0042, 34, 6));
  }
  group.add(mesh(merge(walls), matter.wear('satin', { color: '#e6ddca' })), mesh(merge(roofs), matter.wear('satin', { color: '#c9452c' })), mesh(merge(doors), matter.wear('satin', { color: '#1b2c66' })), mesh(merge(cords), new THREE.MeshStandardMaterial({ color: '#ffcf5a', roughness: .5, emissive: '#a86a00', emissiveIntensity: .30 })));
  const bw = 2.5, bh = .30, bar = new THREE.Shape(); bar.absarc(bw / 2 - bh / 2, 0, bh / 2, -Math.PI / 2, Math.PI / 2); bar.absarc(-bw / 2 + bh / 2, 0, bh / 2, Math.PI / 2, Math.PI * 1.5); const [c, x] = canvas(2500, 300); x.fillStyle = '#f7faff'; x.fillRect(0, 0, 2500, 300); x.fillStyle = '#10204f'; x.font = '600 128px Archivo, Arial'; x.textBaseline = 'middle'; x.fillText('does anybody know a good plumber', 270, 158, 2080); x.strokeStyle = '#2f66e8'; x.lineWidth = 18; x.beginPath(); x.arc(142, 138, 46, 0, 7); x.moveTo(176, 172); x.lineTo(214, 210); x.stroke();
  const face = new THREE.ShapeGeometry(bar, 32), p = face.attributes.position; for (let i = 0; i < p.count; i++) face.attributes.uv.setXY(i, p.getX(i) / bw + .5, p.getY(i) / bh + .5); group.add(mesh(new THREE.ExtrudeGeometry(bar, { depth: .12, bevelEnabled: false, curveSegments: 32 }), matter.wear('brushed', { color: '#b4b9c2', metalness: .85 }), { at: [0, top, .02] }), mesh(face, new THREE.MeshBasicMaterial({ map: texture(c, { anisotropy: 16 }), color: new THREE.Color(1.35, 1.35, 1.4) }), { at: [0, top, .1415], cast: false }));
  const windows = many(new THREE.PlaneGeometry(.036, .040), new THREE.MeshBasicMaterial(), panes.length, (i, set) => set({ at: panes[i].slice(0, 3), color: '#fff' }), { cast: false }), C = new THREE.Color(), glow = new THREE.Color('#ffb648'); windows.userData.ghost = true; group.add(windows);
  // Lights come on as the question arrives.
  const lit = t => { panes.forEach((q, i) => { const v = Math.max(0, Math.sin(t * .55 + q[3])); windows.setColorAt(i, C.copy(glow).multiplyScalar(.5 + 5 * v * v)); }); windows.instanceColor.needsUpdate = true; }; lit(2);
  return { group, w: W, h: H, front: .2, animated: !still, casts: false, glows: [{ at: [0, top, .45], aim: [0, top - .8, 0], size: [2.4, .22], color: '#e6eeff', power: 1.4 }], update(t) { lit(t); } };
}
