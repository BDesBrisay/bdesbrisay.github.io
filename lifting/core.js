// Everything the app knows about lifts, days and progress. No DOM in here, so it can be tested in Node.

export const KEY = 'plate-a-day:v1';
export const KINDS = {
  lift: { name: 'Lifting', plate: 'red' },
  walk: { name: 'Walk', plate: 'green' },
  hoops: { name: 'Basketball', plate: 'yellow' },
  bike: { name: 'Bike', plate: 'blue' },
  run: { name: 'Run', plate: 'white' },
  other: { name: 'Other', plate: 'white' },
};

const L = (id, name, group, aliases = [], extra = {}) => ({ id, name, group, aliases: [name.toLowerCase(), ...aliases], ...extra });
export const LIFTS = [
  L('squat', 'Squat', 'Legs', ['back squats?', 'squats', 'squatted', 'squatting'], { bar: true }),
  L('front-squat', 'Front squat', 'Legs', ['front squats'], { bar: true }),
  L('deadlift', 'Deadlift', 'Pull', ['deadlifts', 'dead ?lifts?', 'deads', 'deadlifted'], { bar: true }),
  L('rdl', 'Romanian deadlift', 'Legs', ['rdls?', 'romanian deadlifts', 'romanians'], { bar: true }),
  L('leg-press', 'Leg press', 'Legs', ['leg presses']),
  L('lunge', 'Lunge', 'Legs', ['lunges', 'split squats?', 'bulgarians?']),
  L('leg-curl', 'Leg curl', 'Legs', ['leg curls', 'hamstring curls?']),
  L('leg-extension', 'Leg extension', 'Legs', ['leg extensions']),
  L('calf-raise', 'Calf raise', 'Legs', ['calf raises', 'calves']),
  L('bench', 'Bench press', 'Push', ['bench presses', 'bench', 'benched', 'benching', 'flat bench'], { bar: true }),
  L('incline', 'Incline press', 'Push', ['incline bench(?: press)?', 'inclines?'], { bar: true }),
  L('db-press', 'Dumbbell press', 'Push', ['dumbbell bench(?: press)?', 'db bench', 'db press', 'dumbbell presses']),
  L('ohp', 'Overhead press', 'Push', ['ohp', 'shoulder press', 'military press', 'overhead', 'strict press', 'press'], { bar: true }),
  L('dip', 'Dip', 'Push', ['dips'], { body: true }),
  L('pushup', 'Push-up', 'Push', ['push ?ups?', 'push-ups'], { body: true }),
  L('lateral-raise', 'Lateral raise', 'Push', ['lateral raises', 'side raises?', 'laterals']),
  L('tricep', 'Triceps', 'Push', ['tricep(?:s)?(?: extensions?| pushdowns?| pushdown)?', 'push ?downs?', 'skull ?crushers?']),
  L('row', 'Row', 'Pull', ['rows', 'barbell rows?', 'bent over rows?', 'pendlay rows?', 'cable rows?', 'dumbbell rows?', 'rowed'], { bar: true }),
  L('pullup', 'Pull-up', 'Pull', ['pull ?ups?', 'pull-ups', 'chin ?ups?', 'chin-ups?', 'chins'], { body: true }),
  L('pulldown', 'Lat pulldown', 'Pull', ['lat pull ?downs?', 'pull ?downs?']),
  L('curl', 'Curl', 'Pull', ['curls', 'bicep curls?', 'biceps', 'hammer curls?', 'curled']),
  L('face-pull', 'Face pull', 'Pull', ['face pulls']),
  L('leg-raise', 'Leg raise', 'Core', ['leg raises', 'hanging leg raises?', 'sit ?ups?', 'crunches'], { body: true }),
];

// The old page's six weeks: [Monday, Wednesday, Friday]. Weights only; it never recorded reps.
export const GHOST = {
  squat: [[220, 165, 230], [230, 170, 235], [235, 175, 240], [240, 180, 245], [245, 185, 250], [250, 190, 255]],
  bench: [[150, null, 155], [155, null, 160], [160, null, 165], [165, null, 170], [170, null, 170], [170, null, 175]],
};
export const ghostBest = (lift) => (GHOST[lift] ? Math.max(...GHOST[lift].flat().filter(Boolean)) : null);

// Monday holds Friday's weight, Wednesday is light, Friday goes up. That is the pattern in the 2020 chart.
export const defaultPlan = () => ({
  1: [{ lift: 'squat', sets: 3, reps: 5, add: 0 }, { lift: 'bench', sets: 3, reps: 5, add: 0 }],
  3: [{ lift: 'squat', sets: 3, reps: 5, add: 0, pct: 75 }],
  5: [{ lift: 'squat', sets: 3, reps: 5, add: 5 }, { lift: 'bench', sets: 3, reps: 5, add: 5 }],
});

/* Ready-made weeks. The first is the 2020 one, stretched or squeezed to the days picked. */
const SPLITS = {
  full: [['squat', 'bench', 'row'], ['deadlift', 'ohp', 'pulldown']],
  ppl: [['bench', 'ohp', 'tricep'], ['deadlift', 'row', 'curl'], ['squat', 'leg-press', 'leg-curl']],
  upper: [['bench', 'row', 'ohp', 'pulldown'], ['squat', 'rdl', 'leg-curl']],
};
export const WEEKS = {
  classic: ['Squat and bench', 'Your 2020 plan, with a light day'],
  full: ['Full body', 'Squat, bench, row, then deadlift, press, pulldown'],
  ppl: ['Push, pull, legs', 'One kind of lift each day'],
  upper: ['Upper, lower', 'Top half, then bottom half'],
};
export const SCHEMES = [[3, 5], [5, 5], [3, 8], [4, 8], [3, 10]];
export function makePlan(days, week = 'classic', [sets, reps] = [3, 5]) {
  const order = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return Object.fromEntries(order.map((d, i) => {
    if (week !== 'classic') return [d, SPLITS[week][i % SPLITS[week].length].map((lift) => ({ lift, sets, reps, add: LIFTS.find((l) => l.id === lift).bar ? 5 : 2.5 }))];
    const last = i === order.length - 1;
    if (i && !last) return [d, [{ lift: 'squat', sets, reps, add: 0, pct: 75 }]];
    return [d, ['squat', 'bench'].map((lift) => ({ lift, sets, reps, add: last ? 5 : 0 }))];
  }));
}

export const emptyState = () => ({
  v: 1, entries: [], plan: defaultPlan(), start: {}, custom: [], ignored: [],
  settings: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5], claudeKey: '' },
});

export const allLifts = (s) => [...LIFTS, ...s.custom];
export const liftById = (s, id) => allLifts(s).find((l) => l.id === id) || { id, name: id, group: 'Other', aliases: [] };

/* Days. A day is always a local YYYY-MM-DD string. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (key, n) => { const d = toDate(key); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const weekday = (key) => toDate(key).getDay();
export const weekStart = (key) => addDays(key, -((weekday(key) + 6) % 7));

/* Entries */
export const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** Add a manual entry. Lifts on one day belong to one session, including one the Watch already recorded. */
export function addEntry(state, entry) {
  const e = { id: uid(), at: new Date().toISOString(), source: 'tap', ...entry };
  if (e.kind === 'lift') {
    const same = state.entries.find((x) => x.date === e.date && x.kind === 'lift');
    if (same) {
      same.sets = [...(same.sets || []), ...(e.sets || [])];
      if (e.note) same.note = [same.note, e.note].filter(Boolean).join('\n');
      if (e.minutes && !same.minutes) same.minutes = e.minutes;
      return same;
    }
  }
  state.entries.push(e);
  return e;
}

/** The minute a workout began. The same workout can arrive from the iPhone app, a shortcut and an export, each with its own id. */
const minuteOf = (h) => (Date.parse(h.start) ? `t${Math.floor(Date.parse(h.start) / 60000)}` : null);

/**
 * Take workouts from Apple Health. Shape: {id, kind, label, start, date, minutes, kcal, hrAvg, hrMax, miles}.
 * Safe to call with the same workouts again. Returns how many were new.
 */
export function importHealth(state, workouts) {
  const parts = state.entries.flatMap((e) => e.health || []);
  const seen = new Set([...state.ignored, ...parts.flatMap((h) => [h.id, minuteOf(h)])]);
  let added = 0;
  for (const w of workouts) {
    if (!w || !w.id || !/^\d{4}-\d\d-\d\d$/.test(w.date || '')) continue;
    const minute = minuteOf(w);
    if (seen.has(w.id) || (minute && seen.has(minute))) { // keep the richer copy
      const old = parts.find((h) => h.id === w.id || (minute && minuteOf(h) === minute));
      if (old) for (const k of ['kcal', 'hrAvg', 'hrMax', 'miles']) if (!old[k] && Number.isFinite(w[k]) && w[k] > 0) old[k] = Math.round(w[k] * 100) / 100;
      continue;
    }
    seen.add(w.id);
    if (minute) seen.add(minute);
    added += 1;
    const kind = KINDS[w.kind] ? w.kind : 'other';
    const h = { id: String(w.id), start: w.start };
    for (const k of ['minutes', 'kcal', 'hrAvg', 'hrMax', 'miles']) if (Number.isFinite(w[k]) && w[k] > 0) h[k] = Math.round(w[k] * 100) / 100;
    // A lift on the same day, or the same activity logged by hand and not yet matched, is the same workout.
    const match = state.entries.find((e) => e.date === w.date && e.kind === kind && (kind === 'lift' || (!e.health && e.source !== 'health')));
    parts.push(h);
    if (match) match.health = [...(match.health || []), h];
    else state.entries.push({ id: uid(), date: w.date, at: w.start, kind, label: kind === 'other' ? w.label : undefined, source: 'health', sets: kind === 'lift' ? [] : undefined, health: [h] });
  }
  return added;
}

export function removeEntry(state, id) {
  const e = state.entries.find((x) => x.id === id);
  if (!e) return;
  state.ignored.push(...(e.health || []).flatMap((h) => [h.id, minuteOf(h)]).filter(Boolean));
  state.entries = state.entries.filter((x) => x.id !== id);
}

const sum = (list, k) => list.reduce((t, x) => t + (x[k] || 0), 0);
export const entryMinutes = (e) => (e.health?.length ? sum(e.health, 'minutes') : 0) || e.minutes || 0;
export const entryMiles = (e) => (e.health?.length ? sum(e.health, 'miles') : 0) || e.miles || 0;
export function entryHeart(e) {
  const h = (e.health || []).filter((x) => x.hrAvg);
  const minutes = sum(h, 'minutes');
  return minutes ? { avg: Math.round(h.reduce((t, x) => t + x.hrAvg * (x.minutes || 0), 0) / minutes), max: Math.max(...h.map((x) => x.hrMax || 0)) } : null;
}
export const volume = (sets) => (sets || []).reduce((t, s) => t + (s.weight || 0) * s.reps, 0);

/** Epley, capped at 12 reps, where the estimate stops meaning much. */
export const oneRep = (w, r) => (!w || !r || r > 12 ? 0 : r === 1 ? w : w * (1 + r / 30));

/* Streak */

/**
 * Any activity counts. Every seventh day of a streak earns a spotter (two at most), and a spotter
 * covers one missed day. Today never breaks a streak: it is only pending until midnight.
 */
export function streak(state, today = dayKey()) {
  const active = new Set(state.entries.map((e) => e.date).filter((d) => d <= today));
  const days = {};
  let count = 0, best = 0, spotters = 0;
  if (active.size) {
    for (let d = [...active].sort()[0]; d <= today; d = addDays(d, 1)) {
      if (active.has(d)) {
        count += 1;
        days[d] = 'moved';
        if (count % 7 === 0) spotters = Math.min(2, spotters + 1);
      } else if (d === today) days[d] = 'pending';
      else if (count && spotters) { spotters -= 1; days[d] = 'spotted'; }
      else { count = 0; days[d] = 'missed'; }
      best = Math.max(best, count);
    }
  }
  return { count, best, spotters, doneToday: active.has(today), days };
}

// The streak as a bar: an empty bar plus one 45 for every day.
export const barWeight = (days) => 45 + 45 * days;
export const MILESTONES = [
  [2, 'one plate a side'], [4, 'two plates a side'], [6, 'three plates a side'], [8, 'four plates a side'],
  [10, 'five plates a side'], [21, 'about a grand piano'], [44, 'about a bull bison'], [66, 'about a small car'],
  [100, 'a hundred plates'], [150, 'about a pickup and its trailer'], [288, 'about an African elephant'], [365, 'a year of plates'],
];
export const nextMilestone = (days) => MILESTONES.find(([n]) => n > days) || [Math.ceil((days + 1) / 100) * 100, 'another hundred'];

/* Progression */
export const roundTo = (w, step = 5) => Math.round(w / step) * step;

export function sessions(state, lift) {
  const byDay = new Map();
  for (const e of state.entries) for (const s of e.sets || []) if (s.lift === lift) byDay.set(e.date, [...(byDay.get(e.date) || []), s]);
  return [...byDay].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, sets]) => {
    const top = Math.max(...sets.map((s) => s.weight || 0));
    return { date, sets, top, topSets: sets.filter((s) => (s.weight || 0) === top), best: Math.max(...sets.map((s) => oneRep(s.weight, s.reps))), volume: volume(sets) };
  });
}

/** What to put on the bar for one line of the plan, and why. */
export function target(state, item, today = dayKey()) {
  const lift = liftById(state, item.lift);
  const past = sessions(state, item.lift).filter((s) => s.date < today && s.top > 0);
  const recent = past.filter((s) => daysBetween(s.date, today) <= 42);
  const pool = recent.length ? recent : past.slice(-6);
  const peak = Math.max(0, ...pool.map((s) => s.top));
  const heavy = pool.filter((s) => s.top >= peak * 0.85).at(-1); // skips light days
  let work, why;
  if (!heavy) {
    if (lift.body) return { weight: 0, why: 'Bodyweight' };
    work = state.start[item.lift] || null;
    why = work ? 'Your starting weight' : 'Pick a starting weight';
    if (!work) return { weight: null, why };
  } else {
    const hit = heavy.topSets.length >= Math.min(item.sets, 3) && heavy.topSets.every((s) => s.reps >= item.reps);
    const gap = daysBetween(heavy.date, today);
    if (gap > 21) { work = roundTo(heavy.top * 0.9); why = `${gap} days off, so 10% lighter`; }
    else if (hit && item.add && !item.pct) { work = heavy.top + item.add; why = `You got every rep at ${heavy.top}, so up ${item.add}`; }
    else if (hit) { work = heavy.top; why = `Same as ${shortDay(heavy.date)}`; }
    else { work = heavy.top; why = `Finish all the reps at ${heavy.top} first`; }
  }
  if (item.pct) return { weight: roundTo((work * item.pct) / 100), why: `Light day, ${item.pct}% of ${work}` };
  return { weight: work, why };
}

/** A light first weight, for a lift with nothing logged. The person changes it to fit. */
export function opening(item, bar = 45) {
  const lift = LIFTS.find((l) => l.id === item.lift), ghost = GHOST[item.lift]?.[0][0];
  const work = ghost ? roundTo(ghost * 0.75) : lift?.bar ? bar : 20;
  return { weight: item.pct ? Math.max(lift?.bar ? bar : 5, roundTo((work * item.pct) / 100)) : work, why: ghost ? `A light start. You began at ${ghost} in 2020.` : 'A light start. Set what feels right.' };
}

/** A few easy sets on the way up to a working weight. */
export function warmup(weight, bar = 45) {
  if (weight < bar + 40) return [];
  const out = [{ weight: bar, reps: 5 }];
  for (const [part, reps] of [[0.5, 5], [0.7, 3], [0.85, 2]]) {
    const w = roundTo(weight * part);
    if (w >= out.at(-1).weight + 15 && w < weight) out.push({ weight: w, reps });
  }
  return out;
}

/** Plates for one side of the bar, heaviest first. `off` is what the plates can't make up. */
export function platesFor(weight, settings) {
  let side = (weight - settings.bar) / 2;
  const plates = [];
  if (side < 0) return { plates, off: weight - settings.bar };
  for (const p of [...settings.plates].sort((a, b) => b - a)) while (side >= p - 1e-9) { plates.push(p); side -= p; }
  return { plates, off: Math.round(side * 2 * 100) / 100 };
}

/* Records and stats */
export function records(state, lift) {
  const rows = {};
  for (const s of sessions(state, lift)) for (const x of s.sets) for (const r of [1, 3, 5, 8, 10]) {
    if (x.reps >= r && x.weight > (rows[r]?.weight || 0)) rows[r] = { weight: x.weight, reps: x.reps, date: s.date };
  }
  return rows;
}

/** Records set by these sets, compared with everything before them. Nothing counts on a lift's first day. */
export function newRecords(state, sets, date) {
  const out = [];
  for (const lift of new Set(sets.map((s) => s.lift))) {
    const before = sessions(state, lift).filter((s) => s.date < date);
    if (!before.length) continue;
    const mine = sets.filter((s) => s.lift === lift && s.weight);
    const oldTop = Math.max(...before.map((s) => s.top));
    const top = Math.max(0, ...mine.map((s) => s.weight));
    const oldBest = Math.max(...before.map((s) => s.best));
    const best = Math.max(0, ...mine.map((s) => oneRep(s.weight, s.reps)));
    if (top > oldTop) out.push({ lift, type: 'weight', value: top, was: oldTop });
    else if (best > oldBest + 0.5) out.push({ lift, type: 'estimate', value: Math.round(best), was: Math.round(oldBest) });
  }
  return out;
}

export function weeks(state, n = 12, today = dayKey()) {
  const first = addDays(weekStart(today), -7 * (n - 1));
  return Array.from({ length: n }, (_, i) => {
    const start = addDays(first, i * 7), end = addDays(start, 6);
    const list = state.entries.filter((e) => e.date >= start && e.date <= end);
    return {
      start, end, days: new Set(list.map((e) => e.date)).size,
      volume: list.reduce((t, e) => t + volume(e.sets), 0),
      sets: list.reduce((t, e) => t + (e.sets?.length || 0), 0),
      minutes: Math.round(list.reduce((t, e) => t + entryMinutes(e), 0)),
    };
  });
}

export function groupSets(state, days = 14, today = dayKey()) {
  const out = { Legs: 0, Push: 0, Pull: 0, Core: 0 };
  for (const e of state.entries) if (e.date <= today && daysBetween(e.date, today) < days) for (const s of e.sets || []) {
    const g = liftById(state, s.lift).group;
    out[g] = (out[g] || 0) + 1;
  }
  return out;
}

/** Top weight for each training week, counted from the first session, beside the same week in 2020. */
export function race(state, lift) {
  const list = sessions(state, lift).filter((s) => s.top);
  const ghost = (GHOST[lift] || []).map((w) => Math.max(...w.filter(Boolean)));
  const mine = [];
  if (list.length) {
    const start = weekStart(list[0].date);
    for (const s of list) { const i = Math.floor(daysBetween(start, s.date) / 7); mine[i] = Math.max(mine[i] || 0, s.top); }
  }
  return { ghost, mine: Array.from(mine, (v) => v ?? null) };
}

/** Short, checkable observations. Each needs enough data behind it to be worth saying. */
export function insights(state, today = dayKey()) {
  const out = [];
  const [last, now] = weeks(state, 2, today);
  for (const lift of new Set(Object.values(state.plan).flat().map((i) => i.lift))) {
    const ghost = ghostBest(lift), list = sessions(state, lift), name = liftById(state, lift).name;
    const top = Math.max(0, ...list.map((s) => s.top));
    if (ghost && top) out.push(top > ghost ? `${name}: you are ${top - ghost} lb past your 2020 best of ${ghost}.` : top === ghost ? `${name}: you have matched your 2020 best of ${ghost}.` : `${name}: ${ghost - top} lb to go to match your 2020 best of ${ghost}.`);
    const month = list.filter((s) => daysBetween(s.date, today) <= 35 && s.best);
    if (month.length >= 4) {
      const gain = Math.round(Math.max(...month.slice(-2).map((s) => s.best)) - Math.max(...month.slice(0, 2).map((s) => s.best)));
      if (Math.abs(gain) >= 3) out.push(`${name}: your estimated one-rep max is ${gain > 0 ? 'up' : 'down'} ${Math.abs(gain)} lb over the last five weeks.`);
    }
  }
  const g = groupSets(state, 14, today);
  if (g.Push + g.Legs >= 10 && g.Pull * 2 < g.Push) out.push(`${g.Pull} pulling sets against ${g.Push} pushing sets in two weeks. Rows or pull-ups would even that out.`);
  const timed = state.entries.filter((e) => e.sets?.length && entryMinutes(e) && daysBetween(e.date, today) <= 60).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (timed.length >= 2) {
    const rate = (e) => volume(e.sets) / entryMinutes(e);
    const cur = timed.at(-1), avg = timed.slice(0, -1).reduce((t, e) => t + rate(e), 0) / (timed.length - 1);
    if (avg) out.push(`Last session moved ${Math.round(rate(cur))} lb a minute. Your average is ${Math.round(avg)}.`);
  }
  if (now.days > last.days && last.days) out.push(`${now.days} days moved this week, already more than last week's ${last.days}.`);
  return out;
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const shortDay = (key) => toDate(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Accept a backup or stored state only if its shape is right; fill in anything a newer version added. */
export function readState(raw) {
  const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!s || s.v !== 1 || !Array.isArray(s.entries)) throw new Error('That file is not a Plate a Day backup.');
  const base = emptyState();
  const num = (v, max) => (Number.isFinite(+v) && +v >= 0 && +v <= max ? +v : 0);
  const entries = s.entries.filter((e) => e && typeof e.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.date) && KINDS[e.kind]).map((e) => ({
    ...e, sets: Array.isArray(e.sets) ? e.sets.filter((x) => x && typeof x.lift === 'string' && x.reps > 0).map((x) => ({ ...x, weight: num(x.weight, 2000), reps: num(x.reps, 500) })) : undefined,
  }));
  return { ...base, ...s, entries, settings: { ...base.settings, ...s.settings } };
}
