import { step } from '../vehicle/physics.js';
export function run(p, draw, resize, pause) {
  let before = 0,
    bank = 0,
    elapsed = 0,
    frames = 0;
  const tick = 1 / 120;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = before ? Math.min(0.15, (now - before) / 1000) : 0;
    before = now;
    p.pollPad(now);
    if (p.home || p.paused) {
      bank = frames = elapsed = 0;
      return;
    }
    bank += dt;
    while (bank >= tick && !p.done) {
      step(p, tick);
      bank -= tick;
    }
    draw(dt);
    if (p.done) {
      pause();
      return;
    }
    elapsed += dt;
    if (++frames === 45) {
      p.fps = Math.round(frames / elapsed);
      const cap =
        p.fps < 53 ? Math.max(704, p.cap - 144) : p.fps >= 59 ? Math.min(1536, p.cap + 64) : p.cap;
      if (!p.options.quality && cap !== p.cap) {
        p.cap = cap;
        resize();
      }
      frames = elapsed = 0;
    }
  }
  requestAnimationFrame(frame);
}
