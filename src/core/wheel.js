import { compatible, controls, axis } from './bindings.js';
import { recover } from '../vehicle/physics.js';
import { $ } from './state.js';

export function connectPad(p, ui) {
  let active, previous = [], lastTime = 0;
  return now => {
    const dt = Math.min(0.08, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    let pads;
    try { pads = Array.from(navigator.getGamepads?.() || []).filter(compatible); }
    catch { pads = []; }
    const pad = (!p.home && pads.find(d => d.index === active)) ||
      pads.find(d => d.buttons.some(b => b.pressed)) || pads[0];
    if (!pad || (!p.home && active != null && active !== pad.index)) {
      if (!p.home && !p.paused) ui.pause();
      active = null;
      previous = [];
      p.pad = null;
      return;
    }
    active = pad.index;
    const buttons = pad.buttons.map(b => b.pressed);
    const old = previous;
    previous = buttons;
    const tap = i => buttons[i] && !old[i];
    if (p.home) {
      if (tap(0) || tap(9)) ui.launch();
      return;
    }
    if (tap(9) || (p.paused && tap(1))) return ui.pause();
    if (p.paused) {
      const dest = $('destination');
      const direction = tap(15) || tap(13) ? 1 : tap(14) || tap(12) ? -1 : 0;
      if (direction) {
        dest.selectedIndex = (dest.selectedIndex + direction + p.track.places.length) % p.track.places.length;
        dest.onchange();
      }
      const x = axis(pad.axes[0]), y = axis(pad.axes[1]);
      if (x || y) ui.move(x * dt * 260, y * dt * 260);
      if (tap(0)) ui.choose();
      else if (tap(2)) $('travel').click();
      else if (tap(3)) $('extent').click();
      else if (tap(4) && p.route) $('clearRoute').click();
      return;
    }
    p.pad = controls(pad);
    if (tap(1)) recover(p, true);
    if (tap(3) || tap(10)) {
      p.inspect = tap(10) && !p.inspect ? { az: -1.11, el: 0.073, radius: 2.39 } : null;
      document.body.classList.toggle('inspect', !!p.inspect);
      if (tap(3)) p.options.view = p.options.view === 3 ? 0 : 3;
    }
    const x = axis(pad.axes[2]), y = axis(pad.axes[3]);
    if (p.inspect) {
      p.inspect.az += x * dt * 2;
      p.inspect.el = Math.max(-0.15, Math.min(0.88, p.inspect.el + y * dt));
    } else {
      p.look.tx = x * 1.25;
      p.look.ty = -y * (y > 0 ? 0.59 : 0.12);
    }
  };
}
