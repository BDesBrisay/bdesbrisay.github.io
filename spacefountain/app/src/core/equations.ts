import { duration, mass, metres, percent, si, sig, speed } from "../ui/format";
import type { BenchResult } from "./bench";
import type { Result } from "./fountain";

export type Equation = { title: string; tex: string; value: string; note: string };

export function towerEquations(r: Result, critical: number): Equation[] {
  const { d, s } = r;
  return [
    {
      title: "Push on the head", tex: "F=\\dot m\\,(u_H+w_H)", value: si(r.liftHead, "N"),
      note: `${mass(d.mdot)}/s arrives at ${speed(s.u[s.n]!)} and leaves at ${speed(s.wHeadOut)}. The head weighs ${si(r.weightHead, "N")}.`,
    },
    {
      title: "Rising stream", tex: "u\\,\\frac{du}{dz}=-g(z)-\\frac{f_u\\,u}{\\dot m}-\\frac{D(u)}{m}", value: `${speed(d.u0)} → ${speed(s.u[s.n]!)}`,
      note: "Pellets slow through gravity, the lift they hand to the tower, and leftover gas in the tube.",
    },
    {
      title: "Falling stream", tex: "w\\,\\frac{dw}{dz}=-g(z)-\\frac{f_d\\,w}{\\dot m}+\\frac{D(w)}{m}", value: `${speed(s.wHeadOut)} → ${speed(s.w[0]!)}`,
      note: "Pushing pellets down faster than gravity pushes the tower up, so the falling stream lifts too.",
    },
    {
      title: "Weightless tower", tex: "f_u+f_d=\\mu\\,g(z),\\quad f_d\\,w=\\eta_c\\,f_u\\,u", value: `${si(s.fu[0]!, "N/m")} + ${si(s.fd[0]!, "N/m")}`,
      note: "Couplers hold up each metre where it stands. Power braked out of the rising stream drives the falling one.",
    },
    {
      title: "Whole-system check", tex: "\\dot m(u_0+w_0)=W_{head}+W_{tower}+W_{stream}+T", value: si(r.baseThrust, "N"),
      note: `The ground pushes back with exactly the weight of everything above it plus ${si(r.anchorTension, "N")} of spare tension.`,
    },
    {
      title: "Electric power", tex: "P=\\frac{\\dot m\\,(u_0^2-w_b^2)}{2\\,\\eta_a}", value: si(r.power.electric, "W"),
      note: `The stream circulates, so you pay only for losses. ${si(r.streamEnergy, "J")} stays stored in motion.`,
    },
    {
      title: "Bend loss", tex: "v_{out}=v_{in}\\,e^{-\\theta/(L/D)}", value: si(r.power.bends, "W"),
      note: `The head loop turns pellets through ${sig((r.headLoop.angle * 180) / Math.PI)}° because it flares wider than the tower.`,
    },
    {
      title: "Bend magnets", tex: "\\frac{B^2}{2\\mu_0}\\cdot\\frac{\\pi d^2}{4}=\\frac{m\\,u_H^2}{R}", value: si(r.bendField, "T"),
      note: `Each pellet pulls ${sig(r.bendG)} g around a ${metres(d.bendR)} radius.`,
    },
    {
      title: "Gas drag in the tube", tex: "D=\\tfrac12\\rho v^2 C_D(Re,M,Kn)\\,\\frac{\\pi d^2}{4}", value: si(r.power.drag, "W"),
      note: `At ${si(d.pressure, "Pa")} the gas is so thin that molecules hit pellets one at a time.`,
    },
    {
      title: "Pellet temperature", tex: "\\varepsilon\\sigma A\\,(T^4-T_0^4)=\\dot Q", value: `${sig(r.pelletTemp)} K`,
      note: "Pellets can only cool by glowing. Iron stops being magnetic at 1043 K.",
    },
    {
      title: "Self-buckling height", tex: "H_{cr}=\\left(\\frac{7.837\\,EI}{w}\\right)^{1/3}", value: metres(r.selfBuckleHeight),
      note: "Taller than this, the truss cannot stay upright without active side control, however strong the stream is.",
    },
    {
      title: "Sideways motion", tex: "m\\ddot y+EI\\,y''''+(P\\,y')'=q_{wind}+q_{ctrl}", value: critical > 0 ? `doubles in ${duration(Math.LN2 / Math.sqrt(critical))}` : "stable",
      note: "Bending the stream costs a side push equal to its momentum flow. Moving pellets carry weight but give no sideways stiffness.",
    },
    {
      title: "Earth's rotation", tex: "f_C=2\\,\\Omega\\,\\dot m\\cos\\varphi", value: si(r.coriolisPerMetre, "N/m"),
      note: "The rising stream is pushed west and the falling one east. The pushes cancel and leave a small twist.",
    },
  ];
}

export function benchEquations(r: BenchResult): Equation[] {
  return [
    {
      title: "Lift on the bend", tex: "F=\\dot m\\,u(h)\\,(1+e^{-k\\pi})", value: si(r.force, "N"),
      note: `${sig(r.b.rate)} balls a second arrive at ${speed(r.uAt)} and leave at ${speed(r.wAt)}.`,
    },
    {
      title: "Float height", tex: "F(h^*)=M g", value: metres(r.floatHeight),
      note: "Higher up the balls are slower, so lift fades. That makes the height self-correcting.",
    },
    {
      title: "Ball in flight", tex: "u\\,\\frac{du}{dz}=-g-\\frac{\\rho\\,C_D(Re)\\,\\pi d^2 u^2}{8m}", value: `${speed(r.b.u0)} → ${speed(r.uAt)}`,
      note: "Real sea-level air with the measured drag curve for a sphere.",
    },
    {
      title: "Lift on a moving head", tex: "F=\\frac{\\dot m\\,(u-\\dot h)^2}{u}\\,(1+e^{-k\\pi})", value: `${si(r.spring, "N/m")} spring`,
      note: "A head moving up runs from the balls and loses lift. This damps the bounce.",
    },
    {
      title: "Friction in the bend", tex: "v_{out}=v_{in}\\,e^{-k\\pi}", value: percent(r.wAt / r.uAt),
      note: `Each ball presses the track with about ${si(r.impactForce, "N")}.`,
    },
    {
      title: "Motor power", tex: "P=\\frac{\\dot m\\,u_0^2}{2\\,\\eta}", value: si(r.electric, "W"),
      note: `Wheels of ${metres(r.b.wheelR)} radius turn at ${sig(r.rpm)} rpm.`,
    },
  ];
}
