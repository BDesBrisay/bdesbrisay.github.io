import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Square strut from a to b. */
export function strut(a: THREE.Vector3Like, b: THREE.Vector3Like, thick: number): THREE.BufferGeometry {
  const p = new THREE.Vector3().copy(a as THREE.Vector3);
  const q = new THREE.Vector3().copy(b as THREE.Vector3);
  const dir = q.clone().sub(p);
  const len = dir.length();
  const g = new THREE.BoxGeometry(thick, len, thick);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
}

export const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) g.deleteAttribute("uv");
  return mergeGeometries(flat);
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}

export function std(color: string, roughness = 0.6, metalness = 0.1, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

export function glass(color: string, opacity: number): THREE.MeshStandardMaterial {
  return std(color, 0.12, 0.1, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
}

/** A standing person, 1.75 m tall, for scale. */
export function person(shirt: string): THREE.Group {
  const g = new THREE.Group();
  const cloth = std(shirt, 0.9);
  const dark = std("#2b303a", 0.9);
  const skin = std("#c08a68", 0.8);
  g.add(
    mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), cloth, 0, 1.17, 0),
    mesh(new THREE.SphereGeometry(0.115, 14, 10), skin, 0, 1.63, 0),
    mesh(new THREE.CapsuleGeometry(0.075, 0.66, 4, 8), dark, -0.09, 0.44, 0),
    mesh(new THREE.CapsuleGeometry(0.075, 0.66, 4, 8), dark, 0.09, 0.44, 0),
    mesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), cloth, -0.215, 1.14, 0),
    mesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), cloth, 0.215, 1.14, 0),
    mesh(new THREE.SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std("#f3f4f5", 0.5), 0, 1.65, 0),
  );
  return g;
}

export function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) (m as THREE.Material).dispose();
    }
  });
}
