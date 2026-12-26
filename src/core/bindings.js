import { clamp } from './state.js';

// Keep device IDs with individual bindings so USB pedals or a separate
// shifter can participate in the same profile as the wheel.
export function defaults(device) {
  if (device.mapping !== 'standard') return {};
  const bind = (index, axis = false) => ({ id: device.id, index, axis, rest: 0, peak: 1 });
  return {
    turn: bind(0, true),
    gas: bind(7),
    brake: bind(6),
    up: bind(5),
    down: bind(4),
    hand: bind(0),
  };
}
const value = (device, axis, i) => (axis ? device.axes[i] : device.buttons[i]?.value);
export function sample(binding, devices, signed = false) {
  if (!binding) return 0;
  const b = binding;
  const device = devices.find((d) => d.id === b.id);
  if (!device) return 0;
  const raw = value(device, b.axis, b.index);
  if (!Number.isFinite(raw) || Math.abs(b.peak - b.rest) < 0.2) return 0;
  const n = clamp((raw - b.rest) / (b.peak - b.rest), signed ? -1 : 0, 1);
  const zone = signed ? 0.035 : 0.045;
  return (Math.sign(n) * Math.max(0, Math.abs(n) - zone)) / (1 - zone);
}
export function capture(action, devices) {
  const inputs = [];
  const digital = !['gas', 'brake', 'turn'].includes(action);
  for (const device of devices) {
    for (const axis of [true, false]) {
      if ((axis && digital) || (!axis && action === 'turn')) continue;
      const values = axis ? device.axes : device.buttons;
      for (let index = 0; index < values.length; index++) {
        const rest = value(device, axis, index);
        if (!axis && rest > 0.15) continue;
        inputs.push({ id: device.id, index, rest, axis });
      }
    }
  }
  let candidate;
  return (pads) => {
    if (candidate) {
      const d = pads.find((d) => d.id === candidate.id);
      if (!d) return;
      const raw = value(d, candidate.axis, candidate.index);
      const delta = Math.abs(raw - candidate.rest);
      if (delta > Math.abs(candidate.peak - candidate.rest)) candidate.peak = raw;
      if (delta < 0.1) return candidate;
      return;
    }
    let largest = 0.36;
    for (const b of inputs) {
      const device = pads.find((d) => d.id === b.id);
      if (!device) continue;
      const peak = value(device, b.axis, b.index);
      const delta = Math.abs(peak - b.rest);
      if (delta > largest) {
        largest = delta;
        candidate = { ...b, peak };
      }
    }
    if (candidate && !candidate.axis && digital) return candidate;
  };
}
export function readControls(profile, pads) {
  const get = (k) => sample(profile[k], pads, k === 'turn');
  const turn = get('turn');
  let slot;
  for (let n = 1; n <= 8; n++)
    if (get('g' + n) > 0.5) {
      slot = n;
      break;
    }
  return {
    active: !!profile.turn,
    steering: turn !== 0,
    turn,
    gas: get('gas'),
    brake: get('brake'),
    hand: get('hand') > 0.5,
    up: get('up') > 0.5,
    down: get('down') > 0.5,
    slot,
  };
}
