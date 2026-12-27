import { clamp } from './state.js';

// Only standard gamepads. Ignore common wheel drivers masquerading as pads.
export function compatible(d) {
  return d?.connected !== false && d?.mapping === 'standard' &&
    d.axes.length >= 2 && d.buttons.length >= 10 &&
    !/wheel|volante|pedals|driving force|logitech.*g(29|920|923)|fanatec/i.test(d.id);
}
export function axis(value) {
  return Math.sign(value || 0) * clamp((Math.abs(value || 0) - 0.13) / 0.87, 0, 1);
}
export function controls(device) {
  const trigger = i => clamp((device.buttons[i].value - 0.04) / 0.96, 0, 1);
  return {
    active: true, turn: axis(device.axes[0]), gas: trigger(7), brake: trigger(6),
    hand: device.buttons[0].pressed,
  };
}
