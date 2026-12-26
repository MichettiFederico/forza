export const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
export const $ = (id) => document.getElementById(id);
export function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem('s40v7:' + k)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('s40v7:' + k, JSON.stringify(v));
  } catch {}
}
export function createState() {
  const options = {
    quality: 3,
    drive: 'AWD',
    manual: true,
    panorama: true,
    abs: true,
    tcs: true,
    stm: true,
    line: true,
    view: 3,
    muted: false,
  };
  const saved = read('config', {});
  Object.assign(options, saved);
  // Start every new session in the six-speed manual box and cockpit view,
  // while still allowing temporary changes from the pause settings.
  options.manual = true;
  options.view = 3;
  if (![0, 1, 2, 3].includes(options.quality)) options.quality = 3;
  return {
    options,
    home: true,
    paused: false,
    done: false,
    keys: {},
    look: { pan: 0, tilt: 0, tx: 0, ty: 0 },
    cap: 1280,
    frames: 0,
  };
}
