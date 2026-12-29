import * as c from './core.js';
import { parse } from './parse.js';
import { barbell, sidePlates, raceChart, volumeChart, calendar, esc } from './charts.js';

const $ = (q, el = document) => el.querySelector(q);
const view = $('#view'), sheet = $('#sheet'), toastEl = $('#toast');
const native = window.webkit?.messageHandlers?.plate; // present inside the iPhone app only

let state = c.emptyState();
let tab = 'today', chosen = null, lift = null, fresh = false, restFrom = 0, draft = null, saveFailed = false;
const today = () => c.dayKey();
const name = (id) => c.liftById(state, id).name;
const lb = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* Storage: this device only. */
function save() {
  const text = JSON.stringify(state);
  try { localStorage.setItem(c.KEY, text); saveFailed = false; } catch { saveFailed = true; }
  native?.postMessage({ type: 'save', state: JSON.stringify({ ...state, settings: { ...state.settings, claudeKey: '' } }) }).catch(() => {});
}
async function load() {
  let raw = localStorage.getItem(c.KEY);
  if (!raw && native) raw = await native.postMessage({ type: 'load' }).catch(() => null);
  if (!raw) return;
  try { state = c.readState(raw); } catch {
    localStorage.setItem(`${c.KEY}:unreadable-${Date.now()}`, raw); // never write over a log we could not read
    toast('Your saved log could not be read. A copy was kept on this device.');
  }
}

let toastTimer;
function toast(text, undo) {
  toastEl.innerHTML = `<span>${esc(text)}</span>${undo ? '<button>Undo</button>' : ''}`;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), undo ? 7000 : 4500);
  if (undo) $('button', toastEl).onclick = () => { state = c.readState(undo); save(); render(); toast('Undone.'); };
}

/** Every change goes through here, so each one saves, redraws and can be undone. */
function change(fn, message) {
  const before = JSON.stringify(state), done = c.streak(state, today()).doneToday;
  const note = fn();
  save();
  fresh = !done && c.streak(state, today()).doneToday;
  render();
  if (saveFailed) toast('This device would not save that. Export a backup from Setup.');
  else if (message || note) toast(note || message, before);
}

/* Today */
const planDays = () => Object.keys(state.plan).map(Number).filter((d) => state.plan[d]?.length).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
function nextPlanned() {
  for (let i = 1; i <= 7; i += 1) { const d = c.addDays(today(), i); if (state.plan[c.weekday(d)]?.length) return d; }
  return null;
}
const todaySets = (id) => state.entries.filter((e) => e.date === today()).flatMap((e) => e.sets || []).filter((s) => s.lift === id);

function hero() {
  const s = c.streak(state, today()), [goal, what] = c.nextMilestone(s.count);
  const left = goal - s.count;
  const line = !state.entries.length ? 'Move any way you like today and the first plate goes on.'
    : s.doneToday ? `Today is on the bar. ${plural(left, 'more day')} to ${lb(c.barWeight(goal))} lb, ${what}.`
      : s.count ? 'Today’s plate is waiting. Any activity loads it.' : 'The bar is empty. Any activity today starts it again.';
  return `<header class="hero"><div class="count"><strong>${s.count}</strong><span>${s.count === 1 ? 'day' : 'days'} straight<br><b>${lb(c.barWeight(s.count))} lb</b> on the bar</span></div>
    ${barbell(s, state, today(), fresh)}
    <p>${line}</p><p class="spot">${s.spotters ? `${plural(s.spotters, 'spotter')} ready. ${s.spotters === 1 ? 'It covers' : 'Each covers'} one missed day.` : 'Seven days in a row earns a spotter, which covers one missed day.'}${s.best > s.count ? ` Best: ${plural(s.best, 'day')}.` : ''}</p></header>
    <section class="moves" aria-label="Log other activity">${['walk', 'hoops', 'bike', 'run', 'other'].map((k) => `<button data-act="move" data-kind="${k}"><i class="p-${c.KINDS[k].plate}"></i>${c.KINDS[k].name}</button>`).join('')}</section>`;
}

function liftCard(item) {
  const l = c.liftById(state, item.lift), t = c.target(state, item, today()), done = todaySets(item.lift), ghost = c.GHOST[item.lift];
  const tweak = state.tweak?.date === today() ? state.tweak[item.lift] : undefined;
  const weight = tweak ?? done.at(-1)?.weight ?? t.weight;
  if (weight === null) return `<article class="lift"><h3>${esc(l.name)}</h3><p class="why">${ghost ? `In 2020 you started at ${ghost[0][0]}. ` : ''}What can you do for ${item.sets} sets of ${item.reps} today?</p>
    <form class="begin" data-form="start" data-lift="${esc(l.id)}"><input name="weight" type="number" inputmode="decimal" min="1" max="1500" step="0.5" required placeholder="Pounds" aria-label="Starting weight for ${esc(l.name)}"><button>Set weight</button></form></article>`;
  const plates = l.bar ? c.platesFor(weight, state.settings) : { plates: [], off: 0 };
  const n = Math.max(item.sets, done.length);
  const dots = Array.from({ length: n }, (_, i) => {
    const s = done[i];
    return `<button class="set ${s ? 'done' : ''}" data-act="set" data-lift="${esc(l.id)}" data-i="${i}" data-reps="${item.reps}" aria-label="${s ? `Set ${i + 1}: ${s.reps} reps${s.weight ? ` at ${s.weight}` : ''}. Tap for one fewer.` : `Log set ${i + 1}, ${item.reps} reps`}">${s ? s.reps : item.reps}${s && s.weight !== weight ? `<small>${s.weight}</small>` : ''}</button>`;
  }).join('');
  return `<article class="lift"><div class="row"><h3>${esc(l.name)}</h3><span>${item.sets} × ${item.reps}</span></div>
    ${l.body && !weight ? '' : `<div class="load"><button data-act="nudge" data-lift="${esc(l.id)}" data-by="-5" aria-label="5 pounds less">−</button><strong>${weight}<small>lb</small></strong><button data-act="nudge" data-lift="${esc(l.id)}" data-by="5" aria-label="5 pounds more">+</button>
      <div class="plates">${sidePlates(plates)}<span>${!l.bar ? '' : weight < state.settings.bar ? 'Lighter than the bar' : plates.plates.length ? `${plates.plates.join(' + ')} a side` : 'Just the bar'}${plates.off > 0 && l.bar ? `, ${plates.off} lb short` : ''}</span></div></div>`}
    <p class="why">${esc(t.weight === null ? 'First time logged here. The plan builds on it.' : tweak !== undefined && tweak !== t.weight ? `The plan said ${t.weight}` : t.why)}</p><div class="sets">${dots}<button class="set add" data-act="extra" data-lift="${esc(l.id)}" data-reps="${item.reps}" aria-label="Add a set">+</button></div></article>`;
}

function workout() {
  const days = planDays(), wd = c.weekday(today());
  const day = chosen ?? (state.plan[wd]?.length ? wd : null);
  const pick = `<label class="pick">Workout <select data-change="choose"><option value="">${state.plan[wd]?.length ? 'Today' : 'Rest'}</option>${days.filter((d) => d !== wd).map((d) => `<option value="${d}" ${d === chosen ? 'selected' : ''}>${c.DAY_NAMES[d]}</option>`).join('')}</select></label>`;
  if (day === null) {
    const next = nextPlanned();
    return `<section><div class="row"><h2>No lifting today</h2>${days.length ? pick : ''}</div><p>${next ? `Next is ${c.DAY_NAMES[c.weekday(next)]}: ${esc(state.plan[c.weekday(next)].map((i) => { const t = c.target(state, i, next); return `${name(i.lift).toLowerCase()}${t.weight ? ` at ${t.weight}` : ''}`; }).join(', '))}. A walk or some hoops keeps the streak going.` : 'Your plan is empty. Add lifts in Plan.'}</p></section>`;
  }
  const items = state.plan[day], left = items.reduce((t, i) => t + Math.max(0, i.sets - todaySets(i.lift).length), 0);
  const moved = c.volume(state.entries.filter((e) => e.date === today()).flatMap((e) => e.sets || []));
  return `<section><div class="row"><h2>${c.DAY_NAMES[day]}’s lifts</h2>${pick}</div>${items.map(liftCard).join('')}
    <div class="tally"><span>${left ? `${plural(left, 'set')} to go` : 'All sets done'}</span><span>${lb(moved)} lb moved</span><span id="rest"></span></div></section>`;
}

function entryLine(e) {
  const by = {};
  for (const s of e.sets || []) (by[s.lift] ||= []).push(s);
  const what = Object.entries(by).map(([id, sets]) => {
    const groups = [];
    for (const s of sets) { const g = groups.at(-1); if (g && g.weight === s.weight) g.reps.push(s.reps); else groups.push({ weight: s.weight, reps: [s.reps] }); }
    return `${name(id)} ${groups.map((g) => `${g.weight ? `${g.weight} × ` : ''}${g.reps.join(', ')}`).join('; ')}`;
  });
  const heart = c.entryHeart(e), min = c.entryMinutes(e), miles = c.entryMiles(e), kcal = (e.health || []).reduce((t, h) => t + (h.kcal || 0), 0);
  const facts = [min && `${Math.round(min)} min`, miles && `${miles.toFixed(1)} mi`, heart && `${heart.avg} bpm average`, kcal && `${lb(kcal)} cal`].filter(Boolean);
  return `<li><i class="p-${c.KINDS[e.kind].plate}"></i><div><b>${esc(e.label || c.KINDS[e.kind].name)}</b> <span>${e.date === today() ? 'Today' : `${c.DAY_NAMES[c.weekday(e.date)].slice(0, 3)}, ${c.shortDay(e.date)}`}${e.health ? ', from Apple Health' : ''}</span>${what.map((w) => `<p>${esc(w)}</p>`).join('')}${facts.length ? `<p>${facts.join(', ')}</p>` : ''}</div><button data-act="edit" data-id="${esc(e.id)}" aria-label="Edit ${esc(e.label || c.KINDS[e.kind].name)}, ${c.shortDay(e.date)}">Edit</button></li>`;
}
let logSize = 6;
function log() {
  const list = [...state.entries].sort((a, b) => (a.date === b.date ? (a.at < b.at ? 1 : -1) : a.date < b.date ? 1 : -1));
  return list.length ? `<section><h2>Log</h2><ul class="log">${list.slice(0, logSize).map(entryLine).join('')}</ul>${list.length > logSize ? '<button class="quiet" data-act="more">Show older</button>' : ''}</section>` : '';
}

/* Stats */
function stats() {
  const used = [...new Set([...Object.values(state.plan).flat().map((i) => i.lift), ...state.entries.flatMap((e) => (e.sets || []).map((s) => s.lift))])];
  if (!used.includes(lift)) lift = used[0] || 'squat';
  const wk = c.weeks(state, 12, today()), [prev, now] = wk.slice(-2), recs = c.records(state, lift), list = c.sessions(state, lift);
  const best = Math.max(0, ...list.map((s) => s.best)), g = c.groupSets(state, 14, today()), gmax = Math.max(...Object.values(g), 1), notes = c.insights(state, today());
  const tile = (v, label, was) => `<div><strong>${v}</strong><span>${label}</span><small>${was} last week</small></div>`;
  return `<h1>Stats</h1><section class="tiles">${tile(now.days, now.days === 1 ? 'day moved' : 'days moved', prev.days)}${tile(now.sets, now.sets === 1 ? 'set' : 'sets', prev.sets)}${tile(lb(now.volume), 'lb lifted', lb(prev.volume))}${tile(now.minutes, 'minutes', prev.minutes)}</section>
    ${notes.length ? `<section><h2>Worth knowing</h2><ul class="notes">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
    <section><div class="row"><h2>${c.GHOST[lift] ? 'You against 2020' : 'Top weight'}</h2><label class="pick">Lift <select data-change="lift">${used.map((id) => `<option value="${esc(id)}" ${id === lift ? 'selected' : ''}>${esc(name(id))}</option>`).join('')}</select></label></div>
      <p class="why">Heaviest set in pounds, by week of training.</p>${raceChart(c.race(state, lift), name(lift)) || '<p>Log this lift once and it shows up here.</p>'}
      ${best ? `<h3>Records</h3><table class="recs"><tr><th>Reps</th><th>Best</th><th>Set on</th></tr>${Object.entries(recs).map(([r, x]) => `<tr><td>${r === '1' ? 'Any' : `${r} or more`}</td><td>${x.weight} × ${x.reps}</td><td>${c.shortDay(x.date)}</td></tr>`).join('')}</table><p class="why">Estimated one-rep max: <b>${Math.round(best)} lb</b>, by the Epley formula.</p>` : ''}</section>
    <section><h2>Pounds lifted by week</h2>${volumeChart(wk)}</section>
    <section><h2>Balance</h2><p class="why">Sets in the last 14 days.</p><div class="balance">${Object.entries(g).map(([k, v]) => `<span>${esc(k)}</span><i style="--w:${(v / gmax) * 100}%"></i><b>${v}</b>`).join('')}</div></section>
    <section><h2>Every day</h2>${calendar(state, today())}</section>`;
}

/* Plan */
const liftOptions = (sel) => c.allLifts(state).map((l) => `<option value="${esc(l.id)}" ${l.id === sel ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
function plan() {
  const num = (d, i, k, v, label, max, step = 1) => `<label>${label}<input type="number" inputmode="decimal" min="0" max="${max}" step="${step}" value="${v}" data-change="plan" data-day="${d}" data-i="${i}" data-k="${k}"></label>`;
  return `<h1>Plan</h1><p>Changes apply right away. Your log stays as it is.</p>${[1, 2, 3, 4, 5, 6, 0].map((d) => {
    const items = state.plan[d] || [];
    return `<section class="planday ${items.length ? '' : 'rest'}"><div class="row"><h2>${c.DAY_NAMES[d]}</h2><button class="quiet" data-act="addlift" data-day="${d}">Add a lift</button></div>${items.map((it, i) => `<article><div class="row"><select aria-label="Lift" data-change="plan" data-day="${d}" data-i="${i}" data-k="lift">${liftOptions(it.lift)}</select><button class="quiet" data-act="droplift" data-day="${d}" data-i="${i}" aria-label="Remove ${esc(name(it.lift))} from ${c.DAY_NAMES[d]}">Remove</button></div>
      <div class="nums">${num(d, i, 'sets', it.sets, 'Sets', 15)}${num(d, i, 'reps', it.reps, 'Reps', 50)}${num(d, i, 'add', it.add, 'Add lb', 50, 0.5)}${num(d, i, 'pct', it.pct || 100, '% of heavy', 100)}</div></article>`).join('')}</section>`;
  }).join('')}<p class="why">“Add lb” is what goes on once you get every rep. “% of heavy” under 100 makes it a light day.</p>
  <section><h2>A lift that is not listed</h2><form class="begin" data-form="custom"><input name="name" required maxlength="40" placeholder="Name, like Hack squat" aria-label="Lift name"><select name="group" aria-label="Muscle group"><option>Legs</option><option>Push</option><option>Pull</option><option>Core</option></select><button>Add</button></form></section>`;
}

/* Setup */
let health = null;
function setup() {
  return `<h1>Setup</h1><section><h2>Apple Watch</h2>${native
    ? `<p>${health ? esc(health) : 'Workouts from your Watch come in each time you open the app.'}</p><button data-act="sync">Check for workouts</button>`
    : '<p>A web page cannot read Apple Health. The Plate a Day iPhone app can. It is this same app with access to Health. Until you install it, log walks and games with the buttons on Today.</p><p><a href="https://github.com/BDesBrisay/bdesbrisay.github.io/tree/master/lifting#put-it-on-your-iphone-with-apple-watch-workouts">How to install it from your Mac</a></p>'}</section>
    <section><h2>Reading your notes</h2><p>Plain notes are read on this device, with no connection. Add a Claude API key and Claude reads the messy ones too, like “same as Friday but I missed the last rep.” Your note, plan and last sets go to Anthropic when it does.</p>
      <form class="begin" data-form="key"><input name="key" type="password" autocomplete="off" placeholder="${state.settings.claudeKey ? 'Key saved' : 'Claude API key'}" aria-label="Claude API key"><button>Save</button>${state.settings.claudeKey ? '<button type="button" class="quiet" data-act="forget">Remove key</button>' : ''}</form></section>
    <section><h2>Bar and plates</h2><form class="begin stack" data-form="gear"><label>Bar weight<input name="bar" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${state.settings.bar}"></label><label>Plates you have, in pounds<input name="plates" value="${state.settings.plates.join(', ')}"></label><button>Save</button></form></section>
    <section><h2>Your data</h2><p>${plural(state.entries.length, 'entry').replace('entrys', 'entries')} on this device and nowhere else. Export a backup now and then, and to move between the web app and the iPhone app.</p><div class="buttons"><button data-act="export">Export backup</button><label class="button">Import backup<input type="file" accept="application/json,.json" data-change="import" hidden></label></div></section>
    <p><a href="${native ? 'https://bdesbrisay.github.io' : '..'}/legacy/lifting/">The original 2020 page</a></p>`;
}

function render() {
  const y = window.scrollY;
  view.innerHTML = { today: () => hero() + workout() + log(), stats, plan, setup }[tab]();
  view.dataset.tab = tab;
  document.querySelectorAll('nav [data-tab]').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  window.scrollTo(0, y);
  fresh = false;
  tick();
}
function tick() {
  const el = $('#rest');
  if (!el) return;
  const s = Math.floor((Date.now() - restFrom) / 1000);
  el.textContent = restFrom && s < 1200 ? `Rest ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
}
setInterval(tick, 1000);

/* Sheets */
function open(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); }
const close = () => sheet.close();
sheet.addEventListener('close', stopListening);
sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

function talk(text = '', message = '') {
  open(`<form data-form="note"><h2>What did you do?</h2><textarea name="note" rows="4" required placeholder="Squat 225 for 5, 5, 5. Bench 155 three by five. Then a 20 minute walk." aria-label="What did you do?">${esc(text)}</textarea><p id="hear" role="status">${esc(message)}</p><div class="buttons"><button type="button" class="mic" data-act="listen">Start listening</button><button>Read it</button><button type="button" class="quiet" data-act="close">Cancel</button></div></form>`);
}

/* Speech. In-page recognition on iPhone sometimes hangs without an error, so it gets a few seconds to prove itself. */
let rec = null, watchdog;
function stopListening() { clearTimeout(watchdog); const r = rec; rec = null; try { r?.stop(); } catch { /* already stopped */ } const b = $('.mic', sheet); if (b) { b.textContent = 'Start listening'; b.classList.remove('on'); } }
function listen() {
  const box = $('textarea', sheet), hear = $('#hear');
  if (rec) { stopListening(); hear.textContent = ''; return; }
  const useKeyboard = () => { stopListening(); hear.textContent = 'Use the microphone key on your keyboard to talk.'; box.focus(); };
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) { useKeyboard(); return; }
  const before = box.value.trim(), r = new Speech();
  rec = r;
  Object.assign(r, { continuous: true, interimResults: true, lang: 'en-US' });
  r.onresult = (e) => { if (rec !== r) return; clearTimeout(watchdog); box.value = [before, [...e.results].map((x) => x[0].transcript.trim()).join(' ')].filter(Boolean).join(' '); };
  r.onerror = () => { if (rec === r) useKeyboard(); };
  r.onend = () => { if (rec === r) { stopListening(); hear.textContent = ''; } };
  try { r.start(); } catch { useKeyboard(); return; }
  $('.mic', sheet).textContent = 'Stop listening'; $('.mic', sheet).classList.add('on');
  hear.textContent = 'Listening.';
  watchdog = setTimeout(() => { if (rec === r) useKeyboard(); }, 8000);
}

async function readNote(note) {
  const local = parse(note, c.allLifts(state), today());
  const nothing = !local.sets.length && !local.moves.length;
  let got = local, message = '';
  if (state.settings.claudeKey && (local.unread || nothing)) {
    open('<h2>Reading your note</h2><p role="status">Claude is working out the sets.</p>');
    try { got = await (await import('./ai.js')).askClaude(note, state, today()); } catch (e) { message = `${e.name === 'TypeError' || e.name === 'TimeoutError' ? 'Could not reach Claude.' : e.message} This is what the app read by itself.`; }
    if (!sheet.open) return;
  } else if (local.unread && !nothing) message = 'Part of that note was not clear. Check the sets before you save.';
  if (!got.sets.length && !got.moves.length) { talk(note, got.question || `${message && !nothing ? message : 'No sets or activity found in that.'} Try “bench 185 for 5, 5, 5” or “30 minute walk.”`); return; }
  for (const s of got.sets) if (s.weight === null) {
    const item = Object.values(state.plan).flat().find((i) => i.lift === s.lift);
    const planned = (state.plan[c.weekday(got.date)] || []).find((i) => i.lift === s.lift) || item;
    s.weight = planned ? c.target(state, planned, got.date).weight : c.sessions(state, s.lift).at(-1)?.top ?? null;
    s.guess = true;
  }
  draft = { note, date: got.date, sets: got.sets, moves: got.moves, message: got.question || message };
  review();
}

/** Check what was heard before it is saved. The same screen edits an entry later. */
function review() {
  const d = draft;
  const row = (s, i) => `<div class="edit ${s.weight === null || s.guess ? 'guess' : ''}"><select aria-label="Lift" data-draft="lift" data-i="${i}">${c.allLifts(state).some((l) => l.id === s.lift) ? '' : `<option value="${esc(s.lift)}" selected>${esc(s.lift)}</option>`}${liftOptions(s.lift)}</select><input type="number" inputmode="decimal" min="0" max="1500" step="0.5" required aria-label="Pounds" data-draft="weight" data-i="${i}" value="${s.weight ?? ''}" placeholder="lb"><span>×</span><input type="number" inputmode="numeric" min="1" max="200" required aria-label="Reps" data-draft="reps" data-i="${i}" value="${s.reps}"><button type="button" class="quiet" data-act="cut" data-list="sets" data-i="${i}" aria-label="Remove this set">✕</button></div>`;
  const move = (m, i) => `<div class="edit move"><i class="p-${c.KINDS[m.kind].plate}"></i><b>${esc(m.label || c.KINDS[m.kind].name)}${m.miles ? `, ${m.miles} mi` : ''}</b><input type="number" inputmode="numeric" min="0" max="1440" aria-label="Minutes" data-draft="minutes" data-i="${i}" value="${m.minutes ?? ''}" placeholder="min"><span>min</span><button type="button" class="quiet" data-act="cut" data-list="moves" data-i="${i}" aria-label="Remove ${esc(c.KINDS[m.kind].name)}">✕</button></div>`;
  open(`<form data-form="draft"><h2>${d.id ? 'Edit' : 'Does this look right?'}</h2>${d.message ? `<p class="flag">${esc(d.message)}</p>` : ''}${d.sets.some((s) => s.guess) ? '<p class="flag">You did not say every weight. The marked ones come from your plan.</p>' : ''}
    <label class="date">Day<input type="date" required max="${today()}" value="${d.date}" data-draft="date"></label>${d.sets.map(row).join('')}${d.moves.map(move).join('')}
    ${d.sets.length || d.id ? '<button type="button" class="quiet" data-act="plusset">Add a set</button>' : ''}
    <div class="buttons"><button>${d.id ? 'Save changes' : 'Log it'}</button>${d.id ? '<button type="button" class="quiet danger" data-act="delete">Delete</button>' : '<button type="button" class="quiet" data-act="again">Change the note</button>'}<button type="button" class="quiet" data-act="close">Cancel</button></div></form>`);
}

function addCustom(label, group = 'Other') {
  const text = label.trim().replace(/^./, (x) => x.toUpperCase()), known = c.allLifts(state).find((l) => l.id === label || l.name.toLowerCase() === text.toLowerCase());
  if (known) return known.id;
  const id = `my-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (!c.allLifts(state).some((l) => l.id === id)) state.custom.push({ id, name: text, group, aliases: [text.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')] });
  return id;
}

function praise(records) {
  const r = records[0];
  return r ? `${r.type === 'weight' ? `New ${name(r.lift).toLowerCase()} record: ${r.value} lb, up from ${r.was}.` : `Best ${name(r.lift).toLowerCase()} yet: an estimated max of ${r.value} lb.`}` : '';
}

function saveDraft() {
  const d = draft;
  close();
  change(() => {
    const sets = d.sets.map(({ guess, ...s }) => ({ ...s, lift: addCustom(s.lift) }));
    const records = c.newRecords(state, sets, d.date);
    if (d.id) {
      const e = state.entries.find((x) => x.id === d.id);
      const moved = e.date !== d.date;
      e.date = d.date;
      if (e.kind === 'lift') e.sets = sets; else if (d.moves[0]) e.minutes = d.moves[0].minutes;
      if (moved && e.kind === 'lift') { // two sessions on one day are one session
        const other = state.entries.find((x) => x !== e && x.date === e.date && x.kind === 'lift');
        if (other) { other.sets = [...(other.sets || []), ...sets]; if (e.health) other.health = [...(other.health || []), ...e.health]; state.entries = state.entries.filter((x) => x !== e); }
      }
      return 'Changes saved.';
    }
    if (sets.length) { c.addEntry(state, { date: d.date, kind: 'lift', sets, source: 'note', note: d.note }); if (d.date === today()) restFrom = Date.now(); }
    for (const m of d.moves) c.addEntry(state, { date: d.date, ...m, source: 'note', note: d.note });
    return praise(records) || `Logged ${[sets.length && plural(sets.length, 'set'), ...d.moves.map((m) => (m.label || c.KINDS[m.kind].name).toLowerCase())].filter(Boolean).join(' and ')}.`;
  });
}

/* Watch */
async function sync(ask) {
  if (!native) return;
  try {
    const r = await native.postMessage({ type: 'health', ask: Boolean(ask) });
    const done = c.streak(state, today()).doneToday, n = c.importHealth(state, r.workouts || []);
    health = r.workouts?.length ? `${plural(r.workouts.length, 'workout')} found in the last 90 days.` : 'No workouts found. If you have some, allow Plate a Day in Settings, Health, Data Access & Devices.';
    if (n) { save(); fresh = !done && c.streak(state, today()).doneToday; if (!sheet.open) render(); toast(`${plural(n, 'workout')} added from Apple Health.`); } else if (tab === 'setup') render();
  } catch (e) { health = String(e.message || e); if (tab === 'setup') render(); }
}
window.plateSync = () => sync(false);

/* Actions */
const actions = {
  talk: () => talk(),
  listen,
  close,
  again: () => talk(draft.note),
  more: () => { logSize += 20; render(); },
  sync: () => sync(true),
  forget: () => change(() => { state.settings.claudeKey = ''; return ''; }),
  move: ({ kind }) => { draft = { kind }; open(`<h2>${kind === 'other' ? 'What did you do?' : c.KINDS[kind].name}</h2>${kind === 'other' ? '<input id="what" maxlength="30" placeholder="Yoga, swim, yard work" aria-label="Activity">' : ''}<p>How long?</p><div class="buttons wrap">${[10, 20, 30, 45, 60, 90].map((m) => `<button data-act="moved" data-min="${m}">${m} min</button>`).join('')}<button class="quiet" data-act="moved">Skip the time</button><button class="quiet" data-act="close">Cancel</button></div>`); },
  moved: ({ min }) => {
    const label = $('#what', sheet)?.value.trim();
    close();
    change(() => { c.addEntry(state, { date: today(), kind: draft.kind, ...(min ? { minutes: +min } : {}), ...(label ? { label } : {}) }); return `${label || c.KINDS[draft.kind].name} logged.`; });
  },
  set: ({ lift: id, i, reps }) => {
    const e = state.entries.find((x) => x.date === today() && x.sets?.some((s) => s.lift === id)), mine = e ? e.sets.filter((s) => s.lift === id) : [], s = mine[+i];
    if (!s) { logSet(id, +reps); return; }
    change(() => { s.reps -= 1; if (!s.reps) { e.sets.splice(e.sets.indexOf(s), 1); if (!e.sets.length && !e.health) state.entries = state.entries.filter((x) => x !== e); } return ''; });
  },
  extra: ({ lift: id, reps }) => logSet(id, +reps),
  nudge: ({ lift: id, by }) => change(() => { const w = weightNow(id); state.tweak = { ...(state.tweak?.date === today() ? state.tweak : {}), date: today(), [id]: Math.max(0, w + +by) }; return ''; }),
  edit: ({ id }) => { const e = state.entries.find((x) => x.id === id); draft = { id, date: e.date, sets: (e.sets || []).map((s) => ({ ...s })), moves: e.kind === 'lift' ? [] : [{ kind: e.kind, label: e.label, minutes: Math.round(c.entryMinutes(e)) || undefined }] }; review(); },
  delete: () => { const { id } = draft; close(); change(() => { c.removeEntry(state, id); return 'Deleted.'; }); },
  cut: ({ list, i }) => { draft[list].splice(+i, 1); if (!draft.sets.length && !draft.moves.length && !draft.id) close(); else review(); },
  plusset: () => { draft.sets.push({ ...(draft.sets.at(-1) || { lift: 'squat', weight: 45, reps: 5 }) }); review(); },
  addlift: ({ day }) => change(() => { (state.plan[day] ||= []).push({ lift: 'deadlift', sets: 3, reps: 5, add: 5 }); return ''; }),
  droplift: ({ day, i }) => change(() => { const [x] = state.plan[day].splice(+i, 1); return `${name(x.lift)} removed from ${c.DAY_NAMES[day]}.`; }),
  export: async () => {
    const text = JSON.stringify({ ...state, settings: { ...state.settings, claudeKey: '' } }, null, 1), file = new File([text], `plate-a-day-${today()}.json`, { type: 'application/json' });
    if (native) { native.postMessage({ type: 'export', name: file.name, text }).catch(() => toast('The backup could not be shared.')); return; }
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* cancelled */ } return; }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
const planItem = (id) => (state.plan[chosen ?? c.weekday(today())] || []).find((i) => i.lift === id);
const weightNow = (id) => (state.tweak?.date === today() ? state.tweak[id] : undefined) ?? todaySets(id).at(-1)?.weight ?? (planItem(id) ? c.target(state, planItem(id), today()).weight : 0) ?? 0;
function logSet(id, reps) {
  change(() => {
    const set = { lift: id, weight: weightNow(id), reps }, had = todaySets(id).some((s) => s.weight >= set.weight), records = had ? [] : c.newRecords(state, [set], today());
    c.addEntry(state, { date: today(), kind: 'lift', sets: [set] });
    restFrom = Date.now();
    return praise(records);
  });
}

const forms = {
  note: (f) => { stopListening(); readNote(f.get('note').trim()); },
  draft: saveDraft,
  start: (f, el) => change(() => { state.start[el.dataset.lift] = +f.get('weight'); return ''; }),
  custom: (f) => change(() => { addCustom(f.get('name'), f.get('group')); return `${f.get('name').trim()} added. Pick it on any day above.`; }),
  key: (f) => { const k = f.get('key').trim(); if (k) change(() => { state.settings.claudeKey = k; return 'Key saved on this device.'; }); },
  gear: (f) => { const plates = [...new Set(f.get('plates').split(/[\s,]+/).map(Number).filter((p) => p > 0 && p <= 100))]; if (!plates.length) { toast('List at least one plate, like 45, 25, 10.'); return; } change(() => { state.settings.bar = +f.get('bar') || 0; state.settings.plates = plates; return 'Saved.'; }); },
};
const changes = {
  choose: (el) => { chosen = el.value === '' ? null : +el.value; render(); },
  lift: (el) => { lift = el.value; render(); },
  plan: (el) => {
    const { day, i, k } = el.dataset, v = k === 'lift' ? el.value : Math.min(+el.max, Math.max(['sets', 'reps'].includes(k) ? 1 : 0, +el.value || 0));
    change(() => { const it = state.plan[day][i]; if (k === 'pct') { if (v > 0 && v < 100) it.pct = v; else delete it.pct; } else it[k] = v; return ''; });
  },
  import: async (el) => { try { const next = c.readState(await el.files[0].text()); next.settings.claudeKey = state.settings.claudeKey; change(() => { state = next; return `Imported. ${state.entries.length} in the log.`; }); } catch { toast('That file is not a Plate a Day backup.'); } },
};

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t && t.tagName === 'BUTTON') { tab = t.dataset.tab; window.scrollTo(0, 0); render(); return; }
  const b = e.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b.dataset);
});
document.addEventListener('submit', (e) => { e.preventDefault(); forms[e.target.dataset.form](new FormData(e.target), e.target); });
document.addEventListener('change', (e) => { const f = changes[e.target.dataset.change]; if (f) f(e.target); });
document.addEventListener('input', (e) => {
  const { draft: k, i } = e.target.dataset;
  if (!k) return;
  const v = e.target.value;
  if (k === 'date') { if (v) draft.date = v; } else if (k === 'minutes') draft.moves[i].minutes = +v || undefined;
  else { draft.sets[i][k] = k === 'lift' ? v : v === '' ? null : +v; if (k === 'weight') delete draft.sets[i].guess; }
});
for (const type of ['pointerover', 'pointerdown', 'pointermove']) document.addEventListener(type, (e) => {
  const tip = e.target.dataset?.tip, out = e.target.closest?.('[data-chart]')?.querySelector('output');
  if (tip && out && out.textContent !== tip) out.textContent = tip;
});

let shown = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (shown !== today()) { shown = today(); chosen = null; render(); } // left open overnight
});

await load();
render();
sessionStorage.removeItem('retried');
sync(true);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && !native) navigator.serviceWorker.register('./sw.js').catch(() => {});
