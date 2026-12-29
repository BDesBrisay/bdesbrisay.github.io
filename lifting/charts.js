import { KINDS, addDays, entryMinutes, shortDay, toDate, weekStart, weekday } from './core.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

/** The streak, loaded on a bar. The newest day is the outermost plate. */
export function barbell(streak, state, today, fresh) {
  const main = {};
  for (const e of state.entries) if (!main[e.date] || e.kind === 'lift') main[e.date] = e.kind;
  const list = [];
  for (let d = today; list.length < 11; d = addDays(d, -1)) {
    const s = streak.days[d];
    if (s === 'moved' || s === 'spotted') list.unshift([d, s]);
    else if (s !== 'pending') break;
  }
  const size = { lift: 150, hoops: 124, run: 124, bike: 124, walk: 104, other: 104 };
  let x = 34, out = '';
  for (const [d, s] of list) {
    if (s === 'spotted') { out += `<rect x="${x}" y="60" width="7" height="40" rx="2" class="clip"><title>${shortDay(d)}: covered by a spotter</title></rect>`; x += 10; continue; }
    const kind = main[d], h = size[kind], w = kind === 'lift' ? 25 : 20;
    out += `<g class="${d === today && fresh ? 'slide' : ''}"><rect x="${x}" y="${80 - h / 2}" width="${w}" height="${h}" rx="5" class="p-${KINDS[kind].plate}"><title>${shortDay(d)}: ${KINDS[kind].name}</title></rect><rect x="${x + 3}" y="${80 - h / 2 + 7}" width="2.5" height="${h - 14}" rx="1" class="shine"/></g>`;
    x += w + 2.5;
  }
  if (!streak.doneToday) out += `<rect x="${x + 1}" y="19" width="23" height="122" rx="5" class="waiting"/>`;
  const label = `${streak.count} day streak on the bar${streak.doneToday ? '' : ', with room for today'}`;
  return `<svg class="barbell" viewBox="0 0 340 160" role="img" aria-label="${label}"><rect x="0" y="74" width="24" height="12" class="steel"/><rect x="24" y="62" width="8" height="36" rx="2" class="steel"/><rect x="32" y="70" width="296" height="20" rx="3" class="steel"/><rect x="32" y="73" width="296" height="3" class="glint"/>${out}</svg>`;
}

export function sidePlates({ plates }) {
  if (!plates.length) return '';
  let x = 14;
  const tall = { 45: 34, 35: 30, 25: 26, 10: 20, 5: 16, 2.5: 12 }, color = { 45: 'blue', 35: 'yellow', 25: 'green', 10: 'white', 5: 'red', 2.5: 'dark' };
  const body = plates.map((p) => { const h = tall[p] || 22, w = p >= 25 ? 8 : 6; const r = `<rect x="${x}" y="${18 - h / 2}" width="${w}" height="${h}" rx="2" class="p-${color[p] || 'white'}"/>`; x += w + 1.5; return r; }).join('');
  return `<svg class="side" viewBox="0 0 ${x + 12} 36" width="${x + 12}" height="36" aria-hidden="true"><rect y="15.5" width="${x + 12}" height="5" class="steel"/><rect x="9" y="11" width="3" height="14" class="steel"/>${body}</svg>`;
}

/** You against 2020, by training week. */
export function raceChart({ ghost, mine }, name) {
  const n = Math.max(ghost.length, mine.length, 2), all = [...ghost, ...mine].filter(Boolean);
  if (!all.length) return '';
  const lo = Math.floor((Math.min(...all) - 10) / 20) * 20, hi = Math.ceil((Math.max(...all) + 5) / 20) * 20;
  const W = 340, H = 190, X = (i) => 34 + (i * (W - 100)) / (n - 1), Y = (v) => 12 + ((hi - v) * (H - 42)) / (hi - lo);
  const step = (hi - lo) / 4 > 25 ? 40 : 20;
  let g = '';
  for (let v = lo; v <= hi; v += step) g += `<line x1="34" x2="${W - 66}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="28" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.ceil(n / 7);
  for (let i = 0; i < n; i += every) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${i + 1}</text>`;
  const pts = (list) => list.map((v, i) => (v ? [X(i), Y(v), v, i] : null)).filter(Boolean);
  const line = (p, c) => (p.length > 1 ? `<polyline points="${p.map((q) => `${q[0]},${q[1]}`).join(' ')}" class="line ${c}"/>` : '');
  const a = pts(ghost), b = pts(mine);
  // Past week six the 2020 line holds at its best, so there is always something to beat.
  const best = Math.max(0, ...ghost.filter(Boolean));
  const hold = ghost.length && n > ghost.length ? `<line x1="${X(ghost.length - 1)}" x2="${X(n - 1)}" y1="${Y(best)}" y2="${Y(best)}" class="line ghost hold"/>` : '';
  let ya = a.length ? Y(best) + 4 : 0, yb = b.length ? b.at(-1)[1] + 4 : 0;
  const clash = a.length && b.length && Math.abs(ya - yb) < 14 && b.at(-1)[3] === n - 1;
  if (clash) { const up = yb <= ya; yb = up ? ya - 14 : ya + 14; }
  const end = (x, y, t, c) => `<text x="${x + 8}" y="${y}" class="end ${c}">${t}</text>`;
  const marks = b.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${i === b.length - 1 ? 5 : 3.5}" class="dot"/>`).join('');
  const hits = Array.from({ length: n }, (_, i) => `<rect x="${X(i) - (W - 100) / (n - 1) / 2}" y="0" width="${(W - 100) / (n - 1)}" height="${H}" class="hit" data-tip="Week ${i + 1}: ${mine[i] ? `you ${mine[i]}` : 'you not yet'}${ghost.length ? `, 2020 ${ghost[i] || best}` : ''}"/>`).join('');
  return `<figure data-chart><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)} top weight by training week">${g}${line(a, 'ghost')}${hold}${line(b, 'mine')}${marks}${a.length ? end(X(n - 1), ya, `2020 ${best}`, 'muted') : ''}${b.length ? end(b.at(-1)[0], yb, `You ${b.at(-1)[2]}`, 'strong') : ''}${hits}</svg><output></output>
  <details><summary>Show as a table</summary><table><tr><th>Week</th><th>You</th>${ghost.length ? '<th>2020</th>' : ''}</tr>${Array.from({ length: n }, (_, i) => `<tr><td>${i + 1}</td><td>${mine[i] || ''}</td>${ghost.length ? `<td>${ghost[i] || ''}</td>` : ''}</tr>`).join('')}</table></details></figure>`;
}

export function volumeChart(weeks) {
  const W = 340, H = 150, max = Math.max(...weeks.map((w) => w.volume), 1), bw = (W - 8) / weeks.length;
  const bars = weeks.map((w, i) => {
    const h = (w.volume / max) * 100, x = 4 + i * bw;
    const mark = w.volume ? `<path d="M${x + 2} 122v${-(h - 4)}q0-4 4-4h${bw - 12}q4 0 4 4v${h - 4}z" class="bar ${i === weeks.length - 1 ? 'now' : ''}"/>` : '';
    return `${mark}${w.volume === max ? `<text x="${x + bw / 2}" y="${116 - h}" text-anchor="middle" class="strong">${max >= 1000 ? `${(max / 1000).toFixed(1)}k` : fmt(max)}</text>` : ''}<rect x="${x}" y="0" width="${bw}" height="${H}" class="hit" data-tip="Week of ${shortDay(w.start)}: ${fmt(w.volume)} lb, ${w.sets} sets"/>`;
  }).join('');
  const marks = [0, 4, 8, weeks.length - 1].map((i) => `<text x="${4 + (i + 0.5) * bw}" y="142" text-anchor="middle">${i === weeks.length - 1 ? 'Now' : shortDay(weeks[i].start)}</text>`).join('');
  return `<figure data-chart><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pounds lifted each week"><line x1="0" x2="${W}" y1="122.5" y2="122.5" class="grid"/>${bars}${marks}</svg><output></output>
  <details><summary>Show as a table</summary><table><tr><th>Week of</th><th>Pounds</th><th>Sets</th><th>Days moved</th></tr>${weeks.map((w) => `<tr><td>${shortDay(w.start)}</td><td>${fmt(w.volume)}</td><td>${w.sets}</td><td>${w.days}</td></tr>`).join('')}</table></details></figure>`;
}

export function calendar(state, today, n = 16) {
  const byDay = {};
  for (const e of state.entries) (byDay[e.date] ||= []).push(e);
  const first = addDays(weekStart(today), -7 * (n - 1));
  let out = '', month = -1;
  for (let i = 0; i < n * 7; i += 1) {
    const d = addDays(first, i), col = Math.floor(i / 7), row = i % 7, list = byDay[d] || [];
    if (d > today) break;
    if (!row && toDate(d).getMonth() !== month) { month = toDate(d).getMonth(); if (col < n - 1) out += `<text x="${26 + col * 19.5}" y="10">${toDate(d).toLocaleDateString('en-US', { month: 'short' })}</text>`; }
    const lifted = list.some((e) => e.kind === 'lift');
    const what = list.map((e) => `${e.label || KINDS[e.kind].name}${entryMinutes(e) ? ` ${Math.round(entryMinutes(e))} min` : ''}`).join(', ') || 'nothing logged';
    out += `<rect x="${26 + col * 19.5}" y="${18 + row * 19.5}" width="16.5" height="16.5" rx="4" class="day ${lifted ? 'lifted' : list.length ? 'moved' : ''}" data-tip="${esc(`${shortDay(d)}: ${what}`)}"/>`;
  }
  const rows = ['M', '', 'W', '', 'F', '', ''].map((t, i) => (t ? `<text x="4" y="${30 + i * 19.5}">${t}</text>` : '')).join('');
  return `<figure data-chart><svg viewBox="0 0 340 158" role="img" aria-label="Days you moved in the last ${n} weeks">${rows}${out}</svg><div class="legend"><span><i class="lifted"></i>Lifted</span><span><i class="moved"></i>Moved another way</span><span><i></i>Nothing logged</span></div><output></output></figure>`;
}

export const weekdayShort = (d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][typeof d === 'number' ? d : weekday(d)];
