// Specimen: an identity document whose portrait is a fingerprint. Line-engraved like a banknote,
// with a foil that says one thing from the left and another from the right.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, clamp, smooth, mix, breathe } from '../kit.js';

export async function build({ small, tell }) {
  const w = 3.3, h = 2.08, r = rng(585), n = makeNoise(58), S = small ? 2048 : 3400, T = Math.round(S * h / w), k = S / 3300, [c, x] = canvas(S, T);
  x.scale(k, k);                                           // millimetres from here on
  const W = 3300, H = 2080, blue = '#2f5d75', deep = '#173242', rose = '#b4573f', sea = '#5b93a5';
  let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#dfe9e8'); g.addColorStop(.45, '#f1ece0'); g.addColorStop(1, '#d6e3e8'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { x.strokeStyle = r.pick(['#c2563f', '#3d6fae', '#4f8f63']); x.globalAlpha = .5; x.lineWidth = 1.6; const px = r() * W, py = r() * H, a = r() * 7; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * 16, py + Math.sin(a) * 16, px + Math.cos(a + 1) * 26, py + Math.sin(a + 1) * 26); x.stroke(); } x.globalAlpha = 1;

  // Ground: long waves whose spacing breathes.
  x.lineWidth = 1.5;
  for (let i = 0; i < 118; i++) { x.strokeStyle = i % 2 ? '#8fb6bf' : '#d9ab95'; x.globalAlpha = .62; x.beginPath(); for (let px = 150; px <= W - 150; px += 14) { const t = px / W, y = 160 + i * 15 + Math.sin(t * 15 + i * .055) * 34 * Math.sin(i * .053 + t * 3) + Math.sin(t * 41 - i * .11) * 7; x[px === 150 ? 'moveTo' : 'lineTo'](px, y); } x.stroke(); }
  x.globalAlpha = 1; await breathe();
  // A rosette is one curve drawn many times while its lobes slide.
  const rosette = (cx, cy, R, lobes, turns, colour, inner, wobble, width = 1.7) => {
    x.strokeStyle = colour; x.lineWidth = width;
    for (let j = 0; j < turns; j++) { const t = j / turns; x.beginPath(); for (let i = 0; i <= 900; i++) { const a = i / 900 * 6.28319, q = R * (mix(inner, 1, t) + wobble * Math.cos(lobes * a + t * 6.283) * Math.sin(t * 3.14159 + .35) + wobble * .42 * Math.cos(lobes * 3 * a - t * 9)); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.stroke(); }
  };
  rosette(2280, 900, 690, 12, 46, '#6c9fae', .22, .1); rosette(2280, 900, 470, 8, 34, rose, .3, .13, 1.6); rosette(2280, 900, 235, 16, 22, blue, .2, .12, 1.7);
  rosette(1650, 1640, 240, 10, 24, '#7fa9b5', .2, .13, 1.5); rosette(2950, 330, 170, 9, 20, rose, .25, .14, 1.5);
  await breathe();

  // ---- the portrait ----
  const PX = 190, PY = 250, PW = 1080, PH = 1430, q = small ? .7 : 1.05, pw = Math.round(PW * q), ph = Math.round(PH * q), [f, y] = canvas(pw, ph), img = y.createImageData(pw, ph), whorl = [];
  for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = r.range(.16, .95); whorl.push([Math.cos(a) * d * 330, Math.sin(a) * d * 430 - 20, r() < .5 ? 1 : -1]); }
  const lobe = (u, v, cx, cy, a, b) => Math.exp(-(((u - cx) / a) ** 2 + ((v - cy) / b) ** 2));
  const DK = [23, 50, 66];
  for (let j = 0, i = 0; j < ph; j++) {
    for (let e = 0; e < pw; e++, i += 4) {
      const u = e / q - PW / 2, v = j / q - 600, taper = v > 0 ? 1 - .2 * (v / 440) ** 2 : 1, d = Math.hypot(u / (335 * taper), v / 440);
      const neck = v > 200 && Math.abs(u) < 168 + Math.max(0, v - 470) * .25, sh = v - (505 + (Math.abs(u) / 470) ** 2.3 * 250 - 60 * Math.exp(-((u / 150) ** 2)));
      let on = 0;
      if (d < 1) {
        // Light from the upper left on an egg, with sockets, nose, lips and hair as soft shadows.
        const nz = Math.sqrt(1 - d * d), nx = u / 335, ny = v / 440;
        let L = clamp(.12 + .74 * (-.42 * nx - .3 * ny + .84 * nz));
        L -= .62 * lobe(u, v, -124, -46, 70, 30) + .66 * lobe(u, v, 124, -46, 70, 30) + .42 * lobe(u, v, -126, -112, 86, 15) + .46 * lobe(u, v, 126, -112, 86, 15);
        L -= .42 * lobe(u, v, 44, 40, 20, 96) + .56 * lobe(u, v, 10, 128, 54, 15) + .62 * lobe(u, v, 4, 212, 92, 13) + .36 * lobe(u, v, 6, 268, 70, 18);
        L += .26 * lobe(u, v, -10, 52, 17, 80) + .17 * lobe(u, v, -165, 70, 66, 58) + .1 * lobe(u, v, 0, 238, 60, 12);
        const hair = smooth(-205, -262, v + 46 * Math.cos(u / 125) + n(u / 40, 3) * 26); L = mix(L, .1 + .16 * nz, hair);
        let phase = Math.hypot(u * 1.16, (v + 20) * .9) * .40 + n(u / 190, v / 190) * 5.2 + n(u / 80 + 9, v / 80) * 1.1 + Math.atan2(v + 20, u);
        for (const [a, b, s] of whorl) phase += s * Math.atan2(v - b, u - a);
        const ridge = .5 + .5 * Math.cos(phase), pores = n(u / 5, v / 5) * .13;
        on = smooth(L * 1.02 - .13, L * 1.02 + .13, ridge + pores) * smooth(1, .985, d);
      } else if (neck && sh < 0) {
        const L = clamp(.62 - u / 420 - .5 * smooth(620, 380, v)); on = smooth(L - .14, L + .14, .5 + .5 * Math.cos((v + 60 * Math.cos(u / 118)) * .42 + n(u / 120, v / 120) * 2)) * smooth(168, 164, Math.abs(u) - Math.max(0, v - 470) * .25);
      } else if (sh >= 0) {
        const lapel = Math.abs(Math.abs(u) - 60 - (v - 480) * .36) < 7 && v > 520, L = clamp(.34 - u / 1500 + .1 * n(u / 90, v / 60)); on = lapel ? 0 : smooth(L - .14, L + .14, .5 + .5 * Math.cos(sh * .36 + Math.sin(u / 60) * 1.5));
      } else on = .34 * smooth(.3, .62, .5 + .5 * Math.cos((e / q + j / q) * .3)) * smooth(.98, 1.12, d);
      img.data[i] = DK[0]; img.data[i + 1] = DK[1]; img.data[i + 2] = DK[2]; img.data[i + 3] = 255 * on;
    }
    if (j % 60 === 0) await breathe();
  }
  y.putImageData(img, 0, 0);
  x.fillStyle = '#eef0e9'; x.fillRect(PX, PY, PW, PH); x.drawImage(f, PX, PY, PW, PH); x.strokeStyle = deep; x.lineWidth = 7; x.strokeRect(PX, PY, PW, PH); x.lineWidth = 2; x.strokeRect(PX - 13, PY - 13, PW + 26, PH + 26);

  // ---- type ----
  x.fillStyle = deep; x.font = '800 172px "Schibsted Grotesk", Arial'; if ('letterSpacing' in x) x.letterSpacing = '-3px'; x.fillText('SPECIMEN', 1395, 420);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  const field = (label, value, px, py) => { x.fillStyle = '#4d7484'; x.font = '500 38px "Schibsted Grotesk", Arial'; x.fillText(label, px, py); x.fillStyle = deep; x.font = '700 68px "Schibsted Grotesk", Arial'; x.fillText(value, px, py + 74); };
  field('Name', 'Anybody', 1400, 640); field('Issued to', 'Whoever is holding it', 1400, 830); field('Valid', 'Until checked', 1400, 1020);
  x.fillStyle = rose; x.font = '700 78px Menlo, Consolas, monospace'; x.fillText('585 0216 08', 2300, 1660);
  x.fillStyle = deep; x.font = '600 71px Menlo, Consolas, monospace'; const strip = s => s.padEnd(66, '<').slice(0, 66); x.fillText(strip('IDREAL<<IDENTITIES<<SPECIMEN'), 200, 1812); x.fillText(strip('5850216<08<<ANYBODY<<LOOK<CLOSER'), 200, 1892);

  // ---- border: engine turning, then microprint ----
  for (const [o, colour] of [[62, blue], [62, rose]]) for (let j = 0; j < 7; j++) { x.strokeStyle = colour; x.lineWidth = 1.6; const P = 2 * (W + H) - 8 * o; x.beginPath(); for (let i = 0; i <= 5200; i++) { let d = i / 5200 * P, X, Y; const a = Math.sin(i / 5200 * 6.28319 * 190 + j * .9 + (colour === rose ? 3.14 : 0)) * 19, L = W - 2 * o, M = H - 2 * o; if (d < L) { X = o + d; Y = o + a; } else if ((d -= L) < M) { X = W - o - a; Y = o + d; } else if ((d -= M) < L) { X = W - o - d; Y = H - o - a; } else { d -= L; X = o + a; Y = H - o - d; } x[i ? 'lineTo' : 'moveTo'](X, Y); } x.stroke(); }
  x.font = '700 23px "Schibsted Grotesk", Arial'; x.fillStyle = deep; x.textBaseline = 'middle';
  const words = 'REAL IDENTITIES ', unit = x.measureText(words).width, runs = [[112, 112, 0, W - 224], [W - 112, 112, 1, H - 224], [W - 112, H - 112, 2, W - 224], [112, H - 112, 3, H - 224]], slots = [];
  for (const [ox, oy, turn, len] of runs) for (let d = 0; d + unit < len; d += unit) slots.push([ox, oy, turn, d]);
  const bad = Math.floor(Math.random() * slots.length); let wrong;
  slots.forEach(([ox, oy, turn, d], i) => { x.save(); x.translate(ox, oy); x.rotate(turn * Math.PI / 2); x.fillText(i === bad ? 'REAL IDENTITLES ' : words, d, 0); x.restore(); if (i === bad) { const a = turn * Math.PI / 2, m = d + unit / 2; wrong = [(ox + Math.cos(a) * m) / W * w - w / 2, h / 2 - (oy + Math.sin(a) * m) / H * h]; } });
  x.textBaseline = 'alphabetic';

  const group = new THREE.Group(), map = texture(c, { anisotropy: 16 }), shape = new THREE.Shape(), R = .1, a = w / 2, b = h / 2;
  shape.moveTo(-a + R, -b); shape.lineTo(a - R, -b); shape.absarc(a - R, -b + R, R, -Math.PI / 2, 0); shape.lineTo(a, b - R); shape.absarc(a - R, b - R, R, 0, Math.PI / 2); shape.lineTo(-a + R, b); shape.absarc(-a + R, b - R, R, Math.PI / 2, Math.PI); shape.lineTo(-a, -b + R); shape.absarc(-a + R, -b + R, R, Math.PI, Math.PI * 1.5);
  const card = new THREE.ExtrudeGeometry(shape, { depth: .022, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 3, curveSegments: 20 }), uv = card.attributes.uv, pos = card.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + .5, pos.getY(i) / h + .5);
  group.add(mesh(card, [new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: -.5, roughness: .55, clearcoat: .25, clearcoatRoughness: .35 }), new THREE.MeshStandardMaterial({ color: '#dfe7e6', roughness: .5 })], { at: [0, 0, .045] }));
  for (const [px, py] of [[-1.2, .7], [1.2, .7], [-1.2, -.7], [1.2, -.7]]) group.add(mesh(new THREE.CylinderGeometry(.03, .03, .045, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#333' }), { at: [px, py, .0225] }));

  // ---- foil ----
  const glyph = (draw) => { const [m, z] = canvas(512, 512); z.fillStyle = '#000'; z.fillRect(0, 0, 512, 512); z.strokeStyle = z.fillStyle = '#fff'; z.lineWidth = 58; z.lineCap = z.lineJoin = 'round'; z.textAlign = 'center'; z.textBaseline = 'middle'; draw(z); return texture(m, { srgb: false }); };
  const foil = new THREE.ShaderMaterial({
    transparent: true, uniforms: { yes: { value: glyph(z => { z.beginPath(); z.moveTo(150, 268); z.lineTo(228, 346); z.lineTo(368, 176); z.stroke(); }) }, no: { value: glyph(z => { z.font = '800 360px "Schibsted Grotesk", Arial'; z.fillText('?', 256, 274); }) }, level: { value: 1 } },
    vertexShader: 'varying vec2 u; varying vec3 e; void main(){ u = uv; vec4 p = modelMatrix * vec4(position,1.); e = cameraPosition - p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D yes, no; uniform float level; varying vec2 u; varying vec3 e;
      vec3 hue(float t){ return clamp(.55 + .6 * cos(6.2832 * (t + vec3(0., .33, .67))), 0., 1.); }
      void main(){ vec2 q = u * 2. - 1.; float r = length(q), a = atan(q.y, q.x); float edge = .93 + .045 * cos(a * 24.);
        if (r > edge) discard; vec2 v = e.xy / e.z; float tilt = v.x * 9.;
        float side = smoothstep(-.35, .35, tilt + .15 * sin(a * 3.));
        float mark = mix(texture2D(yes, u).r, texture2D(no, u).r, side);
        float rays = a * 12. / 6.2832 + r * 1.5, rings = r * 5.;
        float groove = mix(rings + a / 6.2832, rays, step(.62, r)); groove = mix(groove, r * 2. - a / 6.2832 * 2. + .5, mark);
        vec3 c = hue(groove * .5 + v.x * 6. + v.y * 7. + q.x * .3) * (.34 + .5 * pow(.5 + .5 * cos(a * 2. - tilt * 2.6 - r * 3.), 2.));
        c = mix(vec3(.5, .55, .58), c, .72) * (.82 + .3 * mark);
        c *= .88 + .12 * step(.5, fract(r * 46.)); c += (1. - smoothstep(0., .03, abs(r - .66))) * .22 + (1. - smoothstep(0., .02, edge - r)) * .25;
        gl_FragColor = vec4(c * (.25 + .75 * level), .95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  group.add(mesh(new THREE.PlaneGeometry(.68, .68), foil, { cast: false, receive: false, at: [1.12, -.14, .073] }));
  return {
    group, w, h, front: .075, animated: false, lit(v) { foil.uniforms.level.value = v; },
    click(p) { if (Math.abs(p.x - wrong[0]) > .15 || Math.abs(p.y - wrong[1]) > .15) return false; tell('Good eye. It says IDENTITLES, so this one is a fake.'); return true; }, wrong
  };
}
