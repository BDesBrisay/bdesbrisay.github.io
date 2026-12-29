// Doors at Nine: a mirror ball in an empty ballroom. Every dot is where that facet really sends the light, on the
// wall, up the panelling, over the ceiling and across the floor.
import * as THREE from 'three';
import { mesh, dispose } from '../kit.js';

export async function build({ matter, small, still }) {
  const group = new THREE.Group(), rows = small ? 36 : 46, step = Math.PI / rows, uniforms = { turn: { value: 0 }, ball: { value: new THREE.Vector3() }, lamp: { value: new THREE.Vector3() }, facet: { value: step }, power: { value: 1 }, words: { value: new THREE.Vector4() } }; let spin = new THREE.Group();
  const set = a => { uniforms.turn.value = spin.rotation.y = a; };
  return {
    group, mural: true, front: 2.0, look: 1.8, aside: .235, focus: .10, animated: !still, lit(v) { uniforms.power.value = v; }, update(t) { set(.4 + t * .13); },
    arrange({ W, H, narrow, words }) {
      dispose(group); group.clear(); const R = narrow ? .66 : .80, centre = uniforms.ball.value.set(narrow ? .25 : W * .235, narrow ? words.y + words.h / 2 + 1.25 : H * .60, 1.25), chrome = matter.wear('brushed', { color: '#d3d5d9', metalness: .95 }), spots = []; uniforms.lamp.value.set(-2.6, H - .3, 6.4).sub(centre).normalize(); uniforms.words.value.set(words.x, words.y, words.w / 2, words.h / 2);
      for (let j = 1; j < rows - 1; j++) { const lat = -Math.PI / 2 + (j + .5) * step, count = Math.round(2 * Math.PI * Math.cos(lat) / step); for (let i = 0; i < count; i++) spots.push([lat, (i + .5) / count * Math.PI * 2]); }
      // Hand-set glass is never quite level, which is what makes it flash.
      const wob = i => Math.sin(i * 127.1) * .040, tile = R * step * .94, mirror = new THREE.MeshStandardMaterial({ color: '#eef2f8', metalness: 1, roughness: .04, envMapIntensity: 1.5 }), o = new THREE.Object3D();
      mirror.onBeforeCompile = shader => { shader.uniforms.shine = uniforms.power; shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float shine;').replace('#include <opaque_fragment>', `
        { // The lamps of the hall, each a small bright thing that only a few facets can see at once.
          vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix), c = vec3(.030, .040, .046) + vec3(.34, .37, .42) * smoothstep(.05, .95, r.y) + vec3(.10, .17, .12) * smoothstep(-.2, -.9, r.z);
          c += vec3(5.5, 4.9, 4.0) * pow(max(dot(r, normalize(vec3(-.42, .38, .82))), 0.), 90.) + vec3(3.4, 1.5, 1.9) * pow(max(dot(r, normalize(vec3(.86, .22, .46))), 0.), 70.) + vec3(1.3, 2.3, 3.6) * pow(max(dot(r, normalize(vec3(-.90, .10, .30))), 0.), 70.) + vec3(2.8, 2.4, 1.6) * pow(max(dot(r, normalize(vec3(.25, .90, .35))), 0.), 50.) + vec3(2.6, 1.7, .8) * pow(max(dot(r, normalize(vec3(.35, -.40, .85))), 0.), 60.);
          outgoingLight += c * shine; }
        #include <opaque_fragment>`); }; mirror.customProgramCacheKey = () => 'mirrorball';
      const m = new THREE.InstancedMesh(new THREE.BoxGeometry(tile, tile, .010), mirror, spots.length); spots.forEach(([lat, lon], i) => { o.position.setFromSphericalCoords(R, Math.PI / 2 - lat, lon); o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2); o.rotateX(wob(i)); o.rotateY(wob(i + 999)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true;
      spin = new THREE.Group(); spin.position.copy(centre); spin.add(m, mesh(new THREE.SphereGeometry(R - .005, 64, 40), new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .7 }))); group.add(spin);
      group.add(mesh(new THREE.CylinderGeometry(.09, .12, .07, 40), chrome, { at: [centre.x, centre.y + R + .015, centre.z] }), mesh(new THREE.CylinderGeometry(.010, .010, H - centre.y - R, 12), chrome, { at: [centre.x, (H + centre.y + R) / 2, centre.z] }), mesh(new THREE.CylinderGeometry(.075, .075, .20, 40), chrome, { at: [centre.x, H - .10, centre.z] }));
      const dots = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms, side: THREE.DoubleSide,
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float turn, facet, power; uniform vec3 ball, lamp; uniform vec4 words; varying vec3 p; float h(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
          void main(){ vec3 d = p - ball, n = normalize(normalize(d) + lamp); float lat = asin(clamp(n.y, -1., 1.)), row = floor((lat + 1.5707963) / facet), mid = (row + .5) * facet - 1.5707963, count = floor(6.2831853 * cos(mid) / facet + .5), lon = atan(n.x, n.z) - turn, cell = mod(lon / 6.2831853 * count, count), id = floor(cell);
            vec2 q = vec2((fract(cell) - .5) * cos(lat) * 6.2831853 / count, lat - mid) / facet; q += (vec2(h(vec2(id, row)), h(vec2(row, id + 9.))) - .5) * .34; float r = length(q * vec2(1.05, 1.)), e = fwidth(r), dot_ = smoothstep(.150 + e, .105 - e, r) + .14 * smoothstep(.27, .08, r), near = 1. / (.62 + dot(d, d) * .11), tint = h(vec2(id * 3., row * 7.));
            // Nothing lands on the words, and beads of light fade where the picture could no longer draw them.
            vec2 w = max(abs(p.xy - words.xy) - words.zw, 0.); float clear = p.z < .1 ? smoothstep(.05, .85, length(w)) : 1.; clear *= smoothstep(.34, .10, e);
            vec3 c = mix(vec3(1., .90, .74), mix(vec3(1., .46, .60), vec3(.55, .78, 1.), step(.5, tint)), smoothstep(.62, .64, abs(tint - .5) * 2.)); gl_FragColor = vec4(c * dot_ * near * power * (.35 + .8 * h(vec2(id + 4., row))) * clear * 1.05, 1.); }` });
      const D = 7.5, face = (w, h, place) => { const f = mesh(place(new THREE.PlaneGeometry(w, h)), dots, { cast: false, receive: false }); f.userData.ghost = true; f.renderOrder = 1; group.add(f); };
      face(W, H, g => g.translate(0, H / 2, .014)); face(W, D, g => g.rotateX(Math.PI / 2).translate(0, H - .012, D / 2)); face(W, D, g => g.rotateX(-Math.PI / 2).translate(0, .006, D / 2)); for (const s of [-1, 1]) face(D, H, g => g.rotateY(-s * Math.PI / 2).translate(s * (W / 2 - .030), H / 2, D / 2));
      this.glows = [{ at: [centre.x, centre.y, 2.6], aim: [centre.x, centre.y, 0], size: [1.4, 1.4], color: '#fff0d8', power: 1.1 }]; set(.4);
    }
  };
}
