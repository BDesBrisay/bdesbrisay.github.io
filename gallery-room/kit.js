// Shared tools for the artworks: seeded randomness, noise, canvas textures, frames.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = list => list[Math.floor(next() * list.length)];
  next.gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(6.283185 * next());
  return next;
}

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Gradient noise in two dimensions, roughly -1 to 1.
export function makeNoise(seed) {
  const r = rng(seed);
  const perm = new Uint8Array(512);
  const base = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
  const gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const a = r() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = perm[perm[X] + Y], b = perm[perm[X + 1] + Y], c = perm[perm[X] + Y + 1], d = perm[perm[X + 1] + Y + 1];
    const n00 = gx[a] * xf + gy[a] * yf, n10 = gx[b] * (xf - 1) + gy[b] * yf;
    const n01 = gx[c] * xf + gy[c] * (yf - 1), n11 = gx[d] * (xf - 1) + gy[d] * (yf - 1);
    return 1.5 * (n00 + u * (n10 - n00) + v * (n01 - n00 + u * (n00 - n10 - n01 + n11)));
  };
  noise.fbm = (x, y, octaves = 4) => {
    let sum = 0, amp = .5, f = 1;
    for (let i = 0; i < octaves; i++) { sum += amp * noise(x * f, y * f); f *= 2.03; amp *= .5; }
    return sum;
  };
  return noise;
}

// Long paintings are built in slices so the page keeps responding.
let sliceStart = 0;
export async function breathe() {
  if (performance.now() - sliceStart < 12) return;
  await new Promise(resolve => setTimeout(resolve));
  sliceStart = performance.now();
}

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return [c, c.getContext('2d')];
}

export function texture(source, { srgb = true, repeat = false, anisotropy = 8 } = {}) {
  const t = new THREE.CanvasTexture(source);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  return t;
}

// Turns a grayscale height canvas into a normal map.
export function normalMap(source, strength = 2, wrap = false) {
  const w = source.width, h = source.height;
  const src = source.getContext('2d').getImageData(0, 0, w, h).data;
  const [out, ctx] = canvas(w, h);
  const img = ctx.createImageData(w, h), d = img.data;
  const at = wrap
    ? (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4]
    : (x, y) => src[((y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)) * 4];
  const k = strength / 255;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k;
    const l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
    d[i] = dx * l + 127.5; d[i + 1] = dy * l + 127.5; d[i + 2] = l + 127.5; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return texture(out, { srgb: false, repeat: wrap });
}

// Sweeps a moulding profile around a w × h opening with mitred corners.
// profile: [outward, depth] points, from the picture edge to the wall.
export function frameGeometry(w, h, profile) {
  const positions = [], normals = [], uvs = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const segNormals = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const du = profile[i + 1][0] - profile[i][0], dz = profile[i + 1][1] - profile[i][1], l = Math.hypot(du, dz) || 1;
    segNormals.push([-dz / l, du / l]);
  }
  const soft = (i, j) => {
    const a = segNormals[i], b = segNormals[j];
    if (!b || a[0] * b[0] + a[1] * b[1] < .75) return a;
    const n = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...n);
    return [n[0] / l, n[1] / l];
  };
  for (let s = 0; s < 4; s++) {
    const [ax, ay] = corners[s], [bx, by] = corners[(s + 1) % 4];
    const ox = s === 1 ? 1 : s === 3 ? -1 : 0, oy = s === 0 ? -1 : s === 2 ? 1 : 0;
    const point = (cx, cy, p) => [cx * (w / 2 + p[0]), cy * (h / 2 + p[0]), p[1]];
    let run = 0;
    for (let i = 0; i < profile.length - 1; i++) {
      const p = profile[i], q = profile[i + 1];
      const n0 = soft(i, i - 1), n1 = soft(i, i + 1);
      const A = point(ax, ay, p), B = point(bx, by, p), C = point(bx, by, q), D = point(ax, ay, q);
      const step = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const len = s % 2 ? h : w;
      const put = (P, n, u, v) => { positions.push(...P); normals.push(ox * n[0], oy * n[0], n[1]); uvs.push(u, v); };
      put(A, n0, 0, run); put(D, n1, 0, run + step); put(C, n1, len, run + step);
      put(A, n0, 0, run); put(C, n1, len, run + step); put(B, n0, len, run);
      run += step;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

export function mesh(geometry, material, { cast = true, receive = true, at } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = cast; m.receiveShadow = receive;
  if (at) m.position.set(...at);
  return m;
}

// A tube of given radius along a list of points, with rounded ends.
export function tube(points, radius, segments = 200, sides = 10, closed = false) {
  const curve = points instanceof THREE.Curve ? points : new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  return new THREE.TubeGeometry(curve, segments, radius, sides, closed);
}

// A box with softened edges, so its corners catch the light.
let cuts = 0;
export function rbox(w, h, d, r = .008, n = 3) {
  const g = new THREE.BoxGeometry(2, 2, 2, n * 2, n * 2, n * 2), p = g.attributes.position, m = g.attributes.normal, v = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  // The first step from the middle covers the whole flat face; the rest go round the edge.
  const step = (t, size) => { const k = Math.round(Math.abs(t) * n), s = Math.sign(t); return k ? [s * (size / 2 - r), s * Math.tan((k - 1) / (n - 1) * Math.PI / 4)] : [0, 0]; };
  for (let i = 0; i < p.count; i++) {
    const [ix, nx] = step(p.getX(i), w), [iy, ny] = step(p.getY(i), h), [iz, nz] = step(p.getZ(i), d);
    v.set(nx, ny, nz).normalize();
    m.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, ix + v.x * r, iy + v.y * r, iz + v.z * r);
  }
  // UVs in metres, the grain running along the longest side, each piece cut from its own part of the board.
  const uv = g.attributes.uv, side = uv.count / 6, size = [w, h, d], at = [p.getX, p.getY, p.getZ], o = (++cuts * .381) % 1, q = (cuts * .727) % 1;
  for (let i = 0; i < uv.count; i++) { const [a, b] = [0, 1, 2].filter(k => k !== Math.floor(i / side / 2)).sort((x, y) => size[y] - size[x]); uv.setXY(i, at[a].call(p, i) + o, at[b].call(p, i) + q); }
  return g;
}

export function merge(geometries) {
  const total = { position: [], normal: [], uv: [] };
  for (const source of geometries) {
    const g = source.index ? source.toNonIndexed() : source;
    for (const key in total) if (g.attributes[key]) total[key].push(g.attributes[key].array);
  }
  const out = new THREE.BufferGeometry();
  for (const [key, arrays] of Object.entries(total)) {
    if (!arrays.length) continue;
    const all = new Float32Array(arrays.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of arrays) { all.set(a, o); o += a.length; }
    out.setAttribute(key, new THREE.BufferAttribute(all, key === 'uv' ? 2 : 3));
  }
  return out;
}

export function dispose(root) {
  root.traverse(o => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) {
      for (const v of Object.values(m)) if (v?.isTexture && !v.userData.keep) v.dispose();
      for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture && !u.value.isRenderTargetTexture && !u.value.userData.keep) u.value.dispose();
      m.dispose();
    }
  });
}
