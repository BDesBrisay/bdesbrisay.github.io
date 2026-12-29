// No Centre: glass and brass, joined so that no single joint matters.
import * as THREE from 'three';
import { rng } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, still }) {
  const group = new THREE.Group(), r = rng(203), brass = matter.wear('brushed', { color: '#c99a4c', metalness: .92 }), dots = [];
  for (let tries = 0; dots.length < 46 && tries < 4000; tries++) { const p = new THREE.Vector3(r.range(-1.72, 1.72), r.range(-1.08, 1.08), r.range(.12, .62)); if ((p.x / 1.75) ** 2 + (p.y / 1.12) ** 2 > 1) continue; if (dots.every(q => Math.hypot(q.x - p.x, q.y - p.y) > .33)) { p.size = r() ** 2.2 * .115 + .038; dots.push(p); } }
  const rods = new Map(); dots.forEach((p, i) => dots.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([d, j]) => { if (d < .85) rods.set([i, j].sort((a, b) => a - b).join(), [p, dots[j]]); }));
  const o = new THREE.Object3D(), list = [...rods.values()], bars = many(new THREE.CylinderGeometry(.0052, .0052, 1, 10).rotateX(Math.PI / 2), brass, list.length, (i, set) => set({ at: [0, 0, 0] }));
  list.forEach(([a, b], i) => { o.position.copy(a).lerp(b, .5); o.scale.set(1, 1, a.distanceTo(b)); o.lookAt(b); o.updateMatrix(); bars.setMatrixAt(i, o.matrix); }); bars.computeBoundingSphere(); group.add(bars);
  group.add(many(new THREE.SphereGeometry(1, 24, 16), brass, dots.length, (i, set) => set({ at: dots[i].toArray(), size: .017 + dots[i].size * .10 })));
  const posts = dots.filter((_, i) => i % 4 === 0); group.add(many(new THREE.CylinderGeometry(.0055, .0055, 1, 10).rotateX(Math.PI / 2), brass, posts.length, (i, set) => set({ at: [posts[i].x, posts[i].y, posts[i].z / 2], size: [1, 1, posts[i].z] }))); group.add(many(new THREE.CylinderGeometry(.026, .028, .012, 28).rotateX(Math.PI / 2), brass, posts.length, (i, set) => set({ at: [posts[i].x, posts[i].y, .006] })));
  // Blown glass: a thin tinted shell, brightest where you look along it.
  const tints = ['#ffffff', '#f3a63a', '#dfefff', '#3f78ff', '#ffffff', '#ffd9a0'], shell = dots.filter(p => p.size > .05);
  tints.forEach((tint, k) => { const own = shell.filter((_, i) => i % tints.length === k); if (!own.length) return;
    const glass = new THREE.MeshPhysicalMaterial({ color: tint, roughness: .02, metalness: 0, transparent: true, opacity: 1, depthWrite: false, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: .02 });
    glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float edge = 1. - abs(dot(normalize(vViewPosition), normal)); vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular + clearcoatSpecularDirect + clearcoatSpecularIndirect; diffuseColor.a = clamp(.10 + .75 * pow(edge, 2.6) + dot(shine, vec3(.5)), 0., 1.); outgoingLight = mix(diffuseColor.rgb * .55, outgoingLight, .5) + shine;\n#include <opaque_fragment>`); }; glass.customProgramCacheKey = () => 'blown';
    const m = many(new THREE.SphereGeometry(1, 48, 32), glass, own.length, (i, set) => set({ at: own[i].toArray(), size: own[i].size * 1.35 }), { cast: false }); m.renderOrder = 3; group.add(m); });
  return { group, w: 3.5, h: 2.3, front: .5, animated: false };
}
