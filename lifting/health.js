// Free ways to bring in Watch workouts without the iPhone app: text from a shortcut, or Apple Health's own export file.
import { dayKey } from './core.js';

export function kindOf(type) {
  const t = type.replace(/^HKWorkoutActivityType/, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  const k = /strength|weight/i.test(t) ? 'lift' : /walk|hik/i.test(t) ? 'walk' : /basketball/i.test(t) ? 'hoops' : /cycl|bik/i.test(t) ? 'bike' : /\brun/i.test(t) ? 'run' : 'other';
  return { kind: k, label: k === 'other' ? (t || 'Workout').slice(0, 30) : undefined };
}

// Shortcuts writes "Dec 29, 2026 at 5:30 PM", with a narrow space before PM, unless told to use another format.
const readTime = (text) => {
  const t = text.replace(/[\u202f\u00a0]/g, ' ').replace(/\s+at\s+/i, ' ').trim();
  return /\d{1,2}:\d\d/.test(t) && /\d{4}|\/\d\d\b/.test(t) ? Date.parse(t) : NaN;
};

/** Lines of "start | end | type | calories". Order does not matter past the two times. */
export function readShortcut(text) {
  const out = [];
  for (const line of text.split(/\n/)) {
    const cells = line.split(/\s*[|\t]\s*/).map((x) => x.trim()).filter(Boolean);
    const times = cells.map(readTime).filter(Number.isFinite), words = cells.filter((x) => !Number.isFinite(readTime(x)));
    const type = words.find((x) => /^[a-z]/i.test(x));
    if (times.length < 2 || !type) continue;
    const start = Math.min(...times), minutes = (Math.max(...times) - start) / 60000;
    if (minutes < 1 || minutes > 1440) continue;
    const kcal = parseFloat((words.find((x) => /^\d/.test(x)) || '').replace(/,(?=\d{3}\b)/g, ''));
    out.push({ id: `s${start}`, start: new Date(start).toISOString(), date: dayKey(new Date(start)), minutes, kcal, ...kindOf(type) });
  }
  return out;
}

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
function readWorkout(xml) {
  const w = attrs(xml.slice(0, xml.indexOf('>') + 1));
  const m = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-]\d\d):?(\d\d)$/.exec(w.startDate || '');
  if (!m || !w.workoutActivityType) return null;
  const out = { id: `x${w.startDate}`, date: m[1], start: `${m[1]}T${m[2]}${m[3]}:${m[4]}`, minutes: +w.duration * ({ s: 1 / 60, hr: 60 }[w.durationUnit] || 1), ...kindOf(w.workoutActivityType) };
  const energy = (v, unit) => +v / (unit === 'kJ' ? 4.184 : 1), miles = (v, unit) => +v * ({ km: 0.621371, m: 0.000621371 }[unit] || 1);
  if (w.totalEnergyBurned) out.kcal = energy(w.totalEnergyBurned, w.totalEnergyBurnedUnit);
  if (w.totalDistance) out.miles = miles(w.totalDistance, w.totalDistanceUnit);
  for (const [tag] of xml.matchAll(/<WorkoutStatistics\b[^>]*>/g)) {
    const s = attrs(tag), type = s.type || '';
    if (/HeartRate$/.test(type)) { out.hrAvg = +s.average; out.hrMax = +s.maximum; }
    if (/ActiveEnergyBurned$/.test(type)) out.kcal = energy(s.sum, s.unit);
    if (/Distance/.test(type)) out.miles = miles(s.sum, s.unit);
  }
  return out;
}

/** Find export.xml inside the zip and return it as a stream. Exports can be gigabytes, so nothing is read whole. */
async function openZip(file) {
  const view = async (from, to) => new DataView(await file.slice(from, to).arrayBuffer());
  const bad = () => new Error('That is not an Apple Health export. Choose the export.zip file.');
  const tailAt = Math.max(0, file.size - 66000), tail = await view(tailAt, file.size);
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw bad();
  let size = tail.getUint32(end + 12, true), at = tail.getUint32(end + 16, true);
  if (at === 0xffffffff || size === 0xffffffff) { // zip64
    const loc = await view(tailAt + end - 20, tailAt + end), rec = Number(loc.getBigUint64(8, true)), z = await view(rec, rec + 56);
    size = Number(z.getBigUint64(40, true)); at = Number(z.getBigUint64(48, true));
  }
  const dir = await view(at, at + size), text = new TextDecoder();
  for (let i = 0; i + 46 <= dir.byteLength && dir.getUint32(i, true) === 0x02014b50;) {
    const n = dir.getUint16(i + 28, true), extra = dir.getUint16(i + 30, true), note = dir.getUint16(i + 32, true);
    const name = text.decode(new Uint8Array(dir.buffer, i + 46, n));
    if (/(^|\/)export\.xml$/.test(name)) {
      let packed = dir.getUint32(i + 20, true), offset = dir.getUint32(i + 42, true);
      const full = dir.getUint32(i + 24, true) === 0xffffffff;
      for (let x = i + 46 + n; x < i + 46 + n + extra; x += 4 + dir.getUint16(x + 2, true)) if (dir.getUint16(x, true) === 1) {
        let p = x + 4 + (full ? 8 : 0);
        if (packed === 0xffffffff) { packed = Number(dir.getBigUint64(p, true)); p += 8; }
        if (offset === 0xffffffff) offset = Number(dir.getBigUint64(p, true));
      }
      const head = await view(offset, offset + 30), from = offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
      const body = file.slice(from, from + packed).stream();
      return dir.getUint16(i + 10, true) === 0 ? body : body.pipeThrough(new DecompressionStream('deflate-raw'));
    }
    i += 46 + n + extra + note;
  }
  throw bad();
}

/** Every workout in a Health export: the zip as Apple makes it, or the export.xml from inside. */
export async function readExport(file, progress = () => {}) {
  const stream = /\.xml$/i.test(file.name) ? file.stream() : await openZip(file);
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader(), out = [];
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += value;
    for (;;) {
      const a = text.indexOf('<Workout ');
      if (a < 0) { text = text.slice(-9); break; }
      const open = text.indexOf('>', a), alone = open > 0 && text[open - 1] === '/', b = alone ? open + 1 : text.indexOf('</Workout>', a);
      if (open < 0 || b < 0) { text = text.slice(a); break; }
      const w = readWorkout(text.slice(a, b));
      if (w) { out.push(w); if (out.length % 25 === 0) progress(out.length); }
      text = text.slice(b);
    }
  }
  return out;
}
