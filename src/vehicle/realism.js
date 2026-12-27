import { axles, halfTrack, wheelbase } from './dimensions.js';
import { clamp } from '../core/state.js';

// Frame-rate independent response used by cabin controls and instruments.
export function dampedFollow(current, target, dt, rate = 12) {
  const step = clamp(dt, 0, 0.1);
  const alpha = 1 - Math.exp(-Math.max(0, rate) * step);
  return current + (target - current) * alpha;
}

// Load-sensitive tyre grip: doubling axle load does not double available force.
// The exponent is deliberately mild for a road-oriented SUV tyre.
export function axleGrip(loadShare, friction) {
  const load = clamp(loadShare, 0.2, 0.8);
  const loadSensitivity = Math.pow(load / 0.5, -0.08);
  return load * 9.81 * friction * loadSensitivity;
}

// A tyre has one friction budget shared by braking/drive and cornering.
// Return the lateral fraction left after longitudinal force is requested.
export function lateralReserve(longitudinalForce, availableGrip) {
  if (!(availableGrip > 0)) return 0;
  const utilization = clamp(Math.abs(longitudinalForce) / availableGrip, 0, 1);
  return Math.sqrt(Math.max(0.065, 1 - utilization * utilization));
}

// Semi-implicit damped spring used by the body and suspension response.
export function springStep(position, velocity, target, dt, stiffness, damping, limit) {
  let nextVelocity = velocity + ((target - position) * stiffness - velocity * damping) * dt;
  let nextPosition = position + nextVelocity * dt;
  if (Number.isFinite(limit)) {
    const bounded = clamp(nextPosition, -limit, limit);
    if (bounded !== nextPosition && Math.sign(nextVelocity) === Math.sign(nextPosition)) nextVelocity = 0;
    nextPosition = bounded;
  }
  return [nextPosition, nextVelocity];
}

 // Four independent damped wheel springs. Corner order: front-left, front-right,
// rear-left, rear-right. Terrain offsets are measured against the chassis centre.
export function wheelSuspensionStep(position, velocity, terrainOffsets, dt) {
  const travel = [], rate = [];
  for (let i = 0; i < 4; i++) {
    const [next, speed] = springStep(position[i] || 0, velocity[i] || 0,
      clamp(terrainOffsets[i] || 0, -0.18, 0.18), dt, 112, 17, 0.14);
    travel.push(next);
    rate.push(speed);
  }
  const front = (travel[0] + travel[1]) * 0.5;
  const rear = (travel[2] + travel[3]) * 0.5;
  const left = (travel[0] + travel[2]) * 0.5;
  const right = (travel[1] + travel[3]) * 0.5;
  return {
    travel, velocity: rate,
    heave: travel.reduce((sum, value) => sum + value, 0) * 0.25,
    pitch: (rear - front) / wheelbase,
    roll: (right - left) / (2 * halfTrack),
  };
}

// Broad low-rev diesel torque band, normalized to peak torque.
export function dieselTorque(rpm) {
  const low = clamp((rpm - 700) / 1500, 0, 1);
  const high = clamp((4700 - rpm) / 1700, 0, 1);
  return 0.48 + 0.52 * Math.sin((low * Math.PI) / 2) * (0.72 + 0.28 * high);
}

// Estimate engine speed from road speed and the selected gear's speed range.
export function engineRpm(speedKmh, gearTopSpeed, wheelSpin = 0, shift = 0) {
  const ratio = clamp(Math.abs(speedKmh) / Math.max(gearTopSpeed, 1), 0, 1.18);
  return clamp(820 + ratio * 3600 + Math.max(0, wheelSpin) * 400 - shift * 2500, 820, 4600);
}

// Approximate closed-throttle deceleration (m/s²), fading near idle.
// The assisted clutch opens through the shift and takes up over the final 80 ms.
export function manualCoupling(shift) {
  const t = clamp(1 - shift / 0.08, 0, 1);
  return t * t * (3 - 2 * t);
}

export function engineBraking(rpm, gear, throttle) {
  return 1.55 * clamp((rpm - 1050) / 2400, 0, 1) * (1 - throttle) ** 2 / Math.sqrt(gear);
}

// The truck is already rotated onto the road tangent. Only deviations from
// this plane compress the springs. Positive local z points forward here.
export function roadProfile(track, x, s, yaw) {
  const sn = Math.sin(yaw), cs = Math.cos(yaw);
  const sample = (side, z, wheel = false) => {
    const wx = x + cs * side + sn * z;
    const ws = s - sn * side + cs * z;
    const h = track.elevation ? track.elevation(wx, ws) : track.height(wx, ws);
    return wheel && track.wheelRelief ? h + track.wheelRelief(wx, ws) : h;
  };
  const base = sample(0, 0), front = sample(0, 2), rear = sample(0, -2);
  const rise = (front - rear) / 4;
  const bank = (sample(2, 0) - sample(-2, 0)) / 4;
  const offsets = [];
  for (const axle of axles) {
    const z = -axle;
    for (const side of [-halfTrack, halfTrack]) {
      offsets.push(sample(side, z, true) - base - rise * z - bank * side);
    }
  }
  return { offsets, curvature: (front + rear - 2 * base) / (4 * (1 + rise * rise) ** 1.5) };
}
