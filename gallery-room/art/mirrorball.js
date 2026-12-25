// Doors at Nine: a mirror ball. The dots on the wall are where each facet really sends the light.
import * as THREE from 'three';
import { mesh } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, still }) {
  const group = new THREE.Group(), R = .60, centre = new THREE.Vector3(.35, .12, .95), rows = 42, spin = new THREE.Group(), lamp = new THREE.Vector3(-2.4, 1.7, 5.2).sub(centre).normalize(), chrome = matter.wear('brushed', { color: '#c8c9cc', metalness: .95 });
  const mirror = new THREE.MeshStandardMaterial({ color: '#f4f6fa', metalness: 1, roughness: .035, envMapIntensity: 1.7 }), spots = [], step = Math.PI / rows;
  for (let j = 1; j < rows - 1; j++) { const lat = -Math.PI / 2 + (j + .5) * step, count = Math.round(2 * Math.PI * Math.cos(lat) / step); for (let i = 0; i < count; i++) spots.push([lat, (i + .5) / count * Math.PI * 2]); }
  // Hand-set glass is never quite level, which is what makes it flash.
  const wob = i => Math.sin(i * 127.1) * .022, tile = R * step * .93;
  spin.add(many(new THREE.BoxGeometry(tile, tile, .008), mirror, spots.length, (i, set) => { const [lat, lon] = spots[i], c = Math.cos(lat); set({ at: [Math.sin(lon) * c * R, Math.sin(lat) * R, Math.cos(lon) * c * R], turn: [0, 0, 0] }); }));
  const m = spin.children[0], o = new THREE.Object3D(); spots.forEach(([lat, lon], i) => { o.position.setFromSphericalCoords(R, Math.PI / 2 - lat, lon); o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2); o.rotateX(wob(i)); o.rotateY(wob(i + 999)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  spin.add(mesh(new THREE.SphereGeometry(R - .006, 48, 32), new THREE.MeshStandardMaterial({ color: '#141416', roughness: .8 }))); spin.position.copy(centre); group.add(spin);
  group.add(mesh(new THREE.CylinderGeometry(.07, .09, .06, 32), chrome, { at: [centre.x, centre.y + R + .015, centre.z] })); group.add(mesh(new THREE.CylinderGeometry(.008, .008, 3, 10), chrome, { at: [centre.x, centre.y + R + 1.5, centre.z] })); group.add(mesh(new THREE.CylinderGeometry(.055, .055, .12, 32), chrome, { at: [centre.x, centre.y + R + .5, centre.z] }));
  const uniforms = { turn: { value: 0 }, ball: { value: centre }, lamp: { value: lamp }, facet: { value: step }, power: { value: 1 } };
  const dots = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float turn, facet, power; uniform vec3 ball, lamp; varying vec3 p; float h(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
      void main(){ vec3 d = p - ball, n = normalize(normalize(d) + lamp); float lat = asin(clamp(n.y, -1., 1.)), row = floor((lat + 1.5707963) / facet), mid = (row + .5) * facet - 1.5707963, count = floor(6.2831853 * cos(mid) / facet + .5), lon = atan(n.x, n.z) - turn, cell = mod(lon / 6.2831853 * count, count), id = floor(cell);
        vec2 q = vec2((fract(cell) - .5) * cos(lat) * 6.2831853 / count, lat - mid) / facet; q += (vec2(h(vec2(id, row)), h(vec2(row, id + 9.))) - .5) * .34; float r = length(q * vec2(1.05, 1.)), dot_ = smoothstep(.150, .095, r) + .16 * smoothstep(.27, .08, r), near = 1. / (.55 + dot(d, d) * .30), tint = h(vec2(id * 3., row * 7.));
        vec3 c = mix(vec3(1., .90, .74), mix(vec3(1., .52, .62), vec3(.62, .80, 1.), step(.5, tint)), smoothstep(.70, .72, abs(tint - .5) * 2.)); gl_FragColor = vec4(c * dot_ * near * power * (.35 + .8 * h(vec2(id + 4., row))) * .85 * smoothstep(-3.6, -.6, p.x), 1.); }` });
  const wall = mesh(new THREE.PlaneGeometry(11, 7), dots, { cast: false, receive: false, at: [0, 0, .012] }); wall.userData.ghost = true; wall.renderOrder = 1; group.add(wall);
  const set = a => { uniforms.turn.value = spin.rotation.y = a; }; set(.4);
  return { group, w: 3.4, h: 2.6, front: 1.0, animated: !still, lit(v) { uniforms.power.value = v; }, update(t) { set(.4 + t * .16); } };
}
