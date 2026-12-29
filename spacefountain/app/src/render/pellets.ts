import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const UP_COLOR = new THREE.Color("#ff8a3d");
export const DOWN_COLOR = new THREE.Color("#4aa3ff");

/** Track sampled in travel time: position, unit direction and speed. */
export type Track = {
  t: Float64Array;
  x: Float64Array;
  z: Float64Array;
  tx: Float64Array;
  tz: Float64Array;
  v: Float64Array;
  /** Index from which pellets are drawn as falling. */
  turn: number;
  total: number;
};

export function makeTrack(points: Array<{ x: number; z: number; tx: number; tz: number; v: number; t: number }>, turn: number): Track {
  const f = (k: "t" | "x" | "z" | "tx" | "tz" | "v"): Float64Array => Float64Array.from(points, (p) => p[k]);
  return { t: f("t"), x: f("x"), z: f("z"), tx: f("tx"), tz: f("tz"), v: f("v"), turn, total: points[points.length - 1]!.t };
}

export function duckGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): void => {
    const c = new THREE.Color(color);
    const n = g.getAttribute("position").count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) c.toArray(col, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.scale(sx, sy, sz).translate(x, y, z);
    parts.push(g);
  };
  add(new THREE.SphereGeometry(0.5, 14, 10), "#ffc814", 0, 0, 0, 1.15, 0.78, 0.9);
  add(new THREE.ConeGeometry(0.22, 0.4, 8).rotateZ(0.9), "#ffc814", -0.56, 0.2, 0);
  add(new THREE.SphereGeometry(0.31, 14, 10), "#ffc814", 0.3, 0.5, 0);
  add(new THREE.SphereGeometry(0.12, 8, 6), "#f0641e", 0.62, 0.46, 0, 1.4, 0.45, 1.2);
  add(new THREE.SphereGeometry(0.045, 8, 6), "#111111", 0.53, 0.6, 0.15);
  add(new THREE.SphereGeometry(0.045, 8, 6), "#111111", 0.53, 0.6, -0.15);
  return mergeGeometries(parts);
}

const MAX = 6000;

/**
 * Draws only what the camera can resolve. Near the focus every real pellet is
 * drawn at its true size and spacing; from afar every Nth one is drawn. Each
 * is smeared along its path by the distance it covers in one frame, as a real
 * camera would record it.
 */
export class Pellets {
  readonly group = new THREE.Group();
  duck = false;
  shown = 0;
  private readonly balls: THREE.InstancedMesh;
  private readonly ducks: THREE.InstancedMesh;
  private readonly m = new THREE.Matrix4();

  constructor() {
    const geo = new THREE.SphereGeometry(0.5, 10, 7);
    const mat = new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.32 });
    // Tint the glow with the lane colour so streams read against sky and structure alike.
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vColor * 0.75;");
    };
    this.balls = new THREE.InstancedMesh(geo, mat, MAX);
    this.ducks = new THREE.InstancedMesh(duckGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), MAX);
    for (const mesh of [this.balls, this.ducks]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, UP_COLOR);
      this.group.add(mesh);
    }
  }

  /**
   * @param clock stream time (s); pellet k leaves the base at k / rate
   * @param cut   launch stopped at this time, or Infinity
   */
  update(o: {
    track: Track; lanes: number[]; clock: number; cut: number; rate: number; size: number; shutter: number;
    cam: THREE.PerspectiveCamera; focusZ: number; dist: number; pxAngle: number;
    sway: (z: number) => number; visible: boolean;
  }): void {
    const { track: tr, cam } = o;
    const mesh = this.duck ? this.ducks : this.balls;
    this.balls.visible = !this.duck && o.visible;
    this.ducks.visible = this.duck && o.visible;
    if (!o.visible) return;
    const origin = new THREE.Vector3(0, o.focusZ, 0);
    this.group.position.copy(origin);

    // Time windows in which the track is close enough to matter.
    const reach = Math.max(o.dist * 6, 4);
    const windows: Array<[number, number]> = [];
    let open = -1;
    const n = tr.t.length;
    for (let i = 0; i < n; i += 1) {
      const a = tr.z[i]!;
      const b = tr.z[Math.min(n - 1, i + 1)]!;
      const near = Math.max(a, b) > o.focusZ - reach && Math.min(a, b) < o.focusZ + reach;
      if (near && open < 0) open = tr.t[i]!;
      if ((!near || i === n - 1) && open >= 0) {
        windows.push([open, tr.t[i]!]);
        open = -1;
      }
    }
    let count = 0;
    for (const [a, b] of windows) count += (b - a) * o.rate * o.lanes.length;
    const stride = Math.max(1, Math.ceil(count / (MAX * 0.9)));
    const el = this.m.elements;
    let k = 0;
    const lane0 = 1 / o.lanes.length;
    for (const [a, b] of windows) {
      for (let L = 0; L < o.lanes.length; L += 1) {
        const y = o.lanes[L]!;
        const shift = (L * lane0) / o.rate;
        let id = Math.max(0, Math.ceil(((o.clock - shift - b) * o.rate) / stride)) * stride;
        const last = (o.clock - shift - a) * o.rate;
        let seg = -1;
        for (; id <= last && k < MAX; id += stride) {
          const born = id / o.rate + shift;
          if (born > o.cut) break;
          const age = o.clock - born;
          if (seg < 0) {
            let lo = 0;
            let hi = n - 2;
            while (lo < hi) {
              const mid = (lo + hi + 1) >> 1;
              if (tr.t[mid]! <= age) lo = mid;
              else hi = mid - 1;
            }
            seg = lo;
          }
          while (seg > 0 && tr.t[seg]! > age) seg -= 1;
          const dt = tr.t[seg + 1]! - tr.t[seg]!;
          const f = dt > 0 ? (age - tr.t[seg]!) / dt : 0;
          const z = tr.z[seg]! + (tr.z[seg + 1]! - tr.z[seg]!) * f;
          const x = tr.x[seg]! + (tr.x[seg + 1]! - tr.x[seg]!) * f + o.sway(z);
          const v = tr.v[seg]!;
          let tx = tr.tx[seg]! + (tr.tx[seg + 1]! - tr.tx[seg]!) * f;
          let tz = tr.tz[seg]! + (tr.tz[seg + 1]! - tr.tz[seg]!) * f;
          const inv = 1 / Math.hypot(tx, tz);
          tx *= inv;
          tz *= inv;
          const range = Math.hypot(x - cam.position.x, z - cam.position.y, y - cam.position.z);
          const wide = Math.max(o.size, range * o.pxAngle * 1.5);
          const long = this.duck ? wide : Math.max(wide, Math.min(v * o.shutter, (v * stride * 1.05) / o.rate));
          const s = this.duck ? wide * 1.3 : wide;
          // Columns: across, along, out of plane. Ducks fly upright and beak first.
          if (this.duck) {
            const face = seg < tr.turn ? 1 : -1;
            el[0] = face * s; el[1] = 0; el[2] = 0; el[4] = 0; el[5] = s; el[6] = 0; el[8] = 0; el[9] = 0; el[10] = face * s;
          } else {
            el[0] = tz * s; el[1] = -tx * s; el[2] = 0;
            el[4] = tx * long; el[5] = tz * long; el[6] = 0;
            el[8] = 0; el[9] = 0; el[10] = s;
          }
          el[12] = x; el[13] = z - o.focusZ; el[14] = y;
          mesh.setMatrixAt(k, this.m);
          mesh.setColorAt(k, this.duck ? WHITE : seg < tr.turn ? UP_COLOR : DOWN_COLOR);
          k += 1;
        }
      }
    }
    mesh.count = k;
    this.shown = k;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
}
const WHITE = new THREE.Color(1, 1, 1);
