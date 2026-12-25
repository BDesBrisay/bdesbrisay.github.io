// Everybody You Said You Were: about two thousand fake cards, every one from a place that does not exist.
// Up close they are strangers. From across the room they are one very large card.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, merge, breathe, dispose, mix, clamp } from '../kit.js';

const FROM = ['STATE OF DENIAL', 'REPUBLIC OF ELSEWHERE', 'UNIVERSITY OF LIFE', 'NORTH SOUTHLAND', 'DEPT. OF MAYBE', 'PROVINCE OF TRUST ME', 'ISLE OF NOWHERE', 'TERRITORY OF VAGUE', 'LOWER UPPERTON', 'MINISTRY OF NAPS', 'COUNTY LINE', 'THE OTHER COAST'];
const NAMES = ['Definitely Realname', 'Totes McLegit', 'Ima Person', 'Mac Address', 'Paige Notfound', 'Al Ias', 'Justin Case', 'Faye Kname', 'Noah Fence', 'Sue Donym', 'Anne Onymous', 'Hugh Mann', 'Ida Clare', 'Rob Ott', 'Al Gorithm', 'Dee Faultuser', 'Phil Inblank', 'Guest Two', 'Jay Peg', 'Ella Vator', 'Admin Admin', 'Cap Tcha', 'Otto Fill', 'Bea Yourself'];
const SKIN = ['#f0c8a4', '#d9a06f', '#8d5a3a', '#5d3a28', '#e6b38a', '#b97a50'], HAIR = ['#241a17', '#5b3420', '#a8662f', '#d8b25c', '#7c7c80', '#8f2f1c', '#2c3a68'], TOP = ['#27456b', '#8a2f2b', '#3c6b52', '#d0a23a', '#3b3440', '#b8623a'];

// A drawn sitter, facing front, the way a passport office likes it. Nobody in particular.
function sitter(x, cx, cy, s, r, o = {}) {
  const skin = o.skin || r.pick(SKIN), hair = o.hair || r.pick(HAIR), top = o.top || r.pick(TOP), wide = o.wide ?? r.range(.90, 1.10), cut = o.cut ?? r.int(0, 5), dark = (k, c = '0,0,0') => `rgba(${c},${k})`;
  x.save(); x.translate(cx, cy); x.scale(s, s); const e = (a, b, w, h, c, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, t, 0, 7); x.fill(); };
  if (cut === 1 || cut === 4) { x.fillStyle = hair; x.beginPath(); x.moveTo(-.40 * wide, -.2); x.bezierCurveTo(-.62, .3, -.52, .62, -.40, .74); x.lineTo(.40, .74); x.bezierCurveTo(.52, .62, .62, .3, .40 * wide, -.2); x.fill(); }
  x.fillStyle = top; x.beginPath(); x.moveTo(-.95, 1.25); x.bezierCurveTo(-.9, .78, -.5, .72, -.2, .62); x.lineTo(.2, .62); x.bezierCurveTo(.5, .72, .9, .78, .95, 1.25); x.fill();
  x.fillStyle = skin; x.beginPath(); x.moveTo(-.17, .3); x.lineTo(-.19, .64); x.quadraticCurveTo(0, .84, .19, .64); x.lineTo(.17, .3); x.fill(); x.fillStyle = dark(.26); x.beginPath(); x.moveTo(-.17, .38); x.quadraticCurveTo(0, .66, .17, .38); x.lineTo(.18, .52); x.quadraticCurveTo(0, .70, -.18, .52); x.fill();
  for (const q of [-1, 1]) { e(q * .375 * wide, .02, .06, .11, skin); e(q * .38 * wide, .02, .03, .07, dark(.2)); }
  const head = () => { x.beginPath(); x.moveTo(-.37 * wide, -.15); x.bezierCurveTo(-.39 * wide, -.66, .39 * wide, -.66, .37 * wide, -.15); x.bezierCurveTo(.38 * wide, .22, .22, .52, 0, .53); x.bezierCurveTo(-.22, .52, -.38 * wide, .22, -.37 * wide, -.15); x.closePath(); };
  head(); x.fillStyle = skin; x.fill(); x.save(); head(); x.clip(); let g = x.createLinearGradient(-.4, 0, .4, 0); g.addColorStop(0, dark(.06, '255,240,220')); g.addColorStop(.55, dark(0)); g.addColorStop(1, dark(.36, '40,10,10')); x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
  for (const q of [-1, 1]) e(q * .2, .14, .09, .07, dark(.10, '220,60,40')); if (o.beard ?? r() < .2) { x.fillStyle = hair; x.globalAlpha = .88; x.beginPath(); x.moveTo(-.42, .04); x.bezierCurveTo(-.26, .24, -.16, .20, 0, .19); x.bezierCurveTo(.16, .20, .26, .24, .42, .04); x.lineTo(.42, .6); x.lineTo(-.42, .6); x.fill(); x.globalAlpha = 1; }
  x.restore();
  for (const q of [-1, 1]) { const a = q * .155 * wide; e(a, -.045, .078, .040, dark(.16)); e(a, -.035, .066, .033, '#f7f2ea'); e(a + .004, -.036, .030, .031, o.eye || '#3a2a20'); e(a + .004, -.036, .015, .016, '#0a0808'); e(a + .014, -.046, .007, .007, '#fff'); x.strokeStyle = hair; x.lineWidth = .030; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - .085, -.13 + q * .008); x.quadraticCurveTo(a, -.175, a + .085, -.13 - q * .008); x.stroke(); x.strokeStyle = dark(.5); x.lineWidth = .012; x.beginPath(); x.moveTo(a - .07, -.045); x.quadraticCurveTo(a, -.092, a + .07, -.045); x.stroke(); }
  x.strokeStyle = dark(.30, '60,20,10'); x.lineWidth = .020; x.beginPath(); x.moveTo(.028, -.05); x.quadraticCurveTo(.045, .06, .068, .115); x.quadraticCurveTo(.03, .15, -.042, .128); x.stroke(); x.strokeStyle = '#8b3b34'; x.lineWidth = .026; x.beginPath(); x.moveTo(-.105, .275); x.quadraticCurveTo(0, o.smile ?? r.range(.25, .31), .105, .275); x.stroke(); e(0, .33, .06, .016, dark(.12));
  x.fillStyle = hair; x.beginPath(); if (cut === 5) { x.moveTo(-.38 * wide, -.12); x.bezierCurveTo(-.40 * wide, -.42, -.36, -.42, -.33, -.30); x.lineTo(-.34, -.12); x.moveTo(.38 * wide, -.12); x.bezierCurveTo(.40 * wide, -.42, .36, -.42, .33, -.30); x.lineTo(.34, -.12); } else { const lift = [.62, .66, .74, .60, .70][cut]; x.moveTo(-.40 * wide, -.04); x.bezierCurveTo(-.50 * wide, -lift - .08, .50 * wide, -lift - .12, .40 * wide, -.04); x.bezierCurveTo(.36, -.20, .33, -.28, .24, -.33); x.bezierCurveTo(.05, cut === 2 ? -.42 : -.24, -.16, -.40, -.27, -.31); x.bezierCurveTo(-.34, -.24, -.36, -.16, -.40 * wide, -.04); } x.fill();
  if (o.specs ?? r() < .28) { x.strokeStyle = '#17161a'; x.lineWidth = .022; for (const q of [-1, 1]) { x.beginPath(); x.roundRect(q * .165 * wide - .105, -.115, .21, .155, .05); x.stroke(); } x.beginPath(); x.moveTo(-.06, -.05); x.lineTo(.06, -.05); x.stroke(); }
  x.restore();
}
const CW = 512, CH = 322, COLS = 8, ROWS = 8;
function card(x, i, r) {
  const hue = r.pick([205, 190, 28, 48, 140, 350, 260, 215]), dark = `hsl(${hue} 45% 34%)`, name = NAMES[i % NAMES.length], from = FROM[(i * 5 + 3) % FROM.length]; const g = x.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, `hsl(${hue} 34% 88%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360} 38% 79%)`); x.fillStyle = g; x.fillRect(0, 0, CW, CH);
  x.strokeStyle = dark; x.globalAlpha = .20; x.lineWidth = 1; const f = r.int(3, 9), a = r.range(8, 22); for (let k = -4; k < 30; k++) { x.beginPath(); for (let q = 0; q <= CW; q += 8) x.lineTo(q, k * 13 + Math.sin(q / CW * f * 6.28 + k * .35) * a); x.stroke(); } x.globalAlpha = 1;
  x.fillStyle = dark; x.fillRect(0, 0, CW, 50); x.fillStyle = '#fff'; x.font = '800 29px Archivo, Arial'; x.textBaseline = 'middle'; x.fillText(from, 18, 27, CW - 36);
  const px = i % 5 === 4 ? CW - 186 : 18; x.fillStyle = `hsl(${hue} 18% 76%)`; x.fillRect(px, 66, 168, 208); x.save(); x.beginPath(); x.rect(px, 66, 168, 208); x.clip(); sitter(x, px + 84, 176, 126, r); x.restore();
  const tx = px > 100 ? 18 : 204; x.fillStyle = '#16181d'; x.font = '700 27px Archivo, Arial'; x.fillText(name, tx, 88, 290); x.font = '500 17px Archivo, Arial'; [['BORN', ['Yes', 'A while ago', '31 FEB 1999', 'Allegedly', '1 JAN 1970'][r.int(0, 4)]], ['HEIGHT', ['Tall enough', 'In shoes', '5 ft 23', 'Varies'][r.int(0, 3)]], ['EYES', ['Two', 'Open', 'Both', 'Shifty'][r.int(0, 3)]], ['EXPIRES', ['Don’t we all', 'Never', 'Last week', 'At midnight'][r.int(0, 3)]]].forEach(([k, v], j) => { x.fillStyle = dark; x.fillText(k, tx, 126 + j * 27); x.fillStyle = '#16181d'; x.fillText(v, tx + 88, 126 + j * 27, 200); });
  x.strokeStyle = '#1b2a66'; x.lineWidth = 2.4; x.beginPath(); let sx = tx + 6; x.moveTo(sx, 256); for (let k = 0; k < 12; k++) x.quadraticCurveTo(sx += 6, 256 - r.range(4, 26), sx += r.range(4, 11), 256 + r.range(-4, 9)); x.stroke();
  x.fillStyle = '#16181d'; for (let q = 18; q < CW - 18;) { const w = r.range(1.5, 6); x.fillRect(q, 290, w, 24); q += w + r.range(2, 6); } if (i % 6 === 1) { x.save(); x.translate(330, 180); x.rotate(-.24); x.strokeStyle = x.fillStyle = '#c3261d'; x.lineWidth = 5; x.strokeRect(-104, -28, 208, 56); x.font = '800 40px Archivo, Arial'; x.textAlign = 'center'; x.fillText(r.pick(['NOT REAL', 'SPECIMEN', 'NICE TRY']), 0, 2, 196); x.restore(); }
}
// The one they add up to.
function whole(W, H, words, narrow) {
  const w = 1024, h = Math.round(w * H / W), [c, x] = canvas(w, h), k = w / W, r = rng(3), X = v => (v + W / 2) * k, Y = v => (H - v) * k; const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2f7f93'); g.addColorStop(.55, '#1d5570'); g.addColorStop(1, '#173a58'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#7fd0d8'; x.globalAlpha = .28; x.lineWidth = 5; for (let j = -3; j < 26; j++) { x.beginPath(); for (let q = 0; q <= w; q += 8) x.lineTo(q, j * 34 + Math.sin(q / w * 14 + j * .4) * 26); x.stroke(); } x.globalAlpha = 1;
  const bar = narrow ? h * .07 : h * .135; x.fillStyle = '#c93a28'; x.fillRect(0, 0, w, bar); x.fillStyle = '#fff3dc'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `800 ${bar * .74}px Archivo, Arial`; if ('letterSpacing' in x) x.letterSpacing = `${bar * .05}px`; { const long = x.measureText('IDENTIFICATION').width; x.save(); x.translate(w * .055, bar * .54); x.scale(w * .89 / long, 1); x.fillText('IDENTIFICATION', 0, 0); x.restore(); }
  const pw = narrow ? w * .74 : w * .40, ph = narrow ? h * .40 : h * .64, px = narrow ? w * .13 : w * .055, py = narrow ? h * .10 : h * .20; x.fillStyle = '#e9d9b8'; x.fillRect(px - 9, py - 9, pw + 18, ph + 18); const b = x.createLinearGradient(0, py, 0, py + ph); b.addColorStop(0, '#9fc3cc'); b.addColorStop(1, '#5d8c9f'); x.fillStyle = b; x.fillRect(px, py, pw, ph); x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip(); sitter(x, px + pw / 2, py + ph * .52, Math.min(pw * .92, ph * .74), r, { skin: '#eab48a', hair: '#2a1a16', top: '#d99a2b', cut: 2, wide: 1, beard: false, specs: true, smile: .33 }); x.restore();
  x.fillStyle = '#f3e4c2'; const by = h * .905; for (let q = w * .055; q < w * .945;) { const t = r.range(7, 20); if (!narrow || q < w) x.fillRect(q, by, t, h * .06); q += t + r.range(8, 17); }
  // The words need a quiet place.
  x.filter = 'blur(22px)'; x.fillStyle = 'rgba(5,14,24,.90)'; x.fillRect(X(words.x - words.w / 2) - 34, Y(words.y + words.h / 2) - 30, words.w * k + 68, words.h * k + 60); x.filter = 'none';
  return { data: x.getImageData(0, 0, w, h).data, w, h };
}
export async function build({ small }) {
  const group = new THREE.Group(), [c, x] = canvas(COLS * CW / (small ? 2 : 1), ROWS * CH / (small ? 2 : 1)), r = rng(404); x.scale(c.width / COLS / CW, c.width / COLS / CW);
  await document.fonts.load('800 29px Archivo').catch(() => {});
  for (let i = 0; i < COLS * ROWS; i++) { x.save(); x.translate((i % COLS) * CW, Math.floor(i / COLS) * CH); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); x.textAlign = 'left'; card(x, i, r); x.restore(); await breathe(); }
  const map = texture(c, { anisotropy: 16 }); map.userData.keep = true;
  return {
    group, mural: true, front: .04, look: 1.15, aside: -.25, focus: .04, animated: false, casts: false, dispose() { map.dispose(); },
    async arrange({ W, H, words, narrow }) {
      group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); group.clear(); const q = rng(8), big = whole(W, H, words, narrow), cols = Math.round(W / (narrow ? .172 : .186)), dx = W / cols, rows = Math.round(H / (dx * .655)), dy = H / rows, cw = dx * .955, ch = dy * .945, NX = 6, NY = 4, sets = [[], [], []], col = new THREE.Color(), O = new THREE.Object3D();
      const base = new THREE.PlaneGeometry(cw, ch, NX, NY).toNonIndexed(), rim = new THREE.BoxGeometry(cw, ch, .004).toNonIndexed(), rp = rim.attributes.position, keep = []; for (let i = 0; i < rp.count; i += 3) if (Math.abs(rim.attributes.normal.getZ(i)) < .5) keep.push(i, i + 1, i + 2);
      const P = [], N = [], U = [], K = []; const chunk = 3, out = Array.from({ length: chunk }, () => ({ P: [], N: [], U: [], K: [] })), v = new THREE.Vector3();
      const sample = (a, b) => { const i = (clamp(Math.floor((H - b) / H * big.h), 0, big.h - 1) * big.w + clamp(Math.floor((a / W + .5) * big.w), 0, big.w - 1)) * 4; return col.setRGB(big.data[i] / 255, big.data[i + 1] / 255, big.data[i + 2] / 255, THREE.SRGBColorSpace); };
      for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
        const id = q.int(0, COLS * ROWS - 1), u0 = (id % COLS) / COLS, v1 = 1 - Math.floor(id / COLS) / ROWS, loose = q() < .02, X = (i + .5) * dx - W / 2, Y = H - (j + .5) * dy; O.position.set(X + q.gauss() * .0012, Y + q.gauss() * .0012, .012 + q() * .007 + (loose ? .012 : 0)); O.rotation.set(q.gauss() * .035, q.gauss() * .035, q.gauss() * .010 + (loose ? q.gauss() * .10 : 0)); O.updateMatrix(); const o = out[Math.floor(j / rows * chunk)];
        const put = (pos, nor, a, u, w, dim) => { v.fromBufferAttribute(pos, a).applyMatrix4(O.matrix); o.P.push(v.x, v.y, v.z); sample(v.x, v.y); v.fromBufferAttribute(nor, a).transformDirection(O.matrix); o.N.push(v.x, v.y, v.z); o.U.push(u, w); o.K.push(col.r * dim, col.g * dim, col.b * dim); };
        for (let a = 0; a < base.attributes.position.count; a++) put(base.attributes.position, base.attributes.normal, a, u0 + base.attributes.uv.getX(a) / COLS, v1 - (1 - base.attributes.uv.getY(a)) / ROWS, 1.55);
        for (const a of keep) put(rp, rim.attributes.normal, a, u0 + .5 / COLS, v1 - .08 / ROWS, 1);
      }
      for (const o of out) { const g = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', o.P, 3], ['normal', o.N, 3], ['uv', o.U, 2], ['color', o.K, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); group.add(mesh(g, new THREE.MeshPhysicalMaterial({ map, vertexColors: true, roughness: .62, clearcoat: .10, clearcoatRoughness: .35 }))); await breathe(); }
    }
  };
}
