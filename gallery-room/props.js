// Furniture and stagecraft. Each function returns a group standing on the floor at the origin.
import * as THREE from 'three';
import { canvas, texture, mesh, rbox, merge, tube, rng } from './kit.js';

let matter;
export const supply = m => { matter = m; };
const wood = (color, roughness = .5) => matter.wear('wood', { color, rough: roughness * 2 });
const paint = (color, roughness = .5, metalness = 0) => metalness > .5 ? matter.wear('brushed', { color, rough: roughness * 3, metalness }) : matter.wear('satin', { color, rough: roughness * 2.4 });
const cloth = (color, sheen = 1) => matter.wear('weave', { color, sheen, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .3) });
const steel = (color = '#3a3a3f') => matter.wear('brushed', { color, rough: 1.1, metalness: .85 });
const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
// A round bar between two points.
const bar = (a, b, r, sides = 12, r2 = r) => {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r2, r, d.length(), sides);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
};
const lean = (g, a, b) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
const post = (a, b, w, d) => lean(rbox(w, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d, .006), a, b);

export function bench({ w = 1.7, d = .42, h = .44, color = '#6a4a30', legs = '#201c19' } = {}) {
  const m = wood(color), l = paint(legs, .5), t = .06;
  return group(mesh(rbox(w, t, d, .012), m, { at: [0, h - t / 2, 0] }), mesh(merge([-1, 1].flatMap(s => [rbox(.055, h - t, .055).translate(s * (w / 2 - .14), (h - t) / 2, d / 2 - .05), rbox(.055, h - t, .055).translate(s * (w / 2 - .14), (h - t) / 2, -d / 2 + .05), rbox(.035, .035, d - .12).translate(s * (w / 2 - .14), .14, 0)])), l));
}
export function sofa({ w = 1.9, d = .56, h = .45, color = '#8c1f22' } = {}) {
  const fabric = cloth(color), parts = [], n = 6;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) parts.push(rbox(w / n - .004, .15, d / 2 - .004, .035, 5).translate((i - (n - 1) / 2) * w / n, h - .075, s * d / 4));
  return group(mesh(merge(parts), fabric), mesh(rbox(w - .04, .06, d - .04), wood('#3a2417'), { at: [0, h - .18, 0] }), mesh(merge([-1, 0, 1].flatMap(s => [-1, 1].map(q => new THREE.CylinderGeometry(.024, .014, h - .21, 14).translate(s * (w / 2 - .12), (h - .21) / 2, q * (d / 2 - .08))))), wood('#3a2417')));
}
export function chair({ color = '#d9b21f', legs } = {}) {
  const m = paint(color, .42), l = legs ? paint(legs, .4, .3) : m;
  const seat = rbox(.4, .022, .4, .01), back = rbox(.4, .2, .018, .009, 4), p = back.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - .22 * (.2 - Math.abs(p.getX(i))) ** 2 * 6);
  back.computeVertexNormals();
  const legsAt = [[-.17, .17], [.17, .17], [-.17, -.17], [.17, -.17]].map(([x, z]) => bar([x * 1.12, 0, z * (z < 0 ? 1.28 : 1.12)], z < 0 ? [x, .84, z * 1.12] : [x, .44, z], .0105));
  return group(mesh(seat, m, { at: [0, .45, 0] }), mesh(back, m, { at: [0, .74, -.185] }), mesh(merge([...legsAt, bar([-.17, .43, .17], [.17, .43, .17], .009), bar([-.17, .43, -.18], [.17, .43, -.18], .009), bar([-.17, .43, -.18], [-.17, .43, .17], .009), bar([.17, .43, -.18], [.17, .43, .17], .009)]), l));
}
// Seen from behind, the way an audience sees it.
export function folding({ color = '#8a5a34' } = {}) {
  const m = wood(color, .5), slats = [.52, .62, .72, .82].map(y => rbox(.4, .062, .016, .005).rotateX(-.12).translate(0, y, .17 + (y - .45) * .12));
  const seat = [0, 1, 2, 3, 4].map(i => rbox(.38, .016, .066, .004).translate(0, .45, .15 - i * .078));
  const legs = [-1, 1].flatMap(s => [post([s * .215, 0, -.24], [s * .215, .88, .22], .024, .034), post([s * .185, 0, .27], [s * .185, .45, -.17], .024, .034)]);
  return group(mesh(merge([...slats, ...seat, ...legs, rbox(.38, .024, .024).translate(0, .2, .1)]), m));
}
export function stool({ h = .46, r = .17, color = '#15151a', legs } = {}) {
  const l = steel(legs || '#1b1b20'), feet = [0, 1, 2, 3].map(i => i * Math.PI / 2 + .78).map(a => bar([Math.cos(a) * r * 1.15, 0, Math.sin(a) * r * 1.15], [Math.cos(a) * r * .72, h - .03, Math.sin(a) * r * .72], .009));
  return group(mesh(new THREE.CylinderGeometry(r, r * .97, .036, 44), paint(color, .45), { at: [0, h - .018, 0] }), mesh(merge([...feet, new THREE.TorusGeometry(r * 1.0, .007, 8, 40).rotateX(Math.PI / 2).translate(0, h * .34, 0)]), l));
}
// Leans back against a wall behind it, with a rail near the top.
export function library({ h = 2.6, color = '#7a4a26' } = {}) {
  const parts = [], z = .62;
  for (const s of [-1, 1]) parts.push(post([s * .23, .06, z], [s * .19, h, .05], .032, .07));
  for (let i = 1; i < 9; i++) { const t = i / 9; parts.push(rbox(.42 - t * .05, .026, .1, .006).translate(0, .06 + t * (h - .06), z + (.05 - z) * t)); }
  const wheels = [-1, 1].map(s => new THREE.CylinderGeometry(.05, .05, .024, 24).rotateZ(Math.PI / 2).translate(s * .26, .05, z));
  return group(mesh(merge(parts), wood(color, .4)), mesh(merge([...wheels, bar([-.42, h - .02, .05], [.42, h - .02, .05], .013)]), paint('#a57a33', .3, .8)));
}
// Work waiting its turn: canvases and boards stacked against a wall.
export function stack({ list = ['#d8c7a6', '#3b4a8c', '#c7a884', '#b8482c', '#e2d3b4'], h = 1.3, seed = 1, tilt = .17, turned = true } = {}) {
  // Tallest at the back, each one leaning on the last.
  const g = new THREE.Group(), r = rng(seed), sizes = list.map(() => h * r.range(.6, 1)).sort((a, b) => b - a), foot = .03 + Math.sin(tilt) * sizes[0];
  list.forEach((color, i) => {
    const H = sizes[i], w = H * r.range(.6, .9), item = new THREE.Group();
    if (turned && i === list.length - 1) {
      // The last one faces the wall: linen, stretcher bars.
      item.add(mesh(rbox(w, H, .012, .003), matter.wear('linen', { color: '#cdbd9c' }), { at: [0, H / 2, -.018] }), mesh(new THREE.PlaneGeometry(w - .01, H - .01), matter.wear('linen', { color: '#d9caaa' }), { cast: false, at: [0, H / 2, -.0115] }));
      item.add(mesh(merge([rbox(.05, H, .024).translate(-w / 2 + .025, H / 2, 0), rbox(.05, H, .024).translate(w / 2 - .025, H / 2, 0), rbox(w - .1, .05, .024).translate(0, .025, 0), rbox(w - .1, .05, .024).translate(0, H - .025, 0), rbox(.045, H - .1, .02).translate(0, H / 2, 0), rbox(w - .1, .045, .018).translate(0, H / 2, 0)]), wood('#c39b66')));
    } else item.add(mesh(rbox(w, H, .035, .004), i % 3 === 0 ? wood(color) : paint(color, .8), { at: [0, H / 2, 0] }));
    item.position.set(r.range(-.14, .14), 0, foot + i * .056); item.rotation.set(-tilt, r.range(-.02, .02), 0);
    g.add(item);
  });
  return g;
}
export function house({ w = .3, h = .26, d = .24, color = '#20284a', roof = '#141a33', lamp = '#ffb14e', seed = 1 } = {}) {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + w * .42], [-w / 2, h]].map(p => new THREE.Vector2(...p))), r = rng(seed), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(lamp).multiplyScalar(r.range(1.4, 2.8)) });
  const body = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), g = group(mesh(body, paint(color, .7)));
  for (const k of [-1, 1]) g.add(mesh(rbox(w * .68, .014, d + .05, .003).rotateZ(-k * Math.atan(.84)).translate(k * w * .265, h + w * .22, 0), paint(roof, .6)));
  const plans = [[[-w * .24, h * .5, w * .17, h * .3], [w * .02, h * .5, w * .17, h * .3], [w * .28, h * .5, w * .17, h * .3]], [[0, h * .98, w * .16, w * .16], [-w * .2, h * .42, w * .26, h * .3]], [[w * .18, h * .46, w * .3, h * .34], [-w * .24, h * .3, w * .15, h * .6]], [[-w * .22, h * .5, w * .2, h * .26], [w * .22, h * .5, w * .2, h * .26], [0, h * 1.02, w * .13, w * .13]]];
  for (const [x, y, a, b] of plans[seed % 4]) g.add(mesh(new THREE.PlaneGeometry(a, b), glow, { cast: false, at: [x, y, d / 2 + .001] }));
  g.add(mesh(rbox(.045, .13, .045, .004), paint(roof, .6), { at: [w * .24, h + w * .27, -d * .2] }));
  return g;
}
// A small wooden house with somebody home: boards, a proper roof, framed windows, a door and a chimney.
export function cottage({ w = .5, h = .34, d = .42, wall = '#e8e2d4', roof = '#3b4654', door = '#a8402c', lamp = '#ffb14e', seed = 1 } = {}) {
  const r = rng(seed), peak = w * r.range(.40, .56), gable = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + peak], [-w / 2, h]].map(p => new THREE.Vector2(...p))), g = group(mesh(new THREE.ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), paint(wall, .8))), front = d / 2;
  const boards = [], trim = [], slates = [], a = Math.atan2(peak, w / 2), slope = Math.hypot(peak, w / 2) + .045;
  for (let y = .03; y < h + peak - .03; y += .026) { const half = y < h ? w / 2 : (1 - (y - h) / peak) * w / 2; boards.push(rbox(half * 2, .004, .006, .001).translate(0, y, front + .002)); }
  for (const s of [-1, 1]) {
    trim.push(rbox(.018, h, .018, .003).translate(s * (w / 2 - .006), h / 2, front + .004));
    for (let k = 0; k < 9; k++) slates.push(rbox(slope / 9 + .012, .008, d + .07, .002).rotateZ(.05).translate(slope * ((k + .5) / 9) - .0, .006, 0).rotateZ(-a).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1)).translate(0, h + peak, 0).applyMatrix4(s < 0 ? new THREE.Matrix4().makeRotationY(Math.PI) : new THREE.Matrix4()));
  }
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(lamp).multiplyScalar(r.range(1.5, 2.6)) }), panes = [], windowAt = (x, y, a, b) => { panes.push(new THREE.PlaneGeometry(a, b).translate(x, y, front + .007)); for (const [tx, ty, tw, th] of [[0, b / 2, a + .024, .012], [0, -b / 2, a + .034, .014], [-a / 2, 0, .012, b], [a / 2, 0, .012, b], [0, 0, .005, b], [0, 0, a, .005]]) trim.push(rbox(tw, th, .014, .002).translate(x + tx, y + ty, front + .010)); };
  const side = r() < .5 ? -1 : 1, dx = side * w * .24; g.add(mesh(rbox(.085, .17, .012, .003), paint(door, .5), { at: [dx, .085, front + .006] })); trim.push(rbox(.014, .18, .016, .002).translate(dx - .05, .09, front + .008), rbox(.014, .18, .016, .002).translate(dx + .05, .09, front + .008), rbox(.114, .014, .018, .002).translate(dx, .182, front + .008), rbox(.13, .018, .06, .003).translate(dx, .009, front + .03));
  windowAt(-side * w * .2, h * .52, w * .26, h * .34); windowAt(0, h + peak * .30, w * .17, w * .17); if (w > .5) windowAt(dx, h * .80, .06, .06);
  g.add(mesh(merge(boards), paint(wall, .85)), mesh(merge(trim), paint('#f4efe4', .6)), mesh(merge(slates), paint(roof, .6)), mesh(merge(panes), glow, { cast: false }), mesh(new THREE.SphereGeometry(.009, 12, 8), glow, { cast: false, at: [dx + side * .075, .165, front + .02] }));
  g.add(mesh(merge([rbox(.065, .22, .065, .004).translate(-side * w * .24, h + peak * .75, -d * .15), rbox(.08, .018, .08, .004).translate(-side * w * .24, h + peak * .75 + .11, -d * .15)]), paint('#8a4a38', .8)));
  return g;
}
export function pine({ h = .7, seed = 1 } = {}) {
  const r = rng(seed), parts = [], n = 7; for (let k = 0; k < n; k++) { const t = k / n, c = new THREE.ConeGeometry(h * .24 * (1 - t * .82), h * .26, 13, 1), p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const q = 1 + (i % 2 ? .12 : -.16); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } c.computeVertexNormals(); parts.push(c.rotateY(r() * 6).translate(0, h * (.24 + t * .72), 0)); }
  return group(mesh(merge(parts), paint('#1d4038', .9)), mesh(new THREE.CylinderGeometry(h * .025, h * .03, h * .16, 8), wood('#4a3324'), { at: [0, h * .08, 0] }));
}
// Twin site lamps on a tripod, tipped toward the wall behind them.
export function worklamp({ h = 1.15, color = '#e2741d' } = {}) {
  const legs = [0, 2.1, 4.2].map(a => bar([Math.cos(a) * .36, .01, Math.sin(a) * .36], [0, .52, 0], .012)), body = paint(color, .45), g = group(mesh(merge([...legs, bar([0, .3, 0], [0, h, 0], .015), bar([-.3, h, 0], [.3, h, 0], .012)]), steel('#33322f')));
  for (const s of [-1, 1]) {
    const head = new THREE.Group(); head.position.set(s * .19, h + .1, 0); head.rotation.x = .28; head.rotation.y = s * .12;
    head.add(mesh(rbox(.29, .2, .1, .016), body), mesh(new THREE.PlaneGeometry(.24, .15).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d8').multiplyScalar(7) }), { cast: false, at: [0, 0, -.052] }));
    head.add(mesh(merge([-2, -1, 0, 1, 2].map(i => rbox(.012, .19, .03, .003).translate(i * .05, 0, .062))), steel('#2a2825'))); g.add(head);
  }
  g.add(mesh(tube([[0, .5, 0], [.05, .2, .08], [.25, .012, .2], [.7, .012, .1], [1.1, .012, .45], [1.9, .012, .5]].map(p => new THREE.Vector3(...p)), .008, 90, 7), paint('#d8641a', .6)));
  return g;
}
export function lightswitch({ on = true } = {}) {
  const plate = paint('#d9d0c0', .5), lever = mesh(rbox(.020, .052, .020, .005), paint('#efe8da', .35), { at: [0, on ? .012 : -.012, .018] }); lever.rotation.x = on ? -.55 : .55;
  return group(mesh(rbox(.105, .16, .012, .006), plate, { at: [0, 0, .006] }), mesh(rbox(.03, .064, .005, .002), paint('#3a3530', .7), { at: [0, 0, .0125] }), lever, mesh(merge([-1, 1].map(s => new THREE.CylinderGeometry(.005, .005, .003, 14).rotateX(Math.PI / 2).translate(0, s * .055, .0135))), steel('#8d8578')));
}
export function cone({ h = .5 } = {}) {
  const at = t => .155 * (1 - t) + .022 * t, orange = paint('#e2571b', .55), white = paint('#e9e6df', .4), g = group(mesh(rbox(.38, .028, .38, .02), orange, { at: [0, .014, 0] }));
  for (const [a, b, m] of [[0, .34, orange], [.34, .54, white], [.54, .7, orange], [.7, .82, white], [.82, 1, orange]]) g.add(mesh(new THREE.CylinderGeometry(at(b), at(a), (b - a) * h, 40, 1, b < 1), m, { at: [0, .028 + (a + b) / 2 * h, 0] }));
  return g;
}
export function sconce({ color = '#ffce86', power = 9 } = {}) {
  const brass = paint('#a87b35', .3, .85), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
  return group(mesh(rbox(.1, .34, .02, .01), brass, { at: [0, 0, .01] }), mesh(bar([0, -.05, .02], [0, -.05, .1], .01), brass), mesh(new THREE.CapsuleGeometry(.045, .26, 8, 20), glow, { cast: false, at: [0, .04, .12] }), mesh(new THREE.CylinderGeometry(.055, .055, .02, 24), brass, { at: [0, -.13, .12] }));
}
export function rope({ w = 1.5, color = '#8a1720' } = {}) {
  const brass = paint('#c19040', .24, .9), g = new THREE.Group(), p = [];
  for (const s of [-1, 1]) g.add(mesh(merge([new THREE.CylinderGeometry(.15, .16, .025, 40).translate(0, .0125, 0), new THREE.CylinderGeometry(.018, .018, .9, 18).translate(0, .46, 0), new THREE.SphereGeometry(.036, 22, 16).translate(0, .94, 0), new THREE.CylinderGeometry(.03, .03, .05, 20).translate(0, .87, 0)].map(q => q.translate(s * w / 2, 0, 0))), brass));
  for (let i = 0; i <= 24; i++) { const t = i / 12 - 1; p.push(new THREE.Vector3(t * w / 2, .86 - .26 * (1 - t * t), 0)); }
  g.add(mesh(tube(p, .021, 120, 16), cloth(color, 1.4))); return g;
}
export function steps({ n = 5, w = 2.2, rise = .15, d = .55, color = '#c9824a', ticks = 4 } = {}) {
  const g = new THREE.Group(), m = wood(color, .5), brass = new THREE.MeshStandardMaterial({ color: '#e8bb5a', roughness: .3, metalness: .7, emissive: '#7a4d10', emissiveIntensity: .3 });
  for (let i = 0; i < n; i++) {
    const h = rise * (i + 1), x = (i + .5) * w / n - w / 2, s = w / n;
    g.add(mesh(rbox(s - .003, h, d, .006), m, { at: [x, h / 2, 0] }));
    if (i < ticks) g.add(mesh(merge([bar([x - .055, h - .075, d / 2 + .002], [x - .015, h - .112, d / 2 + .002], .008), bar([x - .015, h - .112, d / 2 + .002], [x + .065, h - .035, d / 2 + .002], .008)]), brass, { cast: false }));
  }
  return g;
}
export function bucket({ color = '#e9e4da', r = .17, h = .27 } = {}) {
  const pts = [[.0, .01], [r * .76, .01], [r * .78, .02], [r * .98, h - .012], [r * 1.05, h], [r * 1.0, h + .006], [r * .95, h - .01], [r * .74, .03], [0, .03]].map(p => new THREE.Vector2(...p)), enamel = paint(color, .22), blue = paint('#1f3a78', .3);
  const g = group(mesh(new THREE.LatheGeometry(pts, 56), enamel), mesh(new THREE.TorusGeometry(r * 1.02, .008, 10, 56).rotateX(Math.PI / 2), blue, { at: [0, h + .002, 0] }), mesh(new THREE.TorusGeometry(r * 1.05, .0045, 8, 50, Math.PI).rotateX(1.1), steel('#8d8d8d'), { at: [0, h - .02, 0] }));
  const foam = [], q = rng(4); for (let i = 0; i < 60; i++) { const a = q() * 6.3, k = Math.sqrt(q()) * r * .84; foam.push(new THREE.SphereGeometry(q.range(.018, .046), 14, 10).translate(Math.cos(a) * k, h - .005 + q() * .03 * (1 - k / r), Math.sin(a) * k)); }
  g.add(mesh(merge(foam), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .25, clearcoat: 1, transparent: true, opacity: .9 }))); return g;
}
export function sponge() { return group(mesh(rbox(.24, .085, .15, .02), paint('#f0c632', .95), { at: [0, .0425, 0] })); }
export function wetsign({ h = .62 } = {}) {
  const [c, x] = canvas(256, 512); x.fillStyle = '#f2c81e'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#1c1a12'; x.textAlign = 'center'; x.font = '800 54px Arial'; x.fillText('WET', 128, 356); x.fillText('FLOOR', 128, 412);
  x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = '#1c1a12'; x.beginPath(); x.moveTo(128, 92); x.lineTo(206, 236); x.lineTo(50, 236); x.closePath(); x.stroke(); x.fillRect(121, 138, 14, 50); x.fillRect(121, 200, 14, 14);
  const face = new THREE.MeshStandardMaterial({ map: texture(c), roughness: .5 }), yellow = paint('#f2c81e', .5), g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.add(mesh(rbox(.29, h, .014, .006), yellow, { at: [0, h / 2, 0] }), mesh(new THREE.PlaneGeometry(.27, h - .03), face, { cast: false, at: [0, h / 2, .0075] })); p.position.z = s * .13; p.rotation.y = s < 0 ? Math.PI : 0; const lean = new THREE.Group(); lean.add(p); p.rotation.x = 0; p.rotateX(-.2); g.add(lean); }
  return g;
}
export function hay({ w = 1.0, h = .42, d = .5, seed = 1 } = {}) {
  const r = rng(seed), gold = paint('#c98f26', .95), g = group(mesh(rbox(w, h, d, .05, 4), gold, { at: [0, h / 2, 0] })), n = 5200;
  const straw = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .0034, .0034), new THREE.MeshStandardMaterial({ roughness: .8 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const f = r() * (w * d + 2 * h * d + 2 * w * h), p = new THREE.Vector3(r.range(-w / 2, w / 2), r.range(0, h), r.range(-d / 2, d / 2)), loose = r() ** 5;
    let turn = [r.range(-.5, .5), r.range(-.5, .5), r.range(-.4, .4)];
    if (f < w * d) { p.y = h + r.range(-.006, .014) + loose * .03; turn = [0, r.range(-3.2, 3.2), r.range(-.12, .12) + loose * .5]; }
    else if (f < w * d + 2 * h * d) { const s = r() < .5 ? -1 : 1; p.x = s * (w / 2 + r.range(-.006, .012) + loose * .03); turn = [0, Math.PI / 2 + r.range(-.2, .2), r.range(-3.2, 3.2)]; }
    else { const s = r() < .16 ? -1 : 1; p.z = s * (d / 2 + r.range(-.006, .014) + loose * .03); turn = [0, r.range(-.14, .14) + loose * .5, r.gauss() * .34]; }
    M.compose(p, q.setFromEuler(e.set(...turn)), new THREE.Vector3(r.range(.06, .24), r.range(.7, 1.7), r.range(.7, 1.7)));
    straw.setMatrixAt(i, M); straw.setColorAt(i, c.setHSL(r.range(.105, .135), r.range(.55, .8), r.range(.32, .66)));
  }
  straw.castShadow = straw.receiveShadow = true; straw.frustumCulled = false; g.add(straw);
  for (const x of [-w * .24, w * .24]) g.add(mesh(merge([rbox(.012, h + .03, .006, .002).translate(x, h / 2, d / 2 + .02), rbox(.012, .006, d + .04, .002).translate(x, h + .016, 0)]), paint('#8d2a1c', .8)));
  return g;
}
export function litter({ w = 1.8, d = .8, n = 420, seed = 2 } = {}) {
  const r = rng(seed), s = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .003, .0036), new THREE.MeshStandardMaterial({ roughness: .8 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { M.compose(new THREE.Vector3(r.gauss() * w * .3, .003 + r() * .006, r.gauss() * d * .3), q.setFromEuler(new THREE.Euler(0, r() * 6.3, r.range(-.03, .03))), new THREE.Vector3(r.range(.05, .2), 1, 1)); s.setMatrixAt(i, M); s.setColorAt(i, c.setHSL(r.range(.105, .135), .7, r.range(.35, .62))); }
  s.castShadow = s.receiveShadow = true; s.frustumCulled = false; return group(s);
}
// A plank on a drum. The big weight sits close, the small one far: both sides pull the same.
export function lever({ w = 2.1 } = {}) {
  const r = .16, near = w * .16, far = w * .42, big = .17, small = big * Math.cbrt(near / far), tip = .035, g = new THREE.Group(), beam = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, .42, 72).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c99a4c', metalness: .9, roughness: .34 }), { at: [0, r, 0] }));
  beam.position.y = r * 2 + .018; beam.rotation.z = tip;
  beam.add(mesh(rbox(w, .036, .34, .008), wood('#c98f4c', .4), {}), mesh(rbox(big * 2, big * 2, big * 2, .012), paint('#16286e', .3), { at: [-near, .018 + big, 0] }), mesh(new THREE.SphereGeometry(small, 48, 32), paint('#d23a20', .14), { at: [far, .018 + small, 0] }));
  g.add(beam); return g;
}
export function camera({ h = 1.42 } = {}) {
  const black = paint('#2a2b30', .5), leg = wood('#b48a58', .45), legs = [.5, 2.6, 4.7].map(a => merge([bar([Math.cos(a) * .42, .01, Math.sin(a) * .42], [Math.cos(a) * .2, h * .52, Math.sin(a) * .2], .009), bar([Math.cos(a) * .2, h * .5, Math.sin(a) * .2], [0, h - .1, 0], .014)]));
  const g = group(mesh(merge([...legs, bar([0, h * .62, 0], [0, h, 0], .016)]), leg)), head = new THREE.Group(); head.position.y = h + .1; g.add(head);
  // A bellows camera, turned to the picture.
  head.add(mesh(rbox(.26, .26, .035, .008), wood('#96602f', .4), { at: [0, 0, .13] }), mesh(rbox(.2, .2, .03, .008), wood('#96602f', .4), { at: [0, 0, -.12] }), mesh(rbox(.14, .025, .4, .005), wood('#96602f', .4), { at: [0, -.135, 0] }));
  const folds = []; for (let i = 0; i < 9; i++) { const s = .115 - i * .0045; folds.push(new THREE.CylinderGeometry(s * 1.41, s * 1.27, .011, 4, 1, true).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).translate(0, 0, .108 - i * .024), new THREE.CylinderGeometry(s * 1.27, s * 1.41, .011, 4, 1, true).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).translate(0, 0, .097 - i * .024)); }
  const bellows = black.clone(); bellows.side = THREE.DoubleSide; bellows.userData = { ...black.userData }; head.add(mesh(merge(folds), bellows), mesh(new THREE.CylinderGeometry(.05, .056, .08, 36).rotateX(Math.PI / 2), paint('#b88a3c', .28, .85), { at: [0, 0, -.17] }));
  return g;
}
export function books({ n = 9, seed = 1, color = '#17161a', red = -1 } = {}) {
  const g = new THREE.Group(), r = rng(seed); let y = 0;
  for (let i = 0; i < n; i++) { const t = r.range(.028, .06), w = r.range(.26, .34), d = r.range(.19, .24), b = new THREE.Group(), cover = paint(i === red ? '#c51f1c' : color, .5); b.add(mesh(merge([rbox(w, .004, d, .001).translate(0, 0, 0), rbox(w, .004, d, .001).translate(0, t, 0), rbox(w, t, .005, .002).translate(0, t / 2, d / 2)]), cover), mesh(rbox(w - .012, t - .004, d - .01, .001), paint('#b9ad93', .95), { at: [0, t / 2, -.003] })); b.position.y = y; b.rotation.y = r.range(-.32, .32); y += t + .004; g.add(b); }
  return g;
}
export { mesh, rbox, merge, bar, wood, paint, steel };

// A fluorescent strip on the ceiling: a white tray, two tubes and their end caps.
export function strip({ w = 5 } = {}) {
  const g = new THREE.Group(), tray = paint('#eceeee', .5); g.add(mesh(rbox(w, .045, .20, .008), tray, { at: [0, -.022, 0] }));
  for (const s of [-1, 1]) { const tube = mesh(new THREE.CylinderGeometry(.016, .016, w - .16, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#eef6ff').multiplyScalar(3.2) }), { at: [0, -.072, s * .05], cast: false, receive: false }); tube.userData.ghost = true; g.add(tube); for (const e of [-1, 1]) g.add(mesh(rbox(.05, .06, .05, .006), tray, { at: [e * (w / 2 - .06), -.066, s * .05] })); }
  return g;
}

// A leather club chair, worn where people sit. Faces +z.
export function club({ color = '#7a3f1f' } = {}) {
  const hide = matter.wear('hide', { color, bump: 1.2, rough: .95 }), dark = wood('#2c1a10'), brass = paint('#c1923f', .3, .9), g = new THREE.Group(), soft = (w, h, d, r) => rbox(w, h, d, r, 7);
  const arm = s => { const roll = new THREE.CapsuleGeometry(.085, .52, 12, 28).rotateX(Math.PI / 2).translate(s * .39, .56, .02); return [soft(.15, .42, .70, .05).translate(s * .39, .34, .02), roll]; };
  const back = [soft(.70, .52, .17, .075).rotateX(-.16).translate(0, .66, -.27), new THREE.CapsuleGeometry(.082, .66, 12, 28).rotateZ(Math.PI / 2).translate(0, .925, -.325)];
  g.add(mesh(merge([...arm(-1), ...arm(1), ...back, soft(.80, .20, .74, .045).translate(0, .24, 0)]), hide), mesh(soft(.60, .17, .60, .065).translate(0, .42, .06), hide));
  const studs = []; for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; studs.push(new THREE.SphereGeometry(.0065, 8, 6).translate(s * .39 + Math.cos(a) * .066, .56 + Math.sin(a) * .066, .366)); } for (const s of [-1, 1]) for (const q of [-1, 1]) for (let i = 0; i < 9; i++) studs.push(new THREE.SphereGeometry(.0065, 8, 6).translate(s * .39 + q * .066, .20 + i * .042, .368));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) studs.push(new THREE.SphereGeometry(.011, 12, 8).scale(1, 1, .5).translate((i - (3 - r) / 2) * .16, .62 + r * .13, -.180 - r * .021)); g.add(mesh(merge(studs), brass));
  g.add(mesh(merge([[-.34, .30], [.34, .30], [-.34, -.28], [.34, -.28]].map(([x, z]) => new THREE.CylinderGeometry(.026, .016, .15, 16).translate(x, .075, z))), dark)); return g;
}
// A small round table with a reading lamp, an open book and a cup of something.
export function reading({ h = .56 } = {}) {
  const g = new THREE.Group(), top = wood('#5a3420'), brass = paint('#c1923f', .3, .9); g.add(mesh(new THREE.CylinderGeometry(.25, .245, .024, 64).translate(0, h, 0), top), mesh(merge([new THREE.CylinderGeometry(.016, .022, h, 20).translate(0, h / 2, 0), new THREE.CylinderGeometry(.13, .15, .020, 48).translate(0, .010, 0)]), brass));
  g.add(mesh(merge([new THREE.CylinderGeometry(.062, .075, .022, 40).translate(-.08, h + .023, -.06), new THREE.CylinderGeometry(.0075, .0075, .34, 14).translate(-.08, h + .20, -.06)]), brass)); const shade = new THREE.CylinderGeometry(.085, .155, .17, 56, 1, true).translate(-.08, h + .44, -.06); g.add(mesh(shade, new THREE.MeshStandardMaterial({ color: '#ffe0a8', emissive: '#ffb255', emissiveIntensity: 1.7, side: THREE.DoubleSide }), { cast: false }));
  const book = new THREE.Group(), page = s => { const p = new THREE.PlaneGeometry(.115, .165, 12, 1).rotateX(-Math.PI / 2), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const t = (a.getX(i) / .115 + .5); a.setY(i, .010 + .016 * Math.sin(t * Math.PI * .85 + .25)); a.setX(i, s * t * .115); } p.computeVertexNormals(); return p; }, paper_ = new THREE.MeshStandardMaterial({ color: '#efe6d0', roughness: .9, side: THREE.DoubleSide }); book.add(mesh(merge([page(-1), page(1)]), paper_), mesh(rbox(.245, .006, .175, .002).translate(0, .003, 0), paint('#8c1c17', .6))); book.position.set(.075, h + .012, .085); book.rotation.y = .35; g.add(book); return g;
}
// A knotted rug: a red field, a blue border, and more diamonds than anyone has counted.
export function rug({ w = 3.4, d = 2.1 } = {}) {
  const W = 2048, H = Math.round(W * d / w), [c, x] = canvas(W, H), r = rng(12), k = W / w; const fill = (m, color) => { x.fillStyle = color; x.fillRect(m * k, m * k, W - 2 * m * k, H - 2 * m * k); }; [[0, '#1c2538'], [.045, '#c9a566'], [.060, '#7c1f1a'], [.10, '#1c2a47'], [.30, '#c9a566'], [.318, '#7c1f1a']].forEach(a => fill(...a));
  const gem = (X, Y, s, a, b, e) => { for (const [q, col] of [[1, a], [.66, b], [.33, e]]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; x.lineTo(X + Math.cos(t) * s * q, Y + Math.sin(t) * s * q); } x.fill(); } };
  const step = .145 * k; for (let i = 0, n = Math.round((W - .4 * k) / step); i <= n; i++) for (const y of [.20 * k, H - .20 * k]) gem(.20 * k + i * (W - .4 * k) / n, y, step * .46, '#b5532e', '#e0c48c', '#7c1f1a'); for (let i = 1, n = Math.round((H - .4 * k) / step); i < n; i++) for (const X of [.20 * k, W - .20 * k]) gem(X, .20 * k + i * (H - .4 * k) / n, step * .46, '#b5532e', '#e0c48c', '#7c1f1a');
  x.save(); x.beginPath(); x.rect(.33 * k, .33 * k, W - .66 * k, H - .66 * k); x.clip(); for (let j = -1; j < 20; j++) for (let i = -1; i < 30; i++) { const X = i * .15 * k + (j % 2) * .075 * k, Y = j * .13 * k; gem(X, Y, .030 * k, '#a8432f', '#d8b777', '#1c2a47'); }
  for (const [s, a, b, e] of [[.62, '#1c2a47', '#c9a566', '#8f2a20'], [.36, '#d8b777', '#1c2a47', '#b5532e']]) { x.save(); x.translate(W / 2, H / 2); x.scale(1.5, 1); gem(0, 0, s * k, a, b, e); x.restore(); } for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; gem(W / 2 + Math.cos(t) * .30 * k, H / 2 + Math.sin(t) * .20 * k, .055 * k, '#e0c48c', '#7c1f1a', '#1c2a47'); } x.restore();
  // Wool never dyes evenly.
  for (let y = 0; y < H; y += 3) { x.fillStyle = r() < .5 ? `rgba(255,240,210,${r() * .07})` : `rgba(10,5,0,${r() * .14})`; x.fillRect(0, y, W, 2); } for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? 'rgba(255,240,210,.07)' : 'rgba(0,0,0,.10)'; x.fillRect(r() * W, r() * H, 3, 7); }
  const g = new THREE.Group(), wool = matter.wear('weave', { color: '#fff', bump: 1.2, rough: 1.1 }); wool.map = texture(c, { srgb: false, anisotropy: 16 }); wool.map.channel = 1; wool.userData.tone = new THREE.Color('#5a1f1a'); const top = new THREE.PlaneGeometry(w, d, 36, 24); top.setAttribute('uv1', top.attributes.uv.clone()); const uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); top.rotateX(-Math.PI / 2).translate(0, .010, 0); g.add(mesh(top, wool, { cast: false }), mesh(rbox(w, .009, d, .003).translate(0, .0045, 0), matter.wear('weave', { color: '#1c2538' })));
  const ends = [], wisp = r; for (const s of [-1, 1]) for (let z = -d / 2 + .01; z < d / 2; z += .013) ends.push(rbox(.055, .004, .005, .001, 2).rotateY(wisp.gauss() * .16).translate(s * (w / 2 + .026), .004, z)); g.add(mesh(merge(ends), matter.wear('weave', { color: '#d9c8a2' }))); return g;
}
