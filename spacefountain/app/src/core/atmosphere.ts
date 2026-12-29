import { clamp, G0, M_AIR, R_EARTH, R_GAS } from "./constants";

export type Air = { T: number; p: number; rho: number };

/** US Standard Atmosphere 1976 layers: geopotential base (m), base T (K), lapse (K/m). */
const LAYERS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 288.15, -0.0065],
  [11_000, 216.65, 0],
  [20_000, 216.65, 0.001],
  [32_000, 228.65, 0.0028],
  [47_000, 270.65, 0],
  [51_000, 270.65, -0.0028],
  [71_000, 214.65, -0.002],
];
const TOP = 84_852;

/** Published USSA-76 values above 86 km: altitude (m), density (kg/m3), temperature (K). */
const UPPER: ReadonlyArray<readonly [number, number, number]> = [
  [86_000, 6.958e-6, 186.87],
  [90_000, 3.416e-6, 186.87],
  [100_000, 5.604e-7, 195.08],
  [110_000, 9.708e-8, 240],
  [120_000, 2.222e-8, 360],
  [150_000, 2.076e-9, 634.39],
  [200_000, 2.541e-10, 854.56],
  [300_000, 1.916e-11, 976.01],
  [400_000, 2.803e-12, 995.83],
  [500_000, 5.215e-13, 999.24],
];

const basePressure: number[] = [101_325];
function layerPressure(p0: number, T0: number, L: number, dh: number): number {
  return L === 0
    ? p0 * Math.exp((-G0 * M_AIR * dh) / (R_GAS * T0))
    : p0 * Math.pow(T0 / (T0 + L * dh), (G0 * M_AIR) / (R_GAS * L));
}
for (let i = 1; i < LAYERS.length; i += 1) {
  const [h0, T0, L] = LAYERS[i - 1]!;
  basePressure.push(layerPressure(basePressure[i - 1]!, T0, L, LAYERS[i]![0] - h0));
}

export function atmosphere(z: number): Air {
  const alt = Math.max(0, z);
  const h = (R_EARTH * alt) / (R_EARTH + alt);
  if (h < TOP) {
    let i = LAYERS.length - 1;
    while (i > 0 && h < LAYERS[i]![0]) i -= 1;
    const [h0, T0, L] = LAYERS[i]!;
    const T = T0 + L * (h - h0);
    const p = layerPressure(basePressure[i]!, T0, L, h - h0);
    return { T, p, rho: (p * M_AIR) / (R_GAS * T) };
  }
  let i = 0;
  while (i < UPPER.length - 2 && alt > UPPER[i + 1]![0]) i += 1;
  const a = UPPER[i]!;
  const b = UPPER[i + 1]!;
  const k = Math.max(0, (alt - a[0]) / (b[0] - a[0]));
  const rho = Math.exp(Math.log(a[1]) + k * (Math.log(b[1]) - Math.log(a[1])));
  const T = a[2] + clamp(k, 0, 1) * (b[2] - a[2]);
  return { T, rho, p: (rho * R_GAS * T) / M_AIR };
}

/**
 * Mean wind: a 1/7 power-law surface layer that hands over to a Gaussian jet
 * stream centred on 11 km. An engineering profile, not a forecast.
 */
export function windSpeed(z: number, surface10m: number, jet: number): number {
  const low = surface10m * Math.pow(clamp(z, 1, 1500) / 10, 1 / 7) * Math.exp(-Math.max(0, z - 1500) / 4000);
  const s = (z - 11_000) / 4_500;
  return low + jet * Math.exp(-s * s);
}
