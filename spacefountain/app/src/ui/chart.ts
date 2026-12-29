import { h } from "./dom";

export type Series = { name: string; color: string; pts: Array<[number, number]>; dash?: boolean };
export type ChartSpec = {
  title: string; note?: string; x: string; y: string; fx: (v: number) => string; fy: (v: number) => string;
  series: Series[]; mark?: { x: number; label: string }; zeroY?: boolean;
};

const NS = "http://www.w3.org/2000/svg";
function s(tag: string, a: Record<string, string | number>, text?: string): SVGElement {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v));
  if (text !== undefined) el.textContent = text;
  return el;
}

function ticks(lo: number, hi: number, n: number): number[] {
  const raw = (hi - lo) / n || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/** Line chart with crosshair, keyboard-free hover and a copyable data table. */
export class Chart {
  readonly el = h("figure", { className: "chart" });
  private readonly svg = document.createElementNS(NS, "svg");
  private readonly tip = h("div", { className: "tip" });
  private readonly cap = h("figcaption");
  private readonly legend = h("div", { className: "legend" });
  private spec: ChartSpec | null = null;
  private map: ((x: number) => number) | null = null;
  private unmap: ((px: number) => number) | null = null;
  private my: ((y: number) => number) | null = null;

  constructor() {
    const copy = h("button", { type: "button", className: "link", textContent: "Copy data" });
    copy.addEventListener("click", () => {
      void navigator.clipboard.writeText(this.csv()).then(() => {
        copy.textContent = "Copied";
        setTimeout(() => (copy.textContent = "Copy data"), 1200);
      }).catch(() => (copy.textContent = "Copy blocked"));
    });
    const plot = h("div", { className: "plot" });
    this.svg.setAttribute("role", "img");
    plot.append(this.svg, this.tip);
    this.el.append(h("div", { className: "chart-head" }, this.cap, copy), this.legend, plot);
    this.svg.addEventListener("pointermove", (e) => this.hover(e));
    this.svg.addEventListener("pointerleave", () => {
      this.tip.style.opacity = "0";
      this.svg.querySelector(".cross")?.remove();
    });
  }

  csv(): string {
    const sp = this.spec;
    if (!sp) return "";
    const first = sp.series[0]!;
    const rows = [[sp.x, ...sp.series.map((q) => `${q.name} (${sp.y})`)].join(",")];
    first.pts.forEach(([x], i) => rows.push([x, ...sp.series.map((q) => q.pts[i]?.[1] ?? "")].join(",")));
    return rows.join("\n");
  }

  draw(spec: ChartSpec): void {
    this.spec = spec;
    this.cap.replaceChildren(h("b", {}, spec.title), ...(spec.note ? [h("span", {}, spec.note)] : []));
    this.legend.replaceChildren(...(spec.series.length > 1 ? spec.series.map((q) => h("span", {}, h("i", { style: `background:${q.color}` }), q.name)) : []));
    const W = Math.max(220, this.svg.parentElement!.clientWidth);
    const H = 190;
    const m = { l: 58, r: 12, t: 10, b: 34 };
    this.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    this.svg.setAttribute("height", String(H));
    this.svg.setAttribute("aria-label", `${spec.title}. ${spec.y} against ${spec.x}.`);
    const all = spec.series.flatMap((q) => q.pts);
    if (all.length === 0) {
      this.svg.replaceChildren(s("text", { x: W / 2, y: H / 2, "text-anchor": "middle" }, "No working design here"));
      return;
    }
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of all) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (spec.zeroY !== false) y0 = Math.min(0, y0);
    if (y1 - y0 < 1e-9) y1 = y0 + 1;
    y1 += (y1 - y0) * 0.06;
    if (y0 < 0) y0 -= (y1 - y0) * 0.04;
    const X = (this.map = (x) => m.l + ((x - x0) / (x1 - x0 || 1)) * (W - m.l - m.r));
    this.unmap = (p) => x0 + ((p - m.l) / (W - m.l - m.r)) * (x1 - x0);
    const Y = (this.my = (y) => H - m.b - ((y - y0) / (y1 - y0)) * (H - m.t - m.b));
    const kids: SVGElement[] = [];
    for (const v of ticks(y0, y1, 4)) {
      kids.push(s("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v === 0 ? "axis" : "grid" }), s("text", { x: m.l - 7, y: Y(v) + 4, "text-anchor": "end" }, spec.fy(v)));
    }
    for (const v of ticks(x0, x1, Math.max(3, Math.floor(W / 90)))) {
      if (X(v) > W - 20 && X(v) > W - m.r) continue;
      kids.push(s("text", { x: Math.min(X(v), W - m.r - 12), y: H - 17, "text-anchor": "middle" }, spec.fx(v)));
    }
    kids.push(s("text", { x: (m.l + W - m.r) / 2, y: H - 3, "text-anchor": "middle", class: "ax" }, spec.x));
    if (spec.mark && spec.mark.x >= x0 && spec.mark.x <= x1) {
      const px = X(spec.mark.x);
      const right = px > W * 0.6;
      kids.push(s("line", { x1: px, x2: px, y1: m.t, y2: H - m.b, class: "mark" }), s("text", { x: px + (right ? -5 : 5), y: m.t + 10, "text-anchor": right ? "end" : "start", class: "ax" }, spec.mark.label));
    }
    for (const q of spec.series) {
      const d = q.pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("");
      kids.push(s("path", { d, fill: "none", stroke: q.color, "stroke-width": 2, "stroke-linejoin": "round", ...(q.dash ? { "stroke-dasharray": "5 4" } : {}) }));
    }
    kids.push(s("rect", { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: "transparent" }));
    this.svg.replaceChildren(...kids);
  }

  private hover(e: PointerEvent): void {
    const { spec, map, unmap, my } = this;
    if (!spec || !map || !unmap || !my) return;
    const box = this.svg.getBoundingClientRect();
    const x = unmap(e.clientX - box.left);
    const g = s("g", { class: "cross" });
    const lines: HTMLElement[] = [];
    let at = 0;
    for (const q of spec.series) {
      let best = q.pts[0];
      for (const p of q.pts) if (best && Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
      if (!best) continue;
      at = best[0];
      g.append(s("circle", { cx: map(best[0]), cy: my(best[1]), r: 4, fill: q.color, stroke: "#14181d", "stroke-width": 2 }));
      lines.push(h("div", {}, h("i", { style: `background:${q.color}` }), `${q.name} `, h("b", {}, spec.fy(best[1]))));
    }
    g.prepend(s("line", { x1: map(at), x2: map(at), y1: 10, y2: 156, class: "grid" }));
    this.svg.querySelector(".cross")?.remove();
    this.svg.append(g);
    this.tip.replaceChildren(h("div", { className: "dim" }, spec.fx(at)), ...lines);
    const px = map(at);
    this.tip.style.cssText = `opacity:1;${px > box.width / 2 ? `right:${box.width - px + 10}px` : `left:${px + 10}px`}`;
  }
}

/** Horizontal bars, largest first. */
export function bars(rows: Array<{ name: string; value: number; label: string }>): HTMLElement {
  const top = Math.max(...rows.map((r) => r.value), 1e-9);
  return h("div", { className: "bars" }, ...[...rows].sort((a, b) => b.value - a.value).map((r) =>
    h("div", { className: "bar" }, h("span", {}, r.name), h("b", {}, r.label), h("i", { style: `width:${Math.max(0.6, (r.value / top) * 100)}%` }))));
}
