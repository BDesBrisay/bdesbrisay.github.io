import * as THREE from 'three';
import { EXHIBITS } from './exhibits.js';
import { Room, Rig, Mirror, BACK, WALL } from './room.js';
import { Matter } from './matter.js';
import { Lab } from './light.js';
import { Post } from './post.js';
import * as PROPS from './props.js';
import { WORKS, PICKS, LETTERS } from './works.js';
import { readResume, words, plaque, makeWall, makeSalon, paintWords, fitPlaque, CARD, el } from './label.js';
import { clamp, mix, smooth, dispose, mesh, rbox, frameGeometry, texture } from './kit.js';

const $ = id => document.getElementById(id);
const root = document.documentElement, stage = $('stage'), view = $('view'), walls = $('walls'), sheet = $('sheet');
const items = readResume(), slides = [...items, { id: 'all', title: 'All the work', position: '', dates: '' }], count = slides.length;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = i => ((i % count) + count) % count;
const asked = new URLSearchParams(location.search), choosing = asked.has('choose'), tray = choosing ? await import('./choose.js') : null, shown = {};
// gallery.html?fulcrum=C hangs a particular one.
for (const [id, letter] of asked) { const n = LETTERS.indexOf(letter); if (letter && WORKS[id]?.[n]) shown[id] = n; }
// Which of a project's five works hangs in its room.
const option = id => shown[id] ?? tray?.saved[id]?.pick ?? PICKS[id] ?? 0;
// A work can ask for its own light or place on the wall.
// light turns the lamp on the art up or down: bronze needs more of it than paper.
const dressed = (base, work = {}) => { const room = { ...base.room, ...work.room }; if (work.light) room.key = { ...room.key, power: (room.key.power ?? 1) * work.light }; return { ...base, ...work, room }; };
const curation = item => EXHIBITS[item.id] ? dressed(EXHIBITS[item.id], WORKS[item.id]?.[option(item.id)]) : { ...EXHIBITS.presearch, title: '' };
const picture = item => `./gallery-room/options/${item.id}-${option(item.id)}.webp`;
const EYE = 1.5;
let panel = null;

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' });
} catch {
  showFlat();
  throw new Error('WebGL is unavailable, so the gallery is shown as a page.');
}
// A graphics card can drop the page. Start it again once, in the same room; after that, show the plain version.
view.addEventListener('webglcontextlost', () => {
  const key = 'gallery-restarted', before = +sessionStorage.getItem(key) || 0;
  if (Date.now() - before > 60000) { sessionStorage.setItem(key, Date.now()); location.reload(); } else if (!root.classList.contains('flat')) { renderer.setAnimationLoop(null); showFlat(); }
});
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const lite = Math.min(screen.width, screen.height) < 700;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#000');
const camera = new THREE.PerspectiveCamera(45, 1, .04, 40);
const chip = renderer.getContext().getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|llvmpipe|software/i.test(chip ? renderer.getContext().getParameter(chip.UNMASKED_RENDERER_WEBGL) : '');
// Without a graphics card every pixel is drawn by hand, so there are fewer of them.
let density = soft ? .5 : Math.min(devicePixelRatio || 1, lite ? 2 : 2.5);
const least = Math.min(density, 1.25);
const mirror = new Mirror(), post = new Post(renderer, { samples: soft ? 0 : 4 }), rigs = [new Rig(scene), new Rig(scene)], matter = new Matter(renderer, lite || soft), lab = new Lab(renderer, { lite, soft });
PROPS.supply(matter);

// ---------- the frame ----------
// The back wall fills a set share of the screen, whatever its shape; the room is built to match.
let W0 = 1, H0 = 1, tall = false, compact = false;
function measure(exhibit) {
  const f = exhibit.frame, side = tall ? .045 : f.side, ceil = tall ? .075 : f.ceil, floor = tall ? .2 : compact ? Math.max(.2, f.floor) : f.floor;
  const w = W0 * (1 - 2 * side), h = H0 * (1 - ceil - floor), k = tall ? w / 4.3 : Math.min(w / 8.2, h / 4.3);
  return { w, h, k, W: w / k, H: h / k, tanV: H0 / (2 * k * BACK), mid: (H0 * (1 - floor) - H0 / 2) / k, narrow: tall };
}

// ---------- hanging work ----------
const arts = new Map(), recent = [], piece = index => `${index}/${option(slides[index].id)}`;
function art(index) {
  const key = piece(index);
  if (!arts.has(key)) arts.set(key, (async () => {
    const item = slides[index], exhibit = curation(item);
    if (item.id === 'all') return salonArt();
    const { build } = await import(`./art/${exhibit.art}.js`);
    const bin = [], made = await build({ renderer, matter, bin, item, items, exhibit, small: lite, still: still.matches, tell }); made.bin = bin; return made;
  })().catch(error => { arts.delete(key); throw error; }));
  recent.splice(0, recent.length, key, ...recent.filter(i => i !== key));
  return arts.get(key);
}
function tidy(keep) {
  while (recent.length > 5) {
    const old = recent.pop();
    if (keep.includes(old)) { recent.unshift(old); break; }
    const gone = arts.get(old); arts.delete(old);
    gone?.then(a => { a.group.removeFromParent(); a.dispose?.(); dispose(a.group); a.bin?.forEach(f => f()); }).catch(() => {});
  }
}

// Builds the whole set for one slide: room, words, artwork, furniture.
async function setUp(index) {
  const item = slides[index], exhibit = curation(item), piece = await art(index), size = measure(exhibit), { W, H, k } = size;
  const made = item.id === 'all' ? makeSalon(items, EXHIBITS, i => visit(i), picture) : makeWall(item, exhibit, () => setMode('label'));
  const { wall, slot, plate } = made;
  for (const [name, v] of Object.entries({ w: size.w, h: size.h, base: k * (tall ? exhibit.lift ?? .5 : .5) })) wall.style.setProperty(`--${name}`, v);
  if (!tall && !compact) wall.style.setProperty('--u', `${Math.min(W0 * .0074, H0 * .0122)}px`);
  if (exhibit.egg) wall.querySelector('.egg').onclick = () => flick(item.id, exhibit.egg.to);
  wall.style.opacity = 0; wall.style.visibility = 'hidden';
  walls.append(wall);
  await Promise.all([...wall.querySelectorAll('img')].map(i => i.decode().catch(() => {})));

  const copy = wall.querySelector('.words'), title = wall.querySelector('.title'), hung = plate && plate.offsetWidth > 0;
  if (hung) {
    fitPlaque(plate);
    // The names are one size in every room. If a plaque hangs too low the whole block moves up, and after that only the plaque gets smaller.
    const low = () => H - (copy.offsetTop + plate.offsetTop + plate.offsetHeight) / k, clear = exhibit.clear ?? .72, short = clear - low();
    if (!tall && !compact && short > 0) { copy.style.top = `${Math.max(size.h * .055, copy.offsetTop - short * k)}px`; for (let i = 0, w = plate.offsetWidth; i < 14 && low() < clear; i++) { plate.style.width = `${w *= .975}px`; fitPlaque(plate); } }
    wall.dataset.low = low().toFixed(2);
  }

  const room = new Room(exhibit.room, size, mirror, matter), group = room.group, glows = [];
  const place = (e, inside) => { const x = ((inside?.offsetLeft || 0) + e.offsetLeft + e.offsetWidth / 2 - size.w / 2) / k, y = H - ((inside?.offsetTop || 0) + e.offsetTop + e.offsetHeight / 2) / k; return { x, y, w: e.offsetWidth / k, h: e.offsetHeight / k }; };
  const at = place(slot), mural = piece.mural;
  if (piece.salon) piece.hang(wall, place);
  // A mural is built to the wall it is on, and leaves room for the words.
  if (mural) await piece.arrange({ W, H, narrow: tall, words: place(copy), title: place(title, copy) });
  const s = piece.salon || mural ? 1 : Math.min(at.w / piece.w, at.h / piece.h) * (tall ? Math.max(.8, exhibit.size || 1) : exhibit.size || 1);
  if (!piece.salon && !tall && exhibit.shift) { at.x += exhibit.shift[0] * at.w; at.y += exhibit.shift[1] * at.h; }
  at.s = s; if (!piece.salon && !mural) { at.w = piece.w * s; at.h = piece.h * s; } at.front = (piece.front || .05) * s;
  Object.assign(slot.dataset, { w: Math.round(at.w * k), h: Math.round(at.h * k) });
  const own = piece.salon || mural; piece.group.position.set(own ? 0 : at.x, own ? 0 : at.y, 0); piece.group.scale.setScalar(s);
  if (!mural) piece.arrange?.({ up: (H - at.y) / s, down: at.y / s, narrow: tall });
  group.add(piece.group); room.line(piece.group);
  const print = paintWords(wall, W, H, exhibit.neon); group.add(print.group);
  if (hung) { const p = place(plate, copy); group.add(mesh(rbox(p.w, p.h, .016, .004), matter.wear('satin', { color: '#f3efe6', rough: 1.6, emissive: '#f3efe6', emissiveIntensity: exhibit.card ?? .13 }), { at: [p.x, p.y, .022] })); }
  exhibit.dress((thing, { x = 0, z = 1, y = 0, turn = 0 }) => { thing.position.set(x * W / 2, y, z); thing.rotation.y = turn; group.add(thing); }, PROPS, { W, H, narrow: tall, at, art: exhibit.art, glow: g => glows.push(g) });
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(at.w, at.h), new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.set(at.x, at.y, at.front); group.add(hit);
  for (const g of piece.glows || []) { const here = q => own ? q : [at.x + q[0] * s, at.y + q[1] * s, q[2] * s]; glows.push({ ...g, at: here(g.at), size: g.size.map(v => v * s), ...(g.aim && { aim: here(g.aim) }) }); }
  const set = { index, item, exhibit, art: piece, room, size, at, wall, slot, plate: hung && plate, print, hit, x: 0, plan: room.plan(at, glows) };
  set.job = await lab.start(group, set.plan); room.shared.tLight.value = set.job.light.texture;
  show(set, 0); return set;
}
// What polished things reflect: the lit room, its lamps, and a dim hall where the visitor stands.
const eyes = new THREE.WebGLCubeRenderTarget(soft ? 32 : lite ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sight = new THREE.CubeCamera(.05, 30, eyes), pmrem = new THREE.PMREMGenerator(renderer);
sight.layers.enable(2); scene.add(sight);
function reflect(set, light) {
  const hall = new THREE.Group(), { W, H, D, rects } = set.plan, panel = (w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.layers.set(2); hall.add(m); return m; };
  for (const r of rects) { const m = panel(r.u.length() * 2, r.v.length() * 2, new THREE.Color(Math.min(r.color.r, 9), Math.min(r.color.g, 9), Math.min(r.color.b, 9))); m.position.copy(r.at); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.u.clone().normalize(), r.v.clone().normalize(), r.u.clone().cross(r.v).normalize())); }
  const dim = set.plan.sky.clone().multiplyScalar(1.4); panel(W + 8, H + 6, dim).position.set(0, H / 2, D + 2.6);
  for (const [x, w, k] of [[-W * .42, .9, 1.5], [W * .30, 1.7, .5]]) panel(w, H * .7, set.plan.spots[0].color.clone().multiplyScalar(k)).position.set(x, H * .55, D + 2.4);
  hall.position.x = set.x; scene.add(hall);
  const was = light.level, shine = mirror.shine.value, before = scene.environment, hidden = coming === set ? current : null; if (hidden) hidden.room.group.visible = false; if (soft) set.room.group.visible = false;   // in software, only the lamps are reflected
  light.dim(1); mirror.shine.value = 0; scene.environment = null; sight.position.set(set.x + set.at.x * .5, 1.7, 2.3); sight.update(renderer, scene);
  light.dim(was); mirror.shine.value = shine; if (hidden) hidden.room.group.visible = true; set.room.group.visible = true; hall.removeFromParent(); dispose(hall);
  const next = pmrem.fromCubemap(eyes.texture); set.env?.dispose(); set.env = next; scene.environment = before && hidden ? before : next.texture; dirty = true;
}
function strike(set) {
  set.wall.remove(); set.room.group.removeFromParent();
  set.art.group.removeFromParent();              // artworks are kept; everything else is rebuilt
  dispose(set.room.group); lab.drop(set.job); set.env?.dispose(); set.env = null;
}
function stand(set, x) { set.x = x; set.room.at(x); if (set.art.group.parent !== set.room.group) set.room.group.add(set.art.group); scene.add(set.room.group); }

// The rooms on either side are built and lit before anyone asks for them.
const standby = new Map();
const beside = i => [current.index + 1, current.index - 1].map(wrap).includes(i);
function ahead(index) { if (!standby.has(index)) { const p = setUp(index); standby.set(index, p); p.then(set => { p.set = set; }).catch(() => standby.delete(index)); } return standby.get(index); }
function clear(all) { for (const [i, p] of standby) if (all || !beside(i)) { standby.delete(i); p.then(strike).catch(() => {}); } }
function show(set, level) { set.wall.style.opacity = level; set.wall.style.visibility = level > .01 ? 'visible' : 'hidden'; set.print.set(level); }

// The closing room: a small framed picture for every button on the wall.
function salonArt() {
  const group = new THREE.Group();
  return {
    group, w: 1, h: 1, front: .05, animated: false, salon: true,
    hang(wall, place) {
      dispose(group); group.clear();
      wall.querySelectorAll('.pic').forEach((slot, i) => {
        const p = place(slot), img = slot.querySelector('img'); if (!img.naturalWidth) return;   // a picture that did not load leaves a gap
        const ratio = img.naturalWidth / img.naturalHeight, w = Math.min(p.w, p.h * ratio), h = w / ratio, map = texture(img, { anisotropy: 16 });
        map.needsUpdate = true;
        const one = new THREE.Group(), x = p.x - (p.w - w) / 2;
        one.position.set(x, p.y - (p.h - h) / 2, 0);
        one.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .7 }), { cast: false, at: [0, 0, .03] }));
        one.add(mesh(frameGeometry(w, h, [[0, .03], [0, .044], [.014, .044], [.014, 0]]), new THREE.MeshStandardMaterial({ color: ['#c19a5b', '#1b1917', '#e4ddcf'][i % 3], roughness: .45 })));
        group.add(one);
      });
    }
  };
}

// ---------- where we are ----------
let current = null, coming = null, rig = 0, goal = 0, moving = true /* until the first room stands */, queued = null, dirty = true;
let mode = 'room';                   // 'room' | 'label' | 'close'
const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
let tanV = .39, tanH = .7;
const cam = { x: 0, y: EYE, z: BACK, tx: 0, ty: 2, t: .39 };   // eye, the point held mid-frame, and the opening angle
let pose = { ...cam }, from = { ...cam }, travel = 1, travelTime = 1, onTravel = null, arrive = [];

function poseFor(m, set = current) {
  const { size, x, at } = set;
  if (m === 'label') {
    // Walk up until the plaque fills the view.
    const box = plateBox(set), k = size.k, zoom = Math.max(1.02, Math.min(W0 * .92 / box.w, H0 * .90 / box.h, CARD * 1.7 / box.w)), z = BACK / zoom;
    const px = x + (box.x + box.w / 2 - size.w / 2) / k, py = size.H - (box.y + box.h / 2) / k;
    return { x: px, y: py, z, tx: px, ty: py, t: size.tanV };
  }
  // Some works have a place worth going to first: focus counts up from the middle, in shares of the height.
  if (m === 'close') { const y = at.y + (set.art.focus || 0) * at.h, cx = x + at.x + (set.art.aside || 0) * at.w; return { x: cx, y, z: at.front + set.exhibit.look * at.s / (2 * size.tanV), tx: cx, ty: y, t: size.tanV }; }
  return { x, y: EYE, z: BACK, tx: x, ty: size.mid, t: size.tanV };
}
function plateBox({ wall, plate }) { let x = 0, y = 0; const e = plate || wall.querySelector('.words'); for (let q = e; q && q !== wall; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }
function reading(set, on, near = false) { set.wall.classList.toggle('open', on); set.wall.classList.toggle('near', near); if (set.plate) set.plate.firstElementChild.inert = !on; }
function goTo(next, seconds) { from = { ...cam }; pose = next; travel = 0; travelTime = still.matches ? .001 : seconds; dirty = true; }
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const rest = () => new Promise(resolve => arrive.push(resolve));
function blink() { root.classList.add('blink'); setTimeout(() => root.classList.remove('blink'), 200); }

// ---------- moves ----------
function setMode(next) {
  if (moving || !current || next === mode || current.item.id === 'all') return;
  const was = mode; mode = next;
  current.art.mode?.(next);
  root.classList.toggle('reading', next === 'label'); reading(current, next === 'label', next === 'close');
  $('aside').classList.remove('on');
  if (still.matches) blink();
  const over = next === 'label' && compact;
  sheet.hidden = !over;
  if (over) { sheet.replaceChildren(plaque(current.item, current.exhibit, { name: true })); sheet.scrollTop = 0; sheet.focus({ preventScroll: true }); }
  if (!(compact && (over || was === 'label' && next === 'room'))) goTo(poseFor(next), 1.35);
  sync();
  if (!over) (next === 'room' ? was === 'label' ? $('read') : $('look') : $('back')).focus({ preventScroll: true });
}

async function visit(index, direction) {
  index = wrap(index); goal = index;
  if (moving) { queued = [index, direction]; return; }
  if (index === current?.index) { setMode('room'); return; }
  moving = true;
  if (mode !== 'room') {
    current.art.mode?.('room'); mode = 'room'; root.classList.remove('reading'); reading(current, false); sheet.hidden = true;
    goTo(poseFor('room'), .7); await rest();
  }
  const forward = wrap(index - current.index), dir = direction || (forward <= count / 2 ? 1 : -1), old = current;
  sync(index);
  let set;
  try { set = await ahead(index); standby.delete(index); } catch (error) {
    console.error(error); moving = false; queued = null; goal = current.index; sync(); tell('That room is closed right now. Try another one.'); return;
  }
  coming = set;
  stand(set, old.x + dir * (old.size.W / 2 + WALL + set.size.W / 2)); show(set, 0);
  const a = rigs[rig], b = rigs[1 - rig];
  b.aim(set); b.dim(0); set.art.lit?.(1); reflect(set, b); set.art.lit?.(0);
  if (still.matches) blink();
  goTo(poseFor('room', set), 1.9);
  onTravel = t => {
    // House lights: the old room goes down as we leave, the new one comes up as we arrive.
    const gone = 1 - smooth(.12, .56, t), here = smooth(.5, 1, t);
    a.dim(gone); b.dim(here); if (old.env && set.env) scene.environment = (t < .5 ? old : set).env.texture; old.art.lit?.(gone); set.art.lit?.(here); show(old, 1 - smooth(.05, .35, t)); show(set, smooth(.66, 1, t));
  };
  await rest();
  onTravel = null; a.dim(0); a.set = null; b.dim(1); set.art.lit?.(1); show(set, 1);
  rig = 1 - rig; current = set; coming = null; moving = false;
  // Keep the room we came from: it is the likeliest one to be asked for again.
  old.room.group.removeFromParent(); show(old, 0); const kept = Promise.resolve(old); kept.set = old; standby.set(old.index, kept); clear();
  if (stale) await rebuild();
  sync(); tidy([index, ...standby.keys()].map(piece));
  if (queued) { const [i, d] = queued; queued = null; visit(i, d); } else prepare();
}

// Sends a finished piece to the graphics card ahead of time, so the walk to it never stutters.
async function unpack(group) {
  const textures = new Set();
  group.traverse(o => { for (const m of [].concat(o.material || [])) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(u => u.value)]) if (v?.isTexture && !v.isRenderTargetTexture) textures.add(v); });
  for (const t of textures) { if (moving) return; renderer.initTexture(t); await new Promise(resolve => setTimeout(resolve, 30)); }
  // Not compileAsync: it goes on asking after materials that are gone if the set is struck in the meantime, and throws.
  if (!moving) renderer.compile(group, camera, scene);
}
let preparing = 0;
function prepare() {
  if (soft) return;   // drawing without a graphics card is slow enough without building rooms nobody has asked for
  const turn = ++preparing, idle = window.requestIdleCallback || (f => setTimeout(f, 300)), queue = [current.index + 1, current.index - 1].map(wrap);
  const step = () => { if (turn === preparing && !moving && queue.length) { ahead(queue.shift()).then(set => unpack(set.room.group)).then(() => idle(step)).catch(() => {}); } };
  setTimeout(() => idle(step), 700);
}

// ---------- words around the room ----------
const ticks = slides.map((item, i) => {
  const b = el('button'); b.type = 'button'; b.title = item.title; b.setAttribute('aria-label', item.title); b.append(el('i')); b.onclick = () => visit(i); $('ticks').append(b); return b;
});
function sync(index = current?.index ?? 0) {
  const item = slides[index], ex = curation(item), last = item.id === 'all';
  $('back').hidden = mode === 'room'; $('read').hidden = mode === 'label'; $('look').hidden = mode === 'close'; $('read').disabled = $('look').disabled = last;
  if (last) $('every').setAttribute('aria-current', 'true'); else $('every').removeAttribute('aria-current');
  for (const [id, step] of [['prev', -1], ['next', 1]]) { const name = slides[wrap(index + step)].title; $(id).setAttribute('aria-label', `${step < 0 ? 'Previous' : 'Next'} room: ${name}`); $(id).querySelector('span').textContent = name; }
  ticks.forEach((b, i) => i === index ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  document.title = index ? `${item.title} | Bryce DesBrisay` : 'Bryce DesBrisay | Gallery';
  const hash = `#${item.id}${mode === 'label' ? '/label' : mode === 'close' ? '/closer' : ''}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
  root.dataset.room = moving ? '' : item.id;
  if (!moving) { panel?.room(item.id); root.dataset.work = ex.art || ''; root.dataset.mode = mode; $('status').textContent = mode !== 'room' ? '' : last ? 'All the work, on one wall.' : `${item.title}. On the wall: ${ex.title}, ${ex.medium.toLowerCase()}.`; }
}
$('prev').onclick = () => visit(goal - 1, -1);
$('next').onclick = () => visit(goal + 1, 1);
$('read').onclick = () => setMode('label');
$('look').onclick = () => setMode('close');
$('back').onclick = () => setMode('room');
$('every').onclick = () => visit(count - 1);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea')) return;
  const pressing = e.target.closest?.('button, a');
  if (['ArrowRight', 'PageDown'].includes(e.key) || e.key === ' ' && !pressing) { e.preventDefault(); $('next').click(); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) $('prev').click();
  else if (e.key === 'Home') visit(0); else if (e.key === 'End') visit(count - 1);
  else if (e.key === 'Escape') setMode('room');
});
let hush;
function tell(message) { const say = $('aside'); say.textContent = message; say.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => say.classList.remove('on'), 5200); }

// One turn of the wheel, one slide. The rest of the same flick is ignored.
let push = 0, lastWheel = 0, spent = false;
addEventListener('wheel', e => {
  if (e.ctrlKey || !sheet.hidden) return;
  const now = performance.now(), d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (now - lastWheel > 180) { push = 0; spent = false; }
  lastWheel = now;
  if (spent || moving) { spent = true; return; }
  push += d * (e.deltaMode === 1 ? 18 : 1);
  if (Math.abs(push) > 44) { spent = true; if (mode !== 'room') setMode('room'); else visit(goal + Math.sign(push), Math.sign(push)); }
}, { passive: true });

// ---------- pointer ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function onArt(e) {
  if (!current || moving || current.item.id === 'all') return null;
  ndc.set(e.clientX / W0 * 2 - 1, 1 - e.clientY / H0 * 2); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(current.hit)[0];
  return hit ? { x: (hit.point.x - current.x - current.at.x) / current.at.s, y: (hit.point.y - current.at.y) / current.at.s } : null;
}
let drag = null;
stage.addEventListener('pointermove', e => {
  const x = clamp(e.clientX / W0) * 2 - 1, y = 1 - clamp(e.clientY / H0) * 2;
  if (e.pointerType === 'mouse') { pointer.x = x; pointer.y = y; }
  else if (drag && mode === 'close') { pointer.x = clamp(drag.px - (e.clientX - drag.x) / W0 * 2.2, -1, 1); pointer.y = clamp(drag.py + (e.clientY - drag.y) / H0 * 2.2, -1, 1); }
  dirty = true;
  const hit = e.target === view ? onArt(e) : null;
  view.className = mode === 'room' && hit ? 'at-art' : '';
  if (mode === 'close' && hit) current.art.hover?.(hit);
});
stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, px: pointer.x, py: pointer.y }; });
addEventListener('pointerup', e => {
  if (drag && e.pointerType !== 'mouse' && mode === 'room') {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, far = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(far) > 46) visit(goal - Math.sign(far), -Math.sign(far));
  }
  setTimeout(() => { drag = null; });
});
root.addEventListener('pointerleave', () => { if (mode === 'room') { pointer.x = pointer.y = 0; dirty = true; } });
stage.addEventListener('click', e => {
  if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8 || e.target.closest('a, button')) return;
  if (e.target !== view) { if (mode === 'room' && e.target.closest('.plate, .about') && !getSelection().toString()) setMode('label'); return; }
  const hit = onArt(e);
  if (mode === 'close' && hit) { if (current.art.click?.(hit)) dirty = true; } else if (mode !== 'room') setMode('room'); else if (hit) setMode('close');
});

// ---------- frame ----------
function resize() {
  W0 = stage.clientWidth || 1; H0 = stage.clientHeight || 1; tall = W0 / H0 < .95; compact = tall ? W0 < 700 : H0 < 560 || W0 < 900;
  root.classList.toggle('tall', tall); root.classList.toggle('small', compact);
  renderer.setPixelRatio(density); renderer.setSize(W0, H0, false);
  post.resize(W0 * density, H0 * density); mirror.resize(W0 * density * .75, H0 * density * .75);
  dirty = true;
}
let stale = false, settle;
// Changes the picture on the wall without leaving the room.
async function swap(id, n, level = 1) {
  if (moving || !current || current.item.id !== id) return;
  const was = option(id); moving = true; shown[id] = n;
  const wall = slides.length - 1, old = standby.get(wall); if (old) { standby.delete(wall); old.then(strike).catch(() => {}); }  // it shows the old pick
  try { await art(current.index); await rebuild(false, level); tidy([current.index, ...standby.keys()].map(piece)); } catch (error) { console.error(error); shown[id] = was; tell('That piece did not load. Try another one.'); }
  moving = false; if (stale) await rebuild(); sync();
}
// The hidden switch: the lights go down, and something else is hanging there when they come back.
async function flick(id, to) {
  if (moving || !current || current.item.id !== id) return;
  const fade = (a, b, ms) => new Promise(done => { const from = performance.now(); (function step() { const t = still.matches ? 1 : clamp((performance.now() - from) / ms), v = mix(a, b, smooth(0, 1, t)); rigs[rig].dim(v); current.art.lit?.(v); show(current, Math.max(.0, v)); dirty = true; if (t < 1) requestAnimationFrame(step); else done(); })(); });
  if (mode !== 'room') setMode('room');
  await fade(1, 0, 170); await swap(id, option(id) === to ? PICKS[id] ?? 0 : to, 0); await fade(0, 1, 900);
  current.wall.querySelector('.egg')?.focus({ preventScroll: true });
}
async function rebuild(all = true, level = 1) {
  if (all) { stale = false; clear(true); } const { index, x } = current, old = current, set = await setUp(index);
  strike(old); stand(set, x); show(set, level); current = set; rigs[rig].aim(set); rigs[rig].dim(level); set.art.lit?.(level); if (lab.ok) lab.step(set.job, lite ? 1 : 4); reflect(set, rigs[rig]); set.art.mode?.(mode); reading(set, mode === 'label', mode === 'close');
  if (mode === 'label' && !sheet.hidden !== compact) { mode = 'room'; sheet.hidden = true; root.classList.remove('reading'); }
  pose = poseFor(mode === 'label' && compact ? 'room' : mode); travel = 1; dirty = true; sync(); prepare();
}
new ResizeObserver(() => { if (stage.clientWidth === W0 && stage.clientHeight === H0) return; resize(); if (!current) return; stale = true; clearTimeout(settle); settle = setTimeout(() => { if (!moving) rebuild(); }, 160); }).observe(stage);

const lens = { x: 0, y: 0 };
function place(dt) {
  const k = 1 - Math.exp(-dt * (mode === 'close' ? 5 : 3)), quiet = still.matches && mode === 'room', wasX = pointer.sx, wasY = pointer.sy;
  pointer.sx += ((quiet ? 0 : pointer.x) - pointer.sx) * k; pointer.sy += ((quiet ? 0 : pointer.y) - pointer.sy) * k;
  if (Math.abs(pointer.sx - wasX) + Math.abs(pointer.sy - wasY) > .00012) dirty = true;
  if (travel < 1) {
    travel = Math.min(1, travel + dt / travelTime);
    const t = ease(travel);
    for (const key in pose) cam[key] = mix(from[key], pose[key], t);
    cam.z = Math.exp(mix(Math.log(from.z), Math.log(pose.z), t));     // eased by ratio, so approaching feels even all the way in
    onTravel?.(travel); dirty = true;
  } else Object.assign(cam, pose);
  tanV = cam.t; tanH = tanV * W0 / H0;
  camera.fov = 2 * Math.atan(tanV) * 180 / Math.PI; camera.aspect = W0 / H0;
  const near = mode === 'close' ? ease(travel) : 0, far = clamp((cam.z - 1.5) / (BACK - 1.5)) * (mode === 'label' ? .5 : 1);
  let dx = pointer.sx * .5 * far, dy = pointer.sy * .22 * far, ax = 0, ay = 0, plane = 0;
  if (near) {
    const { at } = current, seenH = 2 * tanV * Math.max(.01, cam.z - at.front), seenW = seenH * W0 / H0;
    // The pointer reaches from edge to edge, wherever the view started.
    const reach = (p, size, seen, off) => { const far = Math.max(0, size / 2 + .1 * at.s - seen / 2), mid = clamp(off, -far, far); return p > 0 ? p * (far - mid) : p * (far + mid); };
    ax = reach(pointer.sx, at.w, seenW, (current.art.aside || 0) * at.w) * near; ay = reach(pointer.sy, at.h, seenH, (current.art.focus || 0) * at.h) * near;
    dx += pointer.sx * .07 * near; dy += pointer.sy * .05 * near; plane = at.front * near;
  }
  camera.position.set(cam.x + ax + dx, cam.y + ay + dy, cam.z);
  // The camera never turns. It shifts its lens to hold the wall in place, so walls stay upright.
  const hold = mix(.86, 1, near), depth = Math.max(.01, cam.z - plane);
  lens.x = (cam.tx + ax + dx * (1 - hold) - camera.position.x) / (depth * tanH);
  lens.y = (cam.ty + ay + dy * (1 - hold) - camera.position.y) / (depth * tanV);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = lens.x; camera.projectionMatrix.elements[9] = lens.y;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
  if (travel >= 1 && arrive.length) { const done = arrive; arrive = []; done.forEach(f => f()); }
}
// Because the camera never turns, the wall is always a plain rectangle on screen.
function glue(set) {
  if (!set) return;
  const s = 1 / (camera.position.z * tanV) * H0 / 2 / set.size.k, unit = set.size.k * s;
  const x = W0 / 2 + (set.x - set.size.W / 2 - camera.position.x) * unit - lens.x * W0 / 2, y = H0 / 2 - (set.size.H - camera.position.y) * unit + lens.y * H0 / 2;
  set.wall.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(5)})`;
}

const FINE = soft ? 0 : 32;
let last = performance.now(), slow = 0, seen = 0, calm = 0, effort = .15;
function draw(now) {
  const dt = Math.min(.05, (now - last) / 1000), real = now - last; last = now;
  place(dt);
  const a = current?.art;
  if (a?.follows) { ndc.set(pointer.x, pointer.y); ray.setFromCamera(ndc, camera); const k = (current.at.front - ray.ray.origin.z) / ray.ray.direction.z, q = ray.ray.at(k, new THREE.Vector3()); a.follows({ x: (q.x - current.x - current.at.x) / current.at.s, y: (q.y - current.at.y) / current.at.s }); }
  if (a?.update && !(still.matches && mode !== 'close')) { a.update(now / 1000, dt, { mode, pointer }); if (a.animated !== false) dirty = true; }
  if (coming?.art.update) coming.art.update(now / 1000, dt, { mode, pointer });
  if (!current) return;
  // Spare time goes into tracing light: first for the room on show, then for its neighbours.
  const job = [coming, current, ...[...standby.values()].map(p => p.set)].find(q => q?.job && !q.job.done);
  const tracing = !!job;
  // Take as much of the card as leaves the page smooth.
  effort = real > 21 ? Math.max(.03, effort * .72) : Math.min(calm ? 1.2 : .5, effort * 1.12);
  if (job && lab.step(job.job, effort * (moving ? .4 : 1)) && (job === current || job === coming)) { dirty = true; if (job.job.done && !moving) reflect(job, rigs[rig]); }
  if (!dirty && calm >= FINE) return;
  calm = dirty ? 0 : calm + 1; dirty = false;
  for (const r of rigs) r.seed(calm); mirror.seed.value = calm * .618034 % 1;
  if (a?.casts) rigs[rig].key.shadow.needsUpdate = true;
  if (cam.z > 2.5) mirror.render(renderer, scene, camera, [current, coming].filter(Boolean).map(s => s.room.floor));
  post.uniforms.edge.value = mix(.42, .2, mode === 'room' ? 0 : ease(travel));
  post.render(scene, camera, calm);
  glue(current); glue(coming);
  // Slower machines get fewer pixels before they get fewer frames.
  if (!moving && travel >= 1 && real < 200) {
    if (tracing) return;
    seen++; slow += real > 24 ? 1 : 0;
    if (seen === 60) { if (slow > 40 && density > least) { density = Math.max(least, density - .25); resize(); } seen = slow = 0; }
  }
}

// ---------- without WebGL ----------
function showFlat() {
  root.classList.remove('small', 'tall', 'reading'); root.classList.add('flat');
  const page = el('div'); page.id = 'flat';
  for (const item of items) {
    const section = el('section'), img = new Image(), ex = curation(item);
    img.src = picture(item); img.alt = `${ex.title}, the artwork for ${item.title}`; img.className = 'work';
    const text = el('div'); text.append(words(item, { ...ex }), plaque(item, ex, { links: false })); section.append(img, text); page.append(section);
  }
  document.body.append(page);
}

// ---------- opening ----------
function readHash() {
  const [id, part] = location.hash.slice(1).split('/');
  return { index: Math.max(0, slides.findIndex(i => i.id === id)), part: part === 'label' ? 'label' : part === 'closer' ? 'close' : 'room' };
}
async function open() {
  if (tray) panel = tray.openTray({ items, swap, showing: option });
  const start = readHash();
  resize(); goal = start.index; sync(start.index);
  await Promise.all(['400 16px "Hanken Grotesk"', '500 60px "Hanken Grotesk"', '600 16px "Hanken Grotesk"', 'italic 500 16px "Hanken Grotesk"'].map(f => document.fonts.load(f).catch(() => {})));
  const set = await setUp(start.index);
  stand(set, 0); current = set; rigs[0].aim(set); if (lab.ok) lab.step(set.job, lite ? 1 : 6); reflect(set, rigs[0]);
  Object.assign(cam, poseFor('room')); pose = { ...cam };
  moving = false;
  const up = performance.now(), length = still.matches ? 1 : 1500;
  (function raise() {
    const t = clamp((performance.now() - up) / length);
    if (moving) return;
    rigs[0].dim(smooth(0, .9, t)); set.art.lit?.(smooth(0, 1, t)); show(current, smooth(.35, 1, t)); dirty = true;
    if (t < 1) requestAnimationFrame(raise);
  })();
  renderer.setAnimationLoop(draw);
  root.classList.add('ready'); sync();
  if (queued) { const [i, d] = queued; queued = null; visit(i, d); return; }   // pressed while the first room was loading
  if (start.part !== 'room') setMode(start.part);
  prepare();
}
addEventListener('hashchange', () => {
  const to = readHash();
  if (to.index !== current?.index) visit(to.index).then(() => to.part !== 'room' && setMode(to.part)); else setMode(to.part);
});
open().catch(error => { console.error(error); $('trouble').hidden = false; });
