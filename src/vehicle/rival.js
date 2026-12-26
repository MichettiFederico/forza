import { clamp } from '../core/state.js';
export function advanceAI(p, dt, contact = true) {
  const { road, slope, end, spawns } = p.track;
  // The same spline used by the gates supplies two look-ahead steering targets.
  const bend = Math.abs(slope(p.foe + 76) - slope(p.foe + 13));
  const target = 34 - Math.min(15, bend * 33) + clamp((p.s - p.foe) * 0.014, -2.4, 2.4);
  p.foeSpeed += clamp(target - p.foeSpeed, -6 * dt, 4.3 * dt);
  p.foe += (p.foeSpeed * dt) / Math.hypot(1, slope(p.foe));
  if (p.foe >= end && !p.foeFinish) p.foeFinish = p.time;
  if (p.foe > end + 110) {
    p.foe = end + 110;
    p.foeSpeed = 0;
    return;
  }
  if (!contact || p.foeFinish) return;
  const dx = p.x - road(p.foe) - spawns.rival.offset,
    dz = p.s - p.foe;
  if (Math.abs(dx) < 2 && Math.abs(dz) < 5.25) {
    if (p.hit <= 0) {
      p.collisions++;
      p.hit = 0.35;
    }
    if (Math.abs(dz) > 4.6) {
      if (dz < 0) {
        p.s = Math.max(0, p.foe - 5.26);
        p.v = Math.min(p.v, p.foeSpeed * 0.96);
      } else {
        p.foe = p.s - 5.26;
        p.foeSpeed = Math.min(p.foeSpeed, Math.max(0, p.v * 0.97));
      }
    } else {
      const normal = Math.sign(dx) || 1;
      p.x += normal * (2.02 - Math.abs(dx));
      p.lateral = normal * 1.6;
    }
  }
}
