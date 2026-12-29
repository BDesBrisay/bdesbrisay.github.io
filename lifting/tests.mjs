// node --test lifting/tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, wordsToNumbers } from './parse.js';
import * as c from './core.js';

const TODAY = '2026-12-28'; // a Monday
const say = (t) => parse(t, c.LIFTS, TODAY);
const brief = (t) => say(t).sets.map((s) => `${s.lift} ${s.weight}x${s.reps}`).join(' ');
const five = (l, w, n = 3) => Array(n).fill(`${l} ${w}x5`).join(' ');

test('spoken numbers', () => {
  for (const [a, b] of [['two twenty five', '225'], ['one eighty five', '185'], ['two hundred and five', '205'], ['one thirty five for five five five', '135 for 5 5 5'], ['forty five', '45'], ['three fifteen', '315'], ['one ten', '110'], ['five', '5']]) assert.equal(wordsToNumbers(a), b, a);
});

test('the ways a person says a set', () => {
  const cases = {
    'squat 225 for 5, 5, 5': five('squat', 225),
    'squat 225 5 5 5': five('squat', 225),
    'squatted 3 sets of 5 at 225': five('squat', 225),
    '3 sets of 5 at 185 on bench': five('bench', 185),
    'bench 185 3x5': five('bench', 185),
    'bench 3x5 185': five('bench', 185),
    'bench 3x5 @ 185 lbs': five('bench', 185),
    'bench 185x5x3': five('bench', 185),
    'bench 185 for 3 sets of 5': five('bench', 185),
    'bench 185 for 5 for 3 sets': five('bench', 185),
    'bench three sets at one eighty five for five': five('bench', 185),
    'bench three sets of five at one eighty five': five('bench', 185),
    'bench 5 by 5 at 155': five('bench', 155, 5),
    'bench 5 reps at 185': 'bench 185x5',
    'deadlift two plates for a triple': 'deadlift 225x3',
    'deadlift 100 kg for 5': 'deadlift 220x5',
    'bench 185 for 5, 5, 4 then 195 for 3': 'bench 185x5 bench 185x5 bench 185x4 bench 195x3',
    'bench 135x5 155x5 175x3': 'bench 135x5 bench 155x5 bench 175x3',
    'bench 135 for 10, 155 for 8, 175 for 5': 'bench 135x10 bench 155x8 bench 175x5',
    'squat 225 3x5 and bench 155 3x5': `${five('squat', 225)} ${five('bench', 155)}`,
    'squat 225 for 5. Then 245 for 3': 'squat 225x5 squat 245x3',
    'front squat 135 for 5': 'front-squat 135x5',
    'incline bench 115 for 8': 'incline 115x8',
    'pull ups 10, 8, 6': 'pullup 0x10 pullup 0x8 pullup 0x6',
    '3 sets of 10 pushups': 'pushup 0x10 pushup 0x10 pushup 0x10',
    'squat 3x5': 'squat nullx5 squat nullx5 squat nullx5',
    'squat 187.5 for 5': 'squat 187.5x5',
    'curls 25 for 12': 'curl 25x12',
  };
  for (const [text, want] of Object.entries(cases)) assert.equal(brief(text), want, text);
});

test('activities, days and doubt', () => {
  assert.deepEqual(say('45 minute walk').moves, [{ kind: 'walk', minutes: 45 }]);
  assert.deepEqual(say('played basketball for an hour and a half').moves, [{ kind: 'hoops', minutes: 90 }]);
  assert.deepEqual(say('biked 12.5 miles').moves, [{ kind: 'bike', miles: 12.5 }]);
  const both = say('squat 225 3x5 then a 20 minute walk');
  assert.equal(both.sets.length, 3); assert.deepEqual(both.moves, [{ kind: 'walk', minutes: 20 }]);
  assert.equal(say('yesterday bench 185 for 5').date, '2026-12-27');
  assert.equal(say('on friday bench 185 for 5').date, '2026-12-25');
  assert.equal(say('bench felt heavy').unread, true);
  assert.equal(say('bench 185 for 5 but missed the last one').unread, true);
  assert.equal(say('bench 185 for 5').unread, false);
});

const lift = (date, name, w, reps = [5, 5, 5]) => ({ id: date + name, date, kind: 'lift', sets: reps.map((r) => ({ lift: name, weight: w, reps: r })) });
const move = (date, kind = 'walk') => ({ id: date + kind, date, kind });

test('streak: any activity counts, today is pending, a spotter covers one miss', () => {
  const s = c.emptyState();
  for (let i = 1; i <= 7; i += 1) s.entries.push(move(c.addDays(TODAY, -i)));
  let r = c.streak(s, TODAY);
  assert.deepEqual([r.count, r.spotters, r.doneToday], [7, 1, false]);
  r = c.streak(s, c.addDays(TODAY, 1)); // missed one day, covered
  assert.deepEqual([r.count, r.spotters, r.days[TODAY]], [7, 0, 'spotted']);
  r = c.streak(s, c.addDays(TODAY, 2)); // missed two
  assert.deepEqual([r.count, r.best], [0, 7]);
  assert.equal(c.streak(c.emptyState(), TODAY).count, 0);
});

test('streak and weeks survive daylight saving', () => {
  const s = c.emptyState();
  for (let d = '2026-03-01'; d <= '2026-03-20'; d = c.addDays(d, 1)) s.entries.push(move(d));
  assert.equal(c.streak(s, '2026-03-20').count, 20);
  assert.equal(c.daysBetween('2026-03-01', '2026-03-20'), 19);
  assert.equal(c.weekStart('2026-03-15'), '2026-03-09');
});

test('the plan climbs the way the 2020 chart did', () => {
  const s = c.emptyState(); s.start.squat = 220;
  const [mon, wed, fri] = [s.plan[1][0], s.plan[3][0], s.plan[5][0]];
  assert.equal(c.target(s, mon, '2026-12-28').weight, 220);
  s.entries.push(lift('2026-12-28', 'squat', 220));
  assert.equal(c.target(s, wed, '2026-12-30').weight, 165);
  s.entries.push(lift('2026-12-30', 'squat', 165));
  assert.equal(c.target(s, fri, '2027-01-01').weight, 225);
  s.entries.push(lift('2027-01-01', 'squat', 225, [5, 5, 4]));
  assert.equal(c.target(s, mon, '2027-01-04').weight, 225);
  assert.equal(c.target(s, fri, '2027-01-08').weight, 225, 'missed reps hold the weight');
  assert.equal(c.target(s, mon, '2027-02-20').weight, 205, 'a long break comes back lighter');
});

test('plates', () => {
  const st = c.emptyState().settings;
  assert.deepEqual(c.platesFor(225, st).plates, [45, 45]);
  assert.deepEqual(c.platesFor(190, st), { plates: [45, 25, 2.5], off: 0 });
  assert.equal(c.platesFor(187, st).off, 2);
});

test('Watch workouts join the day they belong to, once', () => {
  const s = c.emptyState();
  const w = { id: 'a', kind: 'lift', date: TODAY, start: `${TODAY}T18:00:00Z`, minutes: 50, hrAvg: 121, hrMax: 160, kcal: 300 };
  assert.equal(c.importHealth(s, [w]), 1);
  c.addEntry(s, { date: TODAY, kind: 'lift', sets: [{ lift: 'bench', weight: 155, reps: 5 }] });
  assert.equal(s.entries.length, 1);
  assert.equal(c.importHealth(s, [w]), 0);
  assert.deepEqual([c.entryMinutes(s.entries[0]), c.entryHeart(s.entries[0]).avg], [50, 121]);
  const walks = [1, 2].map((i) => ({ id: `w${i}`, kind: 'walk', date: TODAY, minutes: 20 }));
  c.addEntry(s, { date: TODAY, kind: 'walk', minutes: 25 });
  c.importHealth(s, walks);
  assert.equal(s.entries.filter((e) => e.kind === 'walk').length, 2, 'the first walk matches the one logged by hand');
  c.removeEntry(s, s.entries[0].id);
  assert.equal(c.importHealth(s, [w]), 0, 'a deleted workout stays deleted');
});

test('records need something to beat', () => {
  const s = c.emptyState();
  const sets = [{ lift: 'bench', weight: 160, reps: 5 }];
  assert.equal(c.newRecords(s, sets, TODAY).length, 0);
  s.entries.push(lift('2026-12-21', 'bench', 155));
  assert.deepEqual(c.newRecords(s, sets, TODAY), [{ lift: 'bench', type: 'weight', value: 160, was: 155 }]);
});

test('backups', () => {
  const s = c.emptyState(); s.entries.push(lift(TODAY, 'squat', 225));
  assert.deepEqual(c.readState(JSON.stringify(s)), JSON.parse(JSON.stringify(s)));
  assert.throws(() => c.readState('{"hello":1}'));
});
