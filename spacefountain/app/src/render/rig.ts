import * as THREE from "three";
import { clamp } from "../core/constants";

export type View = { z: number; x?: number; dist: number; yaw: number; pitch: number };

/** Orbit camera around a point on the tower axis, with zoom on a log scale from centimetres to thousands of km. */
export class Rig {
  readonly cam = new THREE.PerspectiveCamera(48, 1, 0.05, 2e7);
  view: View = { z: 0, x: 0, dist: 100, yaw: 0.6, pitch: 0.1 };
  minDist = 0.5;
  maxDist = 3e6;
  floor = 1.5;
  maxZ = 1e5;
  /** Sideways position of the tower at a height, so the camera stays with a leaning tower. */
  sway: (z: number) => number = () => 0;
  onUser: () => void = () => {};
  private goal: View | null = null;
  private from: View = this.view;
  private k = 1;
  private readonly keys = new Set<string>();
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;

  constructor(el: HTMLElement) {
    el.addEventListener("pointerdown", (e) => {
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.pinch = 0;
      el.focus({ preventScroll: true });
    });
    const up = (e: PointerEvent): void => {
      this.pointers.delete(e.pointerId);
      this.pinch = 0;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointermove", (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      this.touch();
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const gap = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch > 0) this.zoom(this.pinch / gap);
        this.pinch = gap;
        this.slide((dy / 2) * this.metresPerPixel(el));
      } else if (e.shiftKey || (e.buttons & 2) !== 0) {
        this.slide(dy * this.metresPerPixel(el));
      } else {
        this.view.yaw -= dx * 0.005;
        this.view.pitch = clamp(this.view.pitch + dy * 0.005, -1.45, 1.5);
      }
    });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.touch();
      this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0022));
    }, { passive: false });
    el.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["w", "s", "a", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k) && !e.metaKey && !e.ctrlKey) {
        this.keys.add(k);
        e.preventDefault();
      }
    });
    el.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    el.addEventListener("blur", () => this.keys.clear());
  }

  private metresPerPixel(el: HTMLElement): number {
    return (2 * this.view.dist * Math.tan((this.cam.fov * Math.PI) / 360)) / Math.max(1, el.clientHeight);
  }
  private touch(): void {
    this.goal = null;
    this.onUser();
  }
  private zoom(f: number): void {
    this.view.dist = clamp(this.view.dist * f, this.minDist, this.maxDist);
  }
  private slide(dz: number): void {
    this.view.z = clamp(this.view.z + dz, 0, this.maxZ);
  }

  flyTo(v: View, instant = false): void {
    if (instant) {
      this.view = { ...v };
      this.goal = null;
      return;
    }
    const turn = Math.PI * 2;
    this.view.yaw = v.yaw + ((((this.view.yaw - v.yaw + Math.PI) % turn) + turn) % turn) - Math.PI;
    this.from = { ...this.view };
    this.goal = v;
    this.k = 0;
  }

  /** Carry the camera along with something that moved vertically. */
  shift(dz: number): void {
    this.view.z += dz;
    if (this.goal) this.goal = { ...this.goal, z: this.goal.z + dz };
    if (this.goal) this.from = { ...this.from, z: this.from.z + dz };
  }

  update(dt: number): void {
    const has = (...k: string[]): number => (k.some((x) => this.keys.has(x)) ? 1 : 0);
    const dz = has("w", "arrowup") - has("s", "arrowdown");
    const dy = has("d", "arrowright") - has("a", "arrowleft");
    const dd = has("q") - has("e");
    if (dz || dy || dd) {
      this.touch();
      this.slide(dz * dt * this.view.dist * 0.9);
      this.view.yaw += dy * dt * 1.2;
      this.zoom(Math.exp(dd * dt * 1.5));
    }
    if (this.goal) {
      this.k = Math.min(1, this.k + dt / 1.8);
      const s = this.k * this.k * (3 - 2 * this.k);
      const a = this.from;
      const b = this.goal;
      const mix = (p: number, q: number): number => p + (q - p) * s;
      this.view = {
        z: mix(a.z, b.z), x: mix(a.x ?? 0, b.x ?? 0),
        dist: Math.exp(mix(Math.log(a.dist), Math.log(b.dist))),
        yaw: mix(a.yaw, b.yaw), pitch: mix(a.pitch, b.pitch),
      };
      if (this.k >= 1) this.goal = null;
    }
    const v = this.view;
    const x = (v.x ?? 0) + this.sway(v.z);
    const c = Math.cos(v.pitch);
    this.cam.position.set(
      x + v.dist * c * Math.sin(v.yaw), v.z + v.dist * Math.sin(v.pitch), v.dist * c * Math.cos(v.yaw),
    );
    const target = new THREE.Vector3(x, v.z, 0);
    if (this.cam.position.y < this.floor) this.cam.position.y = this.floor;
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(target);
    this.cam.updateMatrixWorld();
  }
}
