import { tireRadius } from './dimensions.js';
import { nearby } from '../maps/network.js';
import { clamp } from '../core/state.js';
export function drive(p, dt) {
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
    c.angle -= (dt * c.speed) / tireRadius;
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
