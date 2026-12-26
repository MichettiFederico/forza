import { clamp } from '../core/state.js';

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
