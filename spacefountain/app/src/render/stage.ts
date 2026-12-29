import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp } from "../core/constants";
import { atmosphere } from "../core/atmosphere";
import { BenchWorld } from "./bench";
import { Rig } from "./rig";
import { Sky } from "./sky";
import { TowerWorld } from "./tower";

/** Renderer, lights and the two worlds, with resolution scaled to hold frame rate. */
export class Stage {
  readonly canvas = document.createElement("canvas");
  readonly rig: Rig;
  readonly tower = new TowerWorld();
  readonly bench = new BenchWorld();
  fps = 60;
  private readonly gl: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly room = new THREE.Scene();
  private readonly sky = new Sky();
  private readonly sun = new THREE.DirectionalLight("#fff", 3);
  private readonly hemi = new THREE.HemisphereLight("#a9c8ee", "#6b6252", 1);
  private readonly lamp = new THREE.DirectionalLight("#fff3e0", 2.6);
  private readonly sunDir = new THREE.Vector3();
  private quality = 1;
  private frames = 0;
  private window = 0;
  private w = 0;
  private hgt = 0;
  private benchOn = false;
  sunAngle = 32;

  constructor(host: HTMLElement) {
    this.canvas.className = "view";
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("aria-label", "3D view. Drag to orbit, scroll to zoom, W and S to move along the tower.");
    host.append(this.canvas);
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: "high-performance" });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.rig = new Rig(this.canvas);
    const pm = new THREE.PMREMGenerator(this.gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.environment = env;
    this.room.environment = env;
    this.room.environmentIntensity = 0.55;
    this.room.background = new THREE.Color("#b9b7b0");

    const shadow = (l: THREE.DirectionalLight, half: number, far: number, size: number): void => {
      l.castShadow = true;
      l.shadow.mapSize.set(size, size);
      Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far });
      l.shadow.normalBias = half * 0.0012;
    };
    shadow(this.sun, 420, 3000, 2048);
    this.lamp.position.set(3.5, 7, 5);
    this.lamp.target.position.set(0, 1.2, 0);
    shadow(this.lamp, 5, 20, 2048);
    this.lamp.shadow.radius = 5;
    this.scene.add(this.sky.mesh, this.sun, this.hemi, this.tower.group);
    this.room.add(this.lamp, this.lamp.target, new THREE.HemisphereLight("#ffffff", "#8a8378", 0.7), this.bench.group);
    const dirty = (): void => void (this.gl.shadowMap.needsUpdate = true);
    this.tower.onRebuild = dirty;
    this.bench.onRebuild = dirty;
  }

  get sunUp(): number {
    return Math.sin((this.sunAngle * Math.PI) / 180);
  }
  setSun(deg: number): void {
    this.sunAngle = deg;
    this.gl.shadowMap.needsUpdate = true;
  }
  setBench(on: boolean): void {
    if (this.benchOn !== on) this.gl.shadowMap.needsUpdate = true;
    this.benchOn = on;
  }
  /** Radians covered by one device pixel. */
  get pxAngle(): number {
    return (2 * Math.tan((this.rig.cam.fov * Math.PI) / 360)) / Math.max(1, this.hgt * this.gl.getPixelRatio());
  }

  resize(): void {
    const w = this.canvas.clientWidth;
    const hgt = this.canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2) * this.quality;
    if (w === this.w && hgt === this.hgt && Math.abs(ratio - this.gl.getPixelRatio()) < 1e-3) return;
    this.w = w;
    this.hgt = hgt;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, hgt, false);
    this.rig.cam.aspect = w / Math.max(1, hgt);
    this.rig.cam.updateProjectionMatrix();
  }

  /** Drop resolution when frames run long and restore it when there is headroom. */
  tune(dt: number): void {
    this.frames += 1;
    this.window += dt;
    if (this.window < 0.7) return;
    this.fps = this.frames / this.window;
    this.frames = 0;
    this.window = 0;
    if (this.fps < 48) this.quality = Math.max(0.45, this.quality * 0.86);
    else if (this.fps > 57) this.quality = Math.min(1, this.quality * 1.06);
  }

  render(time: number): void {
    const cam = this.rig.cam;
    if (this.benchOn) {
      this.gl.toneMappingExposure = 0.95;
      this.gl.render(this.room, cam);
      return;
    }
    const el = (this.sunAngle * Math.PI) / 180;
    this.sunDir.set(Math.cos(el) * 0.62, Math.sin(el), Math.cos(el) * 0.78);
    // Sunlight reddens near the horizon and is whiter above the air.
    const thick = atmosphere(cam.position.y).rho / 1.225;
    const am = 1 / (Math.max(this.sunUp, 0) + 0.06);
    const dayAt = clamp((this.sunUp + 0.02 + Math.sqrt((2 * cam.position.y) / 6.371e6) * 0.8) * 12, 0, 1);
    this.sun.color.setRGB(Math.exp(-0.05 * am * thick), Math.exp(-0.11 * am * thick), Math.exp(-0.24 * am * thick));
    this.sun.intensity = 4.2 * dayAt;
    this.sun.position.copy(this.sunDir).multiplyScalar(1500);
    const day = clamp(this.sunUp * 4 + 0.35, 0.03, 1);
    this.hemi.intensity = 1.5 * day * (0.25 + 0.75 * thick);
    this.scene.environmentIntensity = 0.45 * day * (0.35 + 0.65 * thick);
    this.gl.toneMappingExposure = 0.72;
    this.sky.update(cam, this.sunDir, time, this.quality > 0.8 ? 18 : 11);
    this.gl.render(this.scene, cam);
  }

  /** Project a world point to CSS pixels, or null when it is behind the camera or off screen. */
  project(x: number, y: number, z: number): { x: number; y: number } | null {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(this.rig.cam.matrixWorldInverse);
    if (p.z > -0.1) return null;
    p.applyMatrix4(this.rig.cam.projectionMatrix);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return null;
    return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.hgt };
  }
}
