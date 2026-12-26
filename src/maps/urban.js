import { ways, names, km, heights, areas } from './streets.js';
import { clamp } from '../core/state.js';
export const places = [
  ['Plaza Independencia', -111, -47],
  ['Municipalidad', 38, -157],
  ['Parque Independencia', -97, -1383],
  ['Dique del Fuerte', 823, -1873],
  ['La Movediza', -2872, 2232],
  ['Monte Calvario', -1353, 15],
  ['El Centinela', -3138, -2312],
  ['Estación Tandil', 37, 1905],
  ['Villa Italia', -214, 2704],
  ['Terminal', 1739, 803],
  ['Campus UNICEN', 4859, 641],
  ['Cerro del Libertador', 1570, -569],
  ['Cristo de las Sierras', 2007, -5058],
  ['Hipódromo', 2161, 2943],
  ['Parque Norte', 723, 2430],
  ['La Elena', -3781, 198],
  ['Camino de los Pioneros', -173, -4019],
];
// Local east/north coordinates in metres, centred near the Plaza Independencia.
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
export function nearest(x, s, list = nearby(x, s, 22)) {
  let best = null,
    d = Infinity;
  for (const e of list) {
    const u = clamp((x - e.a.x) * e.dx + (s - e.a.s) * e.ds, 0, e.len);
    const px = e.a.x + u * e.dx,
      ps = e.a.s + u * e.ds,
      dd = (x - px) ** 2 + (s - ps) ** 2;
    if (dd < d) {
      d = dd;
      best = { e, x: px, s: ps, u, d: Math.sqrt(dd) };
    }
  }
  return best;
}
export function locate(x, s) {
  return nearest(x, s, edges);
}
export function place(p, x, s, align = false) {
  const q = locate(x, s),
    { e } = q;
  const dir = align && !(e.type & 4) && Math.sin(p.yaw) * e.dx + Math.cos(p.yaw) * e.ds < 0 ? -1 : 1;
  p.x = q.x + dir * e.ds * 1.75;
  p.s = q.s - dir * e.dx * 1.75;
  p.yaw = p.angle = Math.atan2(e.dx * dir, e.ds * dir);
  p.street = e.name || 'Camino sin nombre';
  p.ground = contact(p.x, p.s);
  p.reverseDelay = 0;
  p.boosting = p.braking = false;
  p.slip = p.bounce = p.rollRate = p.pitchRate = p.accel = 0;
  p.notice = '';
  p.until = 0;
  p.v =
    p.angular =
    p.lateral =
    p.steer =
    p.wheelAngle =
    p.hit =
    p.shift =
    p.roll =
    p.pitch =
    p.heave =
      0;
  p.gearNow = 1;
  p.started = false;
  p.keys = {};
  p.traffic = [];
  p.route = null;
  p.rpm = 820;
}
function drive(p, dt) {
  p.trafficTime += dt;
  const cars = p.traffic;
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    let { e, dir } = c;
    if (Math.hypot(c.x - p.x, c.s - p.s) > 275) {
      cars.splice(i, 1);
      continue;
    }
    c.braking = false;
    for (const other of [p, ...cars]) {
      if (c === other) continue;
      const dx = other.x - c.x,
        ds = other.s - c.s,
        along = (dx * e.dx + ds * e.ds) * dir;
      if (along > 0 && along < 12 && Math.abs(dx * e.ds - ds * e.dx) < 2.5) c.braking = true;
    }
    c.speed += clamp((c.braking ? 0 : 10) - c.speed, -8 * dt, 2 * dt);
    c.u += dt * c.speed * dir;
    c.angle -= (dt * c.speed) / 0.403;
    if (c.u > e.len || c.u < 0) {
      const n = dir > 0 ? e.b : e.a;
      let next = null,
        score = -2;
      for (const l of n.links) {
        const v = (l.e.dx * e.dx + l.e.ds * e.ds) * dir * l.dir + Math.random() * 0.65;
        if (v > score) {
          score = v;
          next = l;
        }
      }
      if (!next) {
        cars.splice(i, 1);
        continue;
      }
      e = c.e = next.e;
      dir = c.dir = next.dir;
      c.u = dir > 0 ? 0 : e.len;
    }
    c.x = e.a.x + c.u * e.dx + dir * e.ds * 1.85;
    c.s = e.a.s + c.u * e.ds - dir * e.dx * 1.85;
    c.yaw = Math.atan2(dir * e.dx, dir * e.ds);
    if (p.started && Math.hypot(c.x - p.x, c.s - p.s) < 3.3 && !p.hit) {
      p.v *= -0.18;
      p.hit = 0.35;
      p.collisions++;
      c.speed = 0;
    }
  }
  if (
    cars.length < 12 &&
    (!cars.length || Math.floor(p.trafficTime * 6) !== Math.floor((p.trafficTime - dt) * 6))
  ) {
    const list = nearby(p.x, p.s, 175);
    for (let i = 0; i < 30 && list.length; i++) {
      const e = list[Math.floor(Math.random() * list.length)],
        u = Math.random() * e.len;
      const x = e.a.x + u * e.dx,
        s = e.a.s + u * e.ds,
        d = Math.hypot(x - p.x, s - p.s);
      if (d < 45 || d > 205 || e.len < 20 || cars.some((c) => Math.hypot(x - c.x, s - c.s) < 16))
        continue;
      cars.push({ e, x, s, u, dir: 1, yaw: Math.atan2(e.dx, e.ds), angle: 0, speed: 9 });
      break;
    }
  }
}
const surfaces = [
  { nombre: 'Asfalto', hasta: 5, agarre: 1.03, resistencia: 0.19, pico: 0.12 },
  { nombre: 'Tierra', hasta: 7, agarre: 0.73, resistencia: 0.85, pico: 0.17 },
  { nombre: 'Vereda', hasta: 9, agarre: 0.62, resistencia: 1.2, pico: 0.2 },
];
function contact(x, s) {
  const q = nearest(x, s);
  return !q || q.d > q.e.width ? surfaces[2] : surfaces[q.e.type & 8 ? 1 : 0];
}
function constrain(p) {
  const q = nearest(p.x, p.s);
  if (!q) {
    place(p, p.x, p.s);
    return;
  }
  p.street = q.e.name || 'Camino sin nombre';
  if (p.route && p.trafficTime > (p.recheck || 0)) {
    p.recheck = p.trafficTime + 1;
    let best = Infinity,
      k = 0;
    p.route.path.forEach((v, i) => {
      const d = (v.x - p.x) ** 2 + (v.s - p.s) ** 2;
      if (d < best) {
        best = d;
        k = i;
      }
    });
    if (k > 1) p.route.path.splice(0, k - 1);
    if (!p.route.path.some((n) => n === q.e.a || n === q.e.b)) {
      const revised = p.track.itinerary(q, p.route.q);
      if (revised.length) p.route.path = revised;
    }
  }
  const max = q.e.width + 1.35;
  if (q.d <= max) return;
  p.x = q.x + ((p.x - q.x) * max) / q.d;
  p.s = q.s + ((p.s - q.s) * max) / q.d;
  if (Math.abs(p.v) > 3 && !p.hit) {
    p.hit = 0.22;
    p.collisions++;
  }
  p.v *= -0.18;
  p.lateral = 0;
}
export const city = {
  id: 'ciudad',
  nombre: 'Tandil · Ciudad',
  km,
  urban: true,
  bioma: {
    nombre: 'Buenos Aires',
    semilla: 596,
    niebla: 0xd0c4b4,
    densidad: 0.0045,
    sol: 0xffe5c1,
    pasto: 0xa0a677,
  },
  terreno: () => 0,
  ruta: () => 0,
  superficies: surfaces,
  spawns: { jugador: { s: 0, offset: 0 }, rival: { s: 0, offset: 0 } },
  checkpoints: [1],
  height,
  gradient,
  place,
  drive,
  contact,
  constrain,
  places,
  areas,
  edges,
};
