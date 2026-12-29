const PREFIX: ReadonlyArray<readonly [number, string]> = [
  [1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"],
];

/** Three significant figures, no exponent. */
export function sig(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return "∞";
  if (x === 0) return "0";
  const mag = Math.floor(Math.log10(Math.abs(x)));
  return x.toLocaleString("en-US", {
    maximumFractionDigits: Math.max(0, digits - 1 - mag),
    maximumSignificantDigits: mag >= digits ? mag + 1 : digits,
  });
}

export function si(x: number, unit: string, digits = 3): string {
  const a = Math.abs(x);
  if (a === 0) return `0 ${unit}`;
  const [k, p] = PREFIX.find(([s]) => a >= s * 0.9995) ?? PREFIX[PREFIX.length - 1]!;
  return `${sig(x / k, digits)} ${p}${unit}`;
}

export const metres = (x: number): string => (Math.abs(x) >= 1000 ? `${sig(x / 1000)} km` : `${sig(x)} m`);
export const mass = (kg: number): string =>
  kg >= 1e9 ? `${sig(kg / 1e9)} million t` : kg >= 1e3 ? `${sig(kg / 1e3)} t` : kg >= 1 ? `${sig(kg)} kg` : `${sig(kg * 1000)} g`;
export const speed = (v: number): string => (v >= 1000 ? `${sig(v / 1000)} km/s` : `${sig(v)} m/s`);
export const percent = (x: number): string => `${sig(x * 100)}%`;
export function duration(s: number): string {
  if (!Number.isFinite(s)) return "hours";
  if (s < 90) return `${sig(s, 2)} s`;
  if (s < 5400) return `${sig(s / 60, 2)} min`;
  if (s < 172_800) return `${sig(s / 3600, 2)} h`;
  return `${sig(s / 86_400)} days`;
}
