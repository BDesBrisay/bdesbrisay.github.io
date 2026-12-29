import { clamp, G0, STEEL_DENSITY } from "./constants";
import { sphereDrag } from "./aero";
import { bendExitSpeed, makeLoop, type Loop } from "./bend";

/**
 * The buildable proof of concept: two spinning wheels throw steel balls up a
 * clear tube into a 180 degree bend that rides on guide rods. The bend floats
 * where the push from the balls equals its weight.
 */
export type Bench = {
  rod: number;
  u0: number;
  ballD: number;
  /** Balls launched per second. */
  rate: number;
  headMass: number;
  /** Effective rolling friction in the bend. Speed out = speed in x exp(-k pi). */
  friction: number;
  bendR: number;
  motorEff: number;
  wheelR: number;
};

export const BENCH_DEFAULT: Bench = {
  rod: 3, u0: 11, ballD: 0.02, rate: 30, headMass: 1.7, friction: 0.05, bendR: 0.15, motorEff: 0.45, wheelR: 0.1,
};

export type BenchResult = {
  b: Bench;
  ball: number;
  mdot: number;
  loop: Loop;
  /** Rising speed on a fixed height grid. */
  dz: number;
  u: Float64Array;
  zMax: number;
  floatHeight: number;
  state: "floating" | "grounded" | "pinned";
  liftBase: number;
  weight: number;
  uAt: number;
  wAt: number;
  force: number;
  beam: number;
  electric: number;
  rpm: number;
  ballsNeeded: number;
  spring: number;
  impactForce: number;
  issues: string[];
};

const N = 400;
export const REST = 0.35;

function airDecel(v: number, d: number, m: number): number {
  return sphereDrag(v, d, 101_325, 293).force / m;
}

export function benchSpeed(r: Pick<BenchResult, "u" | "dz">, z: number): number {
  const x = clamp(z / r.dz, 0, N - 1e-9);
  const i = Math.floor(x);
  return r.u[i]! + (r.u[i + 1]! - r.u[i]!) * (x - i);
}

/**
 * Push on a bend moving up at speed h'. Balls catch it at (u - h'), so both
 * the arrival rate and the speed change drop as it runs away from them.
 */
export function benchLift(r: Pick<BenchResult, "u" | "dz" | "b" | "mdot" | "loop">, z: number, hdot: number): number {
  const u = benchSpeed(r, z);
  const rel = u - hdot;
  if (u <= 0.05 || rel <= 0) return 0;
  return ((r.mdot * rel * rel) / u) * (1 + bendExitSpeed(1, r.b.friction, r.loop.angle));
}

export function evaluateBench(b: Bench): BenchResult {
  const ball = (STEEL_DENSITY * Math.PI * b.ballD ** 3) / 6;
  const mdot = ball * b.rate;
  const loop = makeLoop(b.bendR, b.bendR);
  const dz = b.rod / N;
  const u = new Float64Array(N + 1);
  let e = 0.5 * b.u0 * b.u0;
  u[0] = b.u0;
  let zMax = b.rod;
  for (let i = 0; i < N; i += 1) {
    const slope = (en: number): number => -G0 - airDecel(Math.sqrt(2 * Math.max(0, en)), b.ballD, ball);
    e += dz * slope(e + 0.5 * dz * slope(e));
    if (e <= 0) {
      zMax = (i + 1) * dz;
      break;
    }
    u[i + 1] = Math.sqrt(2 * e);
  }
  const base = { b, mdot, loop, dz, u };
  const weight = b.headMass * G0;
  const f = (z: number): number => benchLift(base, z, 0) - weight;
  let floatHeight = REST;
  let state: BenchResult["state"] = "grounded";
  if (f(REST) > 0) {
    if (f(b.rod) >= 0) {
      floatHeight = b.rod;
      state = "pinned";
    } else {
      let lo = REST;
      let hi = b.rod;
      for (let k = 0; k < 50; k += 1) {
        const mid = 0.5 * (lo + hi);
        if (f(mid) > 0) lo = mid;
        else hi = mid;
      }
      floatHeight = lo;
      state = "floating";
    }
  }
  const uAt = benchSpeed(base, floatHeight);
  const wAt = bendExitSpeed(uAt, b.friction, loop.angle);
  const beam = 0.5 * mdot * b.u0 * b.u0;
  const h = 1e-3;
  const rise = floatHeight / ((b.u0 + uAt) / 2);
  const fall = (Math.sqrt(wAt * wAt + 2 * G0 * floatHeight) - wAt) / G0;
  const issues: string[] = [];
  if (state === "grounded") issues.push("The head is too heavy to leave its rest. Throw faster, feed more balls or shed weight.");
  if (state === "pinned") issues.push("The head is pushed against the top stop. Add weight or slow the wheels.");
  if (b.rate > 45) issues.push("Feeding more than about 45 balls a second is hard for one wheel pair. Plan on two launchers.");
  if (b.u0 > 16) issues.push("Above 16 m/s a stray ball can injure someone. Use a full polycarbonate enclosure.");
  return {
    ...base, ball, zMax, floatHeight, state, liftBase: f(REST) + weight, weight, uAt, wAt,
    force: benchLift(base, floatHeight, 0), beam, electric: beam / b.motorEff,
    rpm: (b.u0 / b.wheelR) * (30 / Math.PI),
    ballsNeeded: Math.ceil(b.rate * (rise + fall + 2)),
    spring: state === "floating" ? (benchLift(base, floatHeight - h, 0) - benchLift(base, floatHeight + h, 0)) / (2 * h) : 0,
    impactForce: (ball * uAt * uAt) / b.bendR,
    issues,
  };
}

/** Head riding on the rods: M h'' = F(h, h') - Mg - rod friction. */
export class BenchHead {
  z = REST;
  v = 0;
  private lag = 0;

  /** `flow` is 0 or 1. Balls need time to reach the head after a switch. */
  step(dt: number, r: BenchResult, flow: boolean): void {
    const transit = this.z / Math.max(1, r.b.u0);
    this.lag = clamp(this.lag + (flow ? dt : -dt) / Math.max(0.05, transit), 0, 1);
    const sub = Math.max(1, Math.ceil(dt / 0.002));
    const h = dt / sub;
    for (let i = 0; i < sub; i += 1) {
      const lift = this.lag > 0.98 || (!flow && this.lag > 0) ? benchLift(r, this.z, this.v) : 0;
      this.v += h * ((lift - 0.6 * this.v) / r.b.headMass - G0);
      this.z += h * this.v;
      if (this.z < REST) {
        this.z = REST;
        this.v = Math.max(0, -0.2 * this.v);
      } else if (this.z > r.b.rod) {
        this.z = r.b.rod;
        this.v = Math.min(0, -0.2 * this.v);
      }
    }
  }
}

/** Launch speed that floats the head at height h. */
export function tuneBench(b: Bench, h: number): number {
  let lo = 2;
  let hi = 30;
  for (let i = 0; i < 40; i += 1) {
    const mid = 0.5 * (lo + hi);
    const r = evaluateBench({ ...b, u0: mid });
    if (r.zMax >= h && benchLift(r, h, 0) > r.weight) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

