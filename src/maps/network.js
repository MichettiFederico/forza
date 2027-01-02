import { ways, names, heights } from '../../assets/streets.js';
import { clamp } from '../core/state.js';
export function height(x, s) {
  const u = clamp((x + 6600) / 50, 0, 319.999),
    v = clamp((s + 9200) / 50, 0, 339.999);
  const k = Math.floor(v) * 321 + Math.floor(u),
    f = u % 1,
    g = v % 1;
  const row = (i) => heights[i] * (1 - f) + heights[i + 1] * f;
  return (row(k) * (1 - g) + row(k + 321) * g) / 4 - 200;
}
export function gradient(x, s, yaw) {
  const dx = Math.sin(yaw) * 2,
    dy = Math.cos(yaw) * 2;
  return Math.atan((height(x + dx, s + dy) - height(x - dx, s - dy)) / 4);
}
const grid = new Map(),
  nodes = new Map(),
  edges = [];
const index = (x, s) => Math.floor(x / 100) * 10000 + Math.floor(s / 100);
function node(x, s) {
  const key = x * 40000 + s;
  if (!nodes.has(key)) nodes.set(key, { x, s, links: [] });
  return nodes.get(key);
}
for (const [name, type, ...points] of ways) {
  let a = node(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) {
    const b = node(points[i], points[i + 1]),
      dx = b.x - a.x,
      ds = b.s - a.s,
      len = Math.hypot(dx, ds);
    if (!len) continue;
    const e = {
      a,
      b,
      len,
      dx: dx / len,
      ds: ds / len,
      name: names[name],
      type,
      width: [4.7, 5.5, 6.6, 3.3][type & 3],
    };
    // 9 de Julio between Pinto and Sarmiento. Split at San Martín
    // and at the intermediate node on the 500 block. Widths are estimates.
    if(e.name==='9 de Julio' && Math.min(a.s,b.s)>=116 && Math.max(a.s,b.s)<=375){
      e.paseo=true;
      e.width=3.55;
    }
    // Include incoming one-way streets when sizing the junction footprint.
    for (const endpoint of [a, b]) {
      endpoint.degree = (endpoint.degree || 0) + 1;
      endpoint.span = Math.max(endpoint.span || 0, e.width);
    }
    edges.push(e);
    a.links.push({ e, to: b, dir: 1 });
    if (!(type & 4)) b.links.push({ e, to: a, dir: -1 });
    for (let x = Math.min(a.x, b.x) - 2; x <= Math.max(a.x, b.x) + 100; x += 100)
      for (let s = Math.min(a.s, b.s) - 2; s <= Math.max(a.s, b.s) + 100; s += 100) {
        const k = index(x, s);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(e);
      }
    a = b;
  }
}
export function nearby(x, s, r) {
  const found = new Set();
  for (let i = x - r; i <= x + r + 100; i += 100)
    for (let j = s - r; j <= s + r + 100; j += 100)
      for (const e of grid.get(index(i, j)) || []) found.add(e);
  return [...found];
}
export function nearest(x, s, list = nearby(x, s, 22), byMargin = false) {
  let best = null,
    d = Infinity;
  for (const e of list) {
    const u = clamp((x - e.a.x) * e.dx + (s - e.a.s) * e.ds, 0, e.len);
    const px = e.a.x + u * e.dx,
      ps = e.a.s + u * e.ds,
      dd = (x - px) ** 2 + (s - ps) ** 2;
    const score=byMargin ? Math.sqrt(dd)-e.width : dd;
    if (score < d) {
      d = score;
      best = { e, x: px, s: ps, u, d: Math.sqrt(dd) };
    }
  }
  return best;
}
export function locate(x, s) {
  return nearest(x, s, edges);
}
export { edges };
