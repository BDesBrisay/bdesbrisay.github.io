// The picking tray at gallery.html?choose. It shows every work made for the room you are in, keeps your
// choice and notes in this browser, and turns them into text you can paste back.
import { el } from './label.js';
import { WORKS, LETTERS } from './works.js';

const KEY = 'gallery-choices';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const saved = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window: keep it for this visit */ } };

export function openTray({ items, swap, showing }) {
  const tray = el('section'), row = el('div', 'five'), line = el('div', 'line'), name = el('p', 'name'), pick = el('button', 'pick'), note = el('input'), copy = el('button', 'copy'), out = el('textarea');
  tray.id = 'tray'; tray.setAttribute('aria-label', 'Choose the artwork for this room');
  note.type = 'text'; note.placeholder = 'What would you change?'; note.setAttribute('aria-label', 'Note about this artwork'); pick.type = copy.type = 'button';
  out.readOnly = true; out.hidden = true; out.setAttribute('aria-label', 'Your picks as text');
  line.append(name, pick, note, copy); tray.append(row, line, out); document.body.append(tray);
  let id = null, busy = false;
  const mine = () => saved[id] ||= { notes: {} };
  const chips = [...LETTERS].map((letter, n) => { const b = el('button', 'chip'), img = new Image(); b.type = 'button'; img.alt = ''; img.onerror = () => { img.style.visibility = 'hidden'; }; b.append(img, el('b', '', letter)); b.onclick = () => go(n); row.append(b); return b; });
  async function go(n) { if (busy || !id || n === showing(id)) return; busy = true; tray.classList.add('busy'); try { await swap(id, n); } finally { busy = false; tray.classList.remove('busy'); draw(); } }
  function draw() {
    tray.hidden = !WORKS[id]; if (tray.hidden) return;
    const n = showing(id), work = WORKS[id][n], own = saved[id] || { notes: {} };
    row.style.setProperty('--n', WORKS[id].length); chips.forEach((b, i) => { b.hidden = !WORKS[id][i]; if (b.hidden) return; b.setAttribute('aria-pressed', i === n); b.classList.toggle('picked', own.pick === i); b.classList.toggle('noted', !!own.notes[i]); b.setAttribute('aria-label', `${LETTERS[i]}: ${WORKS[id][i].title}`); b.title = WORKS[id][i].title; const src = `./gallery-room/options/${id}-${i}.webp`; if (!b.firstChild.src.endsWith(src.slice(1))) { b.firstChild.style.visibility = ''; b.firstChild.src = src; } });
    name.textContent = `${LETTERS[n]}. ${work.title}`; pick.textContent = own.pick === n ? 'Picked' : 'Pick this one'; pick.setAttribute('aria-pressed', own.pick === n);
    if (document.activeElement !== note) note.value = own.notes[n] || '';
    copy.textContent = `Copy my picks (${items.filter(i => saved[i.id]?.pick !== undefined).length} of ${items.length})`;
  }
  pick.onclick = () => { const m = mine(), n = showing(id); if (m.pick === n) delete m.pick; else m.pick = n; save(); draw(); };
  note.oninput = () => { const m = mine(), n = showing(id), v = note.value.trim(); if (v) m.notes[n] = v; else delete m.notes[n]; save(); draw(); };
  note.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') note.blur(); };
  copy.onclick = async () => {
    const lines = ['My gallery picks'];
    for (const item of items) {
      const own = saved[item.id] || { notes: {} }, say = n => `${LETTERS[n]}, ${WORKS[item.id][n].title}${own.notes[n] ? ` (${own.notes[n]})` : ''}`, others = Object.keys(own.notes).filter(n => +n !== own.pick);
      lines.push(`${item.title}: ${own.pick === undefined ? 'no pick yet' : say(own.pick)}${others.length ? `. Also: ${others.map(say).join('; ')}` : ''}`);
    }
    out.value = lines.join('\n');
    try { await navigator.clipboard.writeText(out.value); copy.textContent = 'Copied. Paste it to Claude.'; setTimeout(draw, 2600); } catch { out.hidden = false; out.focus(); out.select(); }
  };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return; const n = '123456789'.indexOf(e.key); if (n >= 0 && WORKS[id]?.[n]) go(n); });
  return { room(next) { if (id !== next) { note.blur(); out.hidden = true; } id = next; draw(); } };
}
