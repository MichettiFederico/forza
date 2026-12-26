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
