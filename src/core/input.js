import { sound } from './audio.js';
export function input(p, ui) {
  window.onblur = () => {
    if (!p.paused && !p.home) ui.pause();
  };
  // Browsers may require a trusted gesture to unlock audio after pad start.
  window.addEventListener('pointerdown', () => sound());
  window.onkeydown = e => {
    if (e.code === 'Escape' && !p.home && !e.repeat) {
      e.preventDefault();
      ui.pause();
    }
  };
}
