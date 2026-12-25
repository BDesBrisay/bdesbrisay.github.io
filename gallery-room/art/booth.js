// Do Not Smile: three strips from the same booth, pinned the way they fell out of the slot. The heads are made in darkroom/.
import * as THREE from 'three';
import { canvas, texture, mesh, rng } from '../kit.js';
import { photograph, plane, hang } from '../media.js';
export async function build(tools) {
  const { map } = await photograph(tools, 'booth'), img = map.image, r = rng(12), cw = img.naturalWidth / 3, ch = img.naturalHeight / 4, w = .50, h = 2.02, out = hang(tools, tools.matter.wear('linen', { color: '#8c867b' }), 2.25, 2.22, { frame: 'box', wood: 'black', pane: false });
  for (let s = 0; s < 3; s++) {
    const [c, x] = canvas(760, Math.round(760 * h / w)); x.fillStyle = '#ece6d8'; x.fillRect(0, 0, 760, c.height); const fw = 680, fh = fw * ch / cw * .86; for (let i = 0; i < 4; i++) { const y = 40 + i * (fh + 22); x.drawImage(img, s * cw, i * ch + ch * .05, cw, ch * .86, 40, y, fw, fh); } x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = r() * .35; x.fillRect(r() * 760, r() * c.height, 1.5, r.range(3, 40)); } x.globalAlpha = 1;
    const sheet = plane(w, h, 14, 50), p = sheet.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h, u = p.getX(i) / w; p.setZ(i, .020 + (.5 - v) ** 2 * .055 + u * u * .035); } sheet.computeVertexNormals(); const strip = mesh(sheet, new THREE.MeshPhysicalMaterial({ map: texture(c, { anisotropy: 16 }), roughness: .30, clearcoat: .5, clearcoatRoughness: .12, side: THREE.DoubleSide }), { at: [(s - 1) * .66 + r.gauss() * .01, [-.01, .02, -.02][s], .036] }); strip.rotation.z = [.030, -.018, .036][s]; out.group.add(strip);
    const pin = mesh(new THREE.SphereGeometry(.017, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#c62d22', roughness: .2, clearcoat: 1 }), { at: [strip.position.x, strip.position.y + h / 2 - .035, .072] }); out.group.add(pin);
  }
  return { ...out, front: .12, animated: false };
}
