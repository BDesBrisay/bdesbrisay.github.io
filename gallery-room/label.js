// The words on the wall. They are real HTML, laid out by gallery.css on an element the size of
// the back wall; main.js keeps that element glued to the wall. A painted copy, which only the
// floor can see, gives the reflections.
import * as THREE from 'three';
import { canvas, texture, mesh } from './kit.js';

const LOGOS = { fulcrum: './images/fulcrum.png', greenline: './images/greenline.svg', harvix: './images/harvix.png' };
// How a name is written on the wall, where that differs from PROJECTS.js.
const NAMES = { greenline: 'Greenline Trading', inspectmind: 'InspectMind.ai' };

const plain = (html = '') => {
  const t = document.createElement('template');
  t.innerHTML = html;
  return t.content.textContent.trim();
};
const years = dates => (dates || '').replace(' - ', ' – ');

// PROFILE.js and PROJECTS.js, in the order the homepage uses.
export function readResume() {
  const year = new Date().getFullYear();
  const profile = typeof PROFILE_V3 === 'undefined' ? null : {
    ...PROFILE_V3,
    html: PROFILE_V3.description
      .replace('{learning}', year - PROFILE_V3.learningStartYear)
      .replace('{experience}', year - PROFILE_V3.experienceStartYear)
  };
  const projects = (typeof PROJECTS === 'undefined' ? [] : PROJECTS).map(p => {
    const written = plain(p.title), title = NAMES[p.id] || written, text = plain(p.description).replace(/ \(Placeholder description[^)]*\)\s*$/, '');
    return { ...p, title, dates: years(p.dates), description: text.startsWith(written) ? title + text.slice(written.length) : text, image: p.image || LOGOS[p.id] };
  });
  return [profile, ...projects].filter(Boolean);
}

export const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};
const linkRow = links => {
  const row = el('div', 'links');
  for (const l of links) {
    const a = el('a', '', l.label);
    a.href = l.link;
    if (/^https?:/.test(l.link)) { a.target = '_blank'; a.rel = 'noopener'; }
    row.append(a);
  }
  return row;
};
const linksOf = item => (item.links || []).filter(l => l.link);
const about = item => { const p = el('p', 'about'); if (item.html) p.innerHTML = item.html; else p.textContent = item.description; return p; };

// The same block in every room: logo, name, one line about it, the job. Only the first room says more.
export function words(item, exhibit, heading = 'h2') {
  const box = el('div', item.id === 'profile' ? 'words me' : 'words'), title = el(heading, 'title', item.title), me = item.id === 'profile', job = el('p', 'job');
  title.id = `title-${item.id}`;
  if (item.image && !me) { const tile = el('span', `mark ${item.id}`), img = el('img'); img.src = item.image; img.alt = ''; tile.append(img); box.append(tile); }
  job.append(el('span', 'role', item.position), ' ', el('span', 'dates', item.dates));
  box.append(title);
  if (exhibit.tagline) box.append(el('p', 'tagline', exhibit.tagline));
  box.append(job);
  if (me) box.append(about(item));
  const links = linksOf(item); if (links.length) box.append(linkRow(links));
  return box;
}

// The plaque: the artwork, then the project and the job behind it. Nobody can read it from across the room.
export function plaque(item, exhibit, { name = false, links = true } = {}) {
  const card = el('div', 'plaque'), work = el('div', 'work'), me = item.id === 'profile';
  if (name) card.append(el('h1', 'called', item.title));
  if (exhibit.title) { work.append(el('cite', '', exhibit.title), el('p', 'medium', exhibit.medium), el('p', 'note', exhibit.note)); card.append(work); }
  const job = el('div', 'job'), head = el('p', 'where', me ? item.title : `${item.title}, ${item.position}`); job.append(head, el('p', 'when', me ? item.position : item.dates), about(item)); card.append(job);
  if (item.tags?.length) card.append(el('p', 'tools', item.tags.map(t => t.title).join(', ')));
  const list = linksOf(item); if (links && list.length) card.append(linkRow(list));
  return card;
}

// Where things go, in shares of the wall. words: [left, top, width]; a negative top counts up from the floor.
// hang: [left, top, width, height], or nothing when the art takes the whole wall.
export function makeWall(item, exhibit, read) {
  const wall = el('article', 'wall'), slot = el('div', 'slot'), box = words(item, exhibit), pc = v => `${v * 100}%`;
  wall.setAttribute('aria-labelledby', `title-${item.id}`);
  if (!exhibit.hang) wall.classList.add('mural');
  if (exhibit.neon) wall.classList.add('neon');
  const [x, y, w] = exhibit.words, set = (e, o) => { for (const k in o) e.style.setProperty(`--${k}`, o[k]); };
  set(box, { x: pc(x), y: y < 0 ? 'auto' : pc(y), b: y < 0 ? pc(-y) : 'auto', m: w });
  if (exhibit.hang) { const [a, b, c, d] = exhibit.hang; set(slot, { x: pc(a), y: pc(b), w: pc(c), h: pc(d) }); }
  // The plaque is laid out at reading size and scaled down onto its board.
  const plate = el('div', 'plate'), card = plaque(item, exhibit), open = el('button', 'open-plaque'); card.inert = true; open.type = 'button'; open.setAttribute('aria-label', `Read the plaque for ${item.title}`); open.onclick = read; plate.append(card, open); box.append(plate);
  wall.append(slot, box);
  if (exhibit.egg) { const b = el('button', 'egg'), [a, c] = exhibit.egg.at; b.type = 'button'; b.setAttribute('aria-label', exhibit.egg.name); set(b, { x: pc(a), y: pc(c) }); wall.append(b); }
  return { wall, slot, plate };
}
export const CARD = 560;      // how wide the plaque is laid out, in CSS pixels
export function fitPlaque(plate) { const card = plate.firstElementChild, k = plate.offsetWidth / CARD; card.style.transform = `scale(${k})`; plate.style.height = `${card.offsetHeight * k}px`; }

// The last room: every piece hung together, each one a button back to its own room.
export function makeSalon(items, exhibits, go, thumb) {
  const wall = el('article', 'wall salon'), hang = el('ol', 'hang'), foot = el('li', 'words');
  wall.setAttribute('aria-labelledby', 'title-all');
  const title = el('h2', 'title', 'All the work'); title.id = 'title-all';
  items.forEach((item, i) => {
    const li = el('li'), b = el('button'), pic = el('span', 'pic'), img = new Image();
    b.type = 'button'; b.dataset.id = item.id; img.src = thumb(item); img.alt = '';
    pic.append(img);
    b.append(pic, el('strong', '', item.title), el('span', 'when', i ? [...new Set(item.dates.match(/\d{4}|Present/g))].join(' – ') : 'The artist'));
    b.onclick = () => go(i);
    li.append(b); hang.append(li);
  });
  foot.append(title, linkRow(items[0].links));
  hang.append(foot); wall.append(hang);
  return { wall, slot: hang };
}

// Reads back where the browser put each word and paints it in the same place.
export function paintWords(wall, W, H, neon) {
  const w = wall.offsetWidth, h = wall.offsetHeight, held = wall.style.transform;
  wall.style.transform = 'none';
  const origin = wall.getBoundingClientRect(), group = new THREE.Group();
  const [c, ctx] = canvas(w, h), [n, glow] = neon ? canvas(w * 1.5, h * 1.5) : [];
  const walker = document.createTreeWalker(wall, NodeFilter.SHOW_TEXT), range = document.createRange();
  if (glow) { glow.fillStyle = '#000'; glow.fillRect(0, 0, n.width, n.height); glow.scale(1.5, 1.5); }
  while (walker.nextNode()) {
    const node = walker.currentNode, s = getComputedStyle(node.parentElement), lit = neon && node.parentElement.closest('.title'), x = lit ? glow : ctx;
    // Small print turns to smudges in a dark floor, so only neon rooms reflect all of it.
    if (!node.parentElement.offsetParent || node.parentElement.closest('.plate, .hang, .links, .about')) continue;
    const wide = parseFloat(s.fontStretch) || 100, name = wide < 69 ? 'extra-condensed' : wide < 81 ? 'condensed' : wide < 94 ? 'semi-condensed' : wide < 106 ? 'normal' : wide < 119 ? 'semi-expanded' : 'expanded';
    x.font = `${s.fontStyle} ${s.fontWeight} ${name} ${s.fontSize} ${s.fontFamily}`;
    if ('letterSpacing' in x) x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    const m = x.measureText('Hg'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index); range.setEnd(node, word.index + word[0].length);
      const r = range.getBoundingClientRect(), left = r.left - origin.left, base = r.top - origin.top + (r.height - up - down) / 2 + up;
      if (!lit) { x.fillStyle = s.color; x.globalAlpha = .9; x.save(); x.translate(left, base); x.scale(r.width / (x.measureText(word[0]).width || 1), 1); x.fillText(word[0], 0, 0); x.restore(); continue; }
      const size = parseFloat(s.fontSize);
      // Red holds the glass, green the light it throws on the wall behind it.
      x.globalCompositeOperation = 'lighter';
      x.filter = `blur(${size * .16}px)`; x.fillStyle = 'rgb(0,120,0)'; x.fillText(word[0], left, base);
      x.filter = `blur(${size * .045}px)`; x.fillStyle = 'rgb(0,130,0)'; x.fillText(word[0], left, base);
      x.filter = 'none'; x.fillStyle = 'rgb(255,0,0)'; x.fillText(word[0], left, base);
    }
  }
  wall.style.transform = held;
  const plane = () => new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0);
  const copy = mesh(plane(), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false }), { cast: false, receive: false, at: [0, 0, .006] });
  copy.layers.set(1); group.add(copy);
  let power;
  if (neon) {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: texture(n, { srgb: false }) }, tone: { value: new THREE.Color(neon) }, power: power = { value: 1 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 tone; uniform float power; varying vec2 u;
        void main(){ vec4 m = texture2D(map, u); float tube = m.r, halo = m.g; gl_FragColor = vec4((mix(tone, vec3(1.), .45) * tube * 2.6 + tone * halo * 1.3) * power, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`
    });
    group.add(mesh(plane(), material, { cast: false, receive: false, at: [0, 0, .03] }));
  }
  return { group, set(v) { copy.material.opacity = v * (neon ? .85 : .4); if (power) power.value = v; } };
}
