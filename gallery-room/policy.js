// The insurance paperwork that the Fulcrum pieces are made of. All of it is invented.
import { canvas, texture, rng } from './kit.js';

export const PAGES = [
  { head: 'Certificate of insurance', rows: [['Policy', 'HX-0017-B'], ['Insured', 'One diner, one roof'], ['Effective', 'Breakfast'], ['Falling objects', 'Covered']], hot: [0, 3] },
  { head: 'Schedule of locations', rows: [['Building', 'Brick, 1961'], ['Kitchen', 'Open'], ['Booths', '14'], ['Waffle irons', '3']], hot: [2] },
  { head: 'Endorsement 4', rows: [['Adds', 'Satellites'], ['Removes', 'Nothing'], ['Premium', 'See page 9']], hot: [0] },
  { head: 'Loss summary', rows: [['Reported', '7:42 am'], ['Cause', 'From above'], ['Injuries', 'One waffle'], ['Status', 'In review']], hot: [0, 1] }
];
export function page(data, seed) {
  const [c, x] = canvas(744, 1052), r = rng(seed);
  x.fillStyle = '#f6f2e8'; x.fillRect(0, 0, 744, 1052);
  x.fillStyle = '#1f2a55'; x.fillRect(60, 64, 46, 46);
  x.font = '700 37px "Schibsted Grotesk", Arial'; x.fillText(data.head, 126, 101);
  x.fillStyle = '#8b8678'; x.fillRect(60, 142, 624, 2);
  let y = 200;
  data.rows.forEach(([k, v], i) => {
    if (data.hot.includes(i)) { x.fillStyle = '#ffb52e'; x.fillRect(272, y - 34, 40 + v.length * 17.5, 50); }
    x.fillStyle = '#6d6859'; x.font = '400 27px "Schibsted Grotesk", Arial'; x.fillText(k, 60, y);
    x.fillStyle = '#23211c'; x.font = '600 31px "Schibsted Grotesk", Arial'; x.fillText(v, 290, y);
    y += 62;
  });
  y += 14;
  for (let p = 0; p < 3; p++) {
    for (let l = 0, n = r.int(3, 5); l < n && y < 860; l++, y += 23) {
      let at = 60; const end = l === n - 1 ? r.range(240, 480) : 684;
      x.fillStyle = '#8f8a7b';
      while (at < end) { const w = r.range(18, 74); x.fillRect(at, y, Math.min(w, end - at), 7); at += w + 9; }
    }
    if (p === 1) { x.fillStyle = '#ffb52e99'; x.fillRect(56, y - 34, 250, 24); }
    y += 24;
  }
  x.strokeStyle = '#1f2a55'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath();
  for (let i = 0; i <= 40; i++) x.lineTo(430 + i * 5.4, 950 - Math.sin(i * .9 + seed) * (22 - i * .4) * (r() * .5 + .6));
  x.stroke();
  x.fillStyle = '#8b8678'; x.fillRect(420, 976, 240, 2);
  return texture(c);
}

