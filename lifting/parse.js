// Turns "squat 225 for 5, 5, 5 then bench one eighty five 3 by 5" into sets, on the phone, with no connection.
import { addDays, weekday } from './core.js';

const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** "two twenty five" and "two hundred and twenty five" are both 225; "five five five" stays three fives. */
export function wordsToNumbers(text) {
  const words = text.split(/(\s+|[,.;:\n]+|-(?=[a-z]))/);
  const out = [];
  const next = (i) => { let j = i + 1; while (j < words.length && /^(\s+|-)$/.test(words[j] || ' ')) j += 1; return j; };
  const tens = (i) => { // value and last index of a 10-99 phrase starting at i
    if (TENS[words[i]]) { const j = next(i); return ONES[words[j]] < 10 ? [TENS[words[i]] + ONES[words[j]], j] : [TENS[words[i]], i]; }
    return ONES[words[i]] >= 10 ? [ONES[words[i]], i] : null;
  };
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    const small = ONES[w] < 10 ? ONES[w] : /^[1-9]$/.test(w) ? +w : null;
    if (small) {
      let j = next(i);
      if (words[j] === 'hundred') {
        let total = small * 100, end = j, k = next(j);
        if (words[k] === 'and') k = next(k);
        const t = tens(k) || (ONES[words[k]] ? [ONES[words[k]], k] : null);
        if (t) { total += t[0]; end = t[1]; }
        out.push(String(total)); i = end; continue;
      }
      if (ONES[w]) {
        const t = tens(j);
        // "two twenty five" is a weight. "three ten" is too odd to guess, except the common 110s.
        if (t && (t[0] >= 20 || small === 1 || small === 3)) { out.push(String(small * 100 + t[0])); i = t[1]; continue; }
        out.push(String(ONES[w])); continue;
      }
    }
    const t = tens(i);
    if (t) { out.push(String(t[0])); i = t[1]; } else out.push(w);
  }
  return out.join('');
}

export function normalize(text) {
  let t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/[×✕*]/g, 'x').replace(/[–—]/g, '-');
  t = t.replace(/\b(an? )?hour and a half\b/g, '90 minutes').replace(/\bhalf an hour\b|\ba half hour\b|\bhalf hour\b/g, '30 minutes').replace(/\ban hour\b/g, '60 minutes');
  t = t.replace(/\b(?:a|one) plate and a quarter\b/g, '185').replace(/\b(?:two|2) plates and a quarter\b/g, '275').replace(/\bfour plates\b|\b4 plates\b/g, '405').replace(/\bthree plates\b|\b3 plates\b/g, '315').replace(/\btwo plates\b|\b2 plates\b/g, '225').replace(/\b(?:a|one|1) plate\b/g, '135');
  t = t.replace(/\b(?:just |only )?the (?:empty )?bar\b/g, '45');
  t = t.replace(/\bsingles?\b/g, '1').replace(/\bdoubles?\b/g, '2').replace(/\btriples?\b/g, '3').replace(/\bfor a (?=\d)/g, 'for ');
  t = wordsToNumbers(t);
  t = t.replace(/(\d)\s*(?:pounds?|lbs?)\b\.?/g, '$1').replace(/(\d+(?:\.\d+)?)\s*(?:kilos?|kgs?|kilograms?)\b/g, (_, n) => String(Math.round(n * 2.20462)));
  t = t.replace(/(\d)\s*by\s*(?=\d)/g, '$1x').replace(/(\d)\s*x\s*(?=\d)/g, '$1x');
  return t;
}

const N = '(\\d+(?:\\.\\d+)?)';
const AT = '(?:\\s*(?:reps?|times?)?\\s*(?:at|@|with|of|x|,)?\\s*)';
const REPS = '(?:\\s*reps?)?';
const near = (w, r) => w >= 15 && w > r && r >= 1 && r <= 50 && w <= 1500;
const many = (n, weight, reps) => (n >= 1 && n <= 15 ? Array.from({ length: n }, () => ({ weight, reps })) : null);

// Tried in order at each position. A handler returns sets, or null to let the next one try.
const RULES = [
  [`${N}x${N}x${N}`, (a, b, c) => (near(a, b) && c <= 10 ? many(c, a, b) : near(c, b) && a <= 15 ? many(a, c, b) : null)],
  [`${N}\\s*sets?\\s*(?:of|x)?\\s*${N}${AT}${N}(?!\\s*(?:sets?|x|reps?))`, (s, r, w) => (near(w, r) ? many(s, w, r) : null)],
  [`${N}x${N}${AT}${N}(?!\\s*(?:sets?|x|reps?))`, (s, r, w) => (s <= 12 && near(w, r) ? many(s, w, r) : null)],
  [`${N}\\s*sets?\\s*(?:at|@|with|of)\\s*${N}\\s*(?:for|x|of)\\s*${N}${REPS}`, (s, w, r) => (near(w, r) ? many(s, w, r) : null)],
  [`${N}\\s*(?:for|x|at|,)?\\s*${N}\\s*sets?\\s*(?:of|x)\\s*${N}${REPS}`, (w, s, r) => (near(w, r) ? many(s, w, r) : null)],
  [`${N}\\s*(?:for|,)?\\s+${N}x${N}${REPS}`, (w, s, r) => (near(w, r) && s <= 12 ? many(s, w, r) : null)],
  [`${N}\\s*(?:for|x|,)?\\s*${N}${REPS}\\s*(?:for|x|,)?\\s*${N}\\s*sets?`, (w, r, s) => (near(w, r) ? many(s, w, r) : null)],
];
const LIST = new RegExp(`${N}\\s*(?:for|x|:|,|\\s)\\s*((?:\\d+)(?:(?:\\s*(?:reps?)?\\s*(?:,|and|then|/|&|-)+\\s*(?:for\\s*)?|\\s+)\\d+(?![\\dx.]|\\s*(?:sets?|x|for|at|@)))*)${REPS}`, 'y');
const REPS_AT = new RegExp(`${N}\\s*(?:reps?)?\\s*(?:at|@|with)\\s*${N}`, 'y');
const NO_WEIGHT = [new RegExp(`${N}\\s*sets?\\s*(?:of|x)?\\s*${N}`, 'y'), new RegExp(`${N}x${N}`, 'y')];
const compiled = RULES.map(([src, fn]) => [new RegExp(src, 'y'), fn]);

/** Read the sets in one stretch of text. Weight is null when none was said. */
export function readSets(text, body = false) {
  const sets = [];
  let i = 0;
  const at = (re) => { re.lastIndex = i; return re.exec(text); };
  while (i < text.length) {
    const rpe = at(/(?:rpe|@)\s*(\d+(?:\.\d+)?)/y);
    if (rpe && +rpe[1] <= 10 && sets.length) { sets.at(-1).rpe = +rpe[1]; i += rpe[0].length; continue; }
    if (!/\d/.test(text[i]) || /[\d.]/.test(text[i - 1] || '')) { i += 1; continue; }
    let hit = null, m;
    for (const [re, fn] of compiled) { m = at(re); if (m && (hit = fn(...m.slice(1).map(Number)))) break; }
    if (!hit && !body && (m = at(LIST))) {
      const w = +m[1], reps = m[2].match(/\d+/g).map(Number);
      // A list stops where a number is too big to be reps: that is the next weight.
      const cut = reps.findIndex((r) => !near(w, r) || r > 30);
      const keep = cut < 0 ? reps : reps.slice(0, cut);
      if (w >= 15 && keep.length) {
        hit = keep.map((r) => ({ weight: w, reps: r }));
        if (cut >= 0) { let end = m[1].length, seen = 0; const re = /\d+/g; re.lastIndex = end; for (let x; seen <= cut && (x = re.exec(m[0])); seen += 1) end = x.index; m = [m[0].slice(0, end)]; }
      }
    }
    if (!hit && (m = at(REPS_AT)) && near(+m[2], +m[1])) hit = [{ weight: +m[2], reps: +m[1] }];
    if (!hit) for (const re of NO_WEIGHT) if ((m = at(re)) && +m[1] <= 15 && +m[2] <= 100 && (hit = many(+m[1], body ? 0 : null, +m[2]))) break;
    if (!hit && body && (m = at(/(\d+)(?!\s*(?:sets?|min|mile|hour))/y)) && +m[1] <= 200) hit = [{ weight: 0, reps: +m[1] }];
    if (hit) { sets.push(...hit); i += m[0].length; } else { while (/[\d.]/.test(text[i] || '')) i += 1; }
  }
  return sets.filter((s) => Number.isInteger(s.reps) && s.reps > 0);
}

const MOVES = [
  ['hoops', /\b(basketball|hoops?|pick-?up game|shot around|shootaround)\b/],
  ['walk', /\b(walk(?:ed|ing|s)?|hik(?:e|ed|ing)|stroll(?:ed)?)\b/],
  ['bike', /\b(bik(?:e|ed|ing)|cycl(?:e|ed|ing)|peloton|bicycle)\b/],
  ['run', /\b(ran|run|running|jog(?:ged|ging)?)\b/],
  ['other', /\b(swim|swam|swimming|yoga|stretch(?:ed|ing)?|soccer|tennis|climb(?:ed|ing)?|onewheel(?:ed|ing)?|surf(?:ed|ing)?|ski(?:ed|ing)?|golf(?:ed|ing)?|pickleball|elliptical|stairs|mobility|pilates|dance|danced|dancing|rowing machine|erg)\b/],
];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function readDate(t, today) {
  if (/\b(day before yesterday|2 days ago)\b/.test(t)) return addDays(today, -2);
  if (/\b(yesterday|last night)\b/.test(t)) return addDays(today, -1);
  const ago = t.match(/\b(\d+) days ago\b/);
  if (ago && +ago[1] <= 60) return addDays(today, -ago[1]);
  const day = DAYS.findIndex((d) => new RegExp(`\\b(?:on|last|this|from) ${d}\\b|^\\s*${d}\\b`).test(t));
  return day < 0 ? today : addDays(today, -(((weekday(today) - day + 7) % 7) || (/\blast /.test(t) ? 7 : 0)));
}

// "same as last time", "same as Friday"
const SAME = /\bsame (?:\w+ )?as (?:on )?(?:(?:last )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)|last (?:time|week|session|workout)|before)\b/;
// "missed the last rep", "missed the last two", "failed 2 reps on the last set". Missing whole sets is left to the person.
const MISSED = /[,\s]*\b(?:but |and |then )*(?:i )?(?:just )?(?:miss(?:ed)?|fail(?:ed)?)(?: on)?(?: the| my)?(?: very)?(?: (?:last|final)(?: (\d+))?| (\d+))(?: reps?)?(?! *(?:sets?|\d))(?: (?:on|of|in) (?:the |my )?(?:last|final) (?:set|1))?/;
const ALL = /\b(?:everything|as planned|the plan|(?:the|my|today's|whole|full) workout|all (?:of )?(?:it|(?:my |the )?(?:[a-z]+ )?(?:sets|reps|lifts)))\b/;

/**
 * `last(lift, weekday?)` gives an earlier session's sets and `planned(date)` the sets in the plan, so
 * "same as Friday" and "did everything" can be read here too.
 * Returns {date, sets: [{lift, weight, reps, rpe?}], moves: [{kind, label?, minutes?, miles?}], unread}.
 * `unread` is true when the note mentions something this could not turn into a set or an activity.
 */
export function parse(input, lifts, today, { last, planned } = {}) {
  let t = normalize(input);
  const date = readDate(t.replace(SAME, 'same '), today);
  t = t.replace(/\b(\d+) days ago\b|\b(day before )?yesterday\b|\blast night\b/g, ' ');
  const moves = [];
  let unread = false;

  // Find every lift by name. Longer names win, so "front squat" is not also "squat".
  const names = lifts.flatMap((l) => l.aliases.map((a) => [a, l])).sort((a, b) => b[0].length - a[0].length);
  const marks = [];
  for (const [alias, lift] of names) for (const m of t.matchAll(new RegExp(`\\b(?:${alias})\\b`, 'g'))) {
    const end = m.index + m[0].length;
    if (!marks.some((k) => m.index < k.end && end > k.start)) marks.push({ start: m.index, end, lift });
  }

  const sets = [];
  let handled = t;
  // Pull "missed the last rep" out of the text, and take the reps off the last set once it is read.
  const lessMissed = (text) => {
    const m = text.match(MISSED);
    if (!m) return [text, 0];
    handled = handled.replace(m[0], ' ');
    return [text.replace(m[0], ' '), +(m[1] || m[2] || 1)];
  };
  const drop = (list, n) => { const s = list.at(-1); if (!n) return; if (s && s.reps > n) s.reps -= n; else unread = true; };
  let current = null;
  let pos = 0;
  for (const clause of t.split(/(?<!\d)\.(?!\d)|(?<=\d)\.(?!\d)|[;\n]|(?<!\d)\.(?=\d)/)) {
    const from = t.indexOf(clause, pos), to = from + clause.length;
    pos = to;
    const here = marks.filter((k) => k.start >= from && k.start < to).sort((a, b) => a.start - b.start);
    const move = here.length ? null : MOVES.find(([, re]) => re.test(clause));
    if (move) { moves.push(readMove(clause, move)); continue; }
    if (!here.length) {
      const [, short] = current && sets.length ? lessMissed(clause) : [clause, 0];
      if (short) drop(sets, short);
      else if (current && /\d/.test(clause)) sets.push(...readSets(clause, current.body).map((s) => ({ lift: current.id, ...s })));
      else if (/\d/.test(clause)) unread = true;
      continue;
    }
    // Numbers may come before the lift ("3x5 at 185 on bench") or after it ("bench 185 3x5").
    const lead = /\d/.test(t.slice(from, here[0].start));
    const tail = /\d/.test(t.slice(here.at(-1).end, to));
    const before = lead && !tail;
    here.forEach((k, n) => {
      const a = before ? (n ? here[n - 1].end : from) : n || !lead ? k.end : from;
      const b = before ? k.start : here[n + 1]?.start ?? to;
      let piece = t.slice(a, b).replace(k.lift.name.toLowerCase(), ' ');
      if (!before && n === 0 && lead) piece = `${t.slice(from, k.start)} ${t.slice(k.end, b)}`;
      const tailMove = MOVES.find(([, re]) => re.test(piece));
      if (tailMove) {
        const cut = piece.search(tailMove[1]);
        // "...then a 30 minute walk": the activity's numbers may sit just before its name.
        const back = piece.slice(0, cut).search(/(?:\d+(?:\.\d+)?)\s*(?:-\s*)?(?:min|hour|mile|mi\b)\S*\s*(?:\w+\s*)?$/);
        const split = back >= 0 ? back : cut;
        moves.push(readMove(piece.slice(split), tailMove));
        piece = piece.slice(0, split);
      }
      const [rest, short] = lessMissed(piece), same = rest.match(SAME);
      let got = readSets(same ? rest.replace(same[0], ' ') : rest, k.lift.body);
      if (!got.length && same) got = (last?.(k.lift.id, same[1] ? DAYS.indexOf(same[1]) : null) || []).map(({ weight, reps }) => ({ weight, reps }));
      if (got.length && same) handled = handled.replace(same[0], ' ');
      if (!got.length && ALL.test(clause)) got = (planned?.(date) || []).filter((s) => s.lift === k.lift.id).map(({ weight, reps }) => ({ weight, reps }));
      drop(got, short);
      if (!got.length) unread = true;
      sets.push(...got.map((s) => ({ lift: k.lift.id, ...s })));
      current = k.lift;
    });
  }
  if (!sets.length && !marks.length && ALL.test(t)) {
    const [, short] = lessMissed(t);
    sets.push(...(planned?.(date) || []).map(({ lift, weight, reps }) => ({ lift, weight, reps })));
    if (sets.length) { drop(sets, short); unread = false; }
  }
  // Words that change what the numbers mean are past this parser.
  if (/\b(miss(?:ed)?|fail(?:ed)?|except|instead|same|each arm|per side|drop sets?|warm)/.test(handled)) unread = true;
  return { date, sets, moves, unread };
}

function readMove(text, [kind, re]) {
  const min = text.match(/(\d+(?:\.\d+)?)\s*-?\s*(?:minutes?|mins?|m)\b/), hour = text.match(/(\d+(?:\.\d+)?)\s*-?\s*(?:hours?|hrs?)\b/), mile = text.match(/(\d+(?:\.\d+)?)\s*-?\s*(?:miles?|mi)\b/);
  const out = { kind };
  const minutes = (hour ? hour[1] * 60 : 0) + (min ? +min[1] : 0);
  if (minutes > 0 && minutes <= 1440) out.minutes = Math.round(minutes);
  if (mile && +mile[1] <= 300) out.miles = +mile[1];
  if (kind === 'other') { const w = text.match(re)[0]; out.label = w[0].toUpperCase() + w.slice(1); }
  return out;
}
