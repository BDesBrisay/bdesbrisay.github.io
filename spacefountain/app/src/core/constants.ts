/** Physical constants (SI, CODATA / WGS-84 / US Standard Atmosphere 1976). */
export const G0 = 9.80665;
export const R_EARTH = 6_371_000;
export const OMEGA_EARTH = 7.292115e-5;
export const MU_0 = 4e-7 * Math.PI;
export const K_B = 1.380649e-23;
export const R_GAS = 8.314462618;
export const M_AIR = 0.0289644;
export const D_AIR = 3.65e-10;
export const GAMMA_AIR = 1.4;
export const SIGMA_SB = 5.670374419e-8;
export const STEEL_DENSITY = 7850;
export const STEEL_HEAT = 490;
export const CURIE_IRON = 1043;
export const TNT_TON = 4.184e9;

/** Carbon-fibre truss: longeron modulus, density and a knocked-down working stress. */
export const CFRP = { E: 150e9, rho: 1600, allowable: 500e6 } as const;

/** Local gravity falls off with the inverse square of distance from Earth's centre. */
export function gravity(z: number): number {
  const k = R_EARTH / (R_EARTH + z);
  return G0 * k * k;
}

export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
