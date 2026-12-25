// Upfront: a wall of black books nobody asked for, and the red one that answers the question.
import * as THREE from 'three';
import { canvas, texture, mesh, rng } from '../kit.js';

const TITLES = ['Page Two', 'Page Three', 'Results 11–20', 'Sponsored', 'Also Sponsored', 'Did You Mean', 'Related Searches', 'See Also', 'Citation Needed', 'Abstract Only', 'Ten Blue Links', 'Printed Emails', 'Broken Link', 'Moved Permanently', 'Paywall', 'Page Nine', 'A Forum, 2004', 'Somebody’s Blog', 'Encyclopedia, Vol. 9', 'Lecture Slides (Final)', 'Lecture Slides (Final 2)', 'Unrelated', 'Mostly Unrelated', 'PDF, Scanned Sideways', 'Under Construction', 'Index of Indexes', 'Login Required', 'Comments', 'Cookie Policy', 'An Ad for Shoes', 'Mirror Site', 'Page Forty', 'Out of Print', 'Best Guess', 'Cached Copy', 'Press Release', 'Seven Pop-Ups', 'Terms, Unread'];

export async function build() {
  const w = 3.3, h = 2.36, deep = .3, r = rng(2011), group = new THREE.Group(), rows = 5, shelf = h / rows, books = [], red = { row: 2, x: .46 };
  for (let row = 0; row < rows; row++) {
    let x = -w / 2 + .03;
    while (x < w / 2 - .05) {
      const t = r.range(.028, .066), tall = r.range(.29, .405);
      if (row === red.row && x < red.x + .06 && x + t > red.x - .06) { x = red.x + .062; continue; }
      if (r() < .045) { x += r.range(.03, .09); continue; }
      if (x + t > w / 2 - .02) break;
      const lean = r() < .07 ? r.range(-.13, .13) : 0;
      books.push({ x: x + t / 2 + Math.abs(lean) * tall * .5, row, t, tall, lean, d: r.range(.2, .25), out: r.range(-.018, .012) });
      x += t + r.range(0, .0025) + Math.abs(lean) * tall;
    }
  }
  // Every spine gets its own cell: cloth, bands and a title in foil you have to lean in to read.
  const COLS = 64, CW = 64, CH = 440, lines = Math.ceil(books.length / COLS), [c, y] = canvas(COLS * CW, lines * CH), [m, z] = canvas(COLS * CW / 2, lines * CH / 2);
  z.fillStyle = 'rgb(0,170,0)'; z.fillRect(0, 0, m.width, m.height); z.scale(.5, .5);
  const tones = ['#d8cdb6', '#e3dac7', '#cbbfa6', '#ddd1b9', '#c4b79d'], order = [];
  books.forEach((b, i) => {
    const cx = (i % COLS) * CW, cy = Math.floor(i / COLS) * CH, tone = r.pick(tones), foil = r.pick(['#7a5c34', '#6a4a35', '#8a6a3a', '#5d4a3a']);
    y.fillStyle = tone; y.fillRect(cx, cy, CW, CH);
    const g = y.createLinearGradient(cx, 0, cx + CW, 0); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.25, 'rgba(255,255,255,.07)'); g.addColorStop(.6, 'rgba(255,255,255,.02)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); y.fillStyle = g; y.fillRect(cx, cy, CW, CH);
    for (let k = 0; k < 260; k++) { y.fillStyle = `rgba(255,255,255,${r() * .035})`; y.fillRect(cx + r() * CW, cy + r() * CH, 1, r() * 6); }
    y.fillStyle = foil; z.fillStyle = 'rgb(0,90,150)';
    for (const o of r.pick([[26, 32, 408, 414], [40, 400], [18, 58, 382, 422], [30, 410, 416, 422]])) { y.fillRect(cx, cy + o, CW, 2.4); z.fillRect(cx, cy + o, CW, 3); }
    if (!order.length) order.push(...TITLES.map(t => [r(), t]).sort((a, b) => a[0] - b[0]).map(p => p[1]));
    const title = order.pop(), size = Math.min(30, 300 / title.length * 1.75, 22 + b.t * 160);
    y.save(); y.translate(cx + CW / 2, cy + CH / 2); y.rotate(Math.PI / 2); y.font = `600 ${size}px "Schibsted Grotesk", Arial`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.scale(1, Math.min(1.5, .052 / b.t)); y.fillText(title, 0, 1); y.restore();
  });
  const pos = [], nor = [], uvs = [];
  const block = (g, u0, v0, u1, v1) => { const f = g.toNonIndexed(), uv = f.attributes.uv, nn = f.attributes.normal; for (let i = 0; i < uv.count; i++) { const front = nn.getZ(i) > .9; uv.setXY(i, front ? u0 + uv.getX(i) * (u1 - u0) : u0 + (u1 - u0) * .06, front ? v0 + uv.getY(i) * (v1 - v0) : v0 + (v1 - v0) * .5); } pos.push(...f.attributes.position.array); nor.push(...nn.array); uvs.push(...uv.array); };
  books.forEach((b, i) => {
    const floor = h / 2 - (b.row + 1) * shelf + .024, u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / lines;
    block(new THREE.BoxGeometry(b.t, b.tall, b.d).translate(0, b.tall / 2, 0).rotateZ(b.lean).translate(b.x, floor + Math.abs(b.lean) * b.t * .5, deep - .035 - b.d / 2 + b.out), u0, v1 - 1 / lines, u0 + 1 / COLS, v1);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const rough = texture(m, { srgb: false });
  group.add(mesh(g, new THREE.MeshStandardMaterial({ map: texture(c, { anisotropy: 16 }), roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: .8 })));

  const black = new THREE.MeshStandardMaterial({ color: '#161514', roughness: .62 }), slab = (bw, bh, bd, x, yy, zz) => group.add(mesh(new THREE.BoxGeometry(bw, bh, bd), black, { at: [x, yy, zz] }));
  slab(w, h, .02, 0, 0, .01); for (let i = 0; i <= rows; i++) slab(w + .05, .024, deep, 0, h / 2 - i * shelf + (i === rows ? .012 : i === 0 ? 0 : .012), deep / 2);
  for (const s of [-1, 1]) slab(.026, h + .024, deep, s * (w / 2 + .012), 0, deep / 2);

  // The one you needed.
  const [s, q] = canvas(256, 1200); q.fillStyle = '#d6201c'; q.fillRect(0, 0, 256, 1200);
  for (let k = 0; k < 9000; k++) { q.fillStyle = `rgba(${r() < .5 ? '255,150,130' : '80,0,0'},${r() * .1})`; q.fillRect(r() * 256, r() * 1200, r() < .5 ? 1 : 5, r() < .5 ? 5 : 1); }
  q.fillStyle = '#fff'; q.fillRect(0, 70, 256, 7); q.fillRect(0, 1123, 256, 7); q.save(); q.translate(128, 600); q.rotate(Math.PI / 2); q.font = '800 178px "Schibsted Grotesk", Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; if ('letterSpacing' in q) q.letterSpacing = '-4px'; q.fillText('Harvix', 0, 8); q.restore();
  const cloth = new THREE.MeshStandardMaterial({ color: '#d6201c', roughness: .6 }), leaf = new THREE.MeshStandardMaterial({ color: '#f1ebdd', roughness: .9 }), book = new THREE.Group(), tall = .43, t = .092, d = .3;
  book.add(mesh(new THREE.BoxGeometry(t, tall, .012), [cloth, cloth, cloth, cloth, new THREE.MeshStandardMaterial({ map: texture(s), roughness: .6 }), cloth], { at: [0, 0, d / 2] }));
  for (const e of [-1, 1]) book.add(mesh(new THREE.BoxGeometry(.006, tall, d), cloth, { at: [e * (t / 2 - .003), 0, 0] }));
  book.add(mesh(new THREE.BoxGeometry(t - .014, tall - .024, d - .02), leaf, { at: [0, 0, 0] }));
  const base = h / 2 - (red.row + 1) * shelf + .024 + tall / 2, rest = deep - .02 + .17; book.position.set(red.x, base, rest - d / 2); group.add(book);
  let want = 0, now = 0;
  return {
    group, w: w + .05, h, front: .32, books: books.length + 1, animated: false, casts: false,
    // Step up to it and the book comes the rest of the way.
    mode(m) { want = m === 'close' ? 1 : 0; },
    update(time, dt) { const gap = want - now; this.animated = this.casts = Math.abs(gap) > .001; if (!this.animated) return; now += gap * (1 - Math.exp(-dt * 2.6)); book.position.z = rest - d / 2 + now * .07; book.rotation.x = now * .05; }
  };
}
