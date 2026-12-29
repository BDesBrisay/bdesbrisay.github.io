import katex from "katex";
import { BENCH_DEFAULT, evaluateBench, type Bench, type BenchResult } from "../core/bench";
import type { Equation } from "../core/equations";
import type { Design, Result, SweepPoint } from "../core/fountain";
import type { Lateral } from "../core/lateral";
import type { TowerScale } from "../core/presets";
import { bars, Chart } from "./chart";
import { h, type SliderSpec } from "./dom";
import { mass, metres, percent, si, sig, speed } from "./format";

const UP = "#e76624";
const DOWN = "#338ced";

type NumKey<T> = { [K in keyof T]: T[K] extends number ? K : never }[keyof T];
export type Group<T> = { title: string; items: Array<SliderSpec & { key: NumKey<T> }> };

export function towerGroups(scale: TowerScale): Array<Group<Design>> {
  const full = scale === "full";
  return [
    {
      title: "Tower",
      items: [
        { key: "H", id: "H", label: "Height", min: full ? 10_000 : 200, max: full ? 200_000 : 5000, log: true, fmt: metres },
        { key: "headMass", id: "headMass", label: "Head and payload", min: full ? 1e5 : 2000, max: full ? 1e7 : 2e5, log: true, fmt: mass },
        { key: "mu", id: "mu", label: "Tower mass per metre", min: 20, max: 600, log: true, fmt: (x) => `${sig(x)} kg/m` },
        { key: "width", id: "width", label: "Tower width", min: full ? 6 : 2, max: full ? 30 : 10, step: 0.5, fmt: metres },
      ],
    },
    {
      title: "Pellet stream",
      items: [
        { key: "u0", id: "u0", label: "Launch speed", min: full ? 800 : 80, max: full ? 9000 : 1500, log: true, fmt: speed },
        { key: "reserve", id: "reserve", label: "Spare lift", min: 0.05, max: 5, log: true, fmt: percent, hint: "Extra push at the head, held as tension in the tower" },
        { key: "mdot", id: "mdot", label: "Mass flow", min: full ? 2000 : 100, max: full ? 200_000 : 20_000, log: true, fmt: (x) => `${mass(x)}/s` },
        { key: "pelletD", id: "pelletD", label: "Pellet diameter", min: 0.02, max: 0.3, log: true, fmt: (x) => `${sig(x * 1000)} mm` },
        { key: "pairs", id: "pairs", label: "Lanes", min: 1, max: 8, step: 1, fmt: (x) => `${x} up, ${x} down` },
      ],
    },
    {
      title: "Machinery",
      items: [
        { key: "pressure", id: "pressure", label: "Gas left in the tubes", min: 1e-4, max: 1e5, log: true, fmt: (x) => si(x, "Pa") },
        { key: "couplerEff", id: "couplerEff", label: "Coupler efficiency", min: 0.8, max: 0.999, step: 0.001, fmt: percent },
        { key: "bendLD", id: "bendLD", label: "Bend lift-to-drag", min: 50, max: 30_000, log: true, fmt: (x) => `${sig(x)} : 1` },
        { key: "bendR", id: "bendR", label: "Head loop radius", min: full ? 50 : 4, max: full ? 600 : 40, log: true, fmt: metres },
        { key: "accelEff", id: "accelEff", label: "Accelerator efficiency", min: 0.5, max: 0.99, step: 0.01, fmt: percent },
        { key: "heatShare", id: "heatShare", label: "Losses heating pellets", min: 0.01, max: 1, log: true, fmt: percent },
      ],
    },
    {
      title: "Weather and control",
      items: [
        { key: "wind10", id: "wind10", label: "Surface wind", min: 0, max: 60, step: 1, fmt: (x) => `${x} m/s` },
        { key: "jet", id: "jet", label: "Jet stream", min: 0, max: 110, step: 1, fmt: (x) => `${x} m/s` },
        { key: "controlGain", id: "controlGain", label: "Side-control gain", min: 0, max: 10, step: 0.1, fmt: (x) => `${sig(x)} × critical`, hint: "Below 1 the tower topples" },
        { key: "latitude", id: "latitude", label: "Latitude", min: 0, max: 80, step: 1, fmt: (x) => `${x}°` },
      ],
    },
  ];
}

export const benchGroups: Array<Group<Bench>> = [
  {
    title: "Launcher",
    items: [
      { key: "u0", id: "b-u0", label: "Launch speed", min: 3, max: 20, step: 0.1, fmt: speed },
      { key: "rate", id: "b-rate", label: "Balls per second", min: 1, max: 80, step: 1, fmt: (x) => sig(x) },
      { key: "ballD", id: "b-ballD", label: "Ball diameter", min: 0.006, max: 0.03, step: 0.001, fmt: (x) => `${sig(x * 1000)} mm steel` },
      { key: "wheelR", id: "b-wheelR", label: "Wheel radius", min: 0.05, max: 0.14, step: 0.005, fmt: metres },
      { key: "motorEff", id: "b-motorEff", label: "Motor and wheel efficiency", min: 0.1, max: 0.9, step: 0.01, fmt: percent },
    ],
  },
  {
    title: "Floating head",
    items: [
      { key: "headMass", id: "b-headMass", label: "Head and weights", min: 0.5, max: 8, step: 0.05, fmt: mass },
      { key: "friction", id: "b-friction", label: "Bend friction", min: 0, max: 0.3, step: 0.005, fmt: (x) => sig(x) },
      { key: "bendR", id: "b-bendR", label: "Bend radius", min: 0.11, max: 0.3, step: 0.01, fmt: metres },
      { key: "rod", id: "b-rod", label: "Guide rod length", min: 1, max: 5, step: 0.1, fmt: metres },
    ],
  },
];

const texCache = new Map<string, string>();
/** Equations render as native MathML, so no math fonts or styles are shipped. */
function tex(src: string): string {
  let out = texCache.get(src);
  if (out === undefined) {
    out = katex.renderToString(src, { output: "mathml", displayMode: true, throwOnError: false });
    texCache.set(src, out);
  }
  return out;
}

export class MathPanel {
  readonly el = h("div");
  private rows: Array<{ value: HTMLElement; note: HTMLElement }> = [];
  private key = "";
  update(list: Equation[]): void {
    const key = list.map((e) => e.tex).join();
    if (key !== this.key) {
      this.key = key;
      this.rows = [];
      this.el.replaceChildren(...list.map((e) => {
        const value = h("b");
        const note = h("p");
        this.rows.push({ value, note });
        const eq = h("div", { className: "tex" });
        eq.innerHTML = tex(e.tex);
        return h("section", { className: "eq" }, h("header", {}, h("h3", {}, e.title), value), eq, note);
      }));
    }
    list.forEach((e, i) => {
      this.rows[i]!.value.textContent = e.value;
      this.rows[i]!.note.textContent = e.note;
    });
  }
}

export class TowerCharts {
  readonly el = h("div");
  private readonly speed = new Chart();
  private readonly lift = new Chart();
  private readonly cost = new Chart();
  private readonly shape = new Chart();
  private readonly losses = h("div");
  readonly cheapest = h("button", { type: "button", className: "act hot", textContent: "Use the cheapest working speed" });

  constructor() {
    this.el.append(this.speed.el, this.lift.el, h("h2", {}, "Where the power goes"), this.losses, this.cost.el, h("div", { className: "row" }, this.cheapest), this.shape.el);
  }
  update(r: Result): void {
    const { s, d } = r;
    const km = d.H >= 3000;
    const fx = (z: number): string => (km ? sig(z / 1000) : sig(z));
    const x = `Altitude (${km ? "km" : "m"})`;
    const pts = (a: Float64Array): Array<[number, number]> => (s.ok ? Array.from({ length: 101 }, (_, i) => [s.z[2 * i]!, a[2 * i]!]) : []);
    const fast = d.u0 > 2000;
    this.speed.draw({ title: "Pellet speed", x, y: fast ? "km/s" : "m/s", fx, fy: (v) => (fast ? sig(v / 1000) : sig(v)), series: [{ name: "Rising", color: UP, pts: pts(s.u) }, { name: "Falling", color: DOWN, pts: pts(s.w) }] });
    this.lift.draw({ title: "Lift per metre of tower", note: "Together the two streams match the tower's own weight at every height.", x, y: "N/m", fx, fy: (v) => sig(v), series: [{ name: "From rising stream", color: UP, pts: pts(s.fu) }, { name: "From falling stream", color: DOWN, pts: pts(s.fd) }] });
    const p = r.power;
    this.losses.replaceChildren(bars([
      { name: "Couplers", value: p.coupler, label: si(p.coupler, "W") }, { name: "Head and base bends", value: p.bends, label: si(p.bends, "W") },
      { name: "Accelerator waste heat", value: p.accel, label: si(p.accel, "W") }, { name: "Gas drag", value: p.drag, label: si(p.drag, "W") },
    ]));
  }
  sweep(points: SweepPoint[], best: SweepPoint | null, u0: number): void {
    this.cheapest.disabled = !best;
    const top = Math.max(...points.map((p) => p.electric), 1);
    const [k, unit] = top > 1e9 ? [1e9, "GW"] : [1e6, "MW"];
    this.cost.draw({
      title: "Electric power against launch speed", x: "Launch speed (m/s)", y: unit, fx: (v) => sig(v), fy: (v) => sig(v / k),
      note: best ? `Slow streams are heavy and fast ones lose more. The cheapest speed that breaks no limit is ${speed(best.u0)}.` : "No speed meets every limit with these settings.",
      series: [{ name: "Power", color: UP, pts: points.map((p) => [p.u0, p.electric]) }], mark: { x: u0, label: "this design" },
    });
  }
  lean(l: Lateral): void {
    const km = l.r.d.H >= 3000;
    const line = (a: Float64Array): Array<[number, number]> => Array.from(a, (y, i) => [i * l.dz, y]);
    this.shape.draw({
      title: "Sideways lean, live", note: "The tower leans into the wind so that its weight balances the push. Negative is upwind.",
      x: `Altitude (${km ? "km" : "m"})`, y: "m", fx: (z) => (km ? sig(z / 1000) : sig(z)), fy: (v) => sig(v),
      series: [{ name: "Now", color: UP, pts: line(l.y) }, { name: "Balance line", color: DOWN, pts: line(l.trim), dash: true }],
    });
  }
}

export class BenchCharts {
  readonly el = h("div");
  private readonly lift = new Chart();
  private readonly map = new Chart();
  constructor() {
    this.el.append(this.lift.el, this.map.el, h("p", { className: "dim" }, "Copy the second curve and plot your measured heights on it. If they fall below the line, raise the bend friction until the two agree."));
  }
  update(r: BenchResult, lift: (z: number) => number): void {
    const n = 60;
    const zs = Array.from({ length: n + 1 }, (_, i) => (i / n) * r.b.rod);
    this.lift.draw({
      title: "Lift against head height", note: "The head floats where lift crosses its weight.", x: "Height (m)", y: "N", fx: (v) => sig(v), fy: (v) => sig(v),
      series: [{ name: "Lift", color: UP, pts: zs.map((z) => [z, lift(z)]) }, { name: "Head weight", color: DOWN, pts: zs.map((z) => [z, r.weight]), dash: true }],
      ...(r.state === "floating" ? { mark: { x: r.floatHeight, label: metres(r.floatHeight) } } : {}),
    });
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 50; i += 1) {
      const u0 = 4 + i * 0.24;
      pts.push([u0, evaluateBench({ ...r.b, u0 }).floatHeight]);
    }
    this.map.draw({ title: "Predicted float height", x: "Launch speed (m/s)", y: "m", fx: (v) => sig(v), fy: (v) => sig(v), series: [{ name: "Float height", color: UP, pts }], mark: { x: r.b.u0, label: "now" } });
  }
}

/** Parts and assembly for the bench rig, sized from the current settings. */
export function partsList(r: BenchResult): HTMLElement {
  const { b } = r;
  const mm = (x: number): string => `${Math.round(x * 1000)} mm`;
  const motor = Math.ceil((r.electric * 1.5) / 2 / 10) * 10;
  const rows: Array<[string, string]> = [
    [`Steel bearing balls, ${mm(b.ballD)}`, `${Math.ceil((r.ballsNeeded * 1.3) / 10) * 10}`],
    [`Clear polycarbonate tube, ${mm(b.ballD * 1.24)} bore`, `2 × ${mm(b.rod + 0.1)}`],
    ["8 mm hardened steel rod", `2 × ${mm(b.rod + 0.44)}`],
    ["LM8UU linear bearings", "4"],
    [`Rubber-faced wheels, ${mm(b.wheelR * 2)}`, "2"],
    [`Motors, ${motor} W, geared for ${sig(r.rpm)} rpm`, "2"],
    [`Smooth 180° bend, ${mm(b.bendR)} radius`, "1"],
    ["40 mm aluminium extrusion", `${Math.ceil(4 * (b.rod + 0.95) + 12 * (b.bendR + 0.3) + 2)} m`],
    ["Polycarbonate guard panels, 4 mm", "4 sides"],
    ["Hopper, feed gate, emergency stop", "1 each"],
    ["Slotted weights, 250 g", "8"],
  ];
  const steps = [
    "Build the frame and hang the two rods from the top beam with a plumb line. A lean makes the bearings stick.",
    "Fit the bend to its bearing carriage and weigh it. Enter that weight as the head mass.",
    "Mount the wheels so a ball is squeezed by about 8% of its width. Spin them opposite ways at the same speed.",
    "Close the guard. Fire single balls, film them against the scale, and read launch speed from the video.",
    "Feed slowly and raise the rate until the head lifts off its rest.",
    "Step the wheel speed and note each float height. Compare with the predicted curve.",
  ];
  return h("div", {},
    h("p", {}, `${mass(b.headMass)} floating at ${metres(r.floatHeight)} on about ${si(r.electric, "W")}. Sizes follow the sliders.`),
    h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Part"), h("th", {}, "Quantity"))), h("tbody", {}, ...rows.map(([a, q]) => h("tr", {}, h("td", {}, a), h("td", {}, q))))),
    h("h2", {}, "Build order"), h("ol", {}, ...steps.map((t) => h("li", {}, t))),
    h("div", { className: "issues" }, h("p", {}, `Each ball carries ${sig(0.5 * r.ball * b.u0 * b.u0)} J, which can injure an eye. Wear eye protection and never run it with the guard open.`)),
  );
}
export { BENCH_DEFAULT };
