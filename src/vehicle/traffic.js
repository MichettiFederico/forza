import { tireRadius } from './dimensions.js';
// Each direction circulates past the ends of the playable route, out of sight.
export function spawnTraffic(track, racing) {
  const cfg = track.traffic;
  if (!cfg || (racing && !cfg.duringRace)) return [];
  const cars = [];
  for (const dir of [-1, 1]) {
    const spacing = cfg.spacing * (dir < 0 ? 1.14 : 1);
    const first = cfg.opening * (dir < 0 ? 1.8 : 1);
    for (
      let z = first - spacing * Math.ceil((first + 460) / spacing);
      z < track.end + 460;
      z += spacing
    ) {
      const cruise = cfg.speed * (dir < 0 ? 1.1 : 1);
      cars.push({ dir, s: z, offset: dir * cfg.lane, cruise, speed: cruise, angle: 0, braking: false });
    }
  }
  return cars;
}
export function moveTraffic(p, dt) {
  const { road, slope, end } = p.track;
  p.trafficTime += dt;
  const cars = p.traffic;
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i],
      { dir, offset } = car;
    const ahead = cars[i + dir];
    let target = car.cruise;
    if (ahead?.dir === dir) {
      const gap = (ahead.s - car.s) * dir;
      if (gap > 0) target = Math.min(target, Math.max(0, (gap - 8) * 0.87));
    }
    const gap = (p.s - car.s) * dir;
    const lane = p.x - road(p.s) - offset;
    if (gap > 0 && gap < 55 && Math.abs(lane) < 2.12) {
      target = Math.min(target, Math.max(0, (gap - 6.5) * 0.83));
    }
    car.braking = target < car.speed - 0.6;
    car.speed += Math.max(-10 * dt, Math.min(2.8 * dt, target - car.speed));
    car.s += (dir * car.speed * dt) / Math.hypot(1, slope(car.s));
    car.angle -= (car.speed * dt) / tireRadius;
    if (car.s < -465 || car.s > end + 465) {
      car.s = dir > 0 ? -460 : end + 460;
      car.speed = car.cruise;
    }
    if (Math.abs(car.s - p.s) > 6) continue;
    const a = p.yaw - Math.atan(slope(p.s));
    const width = 1.01 + Math.abs(Math.cos(a)) + 2.46 * Math.abs(Math.sin(a));
    const length = 2.63 + 2.62 * Math.abs(Math.cos(a)) + 0.94 * Math.abs(Math.sin(a));
    if (Math.abs(lane) >= width || Math.abs(p.s - car.s) >= length) continue;
    if (p.started && !p.hit) {
      p.collisions++;
      p.hit = 0.35;
    }
    const side = Math.sign(lane) || -dir;
    if (Math.abs(lane) > width - 0.45) {
      p.x = road(p.s) + offset + side * (width + 0.025);
      p.lateral = side * 1.65;
      p.v *= 0.97;
    } else {
      // Hold the traffic car outside the player's box after a nose-to-tail impact.
      const normal = Math.sign(p.s - car.s) || -dir;
      if (normal === -dir) {
        car.s = p.s + dir * (length + 0.04);
        p.v *= dir * Math.cos(p.yaw) < 0 ? 0.1 : 0.68;
        if (dir * Math.cos(p.yaw) < 0) car.speed = 0;
        else p.v = Math.min(p.v, car.speed);
      } else {
        car.s = p.s - dir * (length + 0.04);
        car.speed = 0;
        if (p.v * Math.cos(p.yaw) * dir < 0) p.v = 0;
      }
    }
  }
}
