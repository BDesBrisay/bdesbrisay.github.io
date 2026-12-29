// RSVP: four foil balloons on ribbon, blown up a little too hard.
import * as THREE from 'three';
import { canvas, mesh, tube, rng, makeNoise, smooth } from '../kit.js';
import { soften } from '../media.js';

export async function build({ matter, small }) {
  const group = new THREE.Group(), r = rng(44), n = makeNoise(44), N = small ? 110 : 168, foil = new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 1, roughness: .10, envMapIntensity: 1.9 }), rose = new THREE.MeshStandardMaterial({ color: '#f4a09a', metalness: 1, roughness: .10, envMapIntensity: 1.9 }), ribbon = matter.wear('satin', { color: '#e9d9b4', rough: .8 }); foil.userData.tone = new THREE.Color('#8f7436'); rose.userData.tone = new THREE.Color('#96635f');
  [...'RSVP'].forEach((letter, q) => {
    const [c, x] = canvas(N, N), s = 1.02 / N, K = N * N; x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.lineWidth = N * .062; x.font = `800 ${N * .92}px "Schibsted Grotesk", Arial`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(letter, N / 2, N * .82); x.strokeText(letter, N / 2, N * .82);
    const a = x.getImageData(0, 0, N, N).data, far = new Float32Array(K), INF = 1e6;
    // Distance to the seam, then a pillow raised over it.
    for (let i = 0; i < K; i++) far[i] = a[i * 4 + 3] > 127 ? INF : 0; const at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? 0 : far[j * N + i];
    for (let pass = 0; pass < 2; pass++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) far[j * N + i] = Math.min(far[j * N + i], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.414, at(i + 1, j - 1) + 1.414); for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) far[j * N + i] = Math.min(far[j * N + i], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.414, at(i - 1, j + 1) + 1.414); }
    let top = 0; for (const v of far) top = Math.max(top, v); let up = new Float32Array(K); for (let i = 0; i < K; i++) { const t = Math.min(1, far[i] / top); up[i] = Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)); } up = soften(up, N, N, Math.round(N / 56), 2);
    const pos = [], idx = [], id = new Int32Array(K).fill(-1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (far[j * N + i] > 0 || at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) {
      const k = j * N + i, e = far[k] / top, X = (i - N / 2) * s, Y = (N / 2 - j) * s, gx = (at(i + 1, j) - at(i - 1, j)), gy = (at(i, j + 1) - at(i, j - 1)), along = Math.atan2(gy, gx);
      // Foil gathers at the seam in short creases that point inwards.
      const run = i * -Math.sin(along) + j * Math.cos(along), crease = Math.sin(run * .82 + n(i * .09, j * .09) * 4) * smooth(0, .10, e) * (1 - smooth(.18, .62, e)) * .0085; id[k] = pos.length / 3; pos.push(X, Y, far[k] ? .012 + up[k] * .150 + crease + n(X * 5, Y * 5 + q) * .006 : .004);
    }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const A = id[j * N + i], B = id[j * N + i + 1], C = id[(j + 1) * N + i], D = id[(j + 1) * N + i + 1]; if (A >= 0 && B >= 0 && C >= 0 && D >= 0) idx.push(A, C, B, B, C, D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const one = new THREE.Group(), front = mesh(g, q % 2 ? rose : foil), back = mesh(g.clone().scale(1, 1, -1), q % 2 ? rose : foil); back.material = back.material.clone(); back.material.side = THREE.BackSide; back.material.userData = { tone: foil.userData.tone }; one.add(front, back);
    const px = (q - 1.5) * .84, py = [.10, .27, .06, .22][q], z = .34 + (q % 2) * .10; one.position.set(px, py, z); one.rotation.set(-.05, [.12, -.10, .06, -.14][q], [.07, -.05, .04, -.08][q]); group.add(one);
    const bend = r.range(-.1, .1); group.add(mesh(tube([new THREE.Vector3(px, py - .36, z), new THREE.Vector3(px + bend, py - .75, z + .03), new THREE.Vector3(px - bend, -1.05, z), new THREE.Vector3(px + bend * .6, -1.42, z + .02)], .0042, 60, 6), ribbon));
  });
  return { group, w: 3.5, h: 2.15, front: .55, animated: false };
}
