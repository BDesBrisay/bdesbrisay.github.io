// Self-Portrait as Source: the résumé photo, set in the text of PROJECTS.js.
import * as THREE from 'three';
import { canvas, texture, mesh, breathe, frameGeometry, clamp } from '../kit.js';

export async function build({ item, items, small }) {
  const w = 2.5, h = 2.5;
  const photo = new Image();
  photo.src = item.image;
  await photo.decode();
  const source = await fetch('./PROJECTS.js').then(r => r.text()).catch(() => JSON.stringify(items));
  const text = source.slice(source.indexOf('const PROJECTS')).replace(/\s+/g, ' ');

  const size = small ? 2048 : 3584, cols = small ? 150 : 208, cw = size / cols, ch = cw * 1.68, rows = Math.ceil(size / ch);
  const [tiny, t] = canvas(cols, rows);
  t.imageSmoothingQuality = 'high';
  t.drawImage(photo, 0, 0, cols, rows);
  const px = t.getImageData(0, 0, cols, rows).data;

  const [c, ctx] = canvas(size, size);
  ctx.fillStyle = '#0e0d0c'; ctx.fillRect(0, 0, size, size);
  // A dim underpainting carries the face from across the room; the characters carry it up close.
  ctx.globalAlpha = .56; ctx.filter = `blur(${size / 400}px)`;
  ctx.drawImage(photo, 0, 0, size, size);
  ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  let i = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const p = (y * cols + x) * 4, r = px[p], g = px[p + 1], b = px[p + 2];
      const light = (r * .3 + g * .59 + b * .11) / 255, lift = 1.14 + .22 * light;
      const char = text[i++ % text.length];
      if (char === ' ') continue;
      ctx.font = `${light > .5 ? 700 : 500} ${ch * .96}px Menlo, Consolas, monospace`;
      ctx.fillStyle = `rgb(${clamp(r * lift + 20, 0, 255)},${clamp(g * lift + 18, 0, 255)},${clamp(b * lift + 20, 0, 255)})`;
      ctx.fillText(char, (x + .5) * cw, (y + .5) * ch);
    }
    await breathe();
  }
  const group = new THREE.Group();
  group.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture(c, { anisotropy: 16 }), roughness: .7 }), { cast: false, at: [0, 0, .05] }));
  const frame = frameGeometry(w, h, [[0, .045], [.004, .07], [.03, .07], [.034, .066], [.034, 0]]);
  group.add(mesh(frame, new THREE.MeshStandardMaterial({ color: '#1c1a18', roughness: .5 })));

  return { group, w: w + .07, h: h + .07, front: .06, animated: false };
}
