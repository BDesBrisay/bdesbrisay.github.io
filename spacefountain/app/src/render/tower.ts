import * as THREE from "three";
import { clamp } from "../core/constants";
import { loopPoint } from "../core/bend";
import { halfGap, type Result } from "../core/fountain";
import type { Collapse } from "../core/failure";
import { duckGeometry, makeTrack, Pellets, type Track } from "./pellets";
import { disposeTree, glass, merge, mesh, person, std, strut, v3 } from "./parts";

const NEAR_BAYS = 120;
const RIBBON = 160;

const RIBBON_VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float side; attribute float rel; uniform float uW; uniform float uPx; varying float vRel; varying float vCover;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);
  vec3 r=normalize(cross(up,normalize(mv.xyz))); float d=length(mv.xyz); float want=d*uPx*.9; float hw=max(uW*.5,want);
  vCover=clamp(uW*.5/hw,.62,1.); mv.xyz+=r*side*hw; vRel=rel; gl_Position=projectionMatrix*mv;
  #include <logdepthbuf_vertex>
}`;
const RIBBON_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCol; varying float vRel; varying float vCover;
void main(){ if(vRel<.5) discard;
  #include <logdepthbuf_fragment>
  gl_FragColor=vec4(uCol,vCover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export type TowerFrame = {
  sway: (z: number) => number;
  cam: THREE.PerspectiveCamera;
  focusZ: number;
  dist: number;
  pxAngle: number;
  clock: number;
  cut: number;
  shutter: number;
  climberZ: number;
  time: number;
  sunUp: number;
  collapse: Collapse | null;
};

/** Life-size tower world. One unit is one metre everywhere. */
export class TowerWorld {
  readonly group = new THREE.Group();
  readonly pellets = new Pellets();
  track: Track | null = null;
  private r: Result | null = null;
  private key = "";
  private body = new THREE.Group();
  private bays!: THREE.InstancedMesh;
  private tubes!: THREE.InstancedMesh;
  private rings!: THREE.InstancedMesh;
  private near = new THREE.Group();
  private head = new THREE.Group();
  private climber = new THREE.Group();
  private debris!: THREE.InstancedMesh;
  private flood!: THREE.PointLight;
  private readonly ribbon: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly beacons: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private plane = new THREE.Group();
  private balloon = new THREE.Group();
  private bay = 12;
  private readonly m = new THREE.Matrix4();
  onRebuild: () => void = () => {};

  constructor() {
    const g = new THREE.BufferGeometry();
    const n = RIBBON + 1;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("rel", new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("side", new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 1 : -1)), 1));
    const idx: number[] = [];
    for (let i = 0; i < RIBBON; i += 1) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    g.setIndex(idx);
    this.ribbon = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT, fragmentShader: RIBBON_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uW: { value: 12 }, uPx: { value: 0.001 }, uCol: { value: new THREE.Color() } },
    }));
    this.ribbon.frustumCulled = false;
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(41 * 3), 3));
    this.beacons = new THREE.Points(bg, new THREE.PointsMaterial({ color: "#ff3b30", size: 4, sizeAttenuation: false, transparent: true, depthWrite: false }));
    this.beacons.frustumCulled = false;
    this.group.add(this.body, this.ribbon, this.beacons, this.pellets.group);
  }

  /** Accept a new solution. Geometry is rebuilt only when dimensions change. */
  set(r: Result): void {
    this.r = r;
    const { d, s } = r;
    const key = [d.width, d.bendR, d.pairs].join();
    if (key !== this.key) {
      this.key = key;
      this.rebuild(r);
    }
    if (!s.ok) {
      this.track = null;
      return;
    }
    const gap = halfGap(d);
    const pts: Parameters<typeof makeTrack>[0] = [];
    for (let i = 0; i < s.n; i += 1) pts.push({ x: -gap, z: s.z[i]!, tx: 0, tz: 1, v: s.u[i]!, t: s.tu[i]! });
    let t = s.tu[s.n]!;
    const v = s.u[s.n]!;
    const L = r.headLoop.length;
    for (let i = 0; i <= 64; i += 1) {
      const p = loopPoint(r.headLoop, (L * i) / 64);
      pts.push({ x: p.x, z: d.H + p.z, tx: p.tx, tz: p.tz, v, t: t + (L * i) / 64 / v });
    }
    t += L / v;
    for (let i = s.n - 1; i >= 0; i -= 1) pts.push({ x: gap, z: s.z[i]!, tx: 0, tz: -1, v: s.w[i]!, t: t + s.td[i]! });
    this.track = makeTrack(pts, s.n + 32);
  }

  lanes(): number[] {
    const { pairs, width } = this.r!.d;
    return Array.from({ length: pairs }, (_, i) => ((i + 0.5) / pairs - 0.5) * width * 0.86);
  }

  private rebuild(r: Result): void {
    disposeTree(this.body);
    this.body.clear();
    const { d } = r;
    const w = d.width;
    const h = (this.bay = w);
    const a = w / 2;
    const t = w * 0.028;

    // One truss bay: four longerons, a ring of battens and a diagonal on every face.
    const c = [[-a, -a], [a, -a], [a, a], [-a, a]] as const;
    const parts: THREE.BufferGeometry[] = [];
    c.forEach(([x, z], i) => {
      const [x2, z2] = c[(i + 1) % 4]!;
      parts.push(strut(v3(x, 0, z), v3(x, h, z), t * 1.5), strut(v3(x, 0, z), v3(x2, 0, z2), t), strut(v3(x, 0, z), v3(x2, h, z2), t * 0.7));
    });
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number): THREE.InstancedMesh => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.frustumCulled = false;
      return m;
    };
    this.near = new THREE.Group();
    this.bays = inst(merge(parts), std("#c9ced4", 0.45, 0.55), NEAR_BAYS);
    const gap = halfGap(d);
    const lanes = this.lanes();
    const tubeR = Math.max(d.pelletD * 1.7, w * 0.022);
    const tubeParts: THREE.BufferGeometry[] = [];
    const ringParts: THREE.BufferGeometry[] = [];
    for (const y of lanes) {
      for (const x of [-gap, gap]) {
        tubeParts.push(new THREE.CylinderGeometry(tubeR, tubeR, h, 12, 1, true).translate(x, h / 2, y));
        ringParts.push(new THREE.CylinderGeometry(tubeR * 1.9, tubeR * 1.9, h * 0.16, 12, 1, true).translate(x, h * 0.5, y));
        ringParts.push(new THREE.TorusGeometry(tubeR * 1.9, tubeR * 0.35, 6, 16).rotateX(Math.PI / 2).translate(x, h * 0.42, y));
        ringParts.push(new THREE.TorusGeometry(tubeR * 1.9, tubeR * 0.35, 6, 16).rotateX(Math.PI / 2).translate(x, h * 0.58, y));
      }
    }
    this.tubes = inst(merge(tubeParts), glass("#bfe3f2", 0.16), NEAR_BAYS);
    this.rings = inst(merge(ringParts), std("#b8733a", 0.35, 0.85, { side: THREE.DoubleSide }), NEAR_BAYS);
    this.near.add(this.bays, this.tubes, this.rings);

    this.debris = inst(new THREE.BoxGeometry(1, 1, 1), std("#aeb4bb", 0.7, 0.3), 260);
    this.debris.visible = false;

    this.buildHead(r, lanes, tubeR);
    this.buildClimber(w);
    this.buildSite(w);
    this.body.add(this.near, this.debris, this.head, this.climber);
    this.onRebuild();
  }

  private buildHead(r: Result, lanes: number[], tubeR: number): void {
    const R = r.headLoop.R;
    const L = r.headLoop.length;
    const zc = r.headLoop.centre;
    const w = r.d.width;
    this.head = new THREE.Group();
    const white = std("#e7e9ea", 0.5, 0.15);
    const steel = std("#8d959e", 0.4, 0.7);
    const magnet = std("#b8733a", 0.35, 0.8);

    class LoopCurve extends THREE.Curve<THREE.Vector3> {
      constructor(readonly y: number) {
        super();
      }
      override getPoint(q: number, out = new THREE.Vector3()): THREE.Vector3 {
        const p = loopPoint(r.headLoop, q * L);
        return out.set(p.x, p.z, this.y);
      }
    }
    const tubeGeo = merge(lanes.map((y) => new THREE.TubeGeometry(new LoopCurve(y), 260, tubeR, 8)));
    this.head.add(mesh(tubeGeo, glass("#bfe3f2", 0.22), 0, 0, 0, false));

    // Bend magnets sit outside the curve, where the pellets press.
    const count = Math.min(420, Math.floor(L / (R * 0.022)));
    const depth = w * 0.98;
    const mags = new THREE.InstancedMesh(new THREE.BoxGeometry(R * 0.016, R * 0.017, depth), magnet, count);
    for (let i = 0; i < count; i += 1) {
      const p = loopPoint(r.headLoop, (L * (i + 0.5)) / count);
      const out = i / count < r.headLoop.flare / r.headLoop.angle || i / count > 1 - r.headLoop.flare / r.headLoop.angle ? -1 : 1;
      const nx = -p.tz * out;
      const nz = p.tx * out;
      this.m.makeRotationZ(Math.atan2(p.tz, p.tx) - Math.PI / 2);
      this.m.setPosition(p.x + nx * (tubeR + R * 0.012), p.z + nz * (tubeR + R * 0.012), 0);
      mags.setMatrixAt(i, this.m);
    }
    this.head.add(mags);

    // Spokes from the hub carry the bend load into the tower.
    const spokes: THREE.BufferGeometry[] = [];
    const t = R * 0.007;
    for (const y of [-w * 0.55, w * 0.55]) {
      for (let i = 0; i < 22; i += 1) {
        const q = L * (r.headLoop.flare / r.headLoop.angle + ((i + 0.5) / 22) * (1 - (2 * r.headLoop.flare) / r.headLoop.angle));
        const p = loopPoint(r.headLoop, q);
        spokes.push(strut(v3(0, zc, y), v3(p.x, p.z, y), t));
      }
      for (const x of [-w / 2, w / 2]) spokes.push(strut(v3(x, 0, y), v3(x, zc, y), t * 1.4));
      const n = Math.max(3, Math.round(zc / (w * 1.4)));
      for (let i = 0; i < n; i += 1) {
        const s = i % 2 ? 1 : -1;
        spokes.push(strut(v3((-s * w) / 2, (zc * i) / n, y), v3((s * w) / 2, (zc * (i + 1)) / n, y), t));
      }
    }
    this.head.add(mesh(merge(spokes), steel, 0, 0, 0, false));

    // Station on top of the loop.
    const top = zc + R;
    const deckR = R * 0.42;
    const deckY = top + R * 0.08;
    const st = new THREE.Group();
    st.position.y = deckY;
    st.add(mesh(new THREE.CylinderGeometry(deckR, deckR * 0.93, R * 0.03, 56), white, 0, 0, 0, false));
    st.add(mesh(new THREE.TorusGeometry(deckR * 0.985, R * 0.006, 8, 72).rotateX(Math.PI / 2), std("#d9572b", 0.5), 0, R * 0.018, 0, false));
    const legs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i += 1) {
      const f = (i / 8) * Math.PI * 2;
      legs.push(strut(v3(Math.cos(f) * deckR * 0.8, 0, Math.sin(f) * deckR * 0.8), v3(Math.cos(f) * R * 0.14, -R * 0.1, Math.sign(Math.sin(f)) * w * 0.5), t * 1.3));
    }
    st.add(mesh(merge(legs), steel, 0, 0, 0, false));
    const y0 = R * 0.015;
    // Pressurised modules around a domed lounge.
    for (let i = 0; i < 5; i += 1) {
      const f = -0.7 + i * 0.35;
      const m = mesh(new THREE.CapsuleGeometry(R * 0.032, R * 0.13, 6, 18).rotateZ(Math.PI / 2).rotateY(-f), white, -Math.cos(f) * deckR * 0.55, y0 + R * 0.034, Math.sin(f) * deckR * 0.55, false);
      st.add(m);
    }
    st.add(mesh(new THREE.SphereGeometry(R * 0.075, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass("#ffdf9e", 0.35), 0, y0, 0, false));
    st.add(mesh(new THREE.CylinderGeometry(R * 0.077, R * 0.077, R * 0.012, 28), steel, 0, y0 + R * 0.005, 0, false));
    // Mast and dish.
    st.add(mesh(strut(v3(0, 0, 0), v3(0, R * 0.34, 0), t), steel, -deckR * 0.2, y0, -deckR * 0.55, false));
    st.add(mesh(new THREE.SphereGeometry(R * 0.05, 20, 10, 0, Math.PI * 2, 0, 1).rotateX(Math.PI * 0.85), std("#f4f5f5", 0.5, 0.1, { side: THREE.DoubleSide }), -deckR * 0.2, y0 + R * 0.38, -deckR * 0.55, false));
    // Upper-stage rocket on its pad.
    const rk = new THREE.Group();
    const rr = R * 0.018;
    rk.position.set(deckR * 0.6, y0, 0);
    rk.add(
      mesh(new THREE.CylinderGeometry(R * 0.11, R * 0.11, R * 0.004, 40), std("#4b5158", 0.9), 0, R * 0.002, 0, false),
      mesh(new THREE.TorusGeometry(R * 0.085, R * 0.003, 6, 48).rotateX(Math.PI / 2), std("#f2c230", 0.7), 0, R * 0.005, 0, false),
      mesh(new THREE.CylinderGeometry(rr, rr, R * 0.2, 24), white, 0, R * 0.125, 0, false),
      mesh(new THREE.CylinderGeometry(rr * 1.01, rr * 1.01, R * 0.02, 24), std("#22262b", 0.6), 0, R * 0.1, 0, false),
      mesh(new THREE.ConeGeometry(rr, R * 0.06, 24), white, 0, R * 0.255, 0, false),
      mesh(new THREE.ConeGeometry(rr * 0.9, R * 0.03, 20, 1, true), steel, 0, R * 0.018, 0, false),
    );
    st.add(rk);
    // Radiators and solar wings hang off the deck edge.
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.BoxGeometry(R * 0.22, R * 0.003, R * 0.6), std("#1a2c55", 0.25, 0.5), 0, 0, s * (deckR + R * 0.34), false);
      st.add(wing, mesh(strut(v3(0, 0, s * deckR * 0.95), v3(0, 0, s * (deckR + R * 0.64)), t), steel, 0, -R * 0.004, 0, false));
    }
    // The resident.
    const duck = mesh(duckGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), deckR * 0.1, y0 + 0.39, deckR * 0.93, false);
    duck.rotation.y = -Math.PI / 2;
    st.add(duck);
    const guard = person("#d9572b");
    guard.position.set(deckR * 0.1 - 1.6, y0, deckR * 0.92);
    st.add(guard);
    this.deck = { z: deckY + y0, r: deckR };
    this.head.add(st);
  }

  /** Deck height above the neck and its radius, for camera views. */
  deck = { z: 0, r: 1 };

  private buildClimber(w: number): void {
    this.climber = new THREE.Group();
    const k = Math.min(1, w / 12);
    const x = w / 2 + 2.1 * k;
    this.climber.add(
      mesh(new THREE.CapsuleGeometry(1.8 * k, 4 * k, 8, 24), std("#f1f2f2", 0.35, 0.2), x, 0, 0, false),
      mesh(new THREE.CylinderGeometry(1.83 * k, 1.83 * k, 1.1 * k, 24, 1, true), std("#13202c", 0.08, 0.6), x, 0.8 * k, 0, false),
      mesh(new THREE.CylinderGeometry(1.84 * k, 1.84 * k, 0.22 * k, 24, 1, true), std("#d9572b", 0.5), x, -0.6 * k, 0, false),
      mesh(new THREE.BoxGeometry(1.2 * k, 5.5 * k, 2.4 * k), std("#565d66", 0.5, 0.5), w / 2 + 0.4 * k, 0, 0, false),
    );
  }

  private buildSite(w: number): void {
    const k = w / 12;
    const big = k > 0.8;
    const g = new THREE.Group();
    const concrete = std("#a7a59f", 0.95);
    const asphalt = std("#45484c", 0.95);
    const wall = std("#d5d8d9", 0.7, 0.15);
    const accent = std("#d9572b", 0.6);
    g.add(mesh(new THREE.CylinderGeometry(210 * k, 214 * k, 1.2, 72), concrete, 0, 0.1, 0));
    // Tower hall: an open-topped ring where new bays are slipped in.
    g.add(mesh(new THREE.CylinderGeometry(46 * k, 52 * k, 26 * k, 48, 1, true), std("#d5d8d9", 0.7, 0.15, { side: THREE.DoubleSide }), 0, 13 * k, 0));
    g.add(mesh(new THREE.RingGeometry(w * 1.1, 46 * k, 48).rotateX(-Math.PI / 2), std("#8e959b", 0.7, 0.2, { side: THREE.DoubleSide }), 0, 26 * k, 0));
    g.add(mesh(new THREE.TorusGeometry(46.4 * k, 0.9 * k, 8, 64).rotateX(Math.PI / 2), accent, 0, 26 * k, 0));
    const frame: THREE.BufferGeometry[] = [];
    const p = w * 1.05;
    for (const [x, z] of [[-p, -p], [p, -p], [p, p], [-p, p]] as const) {
      frame.push(strut(v3(x * 1.7, 26 * k, z * 1.7), v3(x, 72 * k, z), 1.3 * k));
      frame.push(strut(v3(x, 72 * k, z), v3(-z, 72 * k, x), 1 * k), strut(v3(x * 1.35, 49 * k, z * 1.35), v3(-z * 1.35, 49 * k, x * 1.35), 0.8 * k));
      frame.push(strut(v3(x, 72 * k, z), v3(x * 0.5, 66 * k, z * 0.5), 1 * k));
    }
    g.add(mesh(merge(frame), std("#d9572b", 0.55, 0.3), 0, 0, 0));
    // Annexes, substation, coolers, roads.
    for (let i = 0; i < 10; i += 1) {
      const f = 0.5 + i * 0.52;
      const r = (88 + (i % 3) * 22) * k;
      const b = mesh(new THREE.BoxGeometry((26 + (i % 4) * 7) * k, (8 + (i % 3) * 5) * k, 18 * k), i % 4 === 0 ? accent : wall, Math.cos(f) * r, ((8 + (i % 3) * 5) * k) / 2, Math.sin(f) * r);
      b.rotation.y = -f;
      g.add(b);
    }
    for (let i = 0; i < 4; i += 1) {
      const road = mesh(new THREE.BoxGeometry(9 * k, 0.3, 900 * k), asphalt, 0, 0.72, 0);
      road.rotation.y = (i * Math.PI) / 2 + 0.25;
      road.translateZ(660 * k);
      g.add(road);
    }
    if (big) {
      const prof = Array.from({ length: 16 }, (_, i) => {
        const y = (i / 15) * 150;
        return new THREE.Vector2(36 * Math.sqrt(1 + ((y - 115) / 88) ** 2), y);
      });
      const tower = new THREE.LatheGeometry(prof, 40);
      const coat = std("#c4c3bf", 0.95, 0, { side: THREE.DoubleSide });
      for (let i = 0; i < 4; i += 1) g.add(mesh(tower, coat, 480 + (i % 2) * 150, 0, -260 + Math.floor(i / 2) * 150));
    }
    for (let i = 0; i < 14; i += 1) {
      const who = person(["#d9572b", "#f2c230", "#2f6fb4"][i % 3]!);
      const f = i * 2.4;
      const r = (58 + ((i * 17) % 28)) * k;
      who.position.set(Math.cos(f) * r, 0.7, Math.sin(f) * r);
      who.rotation.y = i;
      g.add(who);
    }
    for (let i = 0; i < 6; i += 1) {
      const truck = new THREE.Group();
      truck.add(mesh(new THREE.BoxGeometry(2.5, 2.8, 9), wall, 0, 2.3, 0), mesh(new THREE.BoxGeometry(2.4, 2.4, 2.2), accent, 0, 1.9, 6), mesh(new THREE.BoxGeometry(2.2, 0.8, 11.5), asphalt, 0, 0.7, 0.8));
      const f = 0.25 + (i % 4) * (Math.PI / 2);
      truck.position.set(Math.sin(f) * (240 + i * 60) * k, 0.8, Math.cos(f) * (240 + i * 60) * k);
      truck.rotation.y = f;
      g.add(truck);
    }
    // Burj Khalifa stand-in, 828 m, stepped like the real one.
    const burj = new THREE.Group();
    const skin = std("#9fb0bf", 0.25, 0.6);
    let y = 0;
    for (let i = 0; i < 9; i += 1) {
      const hh = [110, 100, 95, 85, 75, 65, 55, 90, 153][i]!;
      const rr = i < 7 ? 34 - i * 4 : i === 7 ? 4 : 1.4;
      burj.add(mesh(new THREE.CylinderGeometry(rr * 0.94, rr, hh, 9), skin, 0, y + hh / 2, 0, false));
      y += hh;
    }
    burj.position.set(big ? -1300 : -420, 0, big ? -500 : -160);
    g.add(burj);
    this.flood = new THREE.PointLight("#ffdca8", 0, 900 * k, 1.6);
    this.flood.position.set(70 * k, 90 * k, 90 * k);
    g.add(this.flood);
    this.body.add(g);

    // Airliner at 11 km and a research balloon at 36 km.
    this.plane = new THREE.Group();
    const paint = std("#f0f1f2", 0.4, 0.2);
    this.plane.add(
      mesh(new THREE.CapsuleGeometry(3, 62, 6, 16).rotateX(Math.PI / 2), paint, 0, 0, 0, false),
      mesh(new THREE.BoxGeometry(64, 0.7, 7), paint, 0, -1, -2, false),
      mesh(new THREE.BoxGeometry(22, 0.5, 4), paint, 0, 1.5, -31, false),
      mesh(new THREE.BoxGeometry(0.5, 10, 6), accent, 0, 6.5, -31, false),
    );
    this.balloon = new THREE.Group();
    this.balloon.add(
      mesh(new THREE.SphereGeometry(55, 28, 20), std("#eef0ee", 0.6, 0, { transparent: true, opacity: 0.8 }), 0, 110, 0, false),
      mesh(new THREE.ConeGeometry(34, 60, 24, 1, true).rotateX(Math.PI), std("#eef0ee", 0.6, 0, { transparent: true, opacity: 0.7 }), 0, 40, 0, false),
      mesh(new THREE.BoxGeometry(3, 3, 3), accent, 0, -2, 0, false),
    );
    this.balloon.position.set(620, 36_000, -500);
    this.body.add(this.plane, this.balloon);
    this.plane.visible = this.balloon.visible = big;
  }

  update(f: TowerFrame): void {
    const r = this.r;
    if (!r) return;
    const { d } = r;
    const H = d.H;
    const alive = f.collapse === null;
    const focus = clamp(f.focusZ, 0, H);

    // Full truss only around the focus. Past that a constant-width ribbon takes over.
    const detail = alive && f.dist < NEAR_BAYS * this.bay * 1.4;
    this.near.visible = detail;
    if (detail) {
      const total = Math.ceil(H / this.bay);
      const first = clamp(Math.round(focus / this.bay) - NEAR_BAYS / 2, 0, Math.max(0, total - NEAR_BAYS));
      const n = Math.min(NEAR_BAYS, total);
      const org = first * this.bay;
      this.near.position.y = org;
      const top = H - org;
      for (let i = 0; i < n; i += 1) {
        const y = Math.min(i * this.bay, top - this.bay);
        this.m.makeTranslation(f.sway(org + y), y, 0);
        this.bays.setMatrixAt(i, this.m);
        this.tubes.setMatrixAt(i, this.m);
        if (i % 4 === 0) this.rings.setMatrixAt(i / 4, this.m);
      }
      this.bays.count = this.tubes.count = n;
      this.rings.count = Math.ceil(n / 4);
      for (const m of [this.bays, this.tubes, this.rings]) m.instanceMatrix.needsUpdate = true;
      this.fillRibbon(f, focus, org, org + n * this.bay);
    } else this.fillRibbon(f, focus, 0, 0);
    this.ribbon.visible = alive;
    const u = this.ribbon.material.uniforms;
    u.uW!.value = d.width * 0.55;
    u.uPx!.value = f.pxAngle;
    const lit = clamp(f.sunUp * 5 + 0.35, 0.03, 1);
    (u.uCol!.value as THREE.Color).setRGB(0.82, 0.86, 0.9).multiplyScalar(lit * 1.3);

    const topX = f.sway(H);
    this.head.position.set(topX, H, 0);
    this.head.visible = true;
    this.climber.visible = alive;
    this.climber.position.set(f.sway(f.climberZ), f.climberZ, 0);

    const bp = this.beacons.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i <= 40; i += 1) {
      const z = (H * (i + 0.5)) / 41;
      bp.setXYZ(i, f.sway(z) - f.cam.position.x, z - f.cam.position.y, d.width * 0.6 - f.cam.position.z);
    }
    bp.needsUpdate = true;
    this.beacons.position.copy(f.cam.position);
    this.beacons.visible = alive && f.sunUp < 0.12;
    this.beacons.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(f.time * 3));
    this.flood.intensity = f.sunUp < 0.1 ? 60_000 : 0;

    const a = f.time * 0.095;
    this.plane.position.set(Math.cos(a) * 2600, 11_000, Math.sin(a) * 2600);
    this.plane.rotation.y = -a;

    this.debris.visible = !alive;
    if (f.collapse) {
      const c = f.collapse;
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const pos = new THREE.Vector3();
      const scl = new THREE.Vector3();
      const len = H / (c.n - 1);
      for (let i = 0; i < c.n - 1; i += 1) {
        const drop = c.z0[i]! - c.z[i]!;
        const spin = Math.min(1.45, drop / (len * 2.5));
        const down = c.z[i]! <= 0;
        const range = Math.hypot(f.cam.position.y - c.z[i]!, f.cam.position.x, f.cam.position.z);
        const wide = Math.max(d.width * (down ? 0.3 : 0.7), range * f.pxAngle * 1.6);
        e.set(spin * Math.sin(i * 12.9), i * 2.1, spin * Math.cos(i * 7.7));
        if (down) e.set(Math.PI / 2, 0, i * 2.399);
        q.setFromEuler(e);
        const out = Math.min(1, drop / 5000) * len * 1.2 + (down ? len * 0.6 : 0);
        pos.set(f.sway(c.z0[i]!) + Math.cos(i * 2.399) * out, Math.max(down ? 1 : len * 0.1, c.z[i]!), Math.sin(i * 2.399) * out);
        this.debris.setMatrixAt(i, this.m.compose(pos, q, scl.set(wide, len * 0.96, wide)));
      }
      this.debris.count = c.n - 1;
      this.debris.instanceMatrix.needsUpdate = true;
      const hz = c.z[c.headIndex]!;
      this.head.position.set(topX, hz, 0);
      this.head.visible = hz > 0;
      this.head.rotation.z = Math.min(1.1, (H - hz) / 30_000);
    } else this.head.rotation.z = 0;

    if (this.track) {
      this.pellets.update({
        track: this.track, lanes: this.lanes(), clock: f.clock, cut: f.cut, rate: r.rate, size: d.pelletD, shutter: f.shutter,
        cam: f.cam, focusZ: f.focusZ, dist: f.dist, pxAngle: f.pxAngle, sway: f.sway, visible: true,
      });
    } else this.pellets.group.children.forEach((c) => (c.visible = false));
  }

  /** Two strips, below and above the detailed section, sampled densely near the camera. */
  private fillRibbon(f: TowerFrame, focus: number, lo: number, hi: number): void {
    const H = this.r!.d.H;
    const g = this.ribbon.geometry;
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    const rel = g.getAttribute("rel") as THREE.BufferAttribute;
    const half = RIBBON / 2;
    const near = Math.max(1, f.dist * 0.05);
    const put = (i: number, z: number, keep: boolean): void => {
      const x = f.sway(z);
      for (let s = 0; s < 2; s += 1) {
        pos.setXYZ(2 * i + s, x, z - focus, 0);
        rel.setX(2 * i + s, keep ? 1 : 0);
      }
    };
    const span = (from: number, to: number, k: number): number => {
      const L = Math.abs(to - from);
      if (L < 1e-6) return from;
      return from + (Math.sign(to - from) * near * (Math.pow(1 + L / near, k) - 1));
    };
    const a = lo === hi ? focus : lo;
    const b = lo === hi ? focus : Math.min(hi, H);
    for (let i = 0; i <= half; i += 1) put(half - i, span(a, 0, i / half), i > 0 || lo === hi);
    for (let i = 1; i <= half; i += 1) put(half + i, span(b, H, (i - 1) / (half - 1)), i > 1 || lo === hi);
    if (lo !== hi) {
      put(half, a, false);
      put(half + 1, b, false);
    }
    this.ribbon.position.y = focus;
    pos.needsUpdate = true;
    rel.needsUpdate = true;
  }
}
