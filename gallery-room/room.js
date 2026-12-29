// The rooms. Each slide is a set of its own: size, finish, floor and light all come from exhibits.js,
// and the proportions come from the screen, so the back wall always fills the frame.
import * as THREE from 'three';
import { canvas, texture, rng, mesh, merge, frameGeometry } from './kit.js';
import { LIGHT_MAP, PACKED } from './light.js';

export const BACK = 9, D = 8.1, WALL = .6;

// Shadows soften with distance, the way a gallery spot throws them: crisp where an object
// touches the wall, loose where it hangs away from it. Replaces three's fixed 17-tap filter.
{
  const taps = Math.min(screen.width, screen.height) < 700 ? [8, 12] : [14, 32];
  const before = THREE.ShaderChunk.shadowmap_pars_fragment;
  THREE.ShaderChunk.shadowmap_pars_fragment = before.replace(
    /shadow\s*=\s*\(\s*texture2DCompare\(\s*shadowMap,\s*shadowCoord\.xy\s*\+\s*vec2\(\s*dx0,\s*dy0[\s\S]*?17\.0\s*\)\s*;/,
    `
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + shadowRadius * 1000.) * 6.2831853;   // the radius carries the frame's seed
      #define LINEAR(d) (12. / (12. - (d) * 11.))
      float zr = LINEAR(shadowCoord.z), zb = 0., found = 0.;
      for (int i = 0; i < ${taps[0]}; i++) {
        float r = sqrt((float(i) + .5) / ${taps[0]}.), a = float(i) * 2.3999632 + turn;
        float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * .013));
        if (d < shadowCoord.z) { zb += LINEAR(d); found += 1.; }
      }
      if (found > 0.) {
        zb /= found;
        float spread = clamp(shadowRadius * (zr - zb) / (zb * zr), 1.9 * texelSize.x, .02);
        shadow = 0.;
        for (int i = 0; i < ${taps[1]}; i++) {
          float r = sqrt((float(i) + .5) / ${taps[1]}.), a = float(i) * 2.3999632 + turn;
          shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r * spread, shadowCoord.z);
        }
        shadow /= ${taps[1]}.;
      }
    `);
  if (THREE.ShaderChunk.shadowmap_pars_fragment === before) console.warn('Soft shadows were not installed; using the built-in filter.');
}

const kept = {};
const keep = (name, make) => { if (!kept[name]) { const t = make(); t.userData.keep = true; kept[name] = t; } return kept[name]; };
// Lamps lean toward white: the colour of a room belongs to its paint.
const soft = (c = '#fff', k = .35) => new THREE.Color(c).lerp(new THREE.Color('#fff'), k);

// ---------- the mirror ----------
// The floor is one plane, so one mirrored render serves both rooms during a slide. Its depth says how far
// each reflected thing is, which is what decides how blurred it looks in a floor that is not quite smooth.
// Layer 1 holds things only the floor can see: the painted copy of the words on the wall.
export class Mirror {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(4, 4) });
    this.camera = new THREE.PerspectiveCamera(); this.camera.layers.enable(1);
    this.matrix = new THREE.Matrix4(); this.range = new THREE.Vector2(.04, 40); this.seed = { value: 0 }; this.shine = { value: 1 };
  }
  resize(w, h) { this.target.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); }
  render(renderer, scene, camera, floors) {
    const m = this.camera;
    m.position.set(camera.position.x, -camera.position.y, camera.position.z);
    m.up.set(0, -1, 0);
    m.lookAt(camera.position.x, -camera.position.y, camera.position.z - 1);
    // Upside down and seen from below, so the sideways lens shift runs the other way.
    m.projectionMatrix.copy(camera.projectionMatrix); m.projectionMatrix.elements[8] *= -1;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    m.updateMatrixWorld(); this.range.set(camera.near, camera.far);
    this.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    for (const f of floors) f.visible = false;
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, m); renderer.setRenderTarget(null);
    for (const f of floors) f.visible = true;
  }
}

// ---------- surfaces ----------
// Walls, floor and mouldings read their light from the traced map, by where they are in the room.
function surface(material, shared, extra = {}) {
  material.userData.room = true;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared, extra.uniforms, { uGlossy: { value: extra.glossy || 0 } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoom; varying vec3 vWorldN; uniform float uX;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 roomPos = modelMatrix * vec4(position, 1.); vRoom = roomPos.xyz - vec3(uX, 0., 0.);
        vWorldN = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${extra.lining ? '#define LINING' : ''}
        varying vec3 vRoom; varying vec3 vWorldN; uniform float uX, uGlossy;
        ${LIGHT_MAP}
        ${extra.head || ''}
        float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', PACKED)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * packedRough, .04, 1.);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 lamp, face, flatN = normalize(vWorldN), bent = inverseTransformDirection(normal, viewMatrix), stored = roomLight(vRoom, flatN, lamp, face), toLamp = normalize(lamp - vRoom);
        // The map holds light for a smooth wall. Tilt it by the bumps, as light raking from the lamps would.
        float level0 = max(dot(face, toLamp), 0.); stored *= clamp((.22 + max(dot(bent, toLamp), 0.)) / (.22 + level0), .3, 2.2) * (.82 + .18 * dot(bent, face));
        reflectedLight.indirectDiffuse = diffuseColor.rgb * stored * uLevel;
        reflectedLight.indirectSpecular *= uGlossy * uLevel;`)
      .replace('#include <opaque_fragment>', `${extra.tail || ''}\n#include <opaque_fragment>`);
    material.userData.also?.(shader);
  };
  material.customProgramCacheKey = () => 'room' + (extra.key || '');
  return material;
}

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// Every surface is measured in metres, so its material keeps its scale whatever the size of the wall.
export const metres = (g, u, v) => { const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getComponent(i, u), p.getComponent(i, v)); return g; };
const spread = g => { const n = g.attributes.normal, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)); if (x > .7) uv.setXY(i, p.getZ(i), p.getY(i)); else if (y > .7) uv.setXY(i, p.getX(i) + p.getZ(i), p.getZ(i)); else uv.setXY(i, p.getX(i), p.getY(i)); } return g; };

const BUMP = { plaster: 2.6, lime: 2.2, concrete: 1.4 };
const GLOSS = { satin: .8, glaze: 1 };
export class Room {
  constructor(spec, size, mirror, matter) {
    const { W, H } = size, group = this.group = new THREE.Group();
    this.spec = spec; this.size = size; this.x = 0;
    const shared = this.shared = { uX: { value: 0 }, uLevel: { value: 1 }, uBox: { value: new THREE.Vector3(W, H, D) }, tLight: { value: null }, uLamps: { value: [new THREE.Vector3(), new THREE.Vector3(0, H, 4), new THREE.Vector3()] } };
    const paint = (color, kind = 'plaster', rough) => { const m = surface(matter.wear(kind, { color, bump: BUMP[kind] || 1, ...(rough && { rough }) }), shared, { glossy: GLOSS[kind], key: GLOSS[kind] ? kind : '' }); return m; };
    const back = paint(spec.back, spec.backKind), side = paint(spec.side, spec.sideKind), top = paint(spec.ceiling || spec.side, spec.ceilingKind), floorKind = spec.floor.kind;
    this.tones = { cBack: back.userData.tone, cSide: side.userData.tone, cTop: top.userData.tone };
    const add = (g, m, plane = true) => { const o = mesh(g, m, { cast: !plane }); o.userData.surface = true; group.add(o); return o; };
    add(metres(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), 0, 1), back);
    add(metres(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2).translate(0, H, D / 2), 0, 2), top);
    const cut = new THREE.MeshBasicMaterial({ color: '#000' });
    for (const s of [-1, 1]) {
      add(metres(new THREE.PlaneGeometry(D, H).rotateY(-s * Math.PI / 2).translate(s * W / 2, H / 2, D / 2), 2, 1), side);
      add(box(WALL / 2, H + 2, .02, s * (W / 2 + WALL / 4), H / 2, D), cut);
    }

    const skin = matter.wear(floorKind, { color: spec.floor.color, rough: spec.floor.rough || 1 });
    this.tones.cFloor = skin.userData.tone;
    this.floor = add(metres(new THREE.PlaneGeometry(W + WALL, D).rotateX(-Math.PI / 2).translate(0, 0, D / 2), 0, 2), surface(skin, shared, {
      key: 'floor',
      uniforms: { tMirror: { value: mirror.target.texture }, tDeep: { value: mirror.target.depthTexture }, uMirror: { value: mirror.matrix }, uRange: { value: mirror.range }, uSeed: mirror.seed, uShine: mirror.shine, uGloss: { value: spec.floor.gloss ?? 1 }, uWet: { value: spec.floor.wet || 0 } },
      head: `uniform sampler2D tMirror; uniform highp sampler2D tDeep; uniform mat4 uMirror; uniform vec2 uRange; uniform float uGloss, uWet, uSeed, uShine;
        float farAt(vec2 uv){ float z = texture2D(tDeep, uv).r * 2. - 1.; return 2. * uRange.x * uRange.y / (uRange.y + uRange.x - z * (uRange.y - uRange.x)); }`,
      tail: `{
        float pool = uWet * smoothstep(.42, .56, vnoise(vRoom.xz * vec2(1.1, 1.9) + 4.) * .7 + vnoise(vRoom.xz * 4.) * .3);
        vec4 m = uMirror * vec4(vRoom + vec3(uX, 0., 0.), 1.); vec2 uv = m.xy / m.w; float here = vViewPosition.z, rough = mix(roughnessFactor, .03, pool);
        vec3 tilt = mix(bent, vec3(0., 1., 0.), pool); uv += tilt.xz * vec2(.030, .055) * clamp((farAt(uv) - here) / here, .05, 1.);
        float aa = rough * rough, turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uSeed) * 6.2831853, reach = clamp((farAt(uv) - here) / farAt(uv), .012, 1.);
        // Things close to the floor reflect sharply, far ones spread out.
        vec2 lobe = vec2(.05, .20) * aa * reach + .0004; float level = clamp(log2(lobe.x * float(textureSize(tMirror, 0).x) * .8), 0., 5.); vec3 sum = vec3(0.); float tw = 0.;
        for (int i = 0; i < 14; i++) { float f = float(i), r = sqrt((f + .5) / 14.), a = f * 2.3999632 + turn, w = exp(-r * r * 1.6); sum += min(textureLod(tMirror, uv + vec2(cos(a), sin(a)) * r * 1.5 * lobe, level).rgb, vec3(6.)) * w; tw += w; }
        float facing = clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0., 1.), fres = .04 + .96 * pow(1. - facing, 5.);
        outgoingLight = outgoingLight * (1. - .55 * pool) + sum / tw * fres * uGloss * mix(1., 1.5, pool) * mix(1., .55, clamp(rough * 1.6, 0., 1.)) * uShine;
      }`
    }));

    const kind = spec.sideKind === 'satin' || spec.panels ? 'satin' : null;
    if (!spec.bare) {
      const trim = paint(spec.trim || new THREE.Color(spec.back).multiplyScalar(.8), 'satin'), s = [box(W, .11, .02, 0, .055, .01), box(W, .02, .014, 0, .117, .007)];
      for (const k of [-1, 1]) s.push(box(.02, .11, D, k * (W / 2 - .01), .055, D / 2), box(.014, .02, D, k * (W / 2 - .007), .117, D / 2));
      add(spread(merge(s)), trim, false);
    }
    if (spec.panels) {
      // Raised mouldings over a chair rail, and a cornice under the ceiling.
      const parts = [], ph = H - 1.75, moulding = [[0, .001], [.004, .014], [.012, .022], [.024, .026], [.034, .022], [.040, .012], [.052, .010], [.060, .001]];
      const rail = (g, k) => g.rotateY(-k * Math.PI / 2);
      for (const k of [-1, 1]) {
        for (let z = .75; z < D; z += 1.18) for (const [y, h] of [[1.2 + ph / 2, ph - .1], [.62, .62]]) parts.push(rail(frameGeometry(.88, h, moulding), k).translate(k * W / 2, y, z));
        for (const [y, h, d] of [[1.075, .03, .03], [1.10, .02, .045], [1.12, .02, .03], [H - .05, .1, .10], [H - .13, .06, .06], [H - .18, .04, .03]]) parts.push(box(d, h, D, k * (W / 2 - d / 2), y, D / 2).toNonIndexed());
      }
      for (const [y, h, d] of [[H - .05, .1, .10], [H - .13, .06, .06], [H - .18, .04, .03]]) parts.push(box(W, h, d, 0, y, d / 2).toNonIndexed());
      add(spread(merge(parts)), paint(spec.side, 'satin'), false);
    }
    if (spec.battens) {
      const parts = []; for (const k of [-1, 1]) for (let z = .1; z < D; z += .12) parts.push(box(.05, H, .045, k * (W / 2 - .025), H / 2, z));
      add(spread(merge(parts)), paint(spec.battens, 'satin'), false);
    }
  }
  // Whatever an artwork fixes flat to the walls and ceiling shares their light, which is smoother than its own would be.
  line(root) { root.traverse(o => { if (!o.userData.lining) return; o.userData.surface = true; if (!o.material.userData.room) surface(o.material, this.shared, { lining: true, glossy: o.userData.lining === true ? .5 : o.userData.lining, key: 'lining' + (o.material.userData.also ? o.material.uuid : '') + (o.material.vertexColors ? 'v' : '') }); }); }
  at(x) { this.x = x; this.group.position.x = x; this.shared.uX.value = x; }

  // Every light in the room, in the room's own coordinates: two spots with stencils, and soft lamps out of sight.
  plan(art, glows = []) {
    const { spec, size: { W, H } } = this, k = { from: [-.5, 3.4], spread: 1, power: 1, ...spec.key }, t = { at: [.5, 1.6], power: .5, half: 2.2, ...spec.top };
    const spot = (from, to, half, power, color, shape) => {
      const position = new THREE.Vector3(...from), target = new THREE.Vector3(...to), d = position.distanceTo(target), angle = Math.min(1.1, Math.atan(half / d)), cam = new THREE.PerspectiveCamera(angle * 360 / Math.PI, 1, 1, 12);
      cam.position.copy(position); cam.lookAt(target); cam.updateMatrixWorld();
      return { position, target, angle, penumbra: .25, decay: 1.6, power: power * 3.4 * d ** 1.6, color: soft(color, .6), map: gobo(shape), matrix: new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse) };
    };
    const reach = Math.max(art.w, art.h * 1.15) * .5, rects = [];
    const lamp = (at, aim, w, h, color, power) => {
      const a = new THREE.Vector3(...at), n = new THREE.Vector3(...aim).sub(a).normalize(), u = new THREE.Vector3(0, 1, 0).cross(n); if (u.lengthSq() < .001) u.set(1, 0, 0); u.normalize(); const v = n.clone().cross(u).normalize();
      rects.push({ at: a, u: u.multiplyScalar(w / 2), v: v.multiplyScalar(h / 2), color: soft(color, .72).multiplyScalar(power) });
    };
    [spec.left, spec.right].forEach((s, i) => {
      const o = { power: 1, y: .93, z: 1.9, off: 1.25, aim: .5, w: 2.2, h: .24, ...(s || spec.left) }, g = i ? 1 : -1;
      lamp([g * (W / 2 - o.off), o.y * H, o.z], [g * W / 2, o.aim * H, o.z - .5], o.w, o.h, o.color, o.power * 26);
      this.shared.uLamps.value[i * 2].set(g * (W / 2 - o.off), o.y * H, o.z);
    });
    const fill = { power: .11, color: '#fff', ...spec.fill }; lamp([W * .1, H + .4, 5.6], [0, H * .3, 0], 3.2, 1.2, fill.color, fill.power * 22);
    this.shared.uLamps.value[1].set(art.x * .6, H, 1.4);
    for (const g of [...glows, ...(spec.glows || [])]) lamp(g.at, g.aim || [g.at[0], g.at[1], g.at[2] + 1], ...g.size, g.color, g.power);
    return {
      W, H, D, rects: rects.slice(0, 10), sky: soft(spec.sky || '#fff').multiplyScalar(spec.haze ?? .009), ...this.tones,
      spots: [spot([art.x + k.from[0], k.from[2] ?? H - .1, k.from[1]], k.to ? [k.to[0] * W / 2, k.to[1] * H, 0] : [art.x, art.y, 0], (reach + 1.15) * k.spread, k.power, k.color, k.gobo || 'pool'),
        spot([t.from ? t.from[0] * W / 2 : t.at[0] * W / 2 * .8, t.from?.[1] ?? H - .1, t.from?.[2] ?? t.at[1] + 1.7], [t.at[0] * W / 2, t.y ?? .3, t.at[1]], t.half, t.power, t.color, t.gobo || 'pool')]
    };
  }
}

// ---------- light ----------
// What each spot throws: a soft pool, a framed rectangle, a tall window, a row of portholes.
const GOBO = {
  pool(x) { const g = x.createRadialGradient(256, 256, 0, 256, 256, 256); for (let i = 0; i <= 32; i++) { const t = i / 32, v = Math.round(255 * Math.exp(-t * t * 3.6) * (1 - t ** 4)); g.addColorStop(t, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, 512, 512); },
  // Wide and even, for a wall that is all picture.
  wash(x) { x.filter = 'blur(46px)'; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(256, 256, 190, 176, 0, 0, 7); x.fill(); },
  frame(x) { x.filter = 'blur(26px)'; x.fillStyle = '#fff'; x.fillRect(104, 128, 304, 256); x.filter = 'blur(70px)'; x.globalAlpha = .5; x.fillRect(90, 90, 332, 330); },
  window(x) {
    x.filter = 'blur(5px)'; x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) x.fillRect(118 + i * 96, 52 + j * 104, 84, 94);
    x.filter = 'blur(11px)'; x.globalAlpha = .55; x.fillStyle = '#000'; const r = rng(5);
    for (let i = 0; i < 90; i++) { x.beginPath(); x.ellipse(330 + r.gauss() * 62, 120 + r.gauss() * 88, r.range(5, 16), r.range(3, 7), r() * 3, 0, 7); x.fill(); }
    x.lineWidth = 7; x.beginPath(); x.moveTo(470, 0); x.quadraticCurveTo(380, 90, 300, 230); x.stroke();
  },
  ports(x) { x.filter = 'blur(5px)'; x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(76 + i * 90, 256, 34, 0, 7); x.fill(); } }
};
const gobo = name => keep('gobo-' + name, () => { const [c, x] = canvas(512, 512); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); GOBO[name](x); return texture(c, { srgb: false }); });

// Two rigs: one stays on the room being left while the other comes up in the next.
export class Rig {
  constructor(scene) {
    const small = Math.min(screen.width, screen.height) < 700;
    const spot = size => {
      const l = new THREE.SpotLight('#fff', 0, 0, .5, .25, 1.6);
      l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.camera.near = 1; l.shadow.camera.far = 12;
      l.shadow.bias = -.0004; l.shadow.normalBias = .010; l.shadow.radius = .2; l.shadow.autoUpdate = false; l.map = gobo('pool');
      scene.add(l, l.target); return l;
    };
    this.spots = [spot(small ? 1536 : 4096), spot(small ? 1024 : 2048)]; this.power = [0, 0]; this.level = 0; this.set = null;
  }
  get key() { return this.spots[0]; }
  aim(set) {
    this.set = set; const x = set.room.x;
    set.plan.spots.forEach((s, i) => { const l = this.spots[i]; l.position.copy(s.position); l.position.x += x; l.target.position.copy(s.target); l.target.position.x += x; l.target.updateMatrixWorld(); l.angle = s.angle; l.penumbra = s.penumbra; l.decay = s.decay; l.color.copy(s.color); l.map = s.map; this.power[i] = s.power; l.shadow.needsUpdate = true; });
  }
  // A different scatter of shadow samples each frame, so a still picture averages out clean.
  seed(i) { for (const l of this.spots) l.shadow.radius = .2 + (i * .618034 % 1) * .001; }
  dim(level) {
    this.level = level; this.spots.forEach((l, i) => { l.intensity = this.power[i] * level; });
    if (this.set) { this.set.room.shared.uLevel.value = level; for (const m of this.set.job?.materials || []) m.userData.light.uLevel.value = level; }
  }
}
