// Town Meeting: a megaphone made of people, and a reading glass that shows them properly.
import * as THREE from 'three';
import { canvas, texture, mesh, rng, makeNoise, frameGeometry, clamp, breathe } from '../kit.js';

const SIGNS = ['FIX ELM ST', 'BIKE LANES', 'MORE TREES', 'VOTE', 'LIBRARY HOURS', 'DOG PARK', 'NO DOG PARK', 'POTHOLE #9', 'SCHOOL BUS', 'BUDGET?', 'LESS NOISE', 'MORE NOISE', 'STOP SIGN HERE', 'CLEAN WATER', 'POOL IN JULY', 'RENT', 'SIDEWALKS', 'SNACKS', 'LET ME SPEAK', 'I LIKE ZONING', 'READ PAGE 40', 'WHO PAINTED THIS'];
const INKS = { navy: '#17294e', blue: '#3b74bb', mauve: '#735c9c', pale: '#a3b1c2' };

// One person, feet at (0, 0), about 1.9 units tall. Cut like lino: flat ink, white gouges.
function figure(x, p, ink, paper, fine) {
  // A cut halo keeps each person apart from the crowd behind.
  x.strokeStyle = x.fillStyle = paper; x.lineJoin = 'round'; x.lineWidth = .2;
  x.beginPath(); x.ellipse(0, -1.62, .19, .22, 0, 0, 7); x.stroke(); x.strokeRect(-.27 * p.girth, -1.32, .54 * p.girth, 1.32); if (p.dress) { x.lineWidth = .3; x.strokeRect(-.3 * p.girth, -.8, .6 * p.girth, .42); }
  const cut = (w, ...pts) => { x.strokeStyle = paper; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); };
  const wide = .3 * p.girth;
  x.strokeStyle = x.fillStyle = ink; x.lineCap = 'round'; x.lineJoin = 'round';
  if (p.sign) { x.lineWidth = .05; x.beginPath(); x.moveTo(p.side * .42, -1.2); x.lineTo(p.side * .42, -2.3); x.stroke(); }
  if (p.pose) { x.lineWidth = .15; x.beginPath(); x.moveTo(p.side * wide * .8, -1.2); x.lineTo(p.side * .46, -1.38); x.lineTo(p.side * (p.sign ? .42 : .4), p.sign ? -1.62 : -2.0); x.stroke(); }
  if (p.pose === 2) { x.beginPath(); x.moveTo(-p.side * wide * .8, -1.2); x.lineTo(-p.side * .48, -1.4); x.lineTo(-p.side * .38, -2.0); x.stroke(); }
  x.beginPath();
  if (p.dress) { x.moveTo(-wide * .8, -1.3); x.quadraticCurveTo(0, -1.42, wide * .8, -1.3); x.lineTo(wide * 1.45, -.35); x.lineTo(-wide * 1.45, -.35); }
  else { x.moveTo(-wide, -1.16); x.quadraticCurveTo(-wide, -1.36, -wide * .5, -1.36); x.lineTo(wide * .5, -1.36); x.quadraticCurveTo(wide, -1.36, wide, -1.16); x.lineTo(wide * .92, -.55); x.lineTo(wide * .86, 0); x.lineTo(.04, 0); x.lineTo(0, -.5); x.lineTo(-.04, 0); x.lineTo(-wide * .86, 0); x.lineTo(-wide * .92, -.55); }
  x.closePath(); x.fill();
  if (p.dress) { x.lineWidth = .1; x.beginPath(); x.moveTo(-.1, -.35); x.lineTo(-.1, -.02); x.moveTo(.1, -.35); x.lineTo(.1, -.02); x.stroke(); }
  x.beginPath(); x.ellipse(0, -1.62, .185, .22, 0, 0, 7); x.fill();
  cut(.035, [-wide * .5, -1.37], [wide * .5, -1.37]);
  if (p.hair === 1) { x.beginPath(); x.ellipse(0, -1.68, .235, .22, 0, 3.1, 6.3); x.fill(); x.fillRect(-.235, -1.7, .1, .34); x.fillRect(.135, -1.7, .1, .34); }
  if (p.hair === 2) { x.beginPath(); x.arc(0, -1.72, .3, 0, 7); x.fill(); }
  if (p.hair === 3) { x.fillRect(-.3, -1.8, .6, .055); x.fillRect(-.17, -1.98, .34, .2); }
  if (p.hair === 4) { x.beginPath(); x.arc(0, -1.9, .09, 0, 7); x.fill(); }
  if (fine) {
    // Detail that only survives under the glass.
    x.fillStyle = paper; x.beginPath(); x.ellipse(p.look * .03, -1.59, .125, .15, 0, 0, 7); x.fill();
    x.fillStyle = ink; for (const s of [-1, 1]) { x.beginPath(); x.arc(p.look * .055 + s * .05, -1.61, .016, 0, 7); x.fill(); }
    x.strokeStyle = ink; x.lineWidth = .018; x.beginPath(); x.moveTo(p.look * .06, -1.6); x.lineTo(p.look * .075 + .012, -1.55); x.lineTo(p.look * .055, -1.545); x.stroke();
    x.beginPath(); if (p.mouth === 0) { x.ellipse(p.look * .05, -1.495, .028, .034, 0, 0, 7); x.fill(); } else { x.arc(p.look * .05, p.mouth === 1 ? -1.53 : -1.46, .045, p.mouth === 1 ? .5 : 3.6, p.mouth === 1 ? 2.6 : 5.8); x.stroke(); }
    if (p.glasses) { x.lineWidth = .014; for (const s of [-1, 1]) { x.beginPath(); x.arc(p.look * .055 + s * .052, -1.61, .04, 0, 7); x.stroke(); } }
    if (p.coat === 0) { cut(.022, [0, -1.3], [0, -.6]); for (let i = 0; i < 4; i++) { x.fillStyle = paper; x.beginPath(); x.arc(.05, -1.2 + i * .15, .013, 0, 7); x.fill(); } }
    if (p.coat === 1) for (let i = 0; i < 6; i++) cut(.02, [-wide * .7, -1.24 + i * .11], [wide * .7, -1.24 + i * .11]);
    if (p.coat === 2) for (let i = -2; i <= 2; i++) cut(.018, [i * wide * .3, -1.25], [i * wide * .34, -.72]);
    if (p.coat === 3) { cut(.02, [-wide * .5, -1.3], [0, -1.02], [wide * .5, -1.3]); cut(.02, [-wide * .4, -.9], [-wide * .1, -.9], [-wide * .1, -.74], [-wide * .4, -.74]); }
    if (!p.dress) { cut(.02, [-wide * .5, -.45], [-wide * .46, -.08]); cut(.02, [wide * .5, -.45], [wide * .46, -.08]); }
  } else cut(.05, [-wide * .45, -1.15], [-wide * .4, -.75]);
  if (p.sign) {
    const w = p.sign.length > 9 ? 1.02 : .86, sx = p.side * .42 - w / 2;
    x.fillStyle = paper; x.fillRect(sx, -2.72, w, .5); x.strokeStyle = ink; x.lineWidth = .045; x.strokeRect(sx, -2.72, w, .5);
    x.fillStyle = ink;
    if (fine) { const words = p.sign.length > 9 ? [p.sign.slice(0, p.sign.lastIndexOf(' ')), p.sign.slice(p.sign.lastIndexOf(' ') + 1)] : [p.sign]; x.textAlign = 'center'; x.textBaseline = 'middle'; words.forEach((t, i) => { x.save(); x.translate(sx + w / 2, -2.47 + (i - (words.length - 1) / 2) * .21); const k = Math.min(.2, (w - .12) / t.length / .62); x.scale(k / 100, k / 100); x.font = '800 100px "Schibsted Grotesk", Arial'; x.fillText(t, 0, 6); x.restore(); }); }
    else { x.fillRect(sx + .12, -2.58, w - .24, .08); x.fillRect(sx + .2, -2.42, w - .4, .08); }
  }
}

// Which ink a place on the sheet takes. u, v run 0–1 across and down.
function plan(u, v) {
  // The megaphone tilts up to the right, like the one in the Magnify logo.
  const a = -.34, X = (u - .43) * 1.42, Y = v - .52, x = X * Math.cos(a) + Y * Math.sin(a), y = -X * Math.sin(a) + Y * Math.cos(a);
  const half = .055 + clamp((x + .44) / .72) ** 1.25 * .27;
  if (((x - .285) / .062) ** 2 + (y / .335) ** 2 < 1) return ((x - .285) / .036) ** 2 + (y / .275) ** 2 < 1 ? 'pale' : 'mauve';
  if (x > -.44 && x < .285 && Math.abs(y) < half) return x > -.02 && x < .045 ? 'blue' : 'navy';
  if (x > -.55 && x <= -.44 && Math.abs(y) < .075) return 'blue';
  // The grip.
  if (x > -.25 && x < -.05 && y > 0) { const d = Math.hypot((x + .15) / .11, (y - .13) / .2); if (d < 1 && d > .56) return 'mauve'; }
  // Three rays of sound.
  for (const [b, k] of [[-.46, 'blue'], [0, 'mauve'], [.46, 'blue']]) { const rx = x - .2, along = rx * Math.cos(b) + y * Math.sin(b), off = Math.abs(-rx * Math.sin(b) + y * Math.cos(b)); if (along > .27 && along < .43 && off < .024 + (along - .27) * .05) return k; }
  return null;
}

export async function build({ small }) {
  const w = 3.2, h = 2.24, r = rng(415), n = makeNoise(41), S = small ? 2048 : 3200, T = Math.round(S * h / w), paper = '#f3ecdc', unit = S / 158, crowd = [];
  const [c, x] = canvas(S, T);
  x.fillStyle = paper; x.fillRect(0, 0, S, T);
  const [ink, y] = canvas(S, T);
  const margin = S * .035, stepX = unit * .84, stepY = unit * .94;
  for (let row = 0, py = margin + unit * 2.1; py < T - margin; py += stepY, row++) for (let px = margin + unit * .4 + (row % 2) * stepX * .5; px < S - margin; px += stepX) {
    const X = px + r.range(-.12, .12) * unit, Y = py + r.range(-.12, .12) * unit, tone = plan(X / S, (Y - unit) / T) || 'pale';
    if (tone === 'pale' && r() < .72) continue;
    const pose = r() < .34 ? (r() < .3 ? 2 : 1) : 0;
    crowd.push({ X, Y, s: unit * r.range(.88, 1.06), ink: INKS[tone], p: { girth: r.range(.8, 1.18), dress: r() < .28, hair: r.int(0, 4), pose, side: r.pick([-1, 1]), look: r.range(-1, 1), mouth: r.int(0, 2), glasses: r() < .22, coat: r.int(0, 4), sign: pose === 1 && r() < .42 ? r.pick(SIGNS) : null } });
  }
  crowd.sort((a, b) => a.Y - b.Y);
  const draw = (ctx, q, fine) => { ctx.save(); ctx.translate(q.X, q.Y); ctx.scale(q.s, q.s); figure(ctx, { ...q.p }, q.ink, paper, fine); ctx.restore(); };
  for (let i = 0; i < crowd.length; i++) { draw(y, crowd[i], false); if (i % 250 === 0) await breathe(); }
  // Ink that did not quite take, and chatter marks where the gouge skipped.
  y.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26000; i++) { const px = r() * S, py = r() * T; if (n(px / 160, py / 160) > -.1) { y.globalAlpha = r.range(.2, .8); y.fillRect(px, py, r.range(.6, 2.2), r.range(.6, 1.6)); } }
  y.globalAlpha = 1; x.drawImage(ink, 0, 0);
  x.fillStyle = '#5a5448'; x.font = `italic 500 ${S * .0095}px "Schibsted Grotesk", Georgia`; x.fillText('Town Meeting', margin * 1.05, T - margin * .36); x.textAlign = 'right'; x.fillText('1/1', S - margin * 1.05, T - margin * .36);

  const group = new THREE.Group(), print = texture(c, { anisotropy: 16 });
  group.add(mesh(new THREE.PlaneGeometry(w + .36, h + .36), new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: .95 }), { cast: false, at: [0, 0, .03] }));
  group.add(mesh(new THREE.BoxGeometry(w, h, .006), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial(i === 4 ? { map: print, roughness: .92 } : { color: paper, roughness: .95 })), { at: [0, 0, .036] }));
  group.add(mesh(frameGeometry(w + .36, h + .36, [[0, .03], [0, .075], [.035, .075], [.035, 0]]), new THREE.MeshStandardMaterial({ color: '#c39a66', roughness: .6 })));

  // ---- the glass ----
  const R = .33, zoom = 2.5, N = 720, [g, z] = canvas(N, N), view = texture(g, { anisotropy: 4 }), lens = new THREE.Group();
  const show = (lx, ly) => {
    const cx = (lx / w + .5) * S, cy = (.5 - ly / h) * T, span = R * 2 / zoom / w * S, k = N / span;
    z.setTransform(1, 0, 0, 1, 0, 0); z.fillStyle = paper; z.fillRect(0, 0, N, N); z.setTransform(k, 0, 0, k, N / 2 - cx * k, N / 2 - cy * k);
    const reach = span / 2 + unit * 1.4; for (const q of crowd) if (Math.abs(q.X - cx) < reach && q.Y - cy > -reach && q.Y - cy < reach + unit * 2.4) draw(z, q, true);
    z.setTransform(1, 0, 0, 1, 0, 0); const e = z.createRadialGradient(N / 2, N / 2, N * .36, N / 2, N / 2, N * .5); e.addColorStop(0, 'rgba(30,40,60,0)'); e.addColorStop(1, 'rgba(30,40,60,.42)'); z.fillStyle = e; z.fillRect(0, 0, N, N);
    view.needsUpdate = true;
  };
  const brass = new THREE.MeshStandardMaterial({ color: '#c99a48', roughness: .26, metalness: .7 });
  lens.add(mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshPhysicalMaterial({ map: view, roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }), { cast: false, receive: false }));
  lens.add(mesh(new THREE.TorusGeometry(R + .008, .019, 14, 90), brass));
  lens.add(mesh(new THREE.CylinderGeometry(.013, .017, .07, 16).translate(0, -R - .055, 0), brass), mesh(new THREE.CapsuleGeometry(.027, .34, 8, 18).translate(0, -R - .28, 0), new THREE.MeshStandardMaterial({ color: '#2b1d17', roughness: .4 })));
  lens.children.slice(2).forEach(m => { m.rotation.z = .5; });
  const home = [.66, -.5], hook = new THREE.Vector3(.72, h / 2 + .2, .08), at = { x: home[0], y: home[1], tx: home[0], ty: home[1] };
  const cord = mesh(new THREE.CylinderGeometry(.0028, .0028, 1, 6).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: .9 })), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  group.add(lens, cord);
  const settle = () => { lens.position.set(at.x, at.y, .15); show(at.x, at.y); const end = new THREE.Vector3(at.x, at.y + R + .02, .15); dir.copy(hook).sub(end); cord.position.copy(end); cord.scale.y = dir.length(); cord.quaternion.setFromUnitVectors(up, dir.normalize()); };
  settle();
  let seeing = 'room';
  return {
    group, w: w + .3, h: h + .3, front: .16, animated: false, casts: false, people: crowd.length,
    mode(m) { seeing = m; if (m !== 'close') { at.tx = home[0]; at.ty = home[1]; } },
    hover(p) { at.tx = clamp(p.x, -w / 2 + .1, w / 2 - .1); at.ty = clamp(p.y, -h / 2 + .1, h / 2 - .1); },
    update(t, dt) {
      const gap = Math.hypot(at.tx - at.x, at.ty - at.y); this.animated = this.casts = gap > .0008; if (!this.animated) return;
      const k = 1 - Math.exp(-dt * (seeing === 'close' ? 9 : 4)); at.x += (at.tx - at.x) * k; at.y += (at.ty - at.y) * k; settle();
    }
  };
}
