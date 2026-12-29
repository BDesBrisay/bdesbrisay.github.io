import { describe, expect, it } from "vitest";
import { atmosphere } from "../core/atmosphere";
import { freeMolecularCd, morrisonCd, sphereDrag } from "../core/aero";
import { loopPoint, makeLoop } from "../core/bend";
import { balanceSpeed, cheapestSpeed, evaluate, sweepSpeed, integrate, pelletMass, solveStream } from "../core/fountain";
import { Lateral } from "../core/lateral";
import { PRESETS } from "../core/presets";
import { BENCH_DEFAULT, BenchHead, benchLift, evaluateBench, tuneBench } from "../core/bench";
import { buildPlan } from "../core/build";
import { coastDown, Collapse } from "../core/failure";
import { gravity } from "../core/constants";

const rel = (a: number, b: number): number => Math.abs(a - b) / Math.abs(b);
const both = Object.entries(PRESETS);

describe("environment", () => {
  it("matches published US Standard Atmosphere 1976 values", () => {
    expect(rel(atmosphere(0).rho, 1.225)).toBeLessThan(1e-3);
    expect(rel(atmosphere(11_000).p, 22_700)).toBeLessThan(2e-3);
    expect(rel(atmosphere(20_000).rho, 0.08891)).toBeLessThan(2e-3);
    expect(rel(atmosphere(50_000).rho, 1.027e-3)).toBeLessThan(5e-3);
    expect(rel(atmosphere(100_000).rho, 5.604e-7)).toBeLessThan(1e-6);
  });
  it("is continuous where the two tables join", () => {
    expect(rel(atmosphere(85_990).rho, atmosphere(86_010).rho)).toBeLessThan(0.02);
  });
  it("gives textbook sphere drag", () => {
    expect(rel(morrisonCd(0.1), 240)).toBeLessThan(0.05);
    expect(morrisonCd(1e4)).toBeGreaterThan(0.35);
    expect(morrisonCd(1e4)).toBeLessThan(0.5);
    expect(freeMolecularCd(20)).toBeGreaterThan(2);
    expect(freeMolecularCd(20)).toBeLessThan(2.2);
    expect(sphereDrag(3000, 0.05, 1e-4, 290).Kn).toBeGreaterThan(100);
  });
});

describe("turnaround loop", () => {
  it.each([[2, 2], [4, 200], [1.3, 12]])("is a smooth closed path for s=%d R=%d", (s, R) => {
    const l = makeLoop(s, R);
    const a = loopPoint(l, 0);
    const b = loopPoint(l, l.length);
    expect(a.x).toBeCloseTo(-s, 6);
    expect(b.x).toBeCloseTo(s, 6);
    expect(b.z).toBeCloseTo(0, 6);
    expect(b.tz).toBeCloseTo(-1, 6);
    const h = l.length / 5000;
    for (let i = 0; i < 5000; i += 1) {
      const p = loopPoint(l, i * h);
      const q = loopPoint(l, (i + 1) * h);
      expect(Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - h)).toBeLessThan(h * 1e-3);
    }
  });
});

describe.each(both)("%s fountain", (_name, d) => {
  const r = evaluate(d);
  it("is a working design", () => {
    expect(r.issues).toEqual([]);
    expect(r.margin).toBeCloseTo(d.reserve, 3);
  });
  it("closes vertical momentum: base thrust = all weight + anchor tension", () => {
    expect(rel(r.baseThrust, r.weightHead + r.weightTower + r.weightStream + r.anchorTension)).toBeLessThan(1e-5);
  });
  it("closes energy: beam power = drag + coupler + bend losses", () => {
    expect(rel(r.power.beam, r.power.drag + r.power.coupler + r.power.bends)).toBeLessThan(1e-5);
  });
  it("holds every metre of tower weightless", () => {
    for (let i = 0; i <= r.s.n; i += 20) {
      expect(rel(r.s.fu[i]! + r.s.fd[i]! + r.s.gas[i]!, d.mu * gravity(r.s.z[i]!))).toBeLessThan(1e-9);
    }
  });
  it("is grid-converged", () => {
    expect(rel(evaluate(d, 100).power.electric, evaluate(d, 400).power.electric)).toBeLessThan(1e-4);
  });
  it("topples below critical control gain and holds above it", () => {
    const run = (controlGain: number): Lateral => {
      const l = new Lateral({ ...r, d: { ...r.d, controlGain } });
      for (let i = 0; i < 6000; i += 1) l.step(0.02);
      return l;
    };
    const held = run(d.controlGain);
    expect(held.critical).toBeGreaterThan(0);
    expect(held.lost).toBe(false);
    expect(held.controlUse).toBeLessThan(1);
    expect(held.sway()).toBeLessThan(0.02 * d.H);
    expect(run(0.5).lost).toBe(true);
  });
});

describe("limits", () => {
  it("reduces to a ballistic throw with no tower and no losses", () => {
    const d = { ...PRESETS.full, mu: 0, pressure: 1e-12, bendLD: 1e12, mdot: 1000, auto: false, latitude: 0 };
    const s = solveStream(d);
    const work = integrate(s.n, d.H / s.n, (i) => gravity(s.z[i]!));
    expect(s.u[s.n]).toBeCloseTo(Math.sqrt(d.u0 ** 2 - 2 * work), 4);
    expect(s.w[0]).toBeCloseTo(d.u0, 4);
  });
  it("finds a cheaper launch speed that still breaks no limit", () => {
    const d = PRESETS.full;
    const best = cheapestSpeed(d, sweepSpeed(d))!;
    const r = evaluate({ ...d, u0: best.u0 });
    expect(r.issues).toEqual([]);
    expect(r.power.electric).toBeLessThanOrEqual(evaluate(d).power.electric);
  });
  it("reports a stall below escape height", () => {
    const r = evaluate({ ...PRESETS.full, u0: 1200 });
    expect(r.s.ok).toBe(false);
    expect(r.issues[0]).toMatch(/stall/);
  });
  it("critical height matches Greenhill's 7.8373 EI/w", () => {
    const r = evaluate(PRESETS.pilot);
    const at = (H: number): number => {
      const x = { ...r, d: { ...r.d, H, controlGain: 0 }, weightHead: 0, s: { ...r.s, ok: false } };
      return new Lateral({ ...x, d: { ...x.d, headMass: 0 } }).critical;
    };
    const Hc = Math.cbrt((7.8373 * r.EI) / (r.d.mu * 9.806));
    expect(at(Hc * 0.98)).toBe(0);
    expect(at(Hc * 1.02)).toBeGreaterThan(0);
  });
  it("counts pellet mass correctly", () => {
    expect(pelletMass(0.05)).toBeCloseTo(0.5138, 3);
  });
});

describe("bench rig", () => {
  const r = evaluateBench(BENCH_DEFAULT);
  it("floats where lift equals weight", () => {
    expect(r.state).toBe("floating");
    expect(rel(r.force, r.weight)).toBeLessThan(1e-6);
    expect(r.spring).toBeGreaterThan(0);
  });
  it("settles there from rest, then falls when the feed stops", () => {
    const h = new BenchHead();
    for (let i = 0; i < 6000; i += 1) h.step(0.01, r, true);
    expect(h.z).toBeCloseTo(r.floatHeight, 2);
    for (let i = 0; i < 300; i += 1) h.step(0.01, r, false);
    expect(h.z).toBeCloseTo(0.35, 3);
  });
  it("tunes to a requested height", () => {
    const u0 = tuneBench(BENCH_DEFAULT, 2);
    const t = evaluateBench({ ...BENCH_DEFAULT, u0 });
    expect(t.floatHeight).toBeCloseTo(2, 3);
    expect(benchLift(t, 2, 0)).toBeCloseTo(t.weight, 3);
  });
});

describe("construction and failure", () => {
  const r = evaluate(PRESETS.full);
  it("raises the tower through a chain of balanced states", () => {
    const plan = buildPlan(r, 12);
    for (let i = 0; i < plan.length; i += 1) {
      expect(plan[i]!.r.margin).toBeCloseTo(PRESETS.full.reserve, 1);
      if (i > 0) expect(plan[i]!.r.d.u0).toBeGreaterThan(plan[i - 1]!.r.d.u0);
    }
    expect(rel(balanceSpeed({ ...r.d, auto: false }), r.d.u0)).toBeLessThan(1e-3);
  });
  it("rides through a blackout longer with more reserve", () => {
    const a = coastDown(r).seconds;
    const b = coastDown(evaluate({ ...PRESETS.full, reserve: 2 })).seconds;
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
  });
  it("brings everything down after a stream cut", () => {
    const c = new Collapse(r, 60);
    expect(c.support(30)).toBeCloseTo(1, 9);
    let t = 0;
    while (!c.done() && t < 40_000) {
      c.step(0.05);
      t += 1;
    }
    expect(c.done()).toBe(true);
    expect(c.peakSpeed).toBeLessThan(Math.sqrt(2 * 9.81 * r.d.H));
  });
});
