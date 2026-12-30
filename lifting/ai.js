// Optional: Claude reads the notes the built-in parser can't. Uses your own API key, straight from the phone.
// Plain fetch on purpose: this site has no build step, and the key should not pass through a CDN's script.
import { KINDS, allLifts, liftById, sessions, target, weekday, addDays, DAY_NAMES } from './core.js';

const MODEL = 'claude-opus-5-6';
const maybe = (type) => ({ anyOf: [{ type }, { type: 'null' }] });
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const SCHEMA = obj({
  date: { type: 'string', description: 'YYYY-MM-DD the activity happened' },
  sets: { type: 'array', items: obj({ lift: { type: 'string', description: 'A lift id from the list, or a short name for a lift that is not listed' }, weight: { ...maybe('number'), description: 'Pounds on the bar, 0 for bodyweight, null if not said and not inferable' }, reps: { type: 'integer' }, rpe: maybe('number') }) },
  moves: { type: 'array', items: obj({ kind: { type: 'string', enum: ['walk', 'hoops', 'bike', 'run', 'other'] }, label: maybe('string'), minutes: maybe('number'), miles: maybe('number') }) },
  question: { ...maybe('string'), description: 'One short question, only if something that matters is unclear' },
});

export function prompt(state, today) {
  const lifts = allLifts(state).map((l) => `${l.id} (${l.name})`).join(', ');
  const plan = (state.plan[weekday(today)] || []).map((i) => `${i.lift} ${i.sets}x${i.reps} at ${target(state, i, today).weight ?? 'unknown'}`).join('; ') || 'nothing planned';
  const last = [...new Set(state.entries.flatMap((e) => (e.sets || []).map((s) => s.lift)))].map((id) => {
    const s = sessions(state, id).at(-1);
    return `${id} on ${s.date}: ${s.sets.map((x) => `${x.weight}x${x.reps}`).join(', ')}`;
  }).join('\n') || 'none yet';
  return `You turn a lifter's spoken gym note into a log. The note is dictated, so expect misheard words and run-together numbers.

Today is ${DAY_NAMES[weekday(today)]} ${today}.
Known lifts: ${lifts}
Planned today: ${plan}
Last session of each lift:
${last}

Write one item in sets for every set performed, in order. Log the reps completed: "missed the last one" on a set of 5 means 4. A plate a side is 135 in total, two plates 225. Convert kilograms to pounds. Use the plan or the last session when the note refers to them ("same as last time", "all my sets"). If a weight was not said and cannot be inferred, use null. Log only what the note says happened.`;
}

/** Check what came back before it goes near the log. */
export function clean(raw, state, today) {
  const lifts = allLifts(state);
  const inRange = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
  const okDate = /^\d{4}-\d\d-\d\d$/.test(raw.date) && raw.date <= today && raw.date >= addDays(today, -60);
  return {
    date: okDate ? raw.date : today,
    sets: (raw.sets || []).slice(0, 100).filter((s) => s.reps > 0 && s.reps <= 200 && typeof s.lift === 'string').map((s) => {
      const name = s.lift.trim().slice(0, 40);
      const known = lifts.find((l) => l.id === name.toLowerCase() || l.name.toLowerCase() === name.toLowerCase());
      return { lift: known?.id || name, weight: s.weight !== null && inRange(s.weight, 1500) ? s.weight : liftById(state, known?.id).body ? 0 : null, reps: Math.round(s.reps), ...(inRange(s.rpe, 10) && s.rpe ? { rpe: s.rpe } : {}) };
    }),
    moves: (raw.moves || []).slice(0, 10).filter((m) => KINDS[m.kind] && m.kind !== 'lift').map((m) => ({
      kind: m.kind, ...(m.kind === 'other' && m.label ? { label: String(m.label).slice(0, 30) } : {}),
      ...(m.minutes && inRange(m.minutes, 1440) ? { minutes: Math.round(m.minutes) } : {}), ...(m.miles && inRange(m.miles, 300) ? { miles: m.miles } : {}),
    })),
    question: raw.question ? String(raw.question).slice(0, 200) : '',
    unread: false,
  };
}

export async function askClaude(note, state, today) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: { 'content-type': 'application/json', 'x-api-key': state.settings.claudeKey, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: MODEL, max_tokens: 8000, system: prompt(state, today), messages: [{ role: 'user', content: note }], output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } } }),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'Claude did not accept that API key.' : res.status === 429 ? 'Claude is rate limited right now.' : `Claude returned an error (${res.status}).`);
  const body = await res.json();
  if (body.stop_reason !== 'end_turn') throw new Error('Claude could not finish reading that note.');
  return clean(JSON.parse(body.content.filter((b) => b.type === 'text').at(-1).text), state, today);
}
