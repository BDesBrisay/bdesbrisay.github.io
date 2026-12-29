type Child = Node | string | null | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<Omit<HTMLElementTagNameMap[K], "style">> & { style?: string; data?: Record<string, string>; aria?: Record<string, string> } = {}, ...kids: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { style, data, aria, ...rest } = props;
  Object.assign(el, rest);
  if (style) el.style.cssText = style;
  for (const [k, v] of Object.entries(data ?? {})) el.dataset[k] = v;
  for (const [k, v] of Object.entries(aria ?? {})) el.setAttribute(`aria-${k}`, v);
  for (const k of kids) if (k) el.append(k);
  return el;
}

export type SliderSpec = {
  id: string; label: string; min: number; max: number; log?: boolean; step?: number; fmt: (x: number) => string; hint?: string;
};

/** Range input with an optional log scale. Returns the row and a setter that does not fire `onInput`. */
export function slider(s: SliderSpec, value: number, onInput: (x: number) => void): { row: HTMLElement; set: (x: number) => void; input: HTMLInputElement } {
  const to = (x: number): number => (s.log ? Math.log(x / s.min) / Math.log(s.max / s.min) : (x - s.min) / (s.max - s.min));
  const from = (t: number): number => {
    const x = s.log ? s.min * Math.pow(s.max / s.min, t) : s.min + t * (s.max - s.min);
    if (s.step) return Math.round(x / s.step) * s.step;
    return Number(x.toPrecision(3));
  };
  const out = h("output");
  const input = h("input", { type: "range", id: s.id, min: "0", max: "1", step: "0.001" });
  const set = (x: number): void => {
    input.value = String(to(x));
    out.textContent = s.fmt(x);
    input.setAttribute("aria-valuetext", s.fmt(x));
    input.style.setProperty("--p", `${to(x) * 100}%`);
  };
  set(value);
  input.addEventListener("input", () => {
    const x = from(Number(input.value));
    out.textContent = s.fmt(x);
    input.setAttribute("aria-valuetext", s.fmt(x));
    input.style.setProperty("--p", `${Number(input.value) * 100}%`);
    onInput(x);
  });
  const row = h("div", { className: "slider", title: s.hint ?? "" }, h("label", { htmlFor: s.id }, s.label), out, input);
  return { row, set, input };
}
