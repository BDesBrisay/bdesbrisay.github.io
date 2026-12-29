// node --test lifting/tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, wordsToNumbers } from './parse.js';
import { deflateRawSync } from 'node:zlib';
import { readShortcut, readExport } from './health.js';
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
  assert.equal(say('bench 185 for 5 but missed the last set').unread, true);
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

test('notes that lean on the plan or the last session', () => {
  const ctx = {
    last: (id, day) => (id === 'squat' ? [{ lift: id, weight: day === 5 ? 230 : 220, reps: 5 }, { lift: id, weight: day === 5 ? 230 : 220, reps: 5 }] : null),
    planned: () => [{ lift: 'squat', weight: 225, reps: 5 }, { lift: 'bench', weight: 155, reps: 5 }],
  };
  const run = (t) => { const r = parse(t, c.LIFTS, TODAY, ctx); return `${r.sets.map((s) => `${s.lift} ${s.weight}x${s.reps}`).join(' ')}${r.unread ? ' ?' : ''}${r.date === TODAY ? '' : ` ${r.date}`}`; };
  const cases = {
    'squat 225 for 5, 5, 5 but I missed the last rep': 'squat 225x5 squat 225x5 squat 225x4',
    'Squat 225 5 5 5. Missed the last two reps.': 'squat 225x5 squat 225x5 squat 225x3',
    'bench 155 three by five, missed the last one': 'bench 155x5 bench 155x5 bench 155x4',
    'squat 225 3x5 missed 2 reps on the last set, bench 155 3x5': 'squat 225x5 squat 225x5 squat 225x3 bench 155x5 bench 155x5 bench 155x5',
    'squat same as last time': 'squat 220x5 squat 220x5',
    'squat same as last Friday but missed the last rep': 'squat 230x5 squat 230x4',
    'did everything': 'squat 225x5 bench 155x5',
    'I finished the whole workout yesterday': 'squat 225x5 bench 155x5 2026-12-27',
    'got all my squat sets': 'squat 225x5',
    'squat 225 for 5, 5, 5, missed the last set': 'squat 225x5 squat 225x5 squat 225x5 ?',
    'bench same as last time': ' ?',
  };
  for (const [t, want] of Object.entries(cases)) assert.equal(run(t), want, t);
});

test('ready-made weeks', () => {
  assert.deepEqual(c.makePlan([5, 1, 3]), c.defaultPlan());
  for (const week of Object.keys(c.WEEKS)) for (const days of [[1], [2, 4], [0, 1, 3, 5, 6]]) {
    const plan = c.makePlan(days, week, [4, 8]);
    assert.deepEqual(Object.keys(plan).map(Number).sort(), [...days].sort());
    for (const i of Object.values(plan).flat()) assert.ok(c.LIFTS.some((l) => l.id === i.lift) && i.sets === 4 && i.reps === 8);
  }
  assert.deepEqual(c.warmup(225).map((s) => s.weight), [45, 115, 160, 190]);
  assert.deepEqual(c.warmup(65), []);
});

test('Watch workouts from a shortcut and from a Health export are the same workouts', async () => {
  const at = new Date(2026, 11, 28, 17, 30, 42), pad = (n) => String(n).padStart(2, '0');
  const pasted = readShortcut('Dec 28, 2026 at 5:30\u202fPM | Dec 28, 2026 at 6:20\u202fPM | Traditional Strength Training | 312.4 kcal\n2026-12-27T10:00:00-05:00\t2026-12-27T11:00:00-05:00\tBasketball\t1,502\nnot a workout');
  assert.deepEqual(pasted.map((w) => [w.kind, w.minutes, w.kcal]), [['lift', 50, 312.4], ['hoops', 60, 1502]]);
  const off = -at.getTimezoneOffset(), zone = `${off < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(off) / 60))}${pad(Math.abs(off) % 60)}`;
  const xml = `<HealthData><Record type="x"/>${'<Record value="1"/>'.repeat(5000)}<Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="49.5" durationUnit="min" startDate="2026-12-28 17:30:42 ${zone}">
    <WorkoutEvent type="HKWorkoutEventTypePause"/><WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" sum="312.4" unit="Cal"/><WorkoutStatistics type="HKQuantityTypeIdentifierHeartRate" average="118.6" minimum="80" maximum="155" unit="count/min"/></Workout>
    <Workout workoutActivityType="HKWorkoutActivityTypeWalking" duration="20" durationUnit="min" startDate="2026-12-26 08:00:00 ${zone}"><WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="2" unit="km"/></Workout></HealthData>`;
  const file = new File([zip('apple_health_export/export.xml', xml)], 'export.zip'), found = await readExport(file);
  assert.deepEqual(found.map((w) => [w.kind, w.date, w.minutes]), [['lift', '2026-12-28', 49.5], ['walk', '2026-12-26', 20]]);
  assert.equal(found[1].miles.toFixed(2), '1.24');
  const s = c.emptyState();
  assert.equal(c.importHealth(s, pasted), 2);
  assert.equal(c.importHealth(s, found), 1, 'only the walk is new');
  assert.equal(c.entryHeart(s.entries[0]).max, 155, 'the export fills in the heart rate');
  c.removeEntry(s, s.entries[0].id);
  assert.equal(c.importHealth(s, [...pasted, ...found]), 0, 'a deleted workout stays deleted, wherever it comes from');
  await assert.rejects(readExport(new File(['hello'], 'x.zip')), /not an Apple Health export/);
});

function zip(name, text) {
  const n = Buffer.from(name), raw = Buffer.from(text), body = deflateRawSync(raw), local = Buffer.alloc(30), dir = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt16LE(n.length, 26);
  dir.writeUInt32LE(0x02014b50, 0); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(body.length, 20); dir.writeUInt32LE(raw.length, 24); dir.writeUInt16LE(n.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + n.length, 12); end.writeUInt32LE(30 + n.length + body.length, 16);
  return Buffer.concat([local, n, body, dir, n, end]);
}
