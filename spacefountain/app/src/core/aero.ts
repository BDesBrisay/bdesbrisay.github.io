import { clamp, D_AIR, GAMMA_AIR, K_B, M_AIR, R_GAS } from "./constants";

/** Dynamic viscosity of air, Sutherland's law. */
export function viscosity(T: number): number {
  return (1.458e-6 * Math.pow(T, 1.5)) / (T + 110.4);
}

/** Morrison (2013) sphere drag correlation, creeping flow through the drag crisis to Re = 1e6. */
export function morrisonCd(Re: number): number {
  const r = clamp(Re, 1e-3, 1e6);
  const a = r / 5;
  const b = r / 263_000;
  return (
    24 / r +
    (2.6 * a) / (1 + Math.pow(a, 1.52)) +
    (0.411 * Math.pow(b, -7.94)) / (1 + Math.pow(b, -8)) +
    Math.pow(r / 461_000, 0.8)
  );
}

function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return x < 0 ? -y : y;
}

/** Free-molecular sphere drag with diffuse re-emission at the gas temperature. s = v / thermal speed. */
export function freeMolecularCd(s: number): number {
  const q = Math.max(s, 0.05);
  const q2 = q * q;
  return (
    ((2 * q2 + 1) / (Math.sqrt(Math.PI) * q2 * q)) * Math.exp(-q2) +
    ((4 * q2 * q2 + 4 * q2 - 1) / (2 * q2 * q2)) * erf(q) +
    (2 * Math.sqrt(Math.PI)) / (3 * q)
  );
}

export type SphereDrag = { Cd: number; force: number; Kn: number; Re: number; mach: number };

/**
 * Drag on a sphere in gas at pressure p and temperature T, bridged on Knudsen
 * number from continuum (Morrison, with a supersonic plateau near 1) to
 * free-molecular flow. The bridge is an engineering interpolation.
 */
export function sphereDrag(v: number, d: number, p: number, T: number): SphereDrag {
  const rho = (p * M_AIR) / (R_GAS * T);
  const speed = Math.abs(v);
  if (speed < 1e-9 || rho <= 0) return { Cd: 0, force: 0, Kn: Infinity, Re: 0, mach: 0 };
  const mach = speed / Math.sqrt((GAMMA_AIR * R_GAS * T) / M_AIR);
  const Re = (rho * speed * d) / viscosity(T);
  const Kn = (K_B * T) / (Math.SQRT2 * Math.PI * D_AIR * D_AIR * p * d);
  const fm = freeMolecularCd(speed / Math.sqrt((2 * R_GAS * T) / M_AIR));
  const m = clamp((mach - 0.7) / 0.6, 0, 1);
  const supersonic = m * m * (3 - 2 * m);
  const low = morrisonCd(Re);
  const cont = Math.min(fm, low + (Math.max(1, 24 / Math.max(Re, 1e-3)) - low) * supersonic);
  const Cd = cont + ((fm - cont) * Kn) / (Kn + 0.4);
  return { Cd, force: (0.5 * rho * speed * speed * Cd * Math.PI * d * d) / 4, Kn, Re, mach };
}
