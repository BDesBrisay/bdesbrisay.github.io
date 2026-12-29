import { gravity } from "./constants";
import { atmosphere, windSpeed } from "./atmosphere";
import { sample, type Result } from "./fountain";

/**
 * Sideways motion of the tower.
 *
 *   m y_tt + EI y'''' + (P y')' = q_wind + q_control
 *
 * The streams must follow the tubes, so each metre of curve costs them a
 * sideways push of mdot (u + w) y''. That adds to the frame's own axial load
 * and leaves P(z) equal to the whole weight above z: moving pellets hold the
 * tower up, but they do nothing to stop it toppling. The Coriolis terms
 * 2 mdot y_zt of the two streams are equal and opposite and cancel.
 */
export class Lateral {
  readonly n = 100;
  readonly dz: number;
  readonly y = new Float64Array(this.n + 1);
  /** Lean that balances the mean wind with no bending: y' = -(wind above) / (weight above). */
  readonly trim = new Float64Array(this.n + 1);
  /** Square of the growth rate the control loop has to beat (1/s^2). Zero when the tower stands by itself. */
  readonly critical: number;
  /** Share of side-control force in use. The limit is 0.15 g, or enough to correct 1.5 m of drift if that is more. */
  controlUse = 0;
  lost = false;
  time = 0;

  private readonly v = new Float64Array(this.n + 1);
  private readonly a = new Float64Array(this.n + 1);
  private readonly mass = new Float64Array(this.n + 1);
  private readonly k0 = new Float64Array(this.n + 1);
  private readonly k1 = new Float64Array(this.n + 1);
  private readonly k2 = new Float64Array(this.n + 1);
  private readonly mean = new Float64Array(this.n + 1);
  private readonly limit: Float64Array;
  private readonly D = new Float64Array(this.n + 1);
  private readonly L1 = new Float64Array(this.n + 1);
  private readonly L2 = new Float64Array(this.n + 1);

  constructor(readonly r: Result) {
    const { n } = this;
    const { d, s } = r;
    const dz = (this.dz = d.H / n);
    const P = new Float64Array(n + 1);
    let above = r.weightHead;
    let push = 0;
    const dragWidth = 0.09 * d.width;
    for (let i = n; i >= 1; i -= 1) {
      const z = i * dz;
      const half = i === n ? 0.5 : 1;
      const lin = d.mu + (s.ok ? d.mdot * (1 / sample(s.u, d.H, z) + 1 / sample(s.w, d.H, z)) : 0);
      this.mass[i] = lin * dz * half + (i === n ? d.headMass : 0);
      const V = windSpeed(z, d.wind10, d.jet);
      this.mean[i] = 0.5 * atmosphere(z).rho * V * V * dragWidth * dz * half;
      above += lin * gravity(z) * dz * half;
      push += this.mean[i]!;
      P[i] = above;
      this.trim[i] = -push / above;
    }
    for (let i = 1; i <= n; i += 1) this.trim[i] = this.trim[i - 1]! + this.trim[i]! * dz;

    const b = r.EI / (dz * dz * dz);
    const add = (i: number, j: number, k: number): void => {
      if (i < 1 || j < 1) return;
      const lo = Math.min(i, j);
      const gap = Math.abs(i - j);
      const band = gap === 0 ? this.k0 : gap === 1 ? this.k1 : this.k2;
      band[lo] = band[lo]! + k;
    };
    this.k0[1] = this.k0[1]! + 2 * b;
    for (let i = 1; i < n; i += 1) {
      const idx = [i - 1, i, i + 1] as const;
      const c = [1, -2, 1] as const;
      for (let p = 0; p < 3; p += 1) for (let q = p; q < 3; q += 1) add(idx[p]!, idx[q]!, b * c[p]! * c[q]!);
    }
    for (let i = 1; i <= n; i += 1) {
      const g = -P[i]! / dz;
      add(i, i, g);
      add(i - 1, i - 1, g);
      add(i - 1, i, -g);
    }
    this.critical = this.findCritical();
    this.limit = Float64Array.from(this.mass, (m) => m * Math.max(1.5, 1.5 * this.critical));
    if (this.critical > 0) {
      // Ease the no-bending line into the clamped base, where the truss is too stiff to follow it.
      const s = 4 * this.critical;
      this.factor((i) => s * this.mass[i]!);
      this.trim.set(this.solve(Float64Array.from(this.trim, (y, i) => this.mean[i]! + s * this.mass[i]! * y)));
    }
    // Past this the small-angle equations no longer hold, and neither would the tower.
    if (Math.abs(this.trim[n]!) > 0.3 * d.H) this.lost = true;
    else this.y.set(this.trim);
  }

  /** Back-substitution with the current factors. Overwrites and returns x. */
  private solve(x: Float64Array): Float64Array {
    const { n, L1, L2, D } = this;
    x[0] = 0;
    for (let i = 1; i <= n; i += 1) {
      if (i > 1) x[i] = x[i]! - L1[i - 1]! * x[i - 1]!;
      if (i > 2) x[i] = x[i]! - L2[i - 2]! * x[i - 2]!;
    }
    for (let i = 1; i <= n; i += 1) x[i] = x[i]! / D[i]!;
    for (let i = n - 1; i >= 1; i -= 1) {
      x[i] = x[i]! - L1[i]! * x[i + 1]!;
      if (i < n - 1) x[i] = x[i]! - L2[i]! * x[i + 2]!;
    }
    return x;
  }

  /** Banded LDL^T of K + diag. Returns the number of negative pivots, which counts unstable modes. */
  private factor(diag: (i: number) => number): number {
    const { n, D, L1, L2 } = this;
    let neg = 0;
    for (let i = 1; i <= n; i += 1) {
      let dd = this.k0[i]! + diag(i);
      if (i > 1) dd -= L1[i - 1]! * L1[i - 1]! * D[i - 1]!;
      if (i > 2) dd -= L2[i - 2]! * L2[i - 2]! * D[i - 2]!;
      if (dd < 0) neg += 1;
      D[i] = dd;
      let e = this.k1[i]!;
      if (i > 1) e -= L1[i - 1]! * D[i - 1]! * L2[i - 1]!;
      L1[i] = i < n ? e / dd : 0;
      L2[i] = i < n - 1 ? this.k2[i]! / dd : 0;
    }
    return neg;
  }

  private findCritical(): number {
    if (this.factor(() => 0) === 0) return 0;
    let hi = 1e-6;
    while (this.factor((i) => hi * this.mass[i]!) > 0) hi *= 4;
    let lo = hi / 4;
    for (let k = 0; k < 40; k += 1) {
      const mid = 0.5 * (lo + hi);
      if (this.factor((i) => mid * this.mass[i]!) > 0) lo = mid;
      else hi = mid;
    }
    return hi;
  }

  /** Band-limited gusts at 15% of the mean wind, drifting along the tower. */
  private gust(z: number, t: number): number {
    return (
      0.15 * Math.min(1, t / 30) *
      (Math.sin(0.11 * t + z / 900) + 0.8 * Math.sin(0.27 * t - z / 520 + 1.3) +
        0.6 * Math.sin(0.63 * t + z / 260 + 4.1) + 0.4 * Math.sin(1.7 * t - z / 120 + 2.2))
    );
  }

  /** One Newmark constant-average-acceleration step. Unconditionally stable for the structure itself. */
  step(dt: number): void {
    if (this.lost) return;
    const { n, y, v, a, mass, trim } = this;
    this.time += dt;
    const gain = this.r.d.controlGain;
    const kp = gain * this.critical;
    const kd = Math.sqrt(kp) + 0.02;
    const c0 = 4 / (dt * dt);
    const c1 = 2 / dt;
    let use = 0;
    const scale = new Float64Array(n + 1);
    for (let i = 1; i <= n; i += 1) {
      const want = mass[i]! * Math.abs(kp * (y[i]! - trim[i]!) + kd * v[i]!);
      use = Math.max(use, want / this.limit[i]!);
      scale[i] = want > this.limit[i]! ? this.limit[i]! / want : 1;
    }
    this.controlUse = use;
    this.factor((i) => mass[i]! * (c0 + scale[i]! * (kp + c1 * kd)));
    const x = new Float64Array(n + 1);
    for (let i = 1; i <= n; i += 1) {
      const g = 1 + this.gust(i * this.dz, this.time);
      x[i] =
        this.mean[i]! * g * Math.abs(g) +
        mass[i]! *
          (c0 * y[i]! + 2 * c1 * v[i]! + a[i]! + scale[i]! * (kp * trim[i]! + kd * (c1 * y[i]! + v[i]!)));
    }
    this.solve(x);
    let worst = 0;
    for (let i = 1; i <= n; i += 1) {
      const vNew = c1 * (x[i]! - y[i]!) - v[i]!;
      a[i] = c1 * (vNew - v[i]!) - a[i]!;
      v[i] = vNew;
      y[i] = x[i]!;
      worst = Math.max(worst, Math.abs(x[i]! - trim[i]!));
    }
    if (worst > Math.min(400, 0.02 * this.r.d.H) || !Number.isFinite(worst)) this.lost = true;
  }

  at(z: number): number {
    return sample(this.y, this.r.d.H, z);
  }

  sway(): number {
    let m = 0;
    for (let i = 0; i <= this.n; i += 1) m = Math.max(m, Math.abs(this.y[i]! - this.trim[i]!));
    return m;
  }
}
