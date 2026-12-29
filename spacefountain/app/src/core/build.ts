import { balanceSpeed, evaluate, type Design, type Result } from "./fountain";

export type BuildStep = { h: number; day: number; r: Result };

export const COMMISSION_DAYS = 90;

/**
 * Raising sequence. The head loop is built on the ground, the stream is
 * started, and the tower grows by slipping new bays in at the base. Mass flow
 * stays at the design value while launch speed is turned up to hold the same
 * reserve, so every step is an equilibrium of the full model.
 */
export function buildPlan(final: Result, steps = 40): BuildStep[] {
  const d = final.d;
  const out: BuildStep[] = [];
  const hMin = Math.max(2 * d.width, 0.002 * d.H);
  for (let i = 0; i <= steps; i += 1) {
    const h = hMin + (d.H - hMin) * Math.pow(i / steps, 1.6);
    const at: Design = { ...d, H: h, auto: false };
    const u0 = i === steps ? d.u0 : balanceSpeed(at, 40);
    out.push({ h, day: COMMISSION_DAYS + h / d.buildRate, r: evaluate({ ...at, u0 }, 80) });
  }
  return out;
}

/** Design at an arbitrary height, with launch speed read off the plan. */
export function buildAt(final: Result, plan: BuildStep[], h: number): Design {
  let i = 0;
  while (i < plan.length - 2 && plan[i + 1]!.h < h) i += 1;
  const a = plan[i]!;
  const b = plan[i + 1]!;
  const k = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  return { ...final.d, H: Math.max(h, plan[0]!.h), u0: a.r.d.u0 + k * (b.r.d.u0 - a.r.d.u0), auto: false };
}

export function buildPhase(h: number, H: number): { title: string; text: string } {
  if (h >= H * 0.999) return { title: "Topped out", text: "Slip-forming stops. The base clamps lock and the climbers start carrying payload." };
  if (h < 100) return { title: "Head lift-off", text: "The stream runs through the loop on the ground until its push beats the head's weight. The first bays go in underneath." };
  if (h < 12_000) return { title: "Through the weather", text: "New bays slip in at the base while the head climbs through the jet stream. Side control is busiest here." };
  if (h < 50_000) return { title: "Stratosphere", text: "The head is above the wind. Each new metre adds weight, so launch speed keeps creeping up." };
  return { title: "Edge of space", text: "Air around the head is almost gone. Radiators take over from convection for cooling." };
}
