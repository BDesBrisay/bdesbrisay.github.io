import type { Design } from "./fountain";

const FULL: Design = {
  H: 100_000, u0: 3200, mdot: 26_000, auto: true, reserve: 0.5, headMass: 1_000_000, mu: 120, structFrac: 0.5,
  width: 12, pelletD: 0.1, pairs: 4, pressure: 0.01, couplerEff: 0.98, bendLD: 3000, bendR: 200, accelEff: 0.9,
  heatShare: 0.1, wind10: 8, jet: 35, latitude: 0, controlGain: 2.5, buildRate: 100,
};

const PILOT: Design = {
  ...FULL, H: 1000, u0: 420, mdot: 900, reserve: 0.5, headMass: 20_000, mu: 60, width: 4, pelletD: 0.05, pairs: 2,
  pressure: 1, couplerEff: 0.95, bendLD: 800, bendR: 12, accelEff: 0.85, wind10: 6, jet: 25, controlGain: 6, buildRate: 10,
};

export const PRESETS = { full: FULL, pilot: PILOT } as const;
export type TowerScale = keyof typeof PRESETS;
