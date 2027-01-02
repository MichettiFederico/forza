import { clamp } from './state.js';
import { sound } from './audio.js';
import { recover, shiftGear } from '../vehicle/physics.js';

const driving = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space',
]);

export function input(p, ui) {
  let pointer = null;
  window.addEventListener('pointerdown', e => {
    if (!p.inspect || p.paused || e.button !== 0) return;
    pointer = e.pointerId;
    e.target.setPointerCapture(pointer);
  });
  window.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId || !p.inspect || p.paused) return;
    p.inspect.az -= e.movementX * 0.009;
    p.inspect.el = clamp(p.inspect.el + e.movementY * 0.006, -0.10, 0.88);
  });
  window.addEventListener('lostpointercapture', () => { pointer = null; });
  window.addEventListener('wheel', e => {
    if (p.inspect && !p.paused)
      p.inspect.radius = clamp(p.inspect.radius * Math.exp(e.deltaY * 0.001), 3.35, 11);
  });
  window.onblur = () => {
    pointer = null;
    p.keys = {};
    if (!p.paused && !p.home) ui.pause();
  };
  window.addEventListener('pointerdown', () => sound());
  window.onkeyup = e => delete p.keys[e.code];
  window.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.code;
    if (p.home) {
      if (!e.repeat && ['Enter', 'NumpadEnter', 'Space', 'KeyW', 'ArrowUp'].includes(key)) {
        e.preventDefault();
        ui.launch();
        if (key === 'KeyW' || key === 'ArrowUp') p.keys[key] = true;
      }
      return;
    }
    if (key === 'Escape' || (key === 'KeyM' && e.target.tagName !== 'INPUT')) {
      e.preventDefault();
      if (!e.repeat) ui.pause();
      return;
    }
    // Keep native keyboard navigation in the destination list and map buttons.
    if (p.paused) return;
    if (driving.has(key)) {
      e.preventDefault();
      if (!e.repeat) p.keys[key] = true;
    } else if (!e.repeat) {
      if (p.options.manual && (key === 'KeyQ' || key === 'KeyE'))
        shiftGear(p, key === 'KeyE' ? 1 : -1);
      if (key === 'KeyR') recover(p, true);
      if (key === 'KeyI') ui.camera(true);
      if (key === 'KeyV') ui.camera();
    }
  };
}
