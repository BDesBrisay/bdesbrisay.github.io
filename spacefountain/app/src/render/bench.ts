import * as THREE from "three";
import { benchSpeed, type BenchResult } from "../core/bench";
import { bendExitSpeed, loopPoint } from "../core/bend";
import { G0 } from "../core/constants";
import { duckGeometry, makeTrack, Pellets } from "./pellets";
import { disposeTree, glass, merge, mesh, person, std, strut, v3 } from "./parts";

/** Height of the launch point above the floor. */
export const BENCH_Y = 0.62;

function label(text: string, size = 0.1): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.font = "600 44px sans-serif";
  x.fillStyle = "#1d2126";
  x.textBaseline = "middle";
  x.fillText(text, 6, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  s.scale.set(size * 4, size, 1);
  s.center.set(0, 0.5);
  return s;
}

/** Workshop with the proof-of-concept rig, modelled at real size. */
export class BenchWorld {
  readonly group = new THREE.Group();
  readonly pellets = new Pellets();
  private rig = new THREE.Group();
  private head = new THREE.Group();
  private wheels: THREE.Mesh[] = [];
  private r: BenchResult | null = null;
  private key = "";
  onRebuild: () => void = () => {};

  constructor() {
    const g = this.group;
    const floor = mesh(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), std("#8d8f8e", 0.85), 0, 0, 0);
    const wall = std("#dcdad3", 0.95);
    g.add(floor, mesh(new THREE.BoxGeometry(26, 7, 0.2), wall, 0, 3.5, -4.2), mesh(new THREE.BoxGeometry(0.2, 7, 26), wall, -6.5, 3.5, 4));
    g.add(mesh(new THREE.BoxGeometry(26, 1.1, 0.03), std("#2f5d73", 0.8), 0, 0.55, -4.08));
    const wood = std("#a97b4c", 0.75);
    const dark = std("#30353b", 0.6, 0.4);
    // Work table, laptop, tool board.
    const table = new THREE.Group();
    table.add(mesh(new THREE.BoxGeometry(2.6, 0.06, 0.9), wood, 0, 0.9, 0));
    for (const [x, z] of [[-1.2, -0.38], [1.2, -0.38], [1.2, 0.38], [-1.2, 0.38]] as const) table.add(mesh(new THREE.BoxGeometry(0.07, 0.88, 0.07), dark, x, 0.44, z));
    const lap = mesh(new THREE.BoxGeometry(0.36, 0.015, 0.25), dark, -0.3, 0.94, 0.05);
    const scr = mesh(new THREE.BoxGeometry(0.36, 0.24, 0.01), dark, -0.3, 1.06, -0.1);
    scr.rotation.x = -0.25;
    const glow = mesh(new THREE.PlaneGeometry(0.33, 0.21), std("#0d1a24", 0.4, 0, { emissive: "#3b8fc4", emissiveIntensity: 0.7 }), -0.3, 1.063, -0.093, false);
    glow.rotation.x = -0.25;
    table.add(lap, scr, glow);
    for (let i = 0; i < 9; i += 1) table.add(mesh(new THREE.SphereGeometry(0.01 + 0.003 * (i % 3), 14, 10), std("#c7ccd2", 0.2, 0.9), 0.35 + (i % 3) * 0.05, 0.942, -0.05 + Math.floor(i / 3) * 0.05));
    table.position.set(2.3, 0, -2.9);
    g.add(table);
    g.add(mesh(new THREE.BoxGeometry(2.4, 1.2, 0.04), wood, 2.3, 2.1, -4.05));
    for (let i = 0; i < 7; i += 1) g.add(mesh(strut(v3(1.4 + i * 0.3, 1.8, -4), v3(1.4 + i * 0.3, 2.2 + (i % 3) * 0.12, -4), 0.045), i % 2 ? dark : std("#d9572b", 0.6), 0, 0, 0));
    const who = person("#2f6fb4");
    who.position.set(-1.7, 0, 0.1);
    who.rotation.y = 0.6;
    g.add(who);
    g.add(this.rig, this.pellets.group);
  }

  set(r: BenchResult): void {
    this.r = r;
    const { b } = r;
    const key = [b.rod, b.bendR, b.ballD, b.wheelR, b.headMass].join();
    if (key === this.key) return;
    this.key = key;
    disposeTree(this.rig);
    this.rig.clear();
    const s = b.bendR;
    const bore = b.ballD * 0.62;
    const top = BENCH_Y + b.rod + 0.32;
    const alu = std("#b9bec4", 0.4, 0.7);
    const dark = std("#2a2e34", 0.6, 0.4);
    const orange = std("#d9572b", 0.55, 0.1);
    const clear = glass("#d6ecf5", 0.24);
    const steel = std("#d5d9dd", 0.18, 0.95);
    const rig = this.rig;

    // Extrusion frame.
    const wx = s + 0.28;
    const wz = 0.32;
    const frame: THREE.BufferGeometry[] = [];
    for (const y of [0.03, BENCH_Y - 0.14, top]) {
      frame.push(strut(v3(-wx, y, -wz), v3(wx, y, -wz), 0.04), strut(v3(-wx, y, wz), v3(wx, y, wz), 0.04), strut(v3(-wx, y, -wz), v3(-wx, y, wz), 0.04), strut(v3(wx, y, -wz), v3(wx, y, wz), 0.04));
    }
    for (const [x, z] of [[-wx, -wz], [wx, -wz], [wx, wz], [-wx, wz]] as const) frame.push(strut(v3(x, 0, z), v3(x, top, z), 0.04));
    frame.push(strut(v3(-wx, top, 0), v3(wx, top, 0), 0.04));
    rig.add(mesh(merge(frame), alu));
    rig.add(mesh(new THREE.BoxGeometry(2 * wx, 0.02, 2 * wz), dark, 0, BENCH_Y - 0.12, 0));

    // Clear tubes, guide rods, scale.
    for (const x of [-s, s]) rig.add(mesh(new THREE.CylinderGeometry(bore, bore, b.rod + 0.1, 20, 1, true), clear, x, BENCH_Y + (b.rod + 0.1) / 2, 0, false));
    for (const z of [-0.13, 0.13]) rig.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, b.rod + 0.44, 12), steel, 0, BENCH_Y + b.rod / 2 + 0.1, z));
    rig.add(mesh(new THREE.BoxGeometry(0.05, b.rod, 0.008), std("#f2c230", 0.7), wx, BENCH_Y + b.rod / 2, wz + 0.025));
    for (let i = 0; i <= b.rod * 10 + 1e-6; i += 1) {
      const major = i % 5 === 0;
      rig.add(mesh(new THREE.BoxGeometry(major ? 0.045 : 0.025, 0.004, 0.002), dark, wx, BENCH_Y + i / 10, wz + 0.03, false));
      if (major) {
        const l = label(`${(i / 10).toFixed(1)} m`, 0.085);
        l.position.set(wx + 0.05, BENCH_Y + i / 10, wz + 0.03);
        rig.add(l);
      }
    }

    // Launcher: two counter-rotating wheels pinch each ball, each on its own motor.
    this.wheels = [];
    const pinch = b.wheelR + b.ballD * 0.46;
    for (const k of [-1, 1]) {
      const wheel = mesh(merge([
        new THREE.CylinderGeometry(b.wheelR, b.wheelR, 0.03, 40).rotateX(Math.PI / 2),
        new THREE.BoxGeometry(b.wheelR * 1.5, 0.018, 0.034),
        new THREE.BoxGeometry(0.018, b.wheelR * 1.5, 0.034),
      ]), std("#e06a2c", 0.8), -s + k * pinch, BENCH_Y - 0.06, 0);
      this.wheels.push(wheel);
      rig.add(wheel);
      rig.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 20).rotateX(Math.PI / 2), dark, -s + k * pinch, BENCH_Y - 0.06, -0.07));
    }
    // Return hopper and feed chute.
    rig.add(mesh(new THREE.CylinderGeometry(0.11, 0.03, 0.14, 24, 1, true), glass("#e6b04a", 0.6), s, BENCH_Y - 0.04, 0, false));
    rig.add(mesh(strut(v3(s, BENCH_Y - 0.12, 0), v3(-s, BENCH_Y - 0.3, 0), 0.045), orange));
    rig.add(mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), dark, 0.05, 0.13, 0));
    rig.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), std("#0a2a14", 0.4, 0, { emissive: "#39e27d", emissiveIntensity: 1.5 }), 0.1, 0.17, 0.092, false));
    // Polycarbonate guard at the back and sides.
    rig.add(mesh(new THREE.PlaneGeometry(2 * wx, top), glass("#cfe6ee", 0.07), 0, top / 2, -wz, false));

    // The floating head: half-circle track on a carriage with linear bearings, weights and its pilot.
    const head = (this.head = new THREE.Group());
    class Arc extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      override getPoint(q: number, out = new THREE.Vector3()): THREE.Vector3 {
        const p = loopPoint(r.loop, q * r.loop.length);
        return out.set(p.x, p.z, 0);
      }
    }
    head.add(mesh(new THREE.TubeGeometry(new Arc(), 40, bore * 1.25, 14), glass("#ffd9a8", 0.42), 0, 0, 0, false));
    head.add(mesh(new THREE.TorusGeometry(s + bore * 1.5, 0.006, 8, 48, Math.PI), steel));
    head.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.32), orange, 0, s * 0.45, 0));
    for (const z of [-0.13, 0.13]) head.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 18), dark, 0, s * 0.45, z));
    for (let i = 0; i < 5; i += 1) {
      const f = (Math.PI * (i + 0.5)) / 5;
      head.add(mesh(strut(v3(0, s * 0.45, 0), v3(-Math.cos(f) * (s + bore), Math.sin(f) * (s + bore), 0), 0.008), alu));
    }
    head.add(mesh(new THREE.BoxGeometry(0.2, 0.01, 0.2), alu, 0, s + 0.04, 0));
    const plates = Math.round(Math.max(0, b.headMass - 0.7) / 0.25);
    for (let i = 0; i < Math.min(12, plates); i += 1) head.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 24), steel, i % 2 ? 0.055 : -0.055, s + 0.052 + Math.floor(i / 2) * 0.0125, 0));
    const pilot = mesh(duckGeometry().scale(0.075, 0.075, 0.075), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), 0, s + 0.074, 0.05);
    head.add(pilot);
    rig.add(head);
    this.onRebuild();
  }

  update(f: {
    z: number; clock: number; cut: number; shutter: number; spin: number; cam: THREE.PerspectiveCamera; focusZ: number; dist: number; pxAngle: number;
  }): void {
    const r = this.r;
    if (!r) return;
    this.head.position.y = BENCH_Y + f.z;
    this.wheels[0]!.rotation.z = -f.spin;
    this.wheels[1]!.rotation.z = f.spin;

    const s = r.loop.s;
    const pts: Parameters<typeof makeTrack>[0] = [];
    const n = 40;
    let t = 0;
    const top = Math.min(f.z, r.zMax * 0.999);
    for (let i = 0; i < n; i += 1) {
      const z = (top * i) / n;
      const v = benchSpeed(r, z);
      pts.push({ x: -s, z: BENCH_Y + z, tx: 0, tz: 1, v, t });
      t += top / n / Math.max(0.2, 0.5 * (v + benchSpeed(r, (top * (i + 1)) / n)));
    }
    let v = Math.max(0.3, benchSpeed(r, top));
    const L = r.loop.length;
    for (let i = 0; i < 24; i += 1) {
      const p = loopPoint(r.loop, (L * i) / 24);
      pts.push({ x: p.x, z: BENCH_Y + top + p.z, tx: p.tx, tz: p.tz, v, t });
      t += L / 24 / v;
      v = bendExitSpeed(v, r.b.friction, r.loop.angle / 24);
    }
    for (let i = 0; i <= n; i += 1) {
      const z = top * (1 - i / n);
      const w = Math.sqrt(v * v + 2 * G0 * (top - z));
      pts.push({ x: s, z: BENCH_Y + z, tx: 0, tz: -1, v: w, t });
      t += top / n / w;
    }
    this.pellets.update({
      track: makeTrack(pts, n + 12), lanes: [0], clock: f.clock, cut: f.cut, rate: r.b.rate, size: r.b.ballD, shutter: f.shutter,
      cam: f.cam, focusZ: f.focusZ, dist: f.dist, pxAngle: f.pxAngle, sway: () => 0, visible: true,
    });
  }
}
