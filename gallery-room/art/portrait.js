// Self-Portrait in ASCII: the résumé photo, typed in its own colours. There is no picture underneath. Every
// character is chosen because its shape comes closest to the patch of photo it stands for, then inked so that
// ink and gap together average out to the colour of that patch.
import { canvas, breathe, clamp } from '../kit.js';
import { hang, printed, matte, soften } from '../media.js';

const GLYPHS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), FONT = 'Menlo, Consolas, "DejaVu Sans Mono", monospace', NX = 3, NY = 5, COLS = 150, TALL = 1.62;
const linear = v => (v / 255) ** 2.2, coded = v => Math.round(255 * clamp(v) ** (1 / 2.2));

export async function build(tools) {
  const { item, small } = tools, photo = new Image(); photo.src = item.image; await photo.decode();
  // The photo, cropped to the figure: left, top, width and height as shares of it.
  const crop = [.10, .055, .78, .945], ratio = crop[2] / crop[3] * photo.naturalWidth / photo.naturalHeight, h = 2.6, w = h * ratio;
  const ROWS = Math.round(COLS / ratio / TALL), [c, x] = canvas(COLS * NX, ROWS * NY);
  x.imageSmoothingQuality = 'high'; x.drawImage(photo, crop[0] * photo.naturalWidth, crop[1] * photo.naturalHeight, crop[2] * photo.naturalWidth, crop[3] * photo.naturalHeight, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data, light = new Float32Array(c.width * c.height);
  for (let i = 0; i < light.length; i++) light[i] = .2126 * linear(d[i * 4]) + .7152 * linear(d[i * 4 + 1]) + .0722 * linear(d[i * 4 + 2]);
  // Sharpen a little, so the eyes and the smile survive being typed.
  const wide = soften(light.slice(), c.width, c.height, 5), crisp = light.map((v, i) => clamp(v + (v - wide[i]) * .9, 0, 1));
  // How much ink each character puts in each part of its cell.
  const S = 10, [gc, gx] = canvas(NX * S, NY * S), shapes = []; let most = 0;
  for (const char of GLYPHS) {
    gx.fillStyle = '#000'; gx.fillRect(0, 0, gc.width, gc.height); gx.fillStyle = '#fff'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.font = `700 ${NY * S * .98}px ${FONT}`; gx.fillText(char, gc.width / 2, gc.height * .54);
    const p = gx.getImageData(0, 0, gc.width, gc.height).data, v = new Float32Array(NX * NY); for (let j = 0; j < gc.height; j++) for (let i = 0; i < gc.width; i++) v[Math.floor(j / S) * NX + Math.floor(i / S)] += p[(j * gc.width + i) * 4] / 255 / S / S;
    const sum = v.reduce((a, b) => a + b) / v.length; most = Math.max(most, sum); shapes.push({ char, v, sum });
  }
  const size = small ? 14 : 24, [out, y] = canvas(COLS * size, ROWS * size * TALL); y.fillStyle = '#050505'; y.fillRect(0, 0, out.width, out.height); y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = `700 ${size * TALL * .98}px ${FONT}`;
  const GAIN = .50;      // ink never fills a whole cell, so the picture as a whole is this much darker than the photo
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const want = [], tone = [0, 0, 0]; let mean = 0;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const at = (row * NY + j) * c.width + col * NX + i; want.push(crisp[at]); mean += crisp[at] / NX / NY; for (let k = 0; k < 3; k++) tone[k] += linear(d[at * 4 + k]) / NX / NY; }
      // Dark patches get light characters, bright ones get heavy characters.
      const ink = most * (.26 + .70 * clamp(mean / .72) ** .72); let best = 1, least = 1e9;
      shapes.forEach((s, k) => { if (!k) return; let e = (s.sum - ink) ** 2 * 30 + ((row * 7 + col * 13 + k * 31) % 17) * .0011; for (let i = 0; i < want.length; i++) e += (s.v[i] - want[i] / (mean + .02) * ink) ** 2 * .10; if (e < least) { least = e; best = k; } });
      const k = GAIN / shapes[best].sum, lum = .2126 * tone[0] + .7152 * tone[1] + .0722 * tone[2];
      y.fillStyle = `rgb(${tone.map(v => coded((lum + (v - lum) * 1.3) * k * (mean + .004) / (lum + .004))).join()})`; y.fillText(shapes[best].char, (col + .5) * size, (row + .54) * size * TALL);
    }
    await breathe();
  }
  const face = matte(printed(tools, out, { size: [w, h], rough: .9, tooth: .3, ink: 0 })); face.emissiveMap = face.map; face.emissive.set('#fff'); face.emissiveIntensity = .4;
  return { ...hang(tools, face, w, h, { frame: 'box', wood: 'black' }), focus: .24, animated: false };
}
