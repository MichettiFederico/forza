import { roadProfile } from './roadProfile.js';

const cache = new WeakMap();
export function parking(e) {
  if (cache.has(e)) return cache.get(e);
  const cars = [];
  cache.set(e, cars);
  const { urban, start, end } = roadProfile(e);
  const oneWay = !!(e.type & 4);
  if (!urban || !e.name || (!oneWay && e.width < 5.5)) return cars;
  let seed = (Math.imul(e.a.x, 7853) ^ Math.imul(e.b.s, 104729) ^ e.a.s ^ 596) >>> 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Use the opposite curb from the spawn lane on narrow one-way streets.
  const side = oneWay || rand() < .5 ? -1 : 1;
  const dir = oneWay ? 1 : side;
  for (let u = start + 10 + rand() * 4; u < e.len - end - 10; u += 6.6 + rand() * 5) {
    if (rand() < .32) continue;
    const offset = side * (e.width - 1.13 - rand() * .1);
    cars.push({ x: e.a.x + e.dx * u + e.ds * offset, s: e.a.s + e.ds * u - e.dx * offset,
      u, dx: dir * e.dx, ds: dir * e.ds, hatch: rand() < .5, paint: Math.floor(rand() * 7) });
  }
  return cars;
}

// Minimum separation for two oriented rectangles. Only remove inward velocity.
export function resolveParking(p, e) {
  for (const c of parking(e)) {
    const x = p.x - c.x, s = p.s - c.s;
    if (x * x + s * s > 30) continue;
    const dx = Math.sin(p.yaw), ds = Math.cos(p.yaw);
    let depth = Infinity, nx, ns;
    for (const [a, b] of [[dx, ds], [ds, -dx], [c.dx, c.ds], [c.ds, -c.dx]]) {
      const span = (u, v, l, w) => l * Math.abs(a * u + b * v) + w * Math.abs(a * v - b * u);
      const projection = a * x + b * s;
      const overlap = span(dx, ds, 2.62, .97) + span(c.dx, c.ds, c.hatch ? 2 : 2.18, .89) - Math.abs(projection);
      if (overlap < depth) {
        depth = overlap;
        nx = projection < 0 ? -a : a;
        ns = projection < 0 ? -b : b;
      }
    }
    if (depth <= 0) continue;
    p.x += nx * depth;
    p.s += ns * depth;
    const forward = nx * dx + ns * ds, right = nx * ds - ns * dx;
    const impact = -(forward * p.v + right * p.lateral);
    if (impact <= 0) continue;
    p.v += forward * impact * 1.08;
    p.lateral += right * impact * 1.08;
    if (impact > 1 && !p.hit) {
      p.hit = .3;
      p.collisions++;
    }
  }
}
