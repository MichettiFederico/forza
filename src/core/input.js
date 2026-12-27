import { sound } from './audio.js';
import { recover, shiftGear } from '../vehicle/physics.js';

const driving = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space',
]);

export function input(p, ui) {
  window.onblur = () => {
    p.keys = {};
    if (!p.paused && !p.home) ui.pause();
  };
  window.addEventListener('pointerdown', () => sound());
  window.onkeyup = e => delete p.keys[e.code];
  window.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.code;
    if (key === 'KeyM' && !p.paused && !e.repeat) return ui.transmission();
    if (p.home) {
      if (e.target.type === 'radio' && key !== 'Enter') return;
      if (!e.repeat && ['Enter', 'NumpadEnter', 'Space', 'KeyW', 'ArrowUp'].includes(key)) {
        e.preventDefault();
        ui.launch();
        if (key === 'KeyW' || key === 'ArrowUp') p.keys[key] = true;
      }
      return;
    }
    if (key === 'Escape') {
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
      if (key === 'KeyV') ui.camera();
    }
  };
}
