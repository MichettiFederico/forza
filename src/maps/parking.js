import { resolveContact } from '../vehicle/contact.js';
import { roadProfile } from './roadProfile.js';

const cache = new WeakMap();
export function parking(e) {
  if (cache.has(e)) return cache.get(e);
  const cars = [];
  cache.set(e, cars);
  const { urban, start, end } = roadProfile(e);
  const oneWay = !!(e.type & 4);
  if (e.paseo || !urban || !e.name || (!oneWay && e.width < 5.5)) return cars;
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

export function resolveParking(p, e) {
  for(const c of parking(e)) resolveContact(p,c,true);
}
