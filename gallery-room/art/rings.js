// Growth Rings: a slice of walnut with exactly as many rings as years of writing code.
import * as THREE from 'three';
import { canvas, texture, mesh, makeNoise, rng } from '../kit.js';
import { many } from '../media.js';

export async function build({ matter, bin, item, items }) {
  const first = item.learningStartYear || 2011, years = Math.max(3, new Date().getFullYear() - first), R = 1.16, n = makeNoise(41), r = rng(8), group = new THREE.Group(), front = .11;
  const edge = a => 1 + n(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3) * .10 + n(Math.cos(a) * 4, Math.sin(a) * 4 + 9) * .028;
  const wood = matter.make({ size: 2.7, px: 3072, wrap: false, args: [years, R, 0, 0], tools: `
      float rim(float a){ return 1. + .10 * fbm(vec2(cos(a), sin(a)) * 1.2 + 7., vec2(999.), 2); }`, code: `
      vec2 p = (u - .5) * M, q = p - vec2(.05, .03); float a = atan(q.y, q.x), d = length(q);
      float wob = .030 * gn(q * 2.2 + 3., vec2(999.)) + .012 * gn(q * 6. + 31., vec2(999.)) + .003 * gn(q * 26., vec2(999.)); float t = pow(clamp((d + wob * smoothstep(.0, .5, d)) / (P.y * 1.03), 0., 1.3), .86) * P.x, f = fract(t), id = floor(t);
      float late = smoothstep(.35, .93, f) * (1. - smoothstep(.955, 1., f)), thin = .5 + .5 * sin(t * 6.2831853 * 7. + 3. * gn(q * 9., vec2(999.))), heart = smoothstep(P.x * .86, P.x * .70, t + 1.2 * gn(q * 3., vec2(999.)));
      vec3 sap = vec3(.62, .43, .25), core = vec3(.29, .155, .078); c = mix(sap, core, heart * .92); c *= 1.10 - .56 * late - .09 * thin; c *= .90 + .22 * h1(vec2(id, 3.));
      float ray = smoothstep(.45, .8, gn(vec2(a * 75., d * 5.), vec2(471.2389, 999.))); c *= 1. + .13 * ray; float pores = smoothstep(.30, .6, gn(vec2(a * d * 210., d * 260.), vec2(9999.))) * (1. - late); c *= 1. - .38 * pores;
      float saw = gn(vec2(p.x * 3. + p.y * .8, p.y * 130. + p.x * 20.), vec2(9999.)); c *= 1. + .035 * saw;
      float wedge = 0.; for (int i = 0; i < 5; i++) { float w = float(i) * 1.31 + .75, da = abs(mod(a - w - .05 * gn(vec2(d * 7., w), vec2(999.)) + 3.14159, 6.2831853) - 3.14159) * d, o = i == 0 ? .017 * smoothstep(.1, 1.1, d) : .0042 * smoothstep(.45, 1.2, d) * h1(vec2(w * 9., 1.)); wedge = max(wedge, 1. - smoothstep(o * .7, o + .0016, da)); }
      c *= 1. - .93 * wedge; float bark = smoothstep(P.y * 1.012, P.y * 1.03, d + wob); c = mix(c, vec3(.13, .085, .055) * (.7 + .7 * gn(p * 50., vec2(999.))), bark * .0);
      r = .47 + .25 * pores - .08 * late + .3 * wedge; h = -.00016 * pores - .0004 * late - .012 * wedge + .00016 * saw + .002 * gn(q * 1.7, vec2(999.));` }, bin);
  // The face, as rings of points so the light can fall across it; then the bark round the side.
  const A = 220, B = 26, pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, d = j / B * R * edge(a), x = Math.cos(a) * d, y = Math.sin(a) * d; pos.push(x, y, j === B ? front - .008 : front); nor.push(j === B ? Math.cos(a) * .6 : 0, j === B ? Math.sin(a) * .6 : 0, j === B ? .8 : 1); uv.push(x / 2.7 + .5, y / 2.7 + .5); if (i < A && j < B) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + A + 2, k, k + A + 2, k + 1); } }
  const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); face.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); face.setIndex(idx);
  group.add(mesh(face, matter.wear(wood, { bump: 1.2 })));
  const L = 10, bp = [], bu = [], bi = [];
  for (let j = 0; j <= L; j++) for (let i = 0; i <= A * 3; i++) { const a = i / A / 3 * Math.PI * 2, t = j / L, bump = (Math.abs(n(a * 14, t * 1.2 + 3)) * .055 + n(a * 60, t * 5) * .010) * Math.sin(Math.min(1, t * 5) * 1.57), d = R * edge(a) + bump; bp.push(Math.cos(a) * d, Math.sin(a) * d, (front - .008) * (1 - t)); bu.push(a * R, t * .1); if (i < A * 3 && j < L) { const k = j * (A * 3 + 1) + i; bi.push(k, k + A * 3 + 1, k + A * 3 + 2, k, k + A * 3 + 2, k + 1); } }
  const bark = new THREE.BufferGeometry(); bark.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bark.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bark.setIndex(bi); bark.computeVertexNormals();
  group.add(mesh(bark, matter.wear('cast', { color: '#4a3423', rough: 2, bump: 3 })));

  // A pin on the ring of the year each project began, with a tag that says which.
  const brass = matter.wear('brushed', { color: '#c99b4a', metalness: .9 }), pins = items.filter(p => p.dates && p.id !== 'profile').map(p => ({ title: p.title, year: +p.dates.match(/\d{4}/)[0] })).sort((a, b) => a.year - b.year);
  const spots = pins.map((p, i) => { const t = Math.min(years - .45, Math.max(.6, p.year - first + .5)), d = (t / years) ** (1 / .86) * R * 1.0, a = 1.9 - i * 2.399 * .52; return { ...p, x: .05 + Math.cos(a) * d, y: .03 + Math.sin(a) * d }; });
  group.add(many(new THREE.CylinderGeometry(.0032, .0032, .09, 10).rotateX(Math.PI / 2), brass, spots.length, (i, set) => set({ at: [spots[i].x, spots[i].y, front + .04] })));
  group.add(many(new THREE.SphereGeometry(.0125, 20, 14), brass, spots.length, (i, set) => set({ at: [spots[i].x, spots[i].y, front + .088] })));
  for (const s of spots) {
    const [c, x] = canvas(560, 150); x.fillStyle = '#efe7d4'; x.fillRect(0, 0, 560, 150); x.fillStyle = '#2b2119'; x.textBaseline = 'middle';
    x.font = '600 58px "Schibsted Grotesk", Arial'; const wide = Math.min(1, 330 / x.measureText(s.title).width); x.save(); x.translate(56, 78); x.scale(wide, 1); x.fillText(s.title, 0, 0); x.restore();
    x.font = '400 50px "Schibsted Grotesk", Arial'; x.textAlign = 'right'; x.fillText(s.year, 532, 78); x.fillStyle = '#8d8069'; x.beginPath(); x.arc(24, 75, 10, 0, 7); x.fill();
    const g = new THREE.PlaneGeometry(.28, .075, 14, 1).translate(.132, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, ((p.getX(i) + .01) / .28) ** 2 * -.03); g.computeVertexNormals();
    const tag = mesh(g, new THREE.MeshStandardMaterial({ map: texture(c), roughness: .9, side: THREE.DoubleSide }), { at: [s.x, s.y, front + .068] }); tag.rotation.z = r.range(-.22, .16); group.add(tag);
  }
  return { group, w: 2.6, h: 2.6, front: .2, animated: false };
}
