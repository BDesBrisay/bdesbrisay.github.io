// Counterweight: a hanging mobile of policy pages. Every arm really is balanced;
// pivot() places the hook where weight times distance matches on both sides.
import * as THREE from 'three';
import { mesh, tube, rng, breathe } from '../kit.js';
import { PAGES, page } from '../policy.js';

export async function build({ still }) {
  const group = new THREE.Group(), r = rng(12);
  const brass = new THREE.MeshStandardMaterial({ color: '#8a6426', roughness: .38, metalness: .75 });
  const string = new THREE.MeshStandardMaterial({ color: '#2a241d', roughness: .8 });
  const papers = [];
  for (let i = 0; i < PAGES.length; i++) { papers.push(new THREE.MeshStandardMaterial({ map: page(PAGES[i], 31 + i), side: THREE.DoubleSide, roughness: .9 })); await breathe(); }
  const paint = c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, side: THREE.DoubleSide });
  const navy = paint('#1b2c74'), black = paint('#191919'), red = paint('#c93a22'), white = paint('#f4f0e6');

  const sheet = (i, s = 1) => {
    const g = new THREE.PlaneGeometry(.44 * s, .62 * s, 14, 14), p = g.attributes.position;
    const bend = r.range(.05, .1) * (r() < .5 ? -1 : 1);
    for (let k = 0; k < p.count; k++) p.setZ(k, bend * Math.cos(p.getX(k) / (.44 * s) * 3.1) + p.getY(k) * p.getY(k) * .16);
    g.computeVertexNormals();
    return { mass: 1 * s * s, drop: .31 * s, make: () => new THREE.Mesh(g, papers[i]) };
  };
  const steel = (kind, s, material) => {
    const shape = new THREE.Shape();
    if (kind === 'disc') shape.absarc(0, 0, s, 0, Math.PI * 2);
    else if (kind === 'leaf') { shape.moveTo(-s * 1.7, 0); shape.bezierCurveTo(-s * .6, s * 1.05, s * .9, s * .95, s * 1.7, s * .1); shape.bezierCurveTo(s * .8, -s * .5, -s * .7, -s * .75, -s * 1.7, 0); }
    else { shape.moveTo(0, s * 1.15); shape.quadraticCurveTo(s * .3, s * .1, s * 1.05, -s * .85); shape.quadraticCurveTo(0, -s * .55, -s * 1.05, -s * .85); shape.quadraticCurveTo(-s * .3, s * .1, 0, s * 1.15); }
    const g = new THREE.ExtrudeGeometry(shape, { depth: .006, bevelEnabled: false, curveSegments: 48 });
    const area = kind === 'disc' ? 3.14 * s * s : kind === 'leaf' ? 3.2 * s * s : 1.5 * s * s;
    return { mass: area * 6.4, drop: kind === 'tri' ? s * 1.15 : kind === 'disc' ? s : s * .42, make: () => new THREE.Mesh(g, material) };
  };
  const swings = [];
  // An arm holds two children on strings; the hook goes at the balance point.
  const arm = (left, right, span, { sl = .1, sr = .1, turn = 0, sway = .3 } = {}) => {
    const mass = left.mass + right.mass, dl = span * right.mass / mass, dr = span - dl;
    return {
      mass, drop: 0,
      make() {
        const g = new THREE.Group(), lift = span * .055;
        const pts = [];
        for (let i = 0; i <= 24; i++) { const u = i / 24, x = -dl + u * span; pts.push(new THREE.Vector3(x, lift * (1 - (x < 0 ? (x / dl) ** 2 : (x / dr) ** 2)) - lift, 0)); }
        g.add(mesh(tube(pts, .0075, 60, 8), brass));
        const loop = new THREE.TorusGeometry(.017, .0055, 8, 20);
        for (const [x, y] of [[-dl, -lift - .016], [dr, -lift - .016], [0, .016]]) g.add(mesh(loop, brass, { at: [x, y, 0] }));
        for (const [child, x, s] of [[left, -dl, sl], [right, dr, sr]]) {
          const hang = new THREE.Group();
          hang.position.set(x, -lift - .03, 0);
          hang.add(mesh(new THREE.CylinderGeometry(.0028, .0028, s, 6).translate(0, -s / 2, 0), string));
          const thing = child.make();
          thing.position.y = -s - child.drop;
          if (thing.isMesh) thing.castShadow = thing.receiveShadow = true;
          hang.add(thing);
          g.add(hang);
          if (thing.isMesh) swings.push({ o: hang, base: r.range(-.35, .35), sway: .4, speed: r.range(.09, .17), phase: r() * 6 });
        }
        swings.push({ o: g, base: turn, sway, speed: r.range(.05, .1), phase: r() * 6 });
        return g;
      }
    };
  };

  const tree = arm(
    arm(sheet(0, 1.18), arm(steel('disc', .15, black), sheet(1, .8), .72, { sl: .12, sr: .08, turn: -.15 }), 1.25, { sl: .16, sr: .3, turn: .12 }),
    arm(
      arm(steel('leaf', .2, navy), sheet(3, .9), .85, { sl: .14, sr: .1, turn: .2 }),
      arm(sheet(2, .95), arm(steel('tri', .13, white), steel('disc', .1, red), .5, { sl: .16, sr: .1, turn: .4, sway: .6 }), .95, { sl: .1, sr: .22, turn: -.2 }),
      1.45, { sl: .1, sr: .42, turn: -.08 }),
    2.05, { sl: .2, sr: .1, turn: .05, sway: .16 });
  const top = tree.make(), hook = 1.02;
  top.scale.setScalar(1.12);
  top.position.set(-.12, hook, .82);
  group.add(top);
  const line = mesh(new THREE.CylinderGeometry(.004, .004, 1, 8).translate(0, .5, 0), string, { at: [-.12, hook + .03, .82] }), cap = mesh(new THREE.CylinderGeometry(.05, .05, .03, 24), black);
  group.add(line, cap);

  const update = t => { for (const s of swings) s.o.rotation.y = s.base + Math.sin(t * s.speed * 2.2 + s.phase) * s.sway; };
  update(still ? 2 : performance.now() / 1000);
  return {
    group, w: 5.3, h: 2.5, front: .9, casts: true, update,
    // The wire runs up to whatever ceiling the room has.
    arrange({ up }) { line.scale.y = up - hook - .03; cap.position.set(-.12, up - .015, .82); }
  };
}
