import {
  CFRP, clamp, gravity, OMEGA_EARTH, SIGMA_SB, STEEL_DENSITY,
} from "./constants";
import { sphereDrag } from "./aero";
import { bendExitSpeed, bendField, makeLoop, type Loop } from "./bend";

export type Design = {
  /** Tower height, ground to neck of the head loop (m). */
  H: number;
  /** Launch speed at the base (m/s). */
  u0: number;
  /** Total upward mass flow, all lanes (kg/s). Solved for when `auto` is on. */
  mdot: number;
  auto: boolean;
  /** Spare lift at the head as a fraction of head weight. */
  reserve: number;
  headMass: number;
  /** Tower mass per metre, everything included (kg/m), and the share that is load-bearing truss. */
  mu: number;
  structFrac: number;
  width: number;
  pelletD: number;
  pairs: number;
  /** Residual gas pressure in the tubes (Pa). */
  pressure: number;
  couplerEff: number;
  /** Magnetic lift-to-drag ratio of the turnaround bends. */
  bendLD: number;
  bendR: number;
  accelEff: number;
  /** Share of electromagnetic losses that ends up heating the pellets. */
  heatShare: number;
  wind10: number;
  jet: number;
  latitude: number;
  controlGain: number;
  buildRate: number;
};

export const BASE_LOOP_R = 1000;
const TUBE_T = 290;

export type Stream = {
  ok: boolean;
  /** Slowest launch speed that reaches the head at this mass flow (m/s). */
  uMin: number;
  n: number;
  z: Float64Array;
  /** Up and down speeds (m/s). */
  u: Float64Array;
  w: Float64Array;
  /** Coupler lift per metre taken from each stream (N/m). */
  fu: Float64Array;
  fd: Float64Array;
  /** Residual-gas force on the tube walls, up minus down (N/m). */
  gas: Float64Array;
  /** Travel time from the base (up) and from the head (down), s. */
  tu: Float64Array;
  td: Float64Array;
  wHeadOut: number;
};

export function pelletMass(d: number): number {
  return (STEEL_DENSITY * Math.PI * d * d * d) / 6;
}

export function halfGap(d: Pick<Design, "width">): number {
  return d.width * 0.32;
}

/**
 * Steady momentum/energy balance of both streams, coupled to the tower.
 *
 * With e = v^2/2 and lift per metre f, each stream obeys
 *   up:    de/dz = -g - f_u u / mdot - D/m
 *   down:  de/dz = -g - f_d w / mdot + D/m
 * The couplers hold the tower weightless, f_u + f_d + gas = mu g, and pay for
 * the push on the down stream with power taken from the up stream,
 *   f_d w = eta f_u u.
 * The head bend ties the two speeds together, so the pair is integrated as an
 * initial-value problem from the head down (RK4). `uTop` is the unknown.
 */
export function integrateFromHead(d: Design, uTop: number, n = 200): Stream {
  const dz = d.H / n;
  const mk = (): Float64Array => new Float64Array(n + 1);
  const m = pelletMass(d.pelletD);
  const loop = makeLoop(halfGap(d), d.bendR);
  const wTop = bendExitSpeed(uTop, 1 / d.bendLD, loop.angle);
  const s: Stream = {
    ok: true, uMin: 0, n, z: mk(), u: mk(), w: mk(), fu: mk(), fd: mk(), gas: mk(), tu: mk(), td: mk(), wHeadOut: wTop,
  };
  const drag = (v: number): number => sphereDrag(v, d.pelletD, d.pressure, TUBE_T).force / m;
  let ru = 0;
  let rw = 0;
  let fu = 0;
  let fd = 0;
  let gas = 0;
  /** Rates of change going down, per metre. */
  const rates = (z: number, eu: number, ew: number): void => {
    const u = Math.sqrt(2 * eu);
    const w = Math.sqrt(2 * ew);
    const g = gravity(z);
    const du = drag(u);
    const dw = drag(w);
    gas = d.mdot * (du / u - dw / w);
    const need = d.mu * g - gas;
    fu = need / (1 + (d.couplerEff * u) / w);
    fd = need - fu;
    ru = g + (fu * u) / d.mdot + du;
    rw = g + (fd * w) / d.mdot - dw;
  };
  let eu = 0.5 * uTop * uTop;
  let ew = 0.5 * wTop * wTop;
  for (let i = n; i >= 0; i -= 1) {
    const z = i * dz;
    s.z[i] = z;
    s.u[i] = Math.sqrt(2 * eu);
    s.w[i] = Math.sqrt(2 * ew);
    rates(z, eu, ew);
    s.fu[i] = fu;
    s.fd[i] = fd;
    s.gas[i] = gas;
    if (i === 0) break;
    const a1 = ru;
    const b1 = rw;
    rates(z - dz / 2, eu + (a1 * dz) / 2, ew + (b1 * dz) / 2);
    const a2 = ru;
    const b2 = rw;
    rates(z - dz / 2, eu + (a2 * dz) / 2, ew + (b2 * dz) / 2);
    const a3 = ru;
    const b3 = rw;
    rates(z - dz, eu + a3 * dz, ew + b3 * dz);
    eu += (dz * (a1 + 2 * a2 + 2 * a3 + ru)) / 6;
    ew += (dz * (b1 + 2 * b2 + 2 * b3 + rw)) / 6;
  }
  for (let i = 1; i <= n; i += 1) s.tu[i] = s.tu[i - 1]! + (2 * dz) / (s.u[i]! + s.u[i - 1]!);
  for (let i = n - 1; i >= 0; i -= 1) s.td[i] = s.td[i + 1]! + (2 * dz) / (s.w[i]! + s.w[i + 1]!);
  return s;
}

/** Root of an increasing f on [lo, hi] by the Illinois false-position method. */
function root(f: (x: number) => number, lo: number, hi: number, tol: number): number {
  let a = lo;
  let b = hi;
  let fa = f(a);
  let fb = f(b);
  let side = 0;
  for (let i = 0; i < 80; i += 1) {
    const x = i % 6 === 5 ? 0.5 * (a + b) : (a * fb - b * fa) / (fb - fa);
    const fx = f(x);
    if (Math.abs(fx) < tol || b - a < 1e-13 * b) return x;
    if (fx > 0) {
      b = x;
      fb = fx;
      if (side === 1) fa /= 2;
      side = 1;
    } else {
      a = x;
      fa = fx;
      if (side === -1) fb /= 2;
      side = -1;
    }
  }
  return 0.5 * (a + b);
}

/** Slowest head speed treated as "still moving" (m/s). */
const CREEP = 1;

/** Streams for a given launch speed and mass flow. */
export function solveStream(d: Design, n = 200): Stream {
  const slow = integrateFromHead(d, CREEP, n);
  if (slow.u[0]! >= d.u0) return { ...slow, ok: false, uMin: slow.u[0]! };
  const uTop = root((x) => integrateFromHead(d, x, n).u[0]! - d.u0, CREEP, d.u0, 1e-9 * d.u0);
  return { ...integrateFromHead(d, uTop, n), uMin: slow.u[0]! };
}

/** Head speed that leaves exactly `reserve` spare lift at a given mass flow. */
function headSpeedFor(d: Design): number {
  const loop = makeLoop(halfGap(d), d.bendR);
  return (d.headMass * gravity(d.H) * (1 + d.reserve)) / (d.mdot * (1 + bendExitSpeed(1, 1 / d.bendLD, loop.angle)));
}

/** Composite Simpson over the uniform grid (n is even). */
export function integrate(n: number, dz: number, f: (i: number) => number): number {
  let sum = f(0) + f(n);
  for (let i = 1; i < n; i += 1) sum += f(i) * (i % 2 === 1 ? 4 : 2);
  return (sum * dz) / 3;
}

export function headForce(d: Design, s: Stream): number {
  return s.ok ? d.mdot * (s.u[s.n]! + s.wHeadOut) : 0;
}

export function headMargin(d: Design, s: Stream): number {
  const W = d.headMass * gravity(d.H);
  return s.ok ? headForce(d, s) / W - 1 : -1;
}

/** Mass flow that leaves exactly `reserve` spare lift at the head, or null when the launch speed cannot reach it. */
export function balanceFlow(d: Design, n = 80): number | null {
  const over = (x: number): number => {
    const at = { ...d, mdot: Math.exp(x) };
    return d.u0 - integrateFromHead(at, headSpeedFor(at), n).u[0]!;
  };
  let lo = Math.log(((d.headMass * (1 + d.reserve) + d.mu * d.H) * 9.8) / (2 * d.u0)) - 1;
  let k = 0;
  while (over(lo) > 0 && k < 20) {
    lo -= 1;
    k += 1;
  }
  let hi = lo + 0.5;
  while (over(hi) < 0) {
    lo = hi;
    hi += 0.5;
    k += 1;
    if (k > 24) return null;
  }
  return Math.exp(root(over, lo, hi, 1e-9 * d.u0));
}

/** Launch speed that gives the requested reserve at a fixed mass flow. Used while the tower is being raised. */
export function balanceSpeed(d: Design, n = 80): number {
  return integrateFromHead(d, headSpeedFor(d), n).u[0]!;
}

export type Result = {
  d: Design;
  s: Stream;
  headLoop: Loop;
  baseLoop: Loop;
  pelletMass: number;
  /** Pellets per second in each lane, and centre-to-centre spacing at the base. */
  rate: number;
  spacing: number;
  /** Spacing where the stream is slowest, at the head. */
  minSpacing: number;
  liftHead: number;
  weightHead: number;
  weightTower: number;
  weightStream: number;
  baseThrust: number;
  anchorTension: number;
  margin: number;
  loopTime: number;
  streamMass: number;
  streamEnergy: number;
  power: { beam: number; electric: number; drag: number; coupler: number; bends: number; accel: number };
  bendField: number;
  bendG: number;
  pelletTemp: number;
  stress: number;
  stressUse: number;
  EI: number;
  selfBuckleHeight: number;
  coriolisPerMetre: number;
  coriolisCouple: number;
  escapeSaving: number;
  issues: string[];
};

export function evaluate(input: Design, n = 200): Result {
  const flow = input.auto ? balanceFlow(input, n) : input.mdot;
  const d: Design = { ...input, mdot: flow ?? input.mdot };
  const s = solveStream(d, n);
  const m = pelletMass(d.pelletD);
  const dz = d.H / s.n;
  const headLoop = makeLoop(halfGap(d), d.bendR);
  const baseLoop = makeLoop(halfGap(d), Math.min(BASE_LOOP_R, d.bendR * 5));
  const issues: string[] = [];

  const weightHead = d.headMass * gravity(d.H);
  const weightTower = integrate(s.n, dz, (i) => d.mu * gravity(s.z[i]!));
  const rate = d.mdot / d.pairs / m;
  const spacing = d.u0 / rate;
  const A = (d.mu * d.structFrac) / CFRP.rho;
  const EI = (CFRP.E * A * d.width * d.width) / 4;
  const zero = { beam: 0, electric: 0, drag: 0, coupler: 0, bends: 0, accel: 0 };
  const r: Result = {
    d, s, headLoop, baseLoop, pelletMass: m, rate, spacing, minSpacing: s.wHeadOut / rate,
    liftHead: headForce(d, s), weightHead, weightTower, weightStream: 0, baseThrust: 0, anchorTension: 0,
    margin: headMargin(d, s), loopTime: 0, streamMass: 0, streamEnergy: 0, power: zero,
    bendField: 0, bendG: 0, pelletTemp: 0, stress: 0, stressUse: 0, EI,
    selfBuckleHeight: 0,
    coriolisPerMetre: 2 * OMEGA_EARTH * Math.cos((d.latitude * Math.PI) / 180) * d.mdot,
    coriolisCouple: 0,
    escapeSaving: Math.sqrt(2 * integrate(s.n, dz, (i) => gravity(s.z[i]!))),
    issues,
  };
  r.coriolisCouple = r.coriolisPerMetre * 2 * halfGap(d);
  if (!s.ok || flow === null) {
    issues.push(
      s.ok
        ? "No mass flow gives the reserve you asked for at this launch speed. Raise the launch speed."
        : `Pellets stall before the head. At this mass flow they need at least ${s.uMin.toFixed(0)} m/s.`,
    );
    r.margin = s.ok ? r.margin : -1;
    if (!s.ok) return r;
  }

  const uTop = s.u[s.n]!;
  r.weightStream = integrate(s.n, dz, (i) => d.mdot * gravity(s.z[i]!) * (1 / s.u[i]! + 1 / s.w[i]!));
  r.baseThrust = d.mdot * (d.u0 + s.w[0]!);
  r.anchorTension = r.liftHead - weightHead;
  r.loopTime = s.tu[s.n]! + s.td[0]! + headLoop.length / uTop + baseLoop.length / s.w[0]!;
  r.streamMass = d.mdot * r.loopTime;
  r.streamEnergy =
    integrate(s.n, dz, (i) => 0.5 * d.mdot * (s.u[i]! + s.w[i]!)) +
    0.5 * d.mdot * (headLoop.length * uTop + baseLoop.length * s.w[0]!);

  const wIn = bendExitSpeed(s.w[0]!, 1 / d.bendLD, baseLoop.angle);
  const beam = 0.5 * d.mdot * (d.u0 * d.u0 - wIn * wIn);
  const gasDrag = (v: number): number => sphereDrag(v, d.pelletD, d.pressure, TUBE_T).force / m;
  const drag = integrate(s.n, dz, (i) => d.mdot * (gasDrag(s.u[i]!) + gasDrag(s.w[i]!)));
  const coupler = integrate(s.n, dz, (i) => (1 - d.couplerEff) * s.fu[i]! * s.u[i]!);
  const bends = 0.5 * d.mdot * (uTop * uTop - s.wHeadOut * s.wHeadOut + s.w[0]! * s.w[0]! - wIn * wIn);
  r.power = { beam, electric: beam / d.accelEff, drag, coupler, bends, accel: beam / d.accelEff - beam };

  r.bendField = bendField(m, uTop, headLoop.R, d.pelletD);
  r.bendG = (uTop * uTop) / headLoop.R / 9.80665;
  const heat = ((drag + d.heatShare * (coupler + bends)) / d.mdot) * m;
  const area = Math.PI * d.pelletD * d.pelletD;
  r.pelletTemp = Math.pow(heat / r.loopTime / (0.8 * SIGMA_SB * area) + Math.pow(TUBE_T, 4), 0.25);

  r.stress = Math.abs(r.anchorTension) / A;
  r.stressUse = r.stress / CFRP.allowable;
  const perMetre = (weightTower + r.weightStream) / d.H;
  r.selfBuckleHeight = Math.cbrt((7.8373 * EI) / perMetre);

  if (r.margin < 0) issues.push("The head weighs more than the stream can lift. It will not stay up.");
  if (r.pelletTemp > 1043) issues.push(`Pellets settle at ${r.pelletTemp.toFixed(0)} K, past iron's 1043 K Curie point. The magnets lose their grip. Use smaller pellets or cut losses.`);
  if (r.bendField > 12) issues.push(`The head bend needs ${r.bendField.toFixed(1)} T, beyond large superconducting magnets today. Widen the loop.`);
  if (r.stressUse > 1) issues.push("Truss tension is above its working stress. Lower the reserve or add structure.");
  if (r.minSpacing < 1.5 * d.pelletD) issues.push("Pellets bunch up until they nearly touch where the stream is slowest. Add lanes, larger pellets or more speed.");
  if (d.controlGain < 1 && r.selfBuckleHeight < d.H) issues.push("Side control is below the critical gain. The tower will topple.");
  return r;
}

export type SweepPoint = { u0: number; electric: number; buildable: boolean };

/** Electric power at a range of launch speeds, each rebalanced to the same reserve. */
export function sweepSpeed(d: Design, count = 28): SweepPoint[] {
  const vMin = Math.sqrt(2 * integrate(100, d.H / 100, (i) => gravity((i * d.H) / 100)));
  const out: SweepPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const u0 = vMin * 1.12 * Math.pow(6, i / (count - 1));
    const r = evaluate({ ...d, u0, auto: true }, 80);
    if (r.s.ok && r.margin > -0.5) out.push({ u0, electric: r.power.electric, buildable: r.issues.length === 0 });
  }
  return out;
}

/** Cheapest launch speed that breaks no limit, refined between sweep points. */
export function cheapestSpeed(d: Design, points: SweepPoint[]): SweepPoint | null {
  let k = -1;
  points.forEach((p, i) => {
    if (p.buildable && (k < 0 || p.electric < points[k]!.electric)) k = i;
  });
  if (k < 0) return null;
  let best = points[k]!;
  // Walk each side towards the neighbour while it stays allowed and gets cheaper.
  for (const side of [points[k - 1], points[k + 1]]) {
    if (!side) continue;
    let far = side.u0;
    for (let i = 0; i < 9; i += 1) {
      const u0 = 0.5 * (best.u0 + far);
      const r = evaluate({ ...d, u0, auto: true }, 80);
      if (r.s.ok && r.issues.length === 0 && r.power.electric < best.electric) best = { u0, electric: r.power.electric, buildable: true };
      else far = u0;
    }
  }
  return best;
}

/** Linear lookup on the uniform altitude grid. */
export function sample(arr: Float64Array, H: number, z: number): number {
  const n = arr.length - 1;
  const x = clamp((z / H) * n, 0, n - 1e-9);
  const i = Math.floor(x);
  return arr[i]! + (arr[i + 1]! - arr[i]!) * (x - i);
}
