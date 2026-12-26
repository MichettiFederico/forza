import { clamp, save } from './state.js';
import { recover, shiftGear, reset } from '../vehicle/physics.js';
import { sound } from './audio.js';
export function input(p, ui, resize) {
  const o = p.options,
    l = p.look;
  const release = () => {
    document.body.classList.remove('looking');
    l.id = null;
    l.tx = l.ty = 0;
  };
  window.addEventListener('pointerdown', (e) => {
    if (p.home || p.paused || (o.view === 2 && !p.inspect) || e.button !== 0) return;
    document.body.classList.add('looking');
    if (p.inspect) {
      l.az = p.inspect.az;
      l.el = p.inspect.el;
    }
    l.id = e.pointerId;
    l.x = e.clientX;
    l.y = e.clientY;
    e.target.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== l.id) return;
    const d = (e.clientX - l.x) / innerWidth;
    if (p.inspect) {
      p.inspect.az = l.az - d * 6.28;
      p.inspect.el = clamp(l.el + ((e.clientY - l.y) / innerHeight) * 1.45, -0.15, 0.88);
      return;
    }
    l.tx = o.view === 3 ? clamp(d * 3.72, -1.25, 1.67) : d * 6.28;
    l.ty = o.view === 3 ? clamp(((l.y - e.clientY) / innerHeight) * 0.68, -0.59, 0.12) : 0;
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    window.addEventListener(event, release);
  window.addEventListener(
    'wheel',
    (e) => {
      if (!p.inspect || p.paused || p.home) return;
      e.preventDefault();
      p.inspect.radius = clamp(p.inspect.radius * Math.exp(e.deltaY * 0.0011), 1.52, 9);
    },
    { passive: false },
  );
  window.onblur = () => {
    release();
    if (!p.paused && !p.home) ui.pause();
  };
  window.onkeyup = (e) => delete p.keys[e.code];
  window.onkeydown = (e) => {
    const k = e.code;
    if (e.repeat) return;
    if (p.home) return ui.browse(e);
    if (k === 'Escape') {
      e.preventDefault();
      ui.pause();
      return;
    }
    if (p.paused) return;
    if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault();
    p.keys[k] = true;
    sound();
    if (k === 'KeyR') recover(p, true);
    if (k === 'KeyT') reset(p);
    if (k === 'KeyQ' || k === 'KeyE') {
      if (o.manual) shiftGear(p, k === 'KeyE' ? 1 : -1);
    }
    if (k === 'KeyF') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    }
    if (k === 'KeyH') p.telemetry = !p.telemetry;
    if (k === 'KeyL') o.line = !o.line;
    if (k === 'KeyM') o.muted = !o.muted;
    if (k === 'KeyG') {
      o.quality = (o.quality + 1) % 4;
      resize();
    }
    if (k === 'KeyI' || k === 'KeyC' || k === 'KeyV') {
      release();
      l.pan = l.tilt = 0;
      p.inspect = k === 'KeyI' && !p.inspect ? { az: -1.11, el: 0.073, radius: 2.39 } : null;
      document.body.classList.toggle('inspect', !!p.inspect);
      if (k === 'KeyI') return;
    }
    if (k === 'KeyC' || k === 'KeyV') {
      o.view = k === 'KeyC' ? (o.view + 1) % 4 : o.view === 3 ? 0 : 3;
    }
    if (['KeyG', 'KeyM', 'KeyL', 'KeyC', 'KeyV'].includes(k)) save('config', o);
  };
}
