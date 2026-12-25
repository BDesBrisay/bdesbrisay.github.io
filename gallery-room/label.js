// The words on the wall. They are real HTML, laid out by gallery.css on an element the size of
// the back wall; main.js keeps that element glued to the wall. A painted copy, which only the
// floor can see, gives the reflections.
import * as THREE from 'three';
import { canvas, texture, mesh } from './kit.js';

const LOGOS = { fulcrum: './images/fulcrum.png', greenline: './images/greenline.svg', harvix: './images/harvix.png' };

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
  const projects = (typeof PROJECTS === 'undefined' ? [] : PROJECTS).map(p => ({
    ...p,
    title: plain(p.title),
    dates: years(p.dates),
    description: plain(p.description).replace(/ \(Placeholder description[^)]*\)\s*$/, ''),
    image: p.image || LOGOS[p.id]
  }));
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

// The first sentence stands on the wall. The rest waits until someone asks for it.
const opening = text => { const m = text.match(/^[\s\S]*?[.!?](?=\s+[A-Z])/); return m ? [m[0], text.slice(m[0].length).trim()] : [text, '']; };

export function words(item, exhibit, heading = 'h2', more) {
  const box = el('div', 'words'), head = el('header'), rest = el('div', 'rest');
  const title = el(heading, 'title'); title.id = `title-${item.id}`; title.setAttribute('aria-label', item.title);
  const lines = exhibit.lines && exhibit.lines.replace('|', '') === item.title.replace(' ', '') ? exhibit.lines.split('|') : [item.title];
  lines.forEach((line, i) => { if (i && item.title.includes(' ')) title.append(' '); title.append(el('span', '', line)); });
  const who = el('div', 'who'), post = el('div');
  if (item.image && item.id !== 'profile') {
    const img = el('img', `mark ${item.id}`);
    img.src = item.image; img.alt = ''; who.append(img);
  }
  post.append(el('p', 'role', item.position), el('p', 'dates', item.dates)); who.append(post); head.append(title, who);
  const about = el('p', 'about'), [first, others] = opening(item.html || item.description), put = (e, text) => { if (item.html) e.innerHTML = text; else e.textContent = text; return e; };
  about.append(put(el('span', 'lead'), first)); if (others) about.append(' ', put(el('span', 'more'), others));
  rest.append(about);
  const facts = el('dl', 'more'), fact = (name, ...value) => { const dd = el('dd'); dd.append(...value); facts.append(el('dt', '', name), dd); };
  if (item.tags?.length) fact('Built with', item.tags.map(t => t.title).join(', '));
  if (exhibit.title) { const c = el('cite', '', exhibit.title); fact('Artwork', c, el('br'), `${exhibit.medium}. ${exhibit.note}`); }
  rest.append(facts);
  const links = (item.links || []).filter(l => l.link), row = linkRow(links);
  if (more) { const b = el('button', 'unfold', 'Read more'); b.type = 'button'; b.onclick = more; row.prepend(b); }
  if (row.childNodes.length) rest.append(row);
  box.append(head, rest);
  return box;
}

// Sets a name the way a sign painter would: every line is drawn out until it fills the same measure.
// Archivo runs from 62 to 125 percent wide; past that, a short line simply grows.
export function fitTitle(title, measure, { size, most = 1.5 }) {
  const lines = [...title.children]; if (!lines.length) return;
  title.style.fontSize = `${size}px`;
  const set = (e, wide, px) => { e.style.fontStretch = `${wide}%`; e.style.fontSize = `${px}px`; return e.offsetWidth; };
  for (const e of lines) { e.style.display = 'inline-block'; e.style.whiteSpace = 'nowrap'; }
  for (const e of lines) {
    let lo = 62, hi = 125, px = size;
    const least = set(e, lo, px), full = set(e, hi, px);
    if (least > measure) { px *= measure / least; hi = lo; } else if (full < measure) { px *= Math.min(most, measure / full); lo = hi; }
    for (let i = 0; i < 9 && hi > lo; i++) { const mid = (lo + hi) / 2; if (set(e, mid, px) > measure) hi = mid; else lo = mid; if (hi - lo < .15) break; }
    set(e, lo, px);
  }
  for (const e of lines) { e.style.display = ''; }
}

// Where things go, in shares of the wall. words: [left, top, width]; a negative top counts up from the floor.
// hang: [left, top, width, height], or nothing when the art takes the whole wall.
export function makeWall(item, exhibit, more) {
  const wall = el('article', 'wall'), slot = el('div', 'slot'), box = words(item, exhibit, 'h2', more), pc = v => `${v * 100}%`;
  wall.setAttribute('aria-labelledby', `title-${item.id}`);
  if (!exhibit.hang) wall.classList.add('mural');
  if (exhibit.neon) wall.classList.add('neon');
  const [x, y, w] = exhibit.words, set = (e, o) => { for (const k in o) e.style.setProperty(`--${k}`, o[k]); };
  set(box, { x: pc(x), y: y < 0 ? 'auto' : pc(y), b: y < 0 ? pc(-y) : 'auto', m: w });
  if (exhibit.hang) { const [a, b, c, d] = exhibit.hang; set(slot, { x: pc(a), y: pc(b), w: pc(c), h: pc(d) }); }
  if (exhibit.ink) wall.style.setProperty('--ink', exhibit.ink);
  wall.append(slot, box);
  if (exhibit.egg) { const b = el('button', 'egg'), [a, c] = exhibit.egg.at; b.type = 'button'; b.setAttribute('aria-label', exhibit.egg.name); set(b, { x: pc(a), y: pc(c) }); wall.append(b); }
  return { wall, slot };
}

// The last room: every piece hung together, each one a button back to its own room.
export function makeSalon(items, exhibits, go, thumb) {
  const wall = el('article', 'wall salon'), hang = el('ol', 'hang'), foot = el('li', 'words');
  wall.setAttribute('aria-labelledby', 'title-all');
  const title = el('h2', 'title', 'All the work'); title.id = 'title-all';
  items.forEach((item, i) => {
    const li = el('li'), b = el('button'), pic = el('span', 'pic'), img = new Image();
    b.type = 'button'; b.dataset.id = item.id; img.src = thumb(item); img.alt = '';
    pic.append(img);
    b.append(pic, el('strong', '', item.title), el('span', 'when', i ? [...new Set(item.dates.match(/\d{4}|Present/g))].join(' – ') : item.position));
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
    if (!node.parentElement.offsetParent || !neon && node.parentElement.closest('.rest, .hang')) continue;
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
