import { BENCH_DEFAULT, BenchHead, benchLift, evaluateBench, tuneBench, type Bench, type BenchResult } from "./core/bench";
import { COMMISSION_DAYS, buildAt, buildPhase, buildPlan, type BuildStep } from "./core/build";
import { clamp, TNT_TON } from "./core/constants";
import { benchEquations, towerEquations } from "./core/equations";
import { coastDown, Collapse, type Coast } from "./core/failure";
import { cheapestSpeed, evaluate, sweepSpeed, type Design, type Result, type SweepPoint } from "./core/fountain";
import { Lateral } from "./core/lateral";
import { PRESETS, type TowerScale } from "./core/presets";
import { BENCH_Y } from "./render/bench";
import type { View } from "./render/rig";
import { Stage } from "./render/stage";
import { h, slider } from "./ui/dom";
import { duration, mass, metres, percent, si, sig, speed } from "./ui/format";
import { BenchCharts, benchGroups, MathPanel, partsList, TowerCharts, towerGroups, type Group } from "./ui/panels";

type Mode = "bench" | TowerScale;
type Run = "steady" | "blackout" | "falling";
type Tab = "math" | "charts" | "build" | "test";

const DUCK_KG = 0.05;
const LANDMARKS: Array<[number, string]> = [
  [828, "Burj Khalifa"], [8849, "Everest"], [11_000, "Airliners"], [18_900, "Blood boils without a suit"],
  [38_969, "Baumgartner's jump"], [50_000, "Top of the ozone layer"], [80_000, "Meteors burn"], [100_000, "Kármán line, space"],
];
const RATE_MIN = 1e-4;

export class App {
  private readonly stage: Stage;
  private mode: Mode = "bench";
  private tab: Tab = "math";
  private view = "";

  private bench: Bench = { ...BENCH_DEFAULT };
  private br: BenchResult = evaluateBench(this.bench);
  private readonly head = new BenchHead();
  private feeding = true;
  private benchCut = Infinity;
  private spin = 0;

  private readonly designs: Record<TowerScale, Design> = { full: { ...PRESETS.full }, pilot: { ...PRESETS.pilot } };
  /** The finished design, and what is standing right now (shorter while building, slower in a blackout). */
  private full: Result = evaluate(PRESETS.full);
  private now: Result = this.full;
  private side: Lateral = new Lateral(this.full);
  private plan: BuildStep[] | null = null;
  private buildH: number | null = null;
  private building = false;
  private run: Run = "steady";
  private coast: Coast | null = null;
  private coastT = 0;
  private coastDrawn = 0;
  private collapse: Collapse | null = null;
  private points: SweepPoint[] | null = null;
  private best: SweepPoint | null = null;
  private before: Design | null = null;

  private rate = 0.25;
  private clock = 0;
  private wall = 0;
  private last = 0;
  private sideAcc = 0;
  private slowAcc = 0;
  private climber = 0;
  private ducks = false;
  private typed = "";

  private readonly sliders = new Map<string, { set: (x: number) => void; input: HTMLInputElement }>();
  private readonly design = h("aside", { id: "design", className: "panel" });
  private readonly info = h("aside", { id: "info", className: "panel" });
  private readonly infoBody = h("div", { className: "body" });
  private readonly tabs = h("div", { className: "seg" });
  private readonly stats = h("div", { className: "stats" });
  private readonly state = h("div", { className: "state" });
  private readonly issues = h("div", { className: "issues", role: "status" as never });
  private readonly views = h("div", { className: "seg views" });
  private readonly alt = h("div", { className: "alt" });
  private readonly toast = h("div", { id: "toast", role: "status" as never });
  private readonly marks = h("div", { id: "marks" });
  private readonly scaleTabs = h("div", { className: "seg" });
  private readonly timeCtl = slider(
    { id: "rate", label: "Time", min: RATE_MIN, max: 100, log: true, fmt: (x) => (Math.abs(x - 1) < 0.06 ? "real time" : x < 1 ? `${sig(1 / x, 2)}× slower` : `${sig(x, 2)}× faster`) },
    this.rate, (x) => (this.rate = Math.abs(x - 1) < 0.15 ? 1 : x),
  );
  private readonly pause = h("button", { type: "button", className: "act", textContent: "Pause" });
  private paused = false;
  private readonly math = new MathPanel();
  private readonly charts = new TowerCharts();
  private readonly benchCharts = new BenchCharts();
  private live: (() => void) | null = null;

  constructor(root: HTMLElement) {
    this.stage = new Stage(root);
    this.stage.rig.sway = (z) => (this.mode === "bench" ? 0 : this.side.at(Math.min(z, this.now.d.H)));
    const title = h("h1", { textContent: "Space Fountain" });
    let taps = 0;
    title.addEventListener("click", () => {
      taps += 1;
      if (taps % 5 === 0) this.quack();
    });
    for (const [m, label] of [["bench", "Bench rig, 3 m"], ["pilot", "Pilot, 1 km"], ["full", "Full size, 100 km"]] as const) {
      const b = h("button", { type: "button", textContent: label, data: { mode: m } });
      b.addEventListener("click", () => this.setMode(m));
      this.scaleTabs.append(b);
    }
    const open = (el: HTMLElement, other: HTMLElement, label: string): HTMLElement => {
      const b = h("button", { type: "button", className: "act toggle", textContent: label });
      b.addEventListener("click", () => {
        other.classList.remove("open");
        el.classList.toggle("open");
        if (el === this.info) this.draw();
      });
      return b;
    };
    this.pause.addEventListener("click", () => {
      this.paused = !this.paused;
      this.pause.textContent = this.paused ? "Play" : "Pause";
    });
    this.info.append(h("div", { className: "tabs" }, this.tabs), this.infoBody);
    root.append(
      this.marks,
      h("header", { className: "panel" }, title, this.scaleTabs, this.state, this.stats),
      this.design, this.info,
      h("nav", { className: "panel" }, this.views, this.alt, open(this.design, this.info, "Design"), open(this.info, this.design, "Data"), h("div", { className: "time" }, this.pause, this.timeCtl.row)),
      this.toast,
    );
    this.charts.cheapest.addEventListener("click", () => {
      if (this.best) this.edit({ u0: this.best.u0 });
    });
    this.stage.rig.onUser = () => {
      this.view = "";
      this.markViews();
    };
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        this.pause.click();
      }
      if (e.key === "h") root.classList.toggle("hide-ui");
      this.typed = (this.typed + e.key.toLowerCase()).slice(-5);
      if (this.typed === "quack") this.quack();
    });
    new ResizeObserver(() => this.draw()).observe(this.info);
  }

  start(): void {
    this.setMode("bench");
    const loop = (ms: number): void => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, (ms - this.last) / 1000);
      this.last = ms;
      if (dt > 0) this.frame(dt);
    };
    requestAnimationFrame((ms) => {
      this.last = ms;
      requestAnimationFrame(loop);
    });
  }

  // ---- State changes ----

  private setMode(m: Mode): void {
    this.mode = m;
    this.stage.setBench(m === "bench");
    for (const b of this.scaleTabs.children) (b as HTMLElement).setAttribute("aria-pressed", String((b as HTMLElement).dataset.mode === m));
    this.buildDesignPanel();
    this.buildTabs();
    if (m === "bench") {
      this.clock = 0;
      this.benchCut = Infinity;
      this.feeding = true;
      this.head.z = 0;
      this.setBench({});
      this.setRate(1);
      this.go("Rig", true);
    } else {
      this.clock = 1e4;
      this.before = null;
      this.climber = 0;
      this.edit({});
      this.setRate(1);
      this.go("Overview", true);
    }
    this.toast.classList.remove("on");
  }

  private setRate(x: number): void {
    this.rate = x;
    this.timeCtl.set(x);
  }

  private setBench(patch: Partial<Bench>): void {
    Object.assign(this.bench, patch);
    this.br = evaluateBench(this.bench);
    this.stage.bench.set(this.br);
    for (const [k, v] of Object.entries(patch)) this.sliders.get(k)?.set(v);
    this.showIssues(this.br.issues);
    this.draw();
  }

  /** Change the finished design. Anything in progress (building, blackout, collapse) is reset. */
  private edit(patch: Partial<Design>): void {
    if (this.mode === "bench") return;
    const d = this.designs[this.mode];
    Object.assign(d, patch);
    this.full = evaluate(d);
    if (d.auto) d.mdot = this.full.d.mdot;
    for (const [k, c] of this.sliders) {
      const v = d[k as keyof Design];
      if (typeof v === "number" && document.activeElement !== c.input) c.set(v);
    }
    const flow = this.sliders.get("mdot");
    if (flow) flow.input.disabled = d.auto;
    const spare = this.sliders.get("reserve");
    if (spare) spare.input.disabled = !d.auto;
    this.plan = null;
    this.points = null;
    this.buildH = null;
    this.building = false;
    this.run = "steady";
    this.coast = null;
    this.collapse = null;
    this.stand(this.full, false);
    this.draw();
  }

  /** Put a solution on screen. */
  private stand(r: Result, keepSway: boolean): void {
    const old = this.side;
    this.now = r;
    this.side = new Lateral(r);
    if ((keepSway || this.side.lost) && old.r.d.H === r.d.H) this.side.y.set(old.y);
    this.side.time = old.time;
    this.stage.tower.set(r);
    this.stage.rig.maxZ = r.d.H + r.headLoop.centre + r.headLoop.R * 1.6;
    this.showIssues(r.issues);
  }

  private setBuild(height: number): void {
    this.plan ??= buildPlan(this.full);
    this.buildH = clamp(height, this.plan[0]!.h, this.full.d.H);
    const done = this.buildH >= this.full.d.H * 0.9999;
    this.stand(done ? this.full : evaluate(buildAt(this.full, this.plan, this.buildH), 100), false);
  }

  private showIssues(list: string[]): void {
    this.issues.replaceChildren(...list.map((t) => h("p", {}, t)));
  }

  private say(text: string, ms = 5200): void {
    this.toast.textContent = text;
    this.toast.classList.add("on");
    window.clearTimeout(Number(this.toast.dataset.t));
    this.toast.dataset.t = String(window.setTimeout(() => this.toast.classList.remove("on"), ms));
  }

  private quack(): void {
    this.ducks = !this.ducks;
    this.stage.tower.pellets.duck = this.stage.bench.pellets.duck = this.ducks;
    this.say(this.ducks ? "Quack. The stream now runs on rubber ducks, and mass flow is measured in ducks per second." : "Back to steel.");
  }

  // ---- Panels ----

  private buildDesignPanel(): void {
    this.sliders.clear();
    const body = h("div", { className: "body" });
    const add = <T,>(groups: Array<Group<T>>, get: () => T, set: (p: Partial<T>) => void): void => {
      groups.forEach((g, i) => {
        const rows = g.items.map((s) => {
          const c = slider(s, get()[s.key] as number, (x) => set({ [s.key]: x } as Partial<T>));
          this.sliders.set(String(s.key), c);
          return c.row;
        });
        const kids: Node[] = [h("h2", {}, g.title), ...rows];
        if (i === 1 && this.mode !== "bench") kids.splice(1, 0, this.autoToggle());
        body.append(...kids);
      });
    };
    body.append(this.issues);
    if (this.mode === "bench") add(benchGroups, () => this.bench, (p) => this.setBench(p));
    else {
      const m = this.mode;
      add(towerGroups(m), () => this.designs[m], (p) => this.edit(p));
      const sun = slider({ id: "sun", label: "Sun height", min: -20, max: 85, step: 1, fmt: (x) => `${x}°` }, this.stage.sunAngle, (x) => this.stage.setSun(x));
      body.append(sun.row);
    }
    const reset = h("button", { type: "button", className: "act", textContent: "Reset to defaults" });
    reset.addEventListener("click", () => {
      if (this.mode === "bench") this.setBench({ ...BENCH_DEFAULT });
      else {
        Object.assign(this.designs[this.mode], PRESETS[this.mode]);
        this.buildDesignPanel();
        this.edit({});
      }
    });
    body.append(h("div", { className: "row" }, reset));
    this.design.replaceChildren(body);
  }

  private autoToggle(): HTMLElement {
    const m = this.mode as TowerScale;
    const box = h("input", { type: "checkbox", id: "auto", checked: this.designs[m].auto });
    box.addEventListener("change", () => this.edit({ auto: box.checked }));
    return h("label", { className: "check" }, box, "Solve mass flow for the spare lift");
  }

  private buildTabs(): void {
    const list: Array<[Tab, string]> = this.mode === "bench"
      ? [["math", "Math"], ["charts", "Charts"], ["build", "Parts"], ["test", "Run"]]
      : [["math", "Math"], ["charts", "Charts"], ["build", "Build"], ["test", "Break"]];
    this.tabs.replaceChildren(...list.map(([id, label]) => {
      const b = h("button", { type: "button", textContent: label, aria: { pressed: String(id === this.tab) } });
      b.addEventListener("click", () => {
        this.tab = id;
        this.buildTabs();
        this.draw(true);
      });
      return b;
    }));
    this.draw(true);
  }

  private shown: string = "";
  /** Refresh the open tab. `fresh` rebuilds its controls. */
  private draw(fresh = false): void {
    if (this.info.clientWidth === 0) return;
    const key = `${this.mode}/${this.tab}`;
    const swap = fresh || key !== this.shown;
    this.shown = key;
    const put = (el: HTMLElement): void => {
      if (swap) {
        this.infoBody.replaceChildren(el);
        this.infoBody.scrollTop = 0;
      }
    };
    if (swap) this.live = null;
    if (this.mode === "bench") {
      const r = this.br;
      if (this.tab === "math") {
        put(this.math.el);
        this.math.update(benchEquations(r));
      } else if (this.tab === "charts") {
        put(this.benchCharts.el);
        this.benchCharts.update(r, (z) => benchLift(r, z, 0));
      } else if (this.tab === "build") this.infoBody.replaceChildren(partsList(r));
      else if (swap) put(this.benchRun());
    } else if (this.tab === "math") {
      put(this.math.el);
      this.live = () => this.math.update(towerEquations(this.now, this.side.critical));
    } else if (this.tab === "charts") {
      put(this.charts.el);
      this.charts.update(this.now);
      if (!this.points) {
        this.points = sweepSpeed(this.full.d);
        this.best = cheapestSpeed(this.full.d, this.points);
      }
      this.charts.sweep(this.points, this.best, this.full.d.u0);
      this.charts.lean(this.side);
      this.live = () => this.charts.lean(this.side);
    } else if (swap) put(this.tab === "build" ? this.construction() : this.failures());
    this.live?.();
  }

  private benchRun(): HTMLElement {
    const now = h("div", { className: "big" });
    const sub = h("p", { className: "dim" });
    const feed = h("button", { type: "button", className: "act hot" });
    feed.addEventListener("click", () => {
      this.feeding = !this.feeding;
      if (this.feeding) {
        this.clock = 0;
        this.benchCut = Infinity;
      } else this.benchCut = this.clock;
    });
    const tune = h("button", { type: "button", className: "act", textContent: "Tune speed to float at 2 m" });
    tune.addEventListener("click", () => this.setBench({ u0: tuneBench(this.bench, Math.min(2, this.bench.rod * 0.9)) }));
    const add = (kg: number, label: string): HTMLElement => {
      const b = h("button", { type: "button", className: "act", textContent: label });
      b.addEventListener("click", () => this.setBench({ headMass: clamp(this.bench.headMass + kg, 0.5, 8) }));
      return b;
    };
    this.live = () => {
      now.textContent = metres(Math.round(this.head.z * 100) / 100);
      sub.textContent = `Head height now. The equations settle at ${metres(this.br.floatHeight)}.`;
      feed.textContent = this.feeding ? "Stop the feed" : "Start the feed";
    };
    return h("div", {}, now, sub, h("div", { className: "row" }, feed), h("h2", {}, "Try a load"),
      h("div", { className: "row" }, add(0.25, "Add 250 g"), add(-0.25, "Remove 250 g")), h("div", { className: "row" }, tune),
      h("p", { className: "dim" }, "Add weight and the head sinks to where the balls are faster. Stop the feed and it drops back to its rest at 0.35 m."));
  }

  private construction(): HTMLElement {
    const big = h("div", { className: "big" });
    const phase = h("h2");
    const text = h("p");
    const table = h("tbody");
    const play = h("button", { type: "button", className: "act hot" });
    play.addEventListener("click", () => {
      if (!this.full.s.ok) return;
      this.building = !this.building;
      if (this.building && (this.buildH === null || this.buildH >= this.full.d.H * 0.999)) {
        this.run = "steady";
        this.collapse = null;
        this.setBuild(0);
        this.go("Head");
      }
    });
    const pos = slider({ id: "buildH", label: "Height built", min: 0, max: 1, step: 0.001, fmt: (k) => metres(this.full.d.H * k * k) }, 1, (k) => {
      this.building = false;
      this.run = "steady";
      this.collapse = null;
      if (this.full.s.ok) this.setBuild(this.full.d.H * k * k);
    });
    const pace = slider({ id: "buildRate", label: "Building rate", min: 1, max: 1000, log: true, fmt: (x) => `${sig(x)} m a day` }, this.full.d.buildRate, (x) => {
      if (this.mode !== "bench") this.designs[this.mode].buildRate = x;
      this.full.d.buildRate = x;
    });
    this.live = () => {
      const { d } = this.full;
      const H = this.buildH ?? d.H;
      const r = this.now;
      big.textContent = `Day ${Math.round(COMMISSION_DAYS + H / d.buildRate).toLocaleString("en-US")}`;
      const p = buildPhase(H, d.H);
      phase.textContent = p.title;
      text.textContent = p.text;
      play.textContent = this.building ? "Pause building" : this.buildH !== null && H < d.H * 0.999 ? "Keep building" : "Build it from the ground";
      if (document.activeElement !== pos.input || this.building) pos.set(Math.sqrt(H / d.H));
      const rows: Array<[string, string]> = [
        ["Launch speed needed", speed(r.d.u0)], ["Electric power", si(r.power.electric, "W")], ["Tower placed", mass(d.mu * H)],
        ["Truss bays placed", Math.round(H / d.width).toLocaleString("en-US")], ["Pellets in motion", mass(r.streamMass)],
        ["Energy stored in motion", si(r.streamEnergy, "J")], ["Time to charge it at 1 GW", duration(r.streamEnergy / 1e9)],
      ];
      table.replaceChildren(...rows.map(([a, b]) => h("tr", {}, h("td", {}, a), h("td", {}, b))));
    };
    return h("div", {}, big, phase, text, h("div", { className: "row" }, play), pos.row, pace.row, h("table", {}, table),
      h("p", { className: "dim" }, "Every step is a balanced fountain at that height. Mass flow stays fixed and launch speed rises. The first 90 days are an allowance for commissioning the loop on the ground."));
  }

  private failures(): HTMLElement {
    const big = h("div", { className: "big" });
    const text = h("p");
    const table = h("tbody");
    const btn = (label: string, f: () => void, cls = "act"): HTMLButtonElement => {
      const b = h("button", { type: "button", className: cls, textContent: label });
      b.addEventListener("click", f);
      return b;
    };
    const black = btn("Black out the power", () => this.blackout(), "act hot");
    const cut = btn("Cut the stream", () => this.cut(), "act hot");
    const repair = btn("Put it back", () => {
      this.edit(this.before ?? {});
      this.before = null;
      this.setRate(1);
      this.go("Overview");
    });
    const coastTime = coastDown(this.full);
    this.live = () => {
      const r = this.full;
      const c = this.collapse;
      black.disabled = cut.disabled = this.run !== "steady" || !r.s.ok || this.now.margin < 0;
      repair.hidden = this.run === "steady" && this.before === null;
      if (this.run === "steady") {
        big.textContent = duration(coastTime.seconds);
        text.textContent = "How long this design stays up with no power. The stream is its own flywheel, and spare lift is what buys time.";
      } else if (this.run === "blackout" && this.coast) {
        big.textContent = `${duration(Math.max(0, this.coast.seconds - this.coastT))} left`;
        text.textContent = `Power is off. The stream is slowing and spare lift is down to ${percent(Math.max(0, this.now.margin))}.`;
      } else if (c) {
        const tail = c.tailAltitude();
        big.textContent = c.done() ? "All down" : `${duration(c.t)} in`;
        text.textContent = c.done()
          ? `The last piece landed ${duration(c.t)} after support was lost. Top speed on the way down was ${speed(c.peakSpeed)}.`
          : tail !== null
            ? `The end of the stream is climbing past ${metres(tail)}. Everything above it is still held up.`
            : "The last pellets have passed the head. The top is falling now.";
      }
      const rows: Array<[string, string]> = [
        ["Energy stored in the stream", si(r.streamEnergy, "J")], ["The same as TNT", `${sig(r.streamEnergy / TNT_TON)} tons`],
        ["Pellets reach the head in", duration(r.s.tu[r.s.n]!)], ["Stands alone up to", metres(Math.min(r.d.H, r.selfBuckleHeight))],
        ["Side control in use", this.side.lost ? "lost" : this.side.controlUse > 1 ? "over its limit" : percent(this.side.controlUse)],
      ];
      table.replaceChildren(...rows.map(([a, b]) => h("tr", {}, h("td", {}, a), h("td", {}, b))));
    };
    const gust = btn("Hurricane", () => this.trouble({ wind10: 55, jet: 90 }));
    const ctrl = btn("Lose side control", () => this.trouble({ controlGain: 0 }));
    const leak = btn("Leak air into the tubes", () => this.trouble({ pressure: 300, auto: false }));
    return h("div", {}, big, text, h("div", { className: "row" }, black, cut), h("div", { className: "row" }, repair), h("h2", {}, "Other trouble"),
      h("div", { className: "row" }, gust, ctrl, leak), h("table", {}, table),
      h("p", { className: "dim" }, "Falling sections are treated as separate pieces that keep any lift still passing them, then drop through the real atmosphere."));
  }

  /** Hit the standing tower with a fault, remembering the design so it can be put back. */
  private trouble(patch: Partial<Design>): void {
    if (this.mode === "bench") return;
    const before = this.before ?? { ...this.designs[this.mode] };
    const good = this.full;
    this.edit(patch);
    this.before = before;
    if ((!this.now.s.ok || this.now.margin < 0) && good.s.ok) {
      this.stand(good, false);
      this.say("The fault stops pellets reaching the head at this flow. Lift fails.");
      this.cut();
    } else this.go("Overview");
  }

  private blackout(): void {
    if (this.buildH !== null) this.edit({});
    this.coast = coastDown(this.full);
    this.coastT = 0;
    this.coastDrawn = 0;
    this.run = "blackout";
    this.setRate(this.coast.seconds > 120 ? 10 : 2);
  }

  private cut(): void {
    this.run = "falling";
    this.building = false;
    this.collapse = new Collapse(this.now);
    this.benchCut = this.clock;
    this.setRate(this.now.d.H > 20_000 ? 5 : 1);
    this.go("Overview");
  }

  // ---- Camera ----

  private viewList(): Array<[string, View, number?]> {
    if (this.mode === "bench") {
      const top = BENCH_Y + this.bench.rod;
      return [
        ["Rig", { z: top * 0.52, x: 0.15, dist: top * 1.62, yaw: 0.42, pitch: 0.08 }, 1],
        ["Launcher", { z: BENCH_Y, dist: 1.1, yaw: 0.35, pitch: 0.22 }, 0.03],
        ["Floating head", { z: BENCH_Y + this.br.floatHeight + 0.1, dist: 1.1, yaw: 0.45, pitch: 0.12 }, 0.05],
        ["Room", { z: 1.5, dist: 7, yaw: 0.75, pitch: 0.18 }, 1],
      ];
    }
    const { d, headLoop } = this.now;
    const R = headLoop.R;
    const H = d.H;
    const big = this.mode === "full";
    const k = d.width / 12;
    return [
      ["Overview", big && H > 20_000 ? { z: H * 0.5, dist: H * 1.55, yaw: 0.5, pitch: 0.03 } : { z: H * 0.5, dist: H * 1.65 + 120, yaw: 0.5, pitch: 0.02 }, 1],
      ["Ground", { z: 70 * k, dist: 420 * k, yaw: 0.75, pitch: 0.07 }, 1],
      ["Pellets", { z: (Math.round(Math.min(H * 0.5, 4000) / (4 * d.width)) * 4 + 0.42) * d.width, x: -0.2 * d.width, dist: d.width * 0.85, yaw: 0.55, pitch: 0.06 }, big ? 0.0005 : 0.003],
      ["Climber", { z: this.climber, x: d.width * 0.5, dist: d.width * 2.6, yaw: 1.25, pitch: 0.12 }, 1],
      ["Head", { z: H + headLoop.centre * 0.9, dist: R * 5.2, yaw: 0.42, pitch: 0.12 }, big ? 0.05 : 0.1],
      ["Deck", { z: H + this.stage.tower.deck.z + 1, x: this.stage.tower.deck.r * 0.05, dist: Math.max(9, R * 0.62), yaw: 0.35, pitch: 0.09 }, 1],
    ];
  }

  private go(name: string, instant = false): void {
    const v = this.viewList().find(([n]) => n === name);
    if (!v) return;
    this.view = name;
    this.stage.rig.floor = this.mode === "bench" ? 0.1 : 1.7;
    if (this.mode === "bench") this.stage.rig.maxZ = 6;
    this.stage.rig.maxDist = this.mode === "bench" ? 9 : 3e7;
    this.stage.rig.minDist = this.mode === "bench" ? 0.15 : 1;
    this.stage.rig.flyTo(v[1], instant);
    this.markViews();
  }

  private markViews(): void {
    const list = this.viewList();
    if (this.views.childElementCount !== list.length || this.views.firstElementChild?.textContent !== list[0]![0]) {
      this.views.replaceChildren(...list.map(([name]) => {
        const b = h("button", { type: "button", textContent: name });
        b.addEventListener("click", () => {
          const rate = this.viewList().find(([n]) => n === name)?.[2];
          if (rate !== undefined && this.run === "steady" && !this.building) this.setRate(rate);
                    this.go(name);
        });
        return b;
      }));
    }
    for (const b of this.views.children) b.setAttribute("aria-pressed", String(b.textContent === this.view));
  }

  // ---- Frame ----

  private frame(dt: number): void {
    const { stage } = this;
    const sim = this.paused ? 0 : dt * this.rate;
    this.wall += dt;
    this.clock += sim;
    this.slowAcc += dt;
    stage.resize();
    stage.tune(dt);
    if (this.mode === "bench") this.frameBench(sim, dt);
    else this.frameTower(sim, dt);
    stage.render(this.wall);
    if (this.slowAcc > 0.15) {
      this.slowAcc = 0;
      this.readouts();
      this.live?.();
    }
  }

  private frameBench(sim: number, dt: number): void {
    const { stage } = this;
    this.head.step(sim, this.br, this.feeding);
    this.spin += (sim * this.bench.u0) / this.bench.wheelR;
    stage.rig.update(dt);
    if (this.view === "Floating head") stage.rig.view.z += (BENCH_Y + this.head.z + 0.1 - stage.rig.view.z) * Math.min(1, dt * 4);
    const v = stage.rig.view;
    stage.bench.update({
      z: this.head.z, clock: this.clock, cut: this.benchCut, shutter: this.rate / 60, spin: this.spin,
      cam: stage.rig.cam, focusZ: v.z, dist: v.dist, pxAngle: stage.pxAngle,
    });
    if (this.marks.childElementCount) this.marks.replaceChildren();
  }

  private frameTower(sim: number, dt: number): void {
    const { stage } = this;
    const H0 = this.now.d.H;
    if (this.building && this.buildH !== null) {
      const next = this.buildH + (Math.max(this.buildH, H0 * 0.02) * 0.28 + this.full.d.H * 0.004) * (this.paused ? 0 : dt);
      this.setBuild(next);
      if (this.buildH >= this.full.d.H * 0.9999) this.building = false;
      if (this.view === "Head" || this.view === "Deck") stage.rig.shift(this.now.d.H - H0);
    }
    if (this.run === "blackout" && this.coast) {
      this.coastT += sim;
      const c = this.coast;
      if (this.coastT >= c.seconds) {
        this.cut();
        this.say("Spare lift is gone. The head sinks out of line and the stream breaks up.");
      } else if (this.coastT - this.coastDrawn > c.seconds / 60) {
        this.coastDrawn = this.coastT;
        let i = 0;
        while (i < c.t.length - 2 && c.t[i + 1]! < this.coastT) i += 1;
        const k = (this.coastT - c.t[i]!) / (c.t[i + 1]! - c.t[i]!);
        this.stand(evaluate({ ...this.full.d, auto: false, u0: c.u0[i]! + k * (c.u0[i + 1]! - c.u0[i]!) }, 80), true);
      }
    }
    if (this.collapse) {
      let left = Math.min(sim, 3);
      while (left > 1e-9 && !this.collapse.done()) {
        const step = Math.min(0.1, left);
        this.collapse.step(step);
        left -= step;
      }
    } else if (this.now.s.ok) {
      this.sideAcc += Math.min(sim, 2);
      const step = this.sideAcc > 0.5 ? 0.05 : 0.02;
      while (this.sideAcc >= step) {
        this.side.step(step);
        this.sideAcc -= step;
      }
      if (this.side.lost || (this.now.margin < 0 && this.buildH === null)) {
        const lean = Math.abs(this.side.trim[this.side.n]!);
        this.say(this.side.lost ? (lean > 0.3 * this.now.d.H ? `Balancing this wind would take a lean of ${metres(lean)}. The tower goes over.` : "Side control lost. The tower topples and the stream breaks out.") : "Not enough lift. The head comes down.");
        this.cut();
      }
    } else if (this.run === "steady") {
      this.run = "falling";
    }

    // Climber: 300 km/h, up and back.
    const span = Math.max(1, this.now.d.H - 60);
    const trip = ((this.clock - 1e4) * 83.3) % (2 * span);
    const lift = 20 + (trip < span ? trip : 2 * span - trip);
    const moved = lift - this.climber;
    this.climber = lift;
    if (this.view === "Climber") stage.rig.shift(moved);
    stage.rig.update(dt);

    const v = stage.rig.view;
    stage.tower.update({
      sway: (z) => this.side.at(Math.min(z, this.now.d.H)), cam: stage.rig.cam, focusZ: v.z, dist: v.dist, pxAngle: stage.pxAngle,
      clock: this.clock, cut: this.collapse ? this.benchCut : Infinity, shutter: this.rate / 60, climberZ: this.climber,
      time: this.wall, sunUp: stage.sunUp, collapse: this.collapse,
    });
    this.placeMarks();
  }

  private placeMarks(): void {
    const { stage } = this;
    const v = stage.rig.view;
    const H = this.now.d.H;
    const list = v.dist > 700 && !this.collapse ? LANDMARKS.filter(([z]) => z <= H * 1.02) : [];
    if (this.marks.childElementCount !== list.length) this.marks.replaceChildren(...list.map(([z, t]) => h("span", {}, `${metres(z)}  ${t}`)));
    const used: number[] = [];
    list.forEach(([z], i) => {
      const el = this.marks.children[i] as HTMLElement;
      const p = stage.project(this.side.at(z), z, 0);
      const ok = p !== null && !used.some((y) => Math.abs(y - p.y) < 19);
      el.style.visibility = ok ? "visible" : "hidden";
      if (p && ok) {
        used.push(p.y);
        el.style.transform = `translate(${(p.x + 9).toFixed(1)}px, ${(p.y - 7).toFixed(1)}px)`;
      }
    });
  }

  private readouts(): void {
    let color = "var(--ok)";
    let word: string;
    let items: Array<[string, string]>;
    const flow = (kg: number): string => (this.ducks ? `${Math.round(kg / DUCK_KG).toLocaleString("en-US")} ducks/s` : `${mass(kg)}/s`);
    if (this.mode === "bench") {
      const r = this.br;
      word = !this.feeding ? "Feed off" : this.head.z > 0.36 ? "Floating" : "On its rest";
      if (word !== "Floating") color = "var(--warn)";
      items = [["Head height", metres(Math.round(this.head.z * 100) / 100)], ["Lift", si(benchLift(r, this.head.z, 0) * (this.feeding ? 1 : 0), "N")], ["Motor power", si(this.feeding ? r.electric : 0, "W")], ["Ball flow", flow(r.mdot)], ["Launch speed", speed(r.b.u0)]];
    } else {
      const r = this.now;
      const falling = this.run === "falling";
      word = falling ? "Falling" : !r.s.ok ? "Cannot reach" : this.run === "blackout" ? "Coasting" : this.building ? "Building" : r.issues.length ? "Standing, over a limit" : "Standing";
      if (falling || !r.s.ok) color = "var(--bad)";
      else if (this.run === "blackout" || r.issues.length) color = "var(--warn)";
      items = [["Height", metres(r.d.H)], ["Spare lift", r.s.ok && !falling ? percent(r.margin) : "none"], ["Electric power", si(falling || this.run === "blackout" ? 0 : r.power.electric, "W")], ["Mass flow", flow(r.d.mdot)], ["Launch speed", speed(r.d.u0)]];
    }
    this.state.style.setProperty("--c", color);
    this.state.textContent = word;
    this.stats.replaceChildren(...items.map(([a, b]) => h("div", {}, h("span", {}, a), h("b", {}, b))));
    const cam = this.stage.rig.cam.position.y;
    this.alt.replaceChildren(metres(Math.max(0, cam)), h("span", {}, `Camera, ${Math.round(this.stage.fps)} fps`));
  }
}
