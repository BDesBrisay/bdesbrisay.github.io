// A worker that sorts a room's triangles into a tree, so a ray only meets the few it might hit.
onmessage = ({ data: { id, tris } }) => {
  const n = tris.length / 9, order = new Uint32Array(n), mid = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    order[i] = i;
    for (let k = 0; k < 3; k++) { const a = tris[i * 9 + k], b = tris[i * 9 + 3 + k], c = tris[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); mid[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; }
  }
  const nodes = new Float32Array(Math.max(1, 2 * n) * 8); let used = 1;
  const BINS = 12, area = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  const todo = [[0, 0, n]];
  while (todo.length) {
    const [node, first, count] = todo.pop(), A = [1e9, 1e9, 1e9], B = [-1e9, -1e9, -1e9], C = [1e9, 1e9, 1e9], E = [-1e9, -1e9, -1e9];
    for (let i = first; i < first + count; i++) { const t = order[i] * 3; for (let k = 0; k < 3; k++) { A[k] = Math.min(A[k], lo[t + k]); B[k] = Math.max(B[k], hi[t + k]); C[k] = Math.min(C[k], mid[t + k]); E[k] = Math.max(E[k], mid[t + k]); } }
    nodes.set(A, node * 8); nodes.set(B, node * 8 + 4);
    let best = 1e18, axis = -1, cut = 0;
    if (count > 3) for (let k = 0; k < 3; k++) {
      const span = E[k] - C[k]; if (span < 1e-6) continue;
      const bins = Array.from({ length: BINS }, () => ({ n: 0, a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] }));
      for (let i = first; i < first + count; i++) { const t = order[i] * 3, q = bins[Math.min(BINS - 1, Math.floor((mid[t + k] - C[k]) / span * BINS))]; q.n++; for (let j = 0; j < 3; j++) { if (lo[t + j] < q.a[j]) q.a[j] = lo[t + j]; if (hi[t + j] > q.b[j]) q.b[j] = hi[t + j]; } }
      const right = []; let m = 0, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      for (let i = BINS - 1; i > 0; i--) { m += bins[i].n; a = a.map((v, j) => Math.min(v, bins[i].a[j])); b = b.map((v, j) => Math.max(v, bins[i].b[j])); right[i] = m * area(a, b); }
      m = 0; a = [1e9, 1e9, 1e9]; b = [-1e9, -1e9, -1e9];
      for (let i = 0; i < BINS - 1; i++) { m += bins[i].n; a = a.map((v, j) => Math.min(v, bins[i].a[j])); b = b.map((v, j) => Math.max(v, bins[i].b[j])); const cost = m * area(a, b) + right[i + 1]; if (m && m < count && cost < best) { best = cost; axis = k; cut = C[k] + span * (i + 1) / BINS; } }
    }
    let split = first;
    if (axis >= 0 && (best < count * area(A, B) || count > 8)) {
      let j = first + count - 1;
      while (split <= j) { if (mid[order[split] * 3 + axis] < cut) split++; else { const t = order[split]; order[split] = order[j]; order[j--] = t; } }
    }
    if (split === first || split === first + count) {
      if (count > 8) split = first + (count >> 1);
      else { nodes[node * 8 + 3] = first; nodes[node * 8 + 7] = count; continue; }
    }
    const left = used; used += 2;
    nodes[node * 8 + 3] = left; nodes[node * 8 + 7] = 0;
    todo.push([left, first, split - first], [left + 1, split, first + count - split]);
  }
  const rows = Math.ceil(used * 2 / 1024), out = new Float32Array(rows * 4096); out.set(nodes.subarray(0, used * 8));
  postMessage({ id, nodes: out, order }, [out.buffer, order.buffer]);
};
