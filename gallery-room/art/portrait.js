// Self-Portrait in ASCII: the résumé photo, typed. Nothing lies under the characters. Each one is chosen
// because its own shape comes closest to the patch of picture it stands on.
import * as THREE from 'three';
import { canvas, texture, mesh, breathe, clamp, mix, smooth } from '../kit.js';
import { hang, printed, soften } from '../media.js';

const GLYPHS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), FONT = 'Menlo, Consolas, "DejaVu Sans Mono", monospace', NX = 3, NY = 5;

export async function build(tools) {
  const { item, small } = tools, photo = new Image(); photo.src = item.image; await photo.decode();
  // The photo, cropped to the figure: left, top, width and height as shares of it.
  const crop = [.075, .055, .80, .945], ratio = crop[2] / crop[3] * photo.naturalWidth / photo.naturalHeight, h = 2.6, w = h * ratio;
  const COLS = 146, tall = 1.92, ROWS = Math.round(COLS / ratio / tall), [c, x] = canvas(COLS * NX, ROWS * NY);
  x.imageSmoothingQuality = 'high'; x.drawImage(photo, crop[0] * photo.naturalWidth, crop[1] * photo.naturalHeight, crop[2] * photo.naturalWidth, crop[3] * photo.naturalHeight, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data, light = new Float32Array(c.width * c.height);
  // The studio backdrop is a plain cool grey. Whatever is not backdrop gets typed.
  for (let i = 0; i < light.length; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = (r * .3 + g * .59 + b * .11) / 255, warm = (r - b) / 255;
    const backdrop = smooth(.055, -.005, warm) * smooth(.34, .46, l);
    light[i] = (1 - backdrop) * clamp(.10 + ((l - .10) / .72) ** 1.12 * .98 || .10);
  }
  // Lift the small differences, so the eyes and the smile survive being typed.
  const wide = soften(light.slice(), c.width, c.height, 13); for (let i = 0; i < light.length; i++) if (light[i] > .02) light[i] = clamp(light[i] + (light[i] - wide[i]) * (wide[i] > .3 ? 1.15 : .35), .055, 1);
  // How much ink each character puts in each part of its cell.
  const S = 10, [gc, gx] = canvas(NX * S, NY * S), shapes = []; let most = 0;
  for (const char of GLYPHS) {
    gx.fillStyle = '#000'; gx.fillRect(0, 0, gc.width, gc.height); gx.fillStyle = '#fff'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.font = `700 ${NY * S * .86}px ${FONT}`; gx.fillText(char, gc.width / 2, gc.height * .53);
    const p = gx.getImageData(0, 0, gc.width, gc.height).data, v = new Float32Array(NX * NY); for (let j = 0; j < gc.height; j++) for (let i = 0; i < gc.width; i++) v[Math.floor(j / S) * NX + Math.floor(i / S)] += p[(j * gc.width + i) * 4] / 255 / S / S;
    const sum = v.reduce((a, b) => a + b) / v.length; most = Math.max(most, sum); shapes.push({ char, v, sum });
  }
  const size = small ? 14 : 28, [out, y] = canvas(COLS * size, ROWS * size * tall); y.fillStyle = '#0c0b0a'; y.fillRect(0, 0, out.width, out.height); y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = `700 ${size * tall * .86}px ${FONT}`;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const want = []; let mean = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const l = light[(row * NY + j) * c.width + col * NX + i]; want.push(l * most); mean += l / NX / NY; }
      if (mean < .03) continue;
      let best = 0, least = 1e9; shapes.forEach((s, k) => { let e = (s.sum - mean * most) ** 2 * 26 + ((row * 7 + col * 13 + k * 31) % 17) * .00016; for (let i = 0; i < want.length; i++) e += (s.v[i] - want[i]) ** 2 * .55; if (e < least) { least = e; best = k; } });
      const k = mix(.62, 1, smooth(.15, .8, mean)); y.fillStyle = `rgb(${255 * k},${240 * k},${214 * k})`; y.fillText(shapes[best].char, (col + .5) * size, (row + .53) * size * tall);
    }
    await breathe();
  }
  return { ...hang(tools, printed(tools, out, { size: [w, h], rough: .7, tooth: .5, ink: 0 }), w, h, { frame: 'box', wood: 'black' }), focus: .24, animated: false };
}
