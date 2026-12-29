import { MU_0 } from "./constants";

/**
 * A turnaround loop joining two parallel tubes at x = -s and x = +s. When the
 * bend radius R is larger than s the path flares outward first, making a
 * teardrop. For R = s it is a plain U-bend.
 */
export type Loop = { s: number; R: number; flare: number; angle: number; length: number; centre: number };

export function makeLoop(s: number, radius: number): Loop {
  const R = Math.max(radius, s);
  const flare = Math.acos((s + R) / (2 * R));
  const angle = Math.PI + 4 * flare;
  return { s, R, flare, angle, length: R * angle, centre: 2 * R * Math.sin(flare) };
}

/** Point and unit tangent at arc length q, measured from the top of the up tube. */
export function loopPoint(l: Loop, q: number): { x: number; z: number; tx: number; tz: number } {
  const { s, R, flare: a } = l;
  let th = Math.min(Math.max(q / R, 0), l.angle);
  if (th < a) {
    return { x: -s - R + R * Math.cos(th), z: R * Math.sin(th), tx: -Math.sin(th), tz: Math.cos(th) };
  }
  th -= a;
  const big = Math.PI + 2 * a;
  if (th <= big) {
    const phi = Math.PI + a - th;
    return { x: R * Math.cos(phi), z: l.centre + R * Math.sin(phi), tx: Math.sin(phi), tz: -Math.cos(phi) };
  }
  const r = a - (th - big);
  return { x: s + R - R * Math.cos(r), z: R * Math.sin(r), tx: -Math.sin(r), tz: -Math.cos(r) };
}

/** Speed after a bend with drag-to-lift ratio k: dv/v = -k d(theta). Holds for friction and for magnetic drag. */
export function bendExitSpeed(v: number, k: number, angle: number): number {
  return v * Math.exp(-k * angle);
}

/** Field whose magnetic pressure B^2/2mu0 on the pellet's frontal area gives m v^2 / R. */
export function bendField(m: number, v: number, R: number, d: number): number {
  return Math.sqrt((2 * MU_0 * m * v * v) / (R * ((Math.PI * d * d) / 4)));
}
