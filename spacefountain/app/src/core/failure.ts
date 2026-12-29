import { gravity } from "./constants";
import { atmosphere } from "./atmosphere";
import { bendExitSpeed } from "./bend";
import { headMargin, sample, solveStream, type Result } from "./fountain";

export type Coast = { t: number[]; margin: number[]; u0: number[]; seconds: number };

/**
 * Power off, magnets on. Each trip round the loop costs the stream its bend,
 * coupler and gas losses with nothing putting them back. Quasi-steady: one
 * full solve per lap.
 */
export function coastDown(r: Result): Coast {
  const out: Coast = { t: [0], margin: [r.margin], u0: [r.d.u0], seconds: 0 };
  let d = { ...r.d };
  let s = r.s;
  if (!s.ok || r.margin <= 0) return out;
  for (let lap = 0; lap < 400; lap += 1) {
    const u0 = bendExitSpeed(s.w[0]!, 1 / d.bendLD, r.baseLoop.angle);
    d = { ...d, u0 };
    s = solveStream(d, 80);
    const m = headMargin(d, s);
    const t0 = out.t[out.t.length - 1]!;
    const m0 = out.margin[out.margin.length - 1]!;
    if (m <= 0) {
      out.seconds = t0 + (r.loopTime * m0) / (m0 - m);
      out.t.push(out.seconds);
      out.margin.push(0);
      out.u0.push(out.u0[out.u0.length - 1]! + ((u0 - out.u0[out.u0.length - 1]!) * m0) / (m0 - m));
      return out;
    }
    out.t.push(t0 + r.loopTime);
    out.margin.push(m);
    out.u0.push(u0);
  }
  out.seconds = Infinity;
  return out;
}

/**
 * Stream cut at the base. The last pellet climbs, turns and comes down; each
 * tower section keeps the lift of whichever stream still passes it, then
 * falls through the real atmosphere. Sections are treated as separate once
 * the unsupported foot is taller than it can stand on its own.
 */
export class Collapse {
  readonly n: number;
  readonly z: Float64Array;
  readonly z0: Float64Array;
  readonly v: Float64Array;
  t = 0;
  landed = 0;
  peakSpeed = 0;
  readonly headIndex: number;
  private readonly share: Float64Array;
  private readonly tail: number;

  constructor(readonly r: Result, n = 240) {
    this.n = n + 1;
    this.headIndex = n;
    this.z = new Float64Array(this.n);
    this.z0 = new Float64Array(this.n);
    this.v = new Float64Array(this.n);
    this.share = new Float64Array(this.n);
    for (let i = 0; i < n; i += 1) {
      const z = ((i + 0.5) / n) * r.d.H;
      this.z[i] = z;
      this.z0[i] = z;
      const fu = sample(r.s.fu, r.d.H, z);
      this.share[i] = fu / (fu + sample(r.s.fd, r.d.H, z));
    }
    this.z[n] = r.d.H;
    this.z0[n] = r.d.H;
    this.tail = r.s.tu[r.s.n]!;
  }

  /** Fraction of a section's weight still carried by the passing streams. */
  support(i: number): number {
    if (i === this.headIndex) return this.t < this.tail ? 1 : 0;
    const H = this.r.d.H;
    const z = this.z[i]!;
    const up = this.t < sample(this.r.s.tu, H, z);
    const down = this.t < this.tail + sample(this.r.s.td, H, z);
    return (up ? this.share[i]! : 0) + (down ? 1 - this.share[i]! : 0);
  }

  tailAltitude(): number | null {
    const { tu, z, n } = this.r.s;
    if (this.t >= this.tail) return null;
    let i = 0;
    while (i < n - 1 && tu[i + 1]! < this.t) i += 1;
    return z[i]! + ((this.t - tu[i]!) / (tu[i + 1]! - tu[i]!)) * (z[i + 1]! - z[i]!);
  }

  step(dt: number): void {
    const { d } = this.r;
    this.t += dt;
    const area = 1.2 * 0.3 * d.width;
    for (let i = 0; i < this.n; i += 1) {
      const z = this.z[i]!;
      if (z <= 0) continue;
      const head = i === this.headIndex;
      const g = gravity(z) * (1 - this.support(i));
      if (g === 0 && this.v[i] === 0) continue;
      const beta = head ? d.headMass / (Math.PI * d.bendR * d.bendR * 0.12) : d.mu / area;
      const k = (0.5 * atmosphere(z).rho) / beta;
      const v0 = this.v[i]!;
      const v = (v0 - g * dt) / (1 + k * Math.abs(v0) * dt);
      this.v[i] = v;
      this.peakSpeed = Math.max(this.peakSpeed, -v);
      const next = z + v * dt;
      if (next <= 0) {
        this.z[i] = 0;
        this.landed += 1;
      } else this.z[i] = next;
    }
  }

  done(): boolean {
    return this.landed >= this.n;
  }
}
