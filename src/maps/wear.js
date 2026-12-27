import { roadProfile } from './roadProfile.js';

// Synthetic repairs in metres, anchored to the mapped segment, not the terrain tile.
const cache = new WeakMap();
export function wear(e) {
  if (cache.has(e)) return cache.get(e);
  const { start, end, dirt, urban, crossingA, crossingB } = roadProfile(e);
  const from = start + (crossingA ? 4.5 : 0);
  const to = e.len - end - (crossingB ? 4.5 : 0);
  const seed = (Math.imul(e.a.x, 7919) ^ Math.imul(e.a.s, 104729) ^ e.b.x) >>> 0;
  let state = seed;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const patches = [];
  if (!dirt) {
    for (let x = from + 3 + rand() * 7; x < to - 4; x += 12 + rand() * 25) {
      const y = (rand() < .5 ? -1 : 1) * (.94 + rand() * Math.min(1.7, e.width - 2.5));
      patches.push({ x, y, length: 1.2 + rand() * 2.5, width: .72 + rand() * 1.25,
        depth: (rand() < .25 ? -1 : 1) * (.009 + rand() * .016) });
    }
  }
  const cover = urban && to - from > 24 && seed % 3 !== 1 ? from + (to - from) * .43 : null;
  const result = { from, to, seed, patches, cover };
  cache.set(e, result);
  return result;
}

// Round off steps over a tyre contact patch. Keep short bumps out of the slope
// and curvature calculations, which are used for gravity and chassis heave.
export function reliefAt(e, x, y) {
  if (e.type & 8) return .012 * Math.sin(x * 3.7 + y) + .008 * Math.sin(x * 7 - y * 2);
  const { patches, cover, from, to } = wear(e);
  if (x < from || x > to) return 0;
  if (cover !== null) {
    const r = Math.hypot(x - cover, y + .42);
    if (r < .42) return -.018 * Math.min(1, (.42 - r) / .18);
  }
  for (const p of patches) {
    if (x < p.x - .14 || x > p.x + p.length + .14) continue;
    const edge = Math.min(x - p.x, p.x + p.length - x, p.width / 2 - Math.abs(y - p.y));
    if (edge > -.14) return p.depth * Math.min(1, (edge + .14) / .28);
  }
  return 0;
}
