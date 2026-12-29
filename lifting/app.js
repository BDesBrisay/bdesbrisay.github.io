import * as c from './core.js';
import { parse as readText } from './parse.js';
import { readShortcut, readExport } from './health.js';
import { barbell, sidePlates, raceChart, volumeChart, calendar, esc } from './charts.js';

const $ = (q, el = document) => el.querySelector(q);
const view = $('#view'), sheet = $('#sheet'), toastEl = $('#toast');
const native = window.webkit?.messageHandlers?.plate; // present inside the iPhone app only

let state = c.emptyState();
let tab = 'today', lift = null, fresh = false, restFrom = 0, draft = null, saveFailed = false, openLift = null, pick = null, inSafari = false;
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) && !native;
const today = () => c.dayKey();
const name = (id) => c.liftById(state, id).name;
const lb = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const day = (k) => c.DAY_NAMES[c.weekday(k)];
const settled = () => state.ready || state.entries.length > 0;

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

/* First run: one screen, already filled in */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const choice = (group, value, label, on, more = '') => `<button type="button" class="chip" data-act="choose" data-group="${group}" data-value="${value}" aria-pressed="${on}">${label}${more ? `<small>${more}</small>` : ''}</button>`;
let week = { days: [1, 3, 5], week: 'classic', scheme: '3,5' };
function weekForm() {
  return `<h3>Which days do you lift?</h3><div class="days">${DAY_ORDER.map((d) => `<button type="button" class="chip" data-act="choose" data-group="days" data-value="${d}" aria-pressed="${week.days.includes(d)}" aria-label="${c.DAY_NAMES[d]}">${c.DAY_NAMES[d].slice(0, d === 4 || d === 0 || d === 6 || d === 2 ? 2 : 1)}</button>`).join('')}</div>
    <h3>What kind of week?</h3><div class="weeks">${Object.entries(c.WEEKS).map(([id, [label, more]]) => choice('week', id, label, week.week === id, more)).join('')}</div>
    <h3>Sets and reps</h3><div class="chips five">${c.SCHEMES.map(([s, r]) => choice('scheme', `${s},${r}`, `${s} × ${r}`, week.scheme === `${s},${r}`)).join('')}</div>`;
}
function welcome() {
  const bar = `<header class="hero"><h1>Plate a Day</h1>${barbell(c.streak(state, today()), state, today(), false)}<p>Every day you move puts a plate on the bar. Lifting, a walk, a game, a ride: they all count.</p></header>`;
  if (iphone && !standalone && !inSafari) return `${bar}<section class="card"><h2>Put it on your Home Screen first</h2><ol class="steps"><li>Tap <b>Share</b> in Safari. It may be under the <b>•••</b> button.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Plate a Day from its new icon.</li></ol><p class="why">It opens full screen and works with no signal. Safari and the icon keep separate logs, so start from the icon.</p></section><button class="quiet wide" data-act="insafari">Use it in Safari instead</button>`;
  return `${bar}<section class="card">${weekForm()}<button class="big" data-act="begin">Looks good, let’s lift</button><p class="why">This is only a start. Change any of it in Plan.</p></section><label class="quiet wide center">I have a backup<input type="file" accept="application/json,.json" data-change="import" hidden></label>`;
}

/* Today */
const planDays = () => DAY_ORDER.filter((d) => state.plan[d]?.length);
function nextPlanned() {
  for (let i = 1; i <= 7; i += 1) { const d = c.addDays(today(), i); if (state.plan[c.weekday(d)]?.length) return d; }
  return null;
}
const todaySets = (id) => state.entries.filter((e) => e.date === today()).flatMap((e) => e.sets || []).filter((s) => s.lift === id);
/** What was changed for today only: another day's workout, extra lifts, or stopping early. */
const now = () => (state.today?.date === today() ? state.today : { date: today() });
const setNow = (more) => { state.today = { ...now(), ...more }; };
const usual = () => { const all = Object.values(state.plan).flat(), n = {}; for (const i of all) n[`${i.sets},${i.reps}`] = (n[`${i.sets},${i.reps}`] || 0) + 1; return (Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || '3,5').split(',').map(Number); };
function todayItems() {
  const planned = state.plan[now().day ?? c.weekday(today())] || [], [sets, reps] = usual();
  const have = planned.map((i) => i.lift), extra = (now().extra || []).filter((id) => !have.includes(id));
  const logged = [...new Set(state.entries.filter((e) => e.date === today()).flatMap((e) => (e.sets || []).map((s) => s.lift)))].filter((id) => !have.includes(id) && !extra.includes(id));
  return [...planned, ...extra.map((id) => ({ lift: id, sets, reps, add: c.liftById(state, id).bar ? 5 : 2.5 })), ...logged.map((id) => ({ lift: id, sets: todaySets(id).length, reps: todaySets(id).at(-1).reps, add: 0 }))];
}
const itemOf = (id) => todayItems().find((i) => i.lift === id) || { lift: id, sets: 3, reps: 5, add: 0 };
const isDone = (i) => todaySets(i.lift).length >= i.sets;
/** The weight to lift now, and the reason for it. */
function weightFor(item) {
  const l = c.liftById(state, item.lift), t = c.target(state, item, today()), tweak = state.tweak?.date === today() ? state.tweak[item.lift] : undefined;
  const plan = t.weight === null ? c.opening(item, state.settings.bar) : t, last = todaySets(item.lift).at(-1)?.weight;
  return { weight: tweak ?? last ?? plan.weight, why: last !== undefined || (tweak !== undefined && t.weight === null) ? '' : tweak !== undefined && tweak !== plan.weight ? `The plan said ${plan.weight}.` : l.body && !(tweak ?? plan.weight) ? '' : `${plan.why.replace(/\.$/, '')}.` };
}

function hero(small) {
  const s = c.streak(state, today()), [goal, what] = c.nextMilestone(s.count), left = goal - s.count;
  const line = s.doneToday ? `Today is on the bar. ${plural(left, 'more day')} to ${lb(c.barWeight(goal))} lb, ${what}.`
    : s.count ? 'Today’s plate is waiting. Any activity loads it.' : state.entries.length ? 'The bar is empty. Any activity today starts it again.' : 'Move any way you like today and the first plate goes on.';
  const spot = s.spotters ? `${plural(s.spotters, 'spotter')} ready. ${s.spotters === 1 ? 'It covers' : 'Each covers'} one missed day.` : s.count ? `${plural(7 - (s.count % 7), 'more day')} in a row earns a spotter, which covers a missed day.` : '';
  // Mid-workout the bar steps aside, so the next set fits on the screen.
  if (small) return `<header class="hero small"><div class="count"><strong>${s.count}</strong><span>${s.count === 1 ? 'day' : 'days'}<br>straight</span></div>${barbell(s, state, today(), fresh)}<p>${line}</p></header>`;
  return `<header class="hero"><div class="count"><strong>${s.count}</strong><span>${s.count === 1 ? 'day' : 'days'} straight<br><b>${lb(c.barWeight(s.count))} lb</b> on the bar</span></div>
    ${barbell(s, state, today(), fresh)}<p>${line}</p>${spot || s.best > s.count ? `<p class="spot">${spot}${s.best > s.count ? ` Best: ${plural(s.best, 'day')}.` : ''}</p>` : ''}</header>`;
}
const moves = (title) => `<section><h2>${title}</h2><div class="moves">${['walk', 'hoops', 'bike', 'run', 'other'].map((k) => `<button data-act="move" data-kind="${k}"><i class="disc p-${c.KINDS[k].plate}"></i>${c.KINDS[k].name}</button>`).join('')}${state.settings.shortcut && !native ? '<button data-act="watch"><i class="disc p-dark"></i>From Watch</button>' : ''}</div></section>`;

const plateText = (l, weight, p) => (!l.bar ? '' : weight < state.settings.bar ? 'Lighter than the bar' : `${p.plates.length ? `${p.plates.join(' + ')} a side` : 'Just the bar'}${p.off > 0 ? `, ${p.off} lb short` : ''}`);
const platesOf = (l, weight) => (l.bar ? c.platesFor(weight, state.settings) : { plates: [], off: 0 });
function setsText(sets) {
  const groups = [];
  for (const s of sets) { const g = groups.at(-1); if (g && g.weight === s.weight) g.reps.push(s.reps); else groups.push({ weight: s.weight, reps: [s.reps] }); }
  return groups.map((g) => `${g.weight ? `${g.weight} × ` : ''}${g.reps.join(', ')}`).join('; ');
}

function liftCard(item, open) {
  const l = c.liftById(state, item.lift), done = todaySets(item.lift), id = esc(l.id), { weight, why } = weightFor(item);
  if (!open) return `<button class="lift shut ${isDone(item) ? 'over' : ''}" data-act="open" data-lift="${id}"><h3>${esc(l.name)}</h3><span>${done.length ? esc(setsText(done)) : `${item.sets} × ${item.reps}${weight ? ` at ${weight}` : ''}`}</span><i aria-hidden="true">${isDone(item) ? '✓' : ''}</i></button>`;
  const p = platesOf(l, weight), prev = c.sessions(state, item.lift).filter((s) => s.date < today()).at(-1), warm = l.bar && !done.length ? c.warmup(weight, state.settings.bar) : [];
  const circles = Array.from({ length: Math.max(item.sets, done.length) }, (_, i) => (done[i]
    ? `<button class="set done" data-act="fix" data-lift="${id}" data-i="${i}" aria-label="Set ${i + 1}: ${done[i].reps} reps${done[i].weight ? ` at ${done[i].weight}` : ''}. Change it.">${done[i].reps}${done[i].weight !== weight ? `<small>${done[i].weight}</small>` : ''}</button>`
    : `<button class="set ${i === done.length ? 'next' : ''}" data-act="log" data-lift="${id}" data-reps="${item.reps}" aria-label="Set ${i + 1}, not done yet. Log it.">${item.reps}</button>`)).join('');
  return `<article class="lift"><div class="row"><h3>${esc(l.name)}</h3><span>${item.sets} × ${item.reps}</span></div>
    ${l.body && !weight ? `<p class="why">Bodyweight. <button class="link" data-act="weigh" data-lift="${id}">Add weight</button></p>` : `<div class="load"><button data-act="nudge" data-lift="${id}" data-by="-5" aria-label="5 pounds less">−</button><button class="weight" data-act="weigh" data-lift="${id}" aria-label="${weight} pounds. Change it.">${weight}<small>lb</small></button><button data-act="nudge" data-lift="${id}" data-by="5" aria-label="5 pounds more">+</button></div>
    ${l.bar ? `<div class="plates">${sidePlates(p)}<span>${plateText(l, weight, p)}</span></div>` : ''}`}
    ${why ? `<p class="why">${esc(why)}</p>` : ''}${prev ? `<p class="why">Last time, ${c.shortDay(prev.date)}: ${esc(setsText(prev.sets))}</p>` : ''}${warm.length ? `<p class="why">Warm up: ${warm.map((s) => `${s.weight} × ${s.reps}`).join(', ')}</p>` : ''}
    <div class="sets">${circles}</div><p id="rest" class="rest"></p>
    ${isDone(item) ? `<button class="wide" data-act="log" data-lift="${id}" data-reps="${item.reps}">Add another set</button>` : `<button class="big" data-act="log" data-lift="${id}" data-reps="${item.reps}">Log set ${done.length + 1}: ${item.reps} reps</button><button class="quiet wide" data-act="reps" data-lift="${id}">Got a different number</button>`}</article>`;
}

function workout() {
  const items = todayItems(), other = now().day, planned = state.plan[c.weekday(today())]?.length;
  if (!items.length) {
    const next = nextPlanned();
    return `<section><h2>Rest day</h2><p>${next ? `Next up is ${day(next)}: ${esc(state.plan[c.weekday(next)].map((i) => { const t = c.target(state, i, next); return `${name(i.lift).toLowerCase()}${t.weight ? ` at ${t.weight}` : ''}`; }).join(', '))}.` : 'Your plan is empty. Add lifts in Plan.'}</p><button class="wide" data-act="swap">Lift anyway</button></section>`;
  }
  const todo = items.filter((i) => !isDone(i)), stopped = now().stopped, moved = c.volume(items.flatMap((i) => todaySets(i.lift))), total = items.reduce((t, i) => t + Math.max(i.sets, todaySets(i.lift).length), 0), did = items.reduce((t, i) => t + todaySets(i.lift).length, 0);
  const current = openLift && items.some((i) => i.lift === openLift) ? openLift : stopped ? null : todo[0]?.lift;
  const title = other !== undefined ? `${c.DAY_NAMES[other]}’s lifts` : planned ? `${day(today())}’s lifts` : 'Today’s lifts';
  return `<section><div class="row"><h2>${title}</h2><span class="soft">${did} of ${plural(total, 'set')}</span></div>
    <progress max="${total}" value="${did}" aria-label="Sets done"></progress>${items.map((i) => liftCard(i, i.lift === current)).join('')}
    <div class="tally">${moved ? `<span>${lb(moved)} lb moved</span>` : ''}</div>
    <div class="buttons after"><button class="quiet" data-act="addtoday">Add a lift</button><button class="quiet" data-act="swap">Different workout</button>${did && todo.length && !stopped ? '<button class="quiet" data-act="stop">I’m done</button>' : ''}</div></section>`;
}

/** Shown once the last set is in. */
function finish() {
  const items = todayItems(), sets = items.flatMap((i) => todaySets(i.lift)), s = c.streak(state, today()), next = nextPlanned();
  const lines = c.newRecords(state, sets, today()).map((r) => praise([r]));
  const gains = [...new Set(sets.map((x) => x.lift))].map((id) => { const l = c.sessions(state, id), was = l.at(-2), is = l.at(-1); return was && is.volume > was.volume && was.volume ? `${name(id)}: ${lb(is.volume - was.volume)} lb more in total than ${c.shortDay(was.date)}.` : ''; }).filter(Boolean);
  open(`<div class="finish"><h2>That’s the workout</h2><div class="tiles"><div><strong>${sets.length}</strong><span>sets</span></div><div><strong>${lb(c.volume(sets))}</strong><span>lb lifted</span></div><div><strong>${s.count}</strong><span>${s.count === 1 ? 'day' : 'days'} straight</span></div></div>
    ${lines.length || gains.length ? `<ul class="notes">${lines.map((x) => `<li class="record">${esc(x)}</li>`).join('')}${gains.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${next ? `<p>Next lift day: ${day(next)}. Any activity before then keeps the streak going.</p>` : ''}<button class="big" data-act="close">Nice</button></div>`);
}

function entryLine(e) {
  const by = {};
  for (const s of e.sets || []) (by[s.lift] ||= []).push(s);
  const what = Object.entries(by).map(([id, sets]) => `${name(id)} ${setsText(sets)}`);
  const heart = c.entryHeart(e), min = c.entryMinutes(e), miles = c.entryMiles(e), kcal = (e.health || []).reduce((t, h) => t + (h.kcal || 0), 0);
  const facts = [min && `${Math.round(min)} min`, miles && `${miles.toFixed(1)} mi`, heart && `${heart.avg} bpm average`, kcal && `${lb(kcal)} cal`].filter(Boolean);
  return `<li><i class="p-${c.KINDS[e.kind].plate}"></i><div><b>${esc(e.label || c.KINDS[e.kind].name)}</b> <span>${e.date === today() ? 'Today' : `${c.DAY_NAMES[c.weekday(e.date)].slice(0, 3)}, ${c.shortDay(e.date)}`}${e.health ? ', from Apple Health' : ''}</span>${what.map((w) => `<p>${esc(w)}</p>`).join('')}${facts.length ? `<p>${facts.join(', ')}</p>` : ''}</div><button data-act="edit" data-id="${esc(e.id)}" aria-label="Edit ${esc(e.label || c.KINDS[e.kind].name)}, ${c.shortDay(e.date)}">Edit</button></li>`;
}
let logSize = 6;
function log() {
  const list = [...state.entries].sort((a, b) => (a.date === b.date ? (a.at < b.at ? 1 : -1) : a.date < b.date ? 1 : -1));
  return list.length ? `<section><h2>Recent</h2><ul class="log">${list.slice(0, logSize).map(entryLine).join('')}</ul>${list.length > logSize ? '<button class="quiet" data-act="more">Show older</button>' : ''}</section>` : '';
}

/* Stats */
function stats() {
  if (!state.entries.length) return `<h1>Stats</h1><section class="card empty"><h2>Your first workout starts this page</h2><p>Log a set and you will see records, weekly pounds, and how you compare with 2020.</p>${raceChart(c.race(state, 'squat'), 'Squat')}<button class="big" data-tab="today">Go to Today</button></section>`;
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
const itemText = (i) => `${i.sets} × ${i.reps}${i.pct ? `, light at ${i.pct}%` : i.add ? `, then +${i.add} lb` : ''}`;
function plan() {
  const all = Object.values(state.plan).flat(), same = all.length && all.every((i) => i.sets === all[0].sets && i.reps === all[0].reps) ? `${all[0].sets},${all[0].reps}` : '';
  return `<h1>Plan</h1><section class="card"><h3>Sets and reps for every lift</h3><div class="chips five">${c.SCHEMES.map(([s, r]) => choice('all', `${s},${r}`, `${s} × ${r}`, same === `${s},${r}`)).join('')}</div></section>
    ${DAY_ORDER.map((d) => { const items = state.plan[d] || []; return `<section class="planday ${items.length ? '' : 'rest'}"><div class="row"><h2>${c.DAY_NAMES[d]}</h2><button class="quiet" data-act="addlift" data-day="${d}" aria-label="Add a lift to ${c.DAY_NAMES[d]}">${items.length ? 'Add' : 'Rest day. Add a lift'}</button></div>${items.map((it, i) => `<button class="lift shut" data-act="planitem" data-day="${d}" data-i="${i}"><h3>${esc(name(it.lift))}</h3><span>${itemText(it)}</span></button>`).join('')}</section>`; }).join('')}
    <button class="wide" data-act="newweek">Start a new plan</button><p class="why center">Your log stays as it is when the plan changes.</p>`;
}
const stepper = (label, k, v, by, unit = '') => `<div class="stepper"><span>${label}</span><button type="button" data-act="step" data-k="${k}" data-by="${-by}" aria-label="Less: ${label}">−</button><strong>${v}${unit}</strong><button type="button" data-act="step" data-k="${k}" data-by="${by}" aria-label="More: ${label}">+</button></div>`;
function planItem() {
  const it = state.plan[pick.day]?.[pick.i];
  if (!it) { close(); return; }
  open(`<div class="row"><h2>${esc(name(it.lift))}</h2><span class="soft">${c.DAY_NAMES[pick.day]}</span></div>${stepper('Sets', 'sets', it.sets, 1)}${stepper('Reps', 'reps', it.reps, 1)}
    <h3>When you get every rep</h3><div class="chips">${[0, 2.5, 5, 10].map((n) => choice('add', n, n ? `+${n} lb` : 'Stay there', !it.pct && it.add === n)).join('')}${choice('add', 'light', 'Light day', Boolean(it.pct))}</div>${it.pct ? stepper('Share of your heavy weight', 'pct', it.pct, 5, '%') : ''}
    <div class="buttons"><button class="big" data-act="close">Done</button><button class="quiet" data-act="swapplan">Swap for another lift</button><button class="quiet danger" data-act="droplift">Remove</button></div>`);
}
/** One list of lifts to tap, used wherever a lift is chosen. */
function chooseLift(title, then) {
  pick = { ...pick, then };
  const groups = {};
  for (const l of c.allLifts(state)) (groups[l.group] ||= []).push(l);
  open(`<h2>${title}</h2>${Object.entries(groups).map(([g, list]) => `<h3>${esc(g)}</h3><div class="chips">${list.map((l) => `<button class="chip" data-act="picked" data-lift="${esc(l.id)}">${esc(l.name)}</button>`).join('')}</div>`).join('')}
    <h3>Not listed?</h3><form class="begin" data-form="custom"><input name="name" required maxlength="40" placeholder="Name, like Hack squat" aria-label="Lift name"><select name="group" aria-label="Muscle group"><option>Legs</option><option>Push</option><option>Pull</option><option>Core</option></select><button>Add</button></form>`);
}

/* Setup */
let health = null;
function setup() {
  const have = state.settings.plates, all = [...new Set([55, 45, 35, 25, 15, 10, 5, 2.5, 1.25, ...have])].sort((a, b) => b - a), bars = [...new Set([45, 35, 33, 15, state.settings.bar])].sort((a, b) => b - a);
  return `<h1>Setup</h1><section class="card"><h2>Apple Watch</h2>${native
    ? `<p>${health ? esc(health) : 'Workouts from your Watch come in each time you open the app.'}</p><button class="wide" data-act="sync">Check for workouts</button>`
    : '<p>You don’t need to connect anything. A walk or a game takes two taps on Today. To add heart rate and calories from your Watch, bring the workouts in.</p><button class="wide" data-act="watch">Bring in Watch workouts</button>'}</section>
    ${iphone && !standalone ? '<section class="card"><h2>Home Screen</h2><p>In Safari, tap Share, then Add to Home Screen. The icon keeps its own log, so export a backup below and import it there.</p></section>' : ''}
    <section class="card"><h2>Bar and plates</h2><h3>Bar</h3><div class="chips">${bars.map((b) => choice('bar', b, `${b} lb`, state.settings.bar === b)).join('')}</div><h3>Plates in your gym</h3><div class="chips">${all.map((p) => choice('plates', p, p, have.includes(p))).join('')}</div></section>
    <section class="card"><h2>Your data</h2><p>${state.entries.length === 1 ? '1 entry' : `${state.entries.length} entries`}, kept on this device only. A backup now and then is a good idea.</p><div class="buttons"><button data-act="export">Export backup</button><label class="button">Import backup<input type="file" accept="application/json,.json" data-change="import" hidden></label></div></section>
    <details class="card" ${state.settings.claudeKey ? 'open' : ''}><summary>Extra help with messy notes (optional)</summary><p>The app reads your notes by itself, for free. If you have a Claude API key, Claude can read the ones it can’t. Anthropic charges your key for each note, and the note, your plan and your last sets are sent to them.</p>
      <form class="begin" data-form="key"><input name="key" type="password" autocomplete="off" placeholder="${state.settings.claudeKey ? 'Key saved' : 'Claude API key'}" aria-label="Claude API key"><button>Save</button>${state.settings.claudeKey ? '<button type="button" class="quiet" data-act="forget">Remove key</button>' : ''}</form></details>
    <p class="center"><a href="${native ? 'https://bdesbrisay.github.io' : '..'}/legacy/lifting/">The original 2020 page</a></p>`;
}

/* Watch workouts without the iPhone app */
const watchButtons = '<div class="buttons"><a class="button" href="shortcuts://run-shortcut?name=Plate%20a%20Day">1. Run the shortcut</a><button data-act="paste">2. Paste workouts</button></div>';
function watchSheet(message = '', paste = false) {
  open(`<h2>Bring in Watch workouts</h2>${message ? `<p class="flag" role="status">${esc(message)}</p>` : ''}
    <h3>Recent workouts, with a free shortcut</h3>${state.settings.shortcut ? watchButtons : ''}
    ${paste ? '<form data-form="paste"><textarea name="text" rows="4" required aria-label="Copied workouts" placeholder="Paste here"></textarea><button class="big">Add workouts</button></form>' : ''}
    <details ${state.settings.shortcut ? '' : 'open'}><summary>Make the shortcut once, about five minutes</summary><ol class="steps"><li>Get the free <a href="https://apps.apple.com/app/id1586435171">Actions</a> app. It needs iOS 26.</li><li>In Shortcuts, make a new shortcut named <b>Plate a Day</b>.</li><li>Add <b>Find Workout</b> from Actions. Add a filter: Start Date is in the last 7 days.</li><li>Add <b>Repeat with Each</b>. Inside it, add a <b>Text</b> action with these details of Repeat Item, and a | between them:<br><b>Start Date | End Date | Workout Type | Active Calories</b></li><li>After the repeat, add <b>Combine Text</b> with New Lines, then <b>Copy to Clipboard</b>.</li><li>Run it once and allow access to Health.</li></ol></details>${state.settings.shortcut ? '' : watchButtons}
    <h3>Your whole history</h3><p>In Health, tap your picture, then <b>Export All Health Data</b>. Save the zip to Files and choose it here. It is read on this device and not uploaded.</p><label class="button wide center">Choose the export<input type="file" accept=".zip,.xml,application/zip" data-change="history" hidden></label>
    <div class="buttons"><button class="quiet" data-act="close">Close</button></div>`);
}
function bringIn(list, short) {
  let n = 0;
  change(() => { n = c.importHealth(state, list); if (short) state.settings.shortcut = true; return n ? `${plural(n, 'workout')} added.` : ''; });
  if (n) close(); else watchSheet(list.length ? 'You already have all of those.' : short ? 'No workouts found in that. Run the shortcut, then paste again.' : 'No workouts found in that export.', short && !list.length);
}

function render() {
  const y = window.scrollY;
  view.innerHTML = { today: () => { if (!settled()) return welcome(); const rest = !todayItems().length; return hero(todayItems().some((i) => !isDone(i)) && !now().stopped) + (rest ? moves('What did you do today?') + workout() : workout() + moves('Did something else?')) + log(); }, stats, plan, setup }[tab]();
  view.dataset.tab = tab;
  document.body.classList.toggle('new', !settled() && tab === 'today');
  document.querySelectorAll('nav [data-tab]').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  window.scrollTo(0, y);
  if (fresh && tab === 'today' && !sheet.open) window.scrollTo({ top: 0, behavior: 'smooth' }); // watch the plate go on
  fresh = false;
  tick();
}
function tick() {
  const el = $('#rest');
  if (!el) return;
  const s = Math.floor((Date.now() - restFrom) / 1000);
  el.textContent = restFrom && s < 1200 ? `Resting ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
}
setInterval(tick, 1000);

/* Sheets */
function open(html) { sheet.innerHTML = html; if (!sheet.open) { sheet.showModal(); sheet.focus(); } sheet.scrollTop = 0; }
const close = () => sheet.close();
sheet.addEventListener('close', () => { if (!sheet.open) { stopListening(); sheet.innerHTML = ''; } }); // it may already be open again
sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

/** Sets with no weight said take the plan's. */
function understand(note) {
  const ctx = {
    last: (id, wd) => c.sessions(state, id).filter((s) => s.date < today() && (wd === null || c.weekday(s.date) === wd)).at(-1)?.sets,
    planned: (date) => (date === today() ? todayItems() : state.plan[c.weekday(date)] || []).flatMap((i) => Array.from({ length: i.sets }, () => ({ lift: i.lift, weight: date === today() ? weightFor(i).weight : c.target(state, i, date).weight, reps: i.reps }))),
  };
  return fillWeights(readText(note, c.allLifts(state), today(), ctx));
}
function fillWeights(got) {
  for (const s of got.sets) if (s.weight === null) {
    const item = (state.plan[c.weekday(got.date)] || []).find((i) => i.lift === s.lift) || Object.values(state.plan).flat().find((i) => i.lift === s.lift);
    s.weight = item ? c.target(state, item, got.date).weight : c.sessions(state, s.lift).at(-1)?.top ?? null;
    s.guess = true;
  }
  return got;
}
const when = (date) => (date === today() ? '' : date === c.addDays(today(), -1) ? 'Yesterday' : `${day(date)}, ${c.shortDay(date)}`);

function talk(text = '', message = '') {
  open(`<form data-form="note"><h2>What did you do?</h2><textarea name="note" rows="3" required placeholder="Squat 225 for 5, 5, 5, then a 20 minute walk" aria-label="What did you do?">${esc(text)}</textarea><p id="hear" role="status">${esc(message)}</p><div id="heard" aria-live="polite"></div><button class="big" id="logit">Log it</button><div class="buttons"><button type="button" class="mic" data-act="listen">Start listening</button><button type="button" class="quiet" data-act="check">Fix by hand</button><button type="button" class="quiet" data-act="close">Cancel</button></div></form>`);
  preview();
}
/** Show what the app makes of the note while it is being said. */
function preview() {
  const box = $('textarea[name="note"]', sheet), out = $('#heard');
  if (!box || !out) return;
  const note = box.value.trim(), got = note ? understand(note) : null, some = got && (got.sets.length || got.moves.length);
  const by = {};
  for (const s of got?.sets || []) (by[s.lift] ||= []).push(s);
  out.innerHTML = some ? `${when(got.date) ? `<p class="soft">${when(got.date)}</p>` : ''}<ul class="heard">${Object.entries(by).map(([id, sets]) => `<li><i class="disc p-red"></i><b>${esc(name(id))}</b> ${sets.some((s) => s.weight === null) ? `${sets.map((s) => s.reps).join(', ')}, weight?` : esc(setsText(sets))}${sets.some((s) => s.guess && s.weight !== null) && !c.liftById(state, id).body ? ' <small>weight from your plan</small>' : ''}</li>`).join('')}${got.moves.map((m) => `<li><i class="disc p-${c.KINDS[m.kind].plate}"></i><b>${esc(m.label || c.KINDS[m.kind].name)}</b> ${[m.minutes && `${m.minutes} min`, m.miles && `${m.miles} mi`].filter(Boolean).join(', ')}</li>`).join('')}</ul>${got.unread ? '<p class="why">Part of that was not clear. You can check it next.</p>' : ''}`
    : `<p class="why">${note ? 'Listening for a lift and its numbers, like “bench 185 for 5, 5, 5”.' : 'You can also say “did everything”, “same as Friday”, “missed the last rep” or “yesterday”.'}</p>`;
  $('#logit').disabled = !note;
  $('#logit').textContent = got?.unread || got?.sets.some((s) => s.weight === null) ? 'Check and log' : 'Log it';
}

/* Speech. In-page recognition on iPhone sometimes hangs without an error, so it gets a few seconds to prove itself.
   Once it has failed on a device, the keyboard comes up straight away instead. */
let rec = null, watchdog;
function stopListening() { clearTimeout(watchdog); const r = rec; rec = null; try { r?.stop(); } catch { /* already stopped */ } const b = $('.mic', sheet); if (b) { b.textContent = 'Start listening'; b.classList.remove('on'); } }
function listen() {
  const box = $('textarea', sheet), hear = $('#hear');
  if (rec) { stopListening(); hear.textContent = ''; return; }
  const useKeyboard = (broken) => { stopListening(); if (broken) { state.settings.typed = true; save(); } hear.textContent = 'Tap the box, then the microphone key on your keyboard, and talk.'; box.focus(); };
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) { useKeyboard(true); return; }
  const before = box.value.trim(), r = new Speech();
  rec = r;
  Object.assign(r, { continuous: true, interimResults: true, lang: 'en-US' });
  r.onresult = (e) => { if (rec !== r) return; clearTimeout(watchdog); box.value = [before, [...e.results].map((x) => x[0].transcript.trim()).join(' ')].filter(Boolean).join(' '); preview(); };
  r.onstart = () => { if (rec === r) hear.textContent = 'Listening. Say your sets.'; };
  r.onerror = (e) => { if (rec !== r) return; if (['no-speech', 'aborted'].includes(e.error)) { stopListening(); hear.textContent = 'Nothing heard. Tap Start listening to try again.'; } else useKeyboard(true); };
  r.onend = () => { if (rec === r) { stopListening(); hear.textContent = ''; } };
  try { r.start(); } catch { useKeyboard(true); return; }
  $('.mic', sheet).textContent = 'Stop listening'; $('.mic', sheet).classList.add('on');
  hear.textContent = 'Starting the microphone.';
  watchdog = setTimeout(() => { if (rec === r) useKeyboard(true); }, 10000);
}

async function readNote(note, check) {
  let got = understand(note), message = '';
  const nothing = !got.sets.length && !got.moves.length;
  if (state.settings.claudeKey && (got.unread || nothing)) {
    open('<h2>Reading your note</h2><p role="status">Claude is working out the sets.</p>');
    try { got = fillWeights(await (await import('./ai.js')).askClaude(note, state, today())); check = true; } catch (e) { message = `${e.name === 'TypeError' || e.name === 'TimeoutError' ? 'Could not reach Claude.' : e.message} This is what the app read by itself.`; }
    if (!sheet.open) return;
  } else if (got.unread && !nothing) message = 'Part of that note was not clear. Check the sets before you save.';
  if (!got.sets.length && !got.moves.length) { talk(note, got.question || message || 'No sets or activity found in that. Try “bench 185 for 5, 5, 5” or “30 minute walk”.'); return; }
  draft = { note, date: got.date, sets: got.sets, moves: got.moves, message: got.question || message };
  if (check || draft.message || got.sets.some((s) => s.weight === null)) review(); else saveDraft();
}

/** Check what was heard before it is saved. The same screen edits an entry later. */
function review() {
  const d = draft;
  const row = (s, i) => `<div class="edit ${s.weight === null || s.guess ? 'guess' : ''}"><select aria-label="Lift" data-draft="lift" data-i="${i}">${c.allLifts(state).some((l) => l.id === s.lift) ? '' : `<option value="${esc(s.lift)}" selected>${esc(s.lift)}</option>`}${liftOptions(s.lift)}</select><input type="number" inputmode="decimal" min="0" max="1500" step="0.5" required aria-label="Pounds" data-draft="weight" data-i="${i}" value="${s.weight ?? ''}" placeholder="lb"><span>×</span><input type="number" inputmode="numeric" min="1" max="200" required aria-label="Reps" data-draft="reps" data-i="${i}" value="${s.reps}"><button type="button" class="quiet" data-act="cut" data-list="sets" data-i="${i}" aria-label="Remove this set">✕</button></div>`;
  const move = (m, i) => `<div class="edit move"><i class="p-${c.KINDS[m.kind].plate}"></i><b>${esc(m.label || c.KINDS[m.kind].name)}${m.miles ? `, ${m.miles} mi` : ''}</b><input type="number" inputmode="numeric" min="0" max="1440" aria-label="Minutes" data-draft="minutes" data-i="${i}" value="${m.minutes ?? ''}" placeholder="min"><span>min</span><button type="button" class="quiet" data-act="cut" data-list="moves" data-i="${i}" aria-label="Remove ${esc(c.KINDS[m.kind].name)}">✕</button></div>`;
  open(`<form data-form="draft"><h2>${d.id ? 'Edit' : 'Does this look right?'}</h2>${d.message ? `<p class="flag">${esc(d.message)}</p>` : ''}${d.sets.some((s) => s.guess && !c.liftById(state, s.lift).body) ? '<p class="flag">You did not say every weight. The marked ones come from your plan.</p>' : ''}
    <label class="date">Day<input type="date" required max="${today()}" value="${d.date}" data-draft="date"></label>${d.sets.map(row).join('')}${d.moves.map(move).join('')}
    ${d.sets.length || d.id ? '<button type="button" class="quiet" data-act="plusset">Add a set</button>' : ''}
    <div class="buttons"><button>${d.id ? 'Save changes' : 'Log it'}</button>${d.id ? '<button type="button" class="quiet danger" data-act="delete">Delete</button>' : d.note ? '<button type="button" class="quiet" data-act="again">Change the note</button>' : ''}<button type="button" class="quiet" data-act="close">Cancel</button></div></form>`);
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

/* Sheets for a set and a weight */
function repsSheet() {
  const { lift: id, i } = pick, item = itemOf(id), s = i === undefined ? null : todaySets(id)[i], top = Math.max(12, item.reps + 4, s?.reps || 0);
  open(`<h2>${esc(name(id))}, set ${(i ?? todaySets(id).length) + 1}</h2><p>How many reps?</p><div class="grid12">${Array.from({ length: top }, (_, n) => `<button data-act="gotreps" data-reps="${n + 1}" aria-pressed="${n + 1 === (s?.reps ?? item.reps)}">${n + 1}</button>`).join('')}</div>
    ${s ? `<form class="begin" data-form="setweight"><label class="date">Weight<input name="weight" type="number" inputmode="decimal" min="0" max="1500" step="0.5" required value="${s.weight}"></label><button>Save weight</button></form>` : ''}<div class="buttons">${s ? '<button class="quiet danger" data-act="dropset">Remove this set</button>' : ''}<button class="quiet" data-act="close">Cancel</button></div>`);
}
function weightSheet() {
  const l = c.liftById(state, pick.lift), p = platesOf(l, pick.weight);
  open(`<form data-form="weight"><h2>${esc(l.name)} weight</h2><input class="huge" name="weight" type="number" inputmode="decimal" min="0" max="1500" step="0.5" required value="${pick.weight}" aria-label="Pounds">
    <div class="six">${[-10, -5, -2.5, 2.5, 5, 10].map((n) => `<button type="button" data-act="weightby" data-by="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div>${l.bar ? `<div class="chips">${[45, 95, 135, 185, 225, 275, 315].map((n) => `<button type="button" class="chip" data-act="weightto" data-to="${n}">${n}</button>`).join('')}</div><div class="plates" id="loaded">${sidePlates(p)}<span>${plateText(l, pick.weight, p)}</span></div>` : ''}
    <button class="big">Use this weight</button></form>`);
}
const useWeight = (id, w) => { state.tweak = { ...(state.tweak?.date === today() ? state.tweak : {}), date: today(), [id]: Math.min(1500, Math.max(0, w)) }; };

/* Actions */
let moveDay = 0;
function moveSheet() {
  const { kind } = draft, last = state.entries.filter((e) => e.kind === kind && c.entryMinutes(e)).sort((a, b) => (a.date < b.date ? 1 : -1))[0], usualMin = last && Math.round(c.entryMinutes(last));
  const names = [...new Set(state.entries.filter((e) => e.kind === 'other' && e.label).map((e) => e.label).reverse())].slice(0, 4), typed = $('#what', sheet)?.value ?? '';
  const times = [...new Set([10, 20, 30, 45, 60, 90, ...(usualMin ? [usualMin] : [])])].sort((a, b) => a - b);
  open(`<h2>${kind === 'other' ? 'What did you do?' : c.KINDS[kind].name}</h2>${kind === 'other' ? `<input id="what" maxlength="30" value="${esc(typed)}" placeholder="Yoga, swim, yard work" aria-label="Activity"><div class="chips">${names.map((n) => `<button class="chip" data-act="called" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="chips">${['Today', 'Yesterday'].map((n, i) => choice('moveday', i, n, moveDay === i)).join('')}</div><p>Tap how long, and it’s logged.</p><div class="grid3">${times.map((m) => `<button data-act="moved" data-min="${m}" ${m === usualMin ? 'class="usual"' : ''}>${m} min${m === usualMin ? '<small>last time</small>' : ''}</button>`).join('')}</div><div class="buttons"><button class="quiet" data-act="moved">Skip the time</button><button class="quiet" data-act="close">Cancel</button></div>`);
}
const chosen = {
  days: (v) => { week.days = week.days.includes(+v) ? week.days.filter((d) => d !== +v) : [...week.days, +v]; redrawWeek(); },
  week: (v) => { week.week = v; redrawWeek(); },
  scheme: (v) => { week.scheme = v; redrawWeek(); },
  all: (v) => change(() => { const [sets, reps] = v.split(',').map(Number); for (const i of Object.values(state.plan).flat()) Object.assign(i, { sets, reps }); return `Every lift is now ${sets} × ${reps}.`; }),
  add: (v) => { change(() => { const it = state.plan[pick.day][pick.i]; if (v === 'light') it.pct ||= 75; else { delete it.pct; it.add = +v; } return ''; }); planItem(); },
  bar: (v) => change(() => { state.settings.bar = +v; return ''; }),
  plates: (v) => change(() => { const p = state.settings.plates; if (p.includes(+v)) { if (p.length > 1) state.settings.plates = p.filter((x) => x !== +v); } else state.settings.plates = [...p, +v].sort((a, b) => b - a); return ''; }),
  moveday: (v) => { moveDay = +v; moveSheet(); },
};
function redrawWeek() { if (sheet.open) actions.newweek(); else render(); }
function makeWeek() { return c.makePlan(week.days, week.week, week.scheme.split(',').map(Number)); }

const actions = {
  choose: ({ group, value }) => chosen[group](value),
  insafari: () => { inSafari = true; render(); },
  begin: () => { if (!week.days.length) { toast('Pick at least one day.'); return; } change(() => { state.plan = makeWeek(); state.ready = true; return ''; }); window.scrollTo(0, 0); },
  newweek: () => open(`<h2>Start a new plan</h2>${weekForm()}<div class="buttons"><button class="big" data-act="useweek">Use this plan</button><button class="quiet" data-act="close">Cancel</button></div>`),
  useweek: () => { if (!week.days.length) return; close(); change(() => { state.plan = makeWeek(); return 'New plan set.'; }); },
  talk: () => { talk(); if (state.settings.typed) { $('#hear').textContent = 'Tap the microphone key on your keyboard and talk.'; $('textarea', sheet).focus(); } else listen(); },
  listen,
  check: () => { const note = $('textarea', sheet).value.trim(); stopListening(); if (note) readNote(note, true); else { draft = { note: '', date: today(), sets: [], moves: [] }; actions.plusset(); } },
  close,
  again: () => talk(draft.note),
  more: () => { logSize += 20; render(); },
  sync: () => sync(true),
  watch: () => watchSheet(),
  paste: async () => { let text; try { text = await navigator.clipboard.readText(); } catch { watchSheet('Paste the workouts in the box.', true); return; } bringIn(readShortcut(text), true); },
  forget: () => change(() => { state.settings.claudeKey = ''; return ''; }),
  move: ({ kind }) => { draft = { kind }; moveDay = 0; moveSheet(); },
  called: ({ name: n }) => { $('#what', sheet).value = n; },
  moved: ({ min }) => {
    const label = $('#what', sheet)?.value.trim();
    close();
    change(() => { c.addEntry(state, { date: c.addDays(today(), -moveDay), kind: draft.kind, ...(min ? { minutes: +min } : {}), ...(label ? { label } : {}) }); return `${label || c.KINDS[draft.kind].name} logged${moveDay ? ' for yesterday' : ''}.`; });
  },
  open: ({ lift: id }) => { openLift = id; render(); },
  log: ({ lift: id, reps }) => logSet(id, +reps),
  reps: ({ lift: id }) => { pick = { lift: id }; repsSheet(); },
  fix: ({ lift: id, i }) => { pick = { lift: id, i: +i }; repsSheet(); },
  gotreps: ({ reps }) => { const { lift: id, i } = pick; close(); if (i === undefined) logSet(id, +reps); else change(() => { todaySets(id)[i].reps = +reps; return 'Set changed.'; }); },
  dropset: () => { const { lift: id, i } = pick; close(); change(() => { const s = todaySets(id)[i], e = state.entries.find((x) => x.sets?.includes(s)); e.sets.splice(e.sets.indexOf(s), 1); if (!e.sets.length && !e.health) state.entries = state.entries.filter((x) => x !== e); return 'Set removed.'; }); },
  weigh: ({ lift: id }) => { pick = { lift: id, weight: weightFor(itemOf(id)).weight }; weightSheet(); },
  weightby: ({ by }) => { pick.weight = Math.max(0, pick.weight + +by); weightSheet(); },
  weightto: ({ to }) => { pick.weight = +to; weightSheet(); },
  nudge: ({ lift: id, by }) => change(() => { useWeight(id, weightFor(itemOf(id)).weight + +by); return ''; }),
  swap: () => { const wd = c.weekday(today()); open(`<h2>What are you lifting?</h2><div class="weeks">${planDays().map((d) => `<button class="chip" data-act="doday" data-day="${d}" aria-pressed="${(now().day ?? wd) === d}">${c.DAY_NAMES[d]}’s lifts${d === wd ? ' (today)' : ''}<small>${esc(state.plan[d].map((i) => name(i.lift)).join(', '))}</small></button>`).join('')}<button class="chip" data-act="addtoday">Pick a lift<small>Just for today</small></button></div><div class="buttons"><button class="quiet" data-act="close">Cancel</button></div>`); },
  doday: ({ day: d }) => { close(); openLift = null; change(() => { const { day: _, stopped: __, ...rest } = now(); state.today = +d === c.weekday(today()) ? rest : { ...rest, day: +d }; return ''; }); },
  addtoday: () => { pick = {}; chooseLift('Add a lift for today', (id) => { close(); openLift = id; change(() => { setNow({ extra: [...new Set([...(now().extra || []), id])], stopped: false }); return `${name(id)} added for today.`; }); }); },
  stop: () => { openLift = null; change(() => { setNow({ stopped: true }); return ''; }); finish(); },
  picked: ({ lift: id }) => pick.then(id),
  edit: ({ id }) => { const e = state.entries.find((x) => x.id === id); draft = { id, date: e.date, sets: (e.sets || []).map((s) => ({ ...s })), moves: e.kind === 'lift' ? [] : [{ kind: e.kind, label: e.label, minutes: Math.round(c.entryMinutes(e)) || undefined }] }; review(); },
  delete: () => { const { id } = draft; close(); change(() => { c.removeEntry(state, id); return 'Deleted.'; }); },
  cut: ({ list, i }) => { draft[list].splice(+i, 1); if (!draft.sets.length && !draft.moves.length && !draft.id) close(); else review(); },
  plusset: () => { const first = todayItems()[0]; draft.sets.push({ ...(draft.sets.at(-1) || (first ? { lift: first.lift, weight: weightFor(first).weight, reps: first.reps } : { lift: 'squat', weight: 45, reps: 5 })) }); review(); },
  addlift: ({ day: d }) => { pick = {}; chooseLift(`Add to ${c.DAY_NAMES[d]}`, (id) => { const [sets, reps] = usual(); change(() => { (state.plan[d] ||= []).push({ lift: id, sets, reps, add: c.liftById(state, id).bar ? 5 : 2.5 }); return ''; }); pick = { day: d, i: state.plan[d].length - 1 }; planItem(); }); },
  planitem: ({ day: d, i }) => { pick = { day: d, i: +i }; planItem(); },
  step: ({ k, by }) => { change(() => { const it = state.plan[pick.day][pick.i], [min, max] = { sets: [1, 15], reps: [1, 50], pct: [30, 95] }[k]; it[k] = Math.min(max, Math.max(min, it[k] + +by)); return ''; }); planItem(); },
  swapplan: () => { const at = { day: pick.day, i: pick.i }; chooseLift('Swap for', (id) => { change(() => { state.plan[at.day][at.i].lift = id; return ''; }); pick = at; planItem(); }); },
  droplift: () => { const { day: d, i } = pick; close(); change(() => { const [x] = state.plan[d].splice(i, 1); return `${name(x.lift)} removed from ${c.DAY_NAMES[d]}.`; }); },
  export: async () => {
    const text = JSON.stringify({ ...state, settings: { ...state.settings, claudeKey: '' } }, null, 1), file = new File([text], `plate-a-day-${today()}.json`, { type: 'application/json' });
    if (native) { native.postMessage({ type: 'export', name: file.name, text }).catch(() => toast('The backup could not be shared.')); return; }
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* cancelled */ } return; }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};
function logSet(id, reps) {
  const before = todayItems().filter((i) => !isDone(i));
  const wasStopped = now().stopped;
  change(() => {
    const set = { lift: id, weight: weightFor(itemOf(id)).weight, reps }, had = todaySets(id).some((s) => s.weight >= set.weight), records = had ? [] : c.newRecords(state, [set], today());
    c.addEntry(state, { date: today(), kind: 'lift', sets: [set] });
    restFrom = Date.now();
    if (isDone(itemOf(id))) openLift = null; else openLift = id;
    return praise(records); // the circle filling in is the receipt
  });
  if (before.length && !wasStopped && todayItems().every(isDone)) { finish(); return; }
  if (openLift === null) $('.lift:not(.shut)')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

const forms = {
  note: (f) => { stopListening(); readNote(f.get('note').trim()); },
  draft: saveDraft,
  custom: (f) => { const id = addCustom(f.get('name'), f.get('group')); save(); pick.then(id); },
  weight: (f) => { const { lift: id } = pick; close(); change(() => { useWeight(id, +f.get('weight')); return ''; }); },
  setweight: (f) => { const { lift: id, i } = pick; close(); change(() => { todaySets(id)[i].weight = +f.get('weight'); return 'Set changed.'; }); },
  paste: (f) => bringIn(readShortcut(f.get('text')), true),
  key: (f) => { const k = f.get('key').trim(); if (k) change(() => { state.settings.claudeKey = k; return 'Key saved on this device.'; }); },
};
const changes = {
  lift: (el) => { lift = el.value; render(); },
  history: async (el) => {
    const file = el.files[0];
    watchSheet('Reading your export. A big one can take a minute or two.');
    try { bringIn(await readExport(file, (n) => { const p = $('.flag', sheet); if (p) p.textContent = `Reading your export. ${n} workouts so far.`; })); } catch (e) { watchSheet(e.message.startsWith('That is not') ? e.message : 'That file could not be read. Try exporting it again.'); }
  },
  import: async (el) => { try { const next = c.readState(await el.files[0].text()); next.settings.claudeKey = state.settings.claudeKey; change(() => { state = next; state.ready = true; return `Imported. ${state.entries.length} in the log.`; }); } catch { toast('That file is not a Plate a Day backup.'); } },
};

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t && t.tagName === 'BUTTON') { tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b.dataset);
});
document.addEventListener('submit', (e) => { e.preventDefault(); forms[e.target.dataset.form](new FormData(e.target), e.target); });
document.addEventListener('change', (e) => { const f = changes[e.target.dataset.change]; if (f) f(e.target); });
document.addEventListener('input', (e) => {
  if (e.target.name === 'note') preview();
  if (e.target.classList.contains('huge')) { pick.weight = +e.target.value || 0; const l = c.liftById(state, pick.lift), out = $('#loaded'); if (out) { const p = platesOf(l, pick.weight); out.innerHTML = `${sidePlates(p)}<span>${plateText(l, pick.weight, p)}</span>`; } }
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
  if (shown !== today()) { shown = today(); openLift = null; render(); } // left open overnight
});

await load();
render();
sessionStorage.removeItem('retried');
sync(true);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && !native) navigator.serviceWorker.register('./sw.js').catch(() => {});
