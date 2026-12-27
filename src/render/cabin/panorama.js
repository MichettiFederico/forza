// Coordinates in a 1000 × 563 design space. Extract the matte and the moving
// parts once, then composite over the live WebGL pass without GPU readback.
import { clamp } from '../../core/state.js';
const source = new Image();
source.src = new URL('./manual.webp', import.meta.url).href;
let plate;
function extract() {
  const c = document.createElement('canvas');
  c.width = source.naturalWidth;
  c.height = source.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(source, 0, 0);
  const im = ctx.getImageData(0, 0, c.width, Math.ceil(0.57 * c.height)),
    a = im.data;
  for (let i = 0; i < a.length; i += 4) {
    const other = Math.max(a[i], a[i + 2]),
      excess = a[i + 1] - other;
    if (excess > 8) {
      a[i + 3] = 255 - clamp((excess - 8) * 1.42, 0, 255);
      a[i + 1] = other + 4;
    }
  }
  ctx.putImageData(im, 0, 0);
  // Continue the pillars to the top of the windscreen.
  return c;
}
const spokes = new Path2D(
  'M176 327 L222 330 Q237 308 274 310 Q309 309 326 331 L370 327 L371 362 L326 366 L303 403 L295 446 L249 446 L241 403 L219 366 L176 362 Z',
);
const grip = new Path2D('M500 515 L497 492 Q493 466 514 467 Q537 466 531 494 L527 515 Q514 527 500 515');
export function panoramicCabin(p, nav, drops, wipe) {
  const canvas = document.getElementById('panorama'),
    ctx = canvas.getContext('2d');
  function show(active) {
    const display = active ? 'block' : 'none';
    if (canvas.style.display !== display) canvas.style.display = display;
  }
  function disk(x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function gauge(x, max, value, step) {
    ctx.save();
    ctx.translate(x, 300);
    const bg = ctx.createRadialGradient(0, 0, 1, 0, 0, 28);
    bg.addColorStop(0, '#24262a');
    bg.addColorStop(0.85, '#08090b');
    bg.addColorStop(1, '#4c5157');
    disk(0, 0, 28, '#959798');
    disk(0, 0, 27.3, bg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 4.3px Arial';
    for (let i = 0; i <= (max / step) * 4; i++) {
      const t = (i * step) / 4 / max,
        major = i % 4 === 0;
      ctx.save();
      ctx.rotate(2.4 + t * 4.62);
      ctx.fillStyle = max === 6 && t > 0.72 ? '#ff463a' : '#f8f6f0';
      ctx.fillRect(major ? 22 : 24, -0.34, major ? 4 : 2, 0.7);
      ctx.restore();
      if (major) {
        ctx.fillStyle = '#fdfbf9';
        ctx.fillText(
          String((i * step) / 4),
          18.5 * Math.cos(2.4 + t * 4.62),
          18.5 * Math.sin(2.4 + t * 4.62),
        );
      }
    }
    ctx.rotate(2.4 + clamp(value / max, 0, 1) * 4.62);
    ctx.fillStyle = '#ff3a20';
    ctx.fillRect(-5, -0.68, 29, 1.36);
    disk(0, 0, 3.2, '#999');
    disk(0, 0, 2.5, '#111');
    ctx.restore();
  }
  function draw(speed, rpm, turn, stick, wet) {
    const width = Math.min(
      p.options.quality === 3 ? 3840 : 1800,
      document.getElementById('screen3').width,
    );
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 0.563);
    }
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (wet) {
      wipe();
      ctx.drawImage(drops, 0, 0, canvas.width, canvas.height);
    }
    ctx.setTransform(canvas.width / 1000, 0, 0, (canvas.height * 0.93) / 563, 0, canvas.height * 0.07);
    ctx.drawImage(plate, 0, 0, plate.width, 1, 0, -43, 1000, 44);
    ctx.drawImage(plate, 0, 0, 1000, 563);
    ctx.drawImage(nav, 469, 275, 89, 56);
    // Rebuild the binnacle under the moving spokes, leaving the leather rim.
    const shadow = ctx.createLinearGradient(0, 242, 0, 450);
    shadow.addColorStop(0, '#060607');
    shadow.addColorStop(0.47, '#17191c');
    shadow.addColorStop(1, '#08080b');
    ctx.beginPath();
    ctx.ellipse(273, 346, 95, 103, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadow;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#242529';
    ctx.fillRect(178, 328, 190, 5);
    ctx.fillStyle = '#141519';
    ctx.fillRect(178, 334, 190, 30);
    ctx.fillStyle = '#323338';
    ctx.fillRect(178, 365, 190, 1);
    ctx.fillStyle = '#18191b';
    ctx.beginPath();
    ctx.roundRect(231, 333, 85, 106, 20);
    ctx.fill();
    ctx.restore();
    gauge(239, 6, rpm / 1000, 1);
    gauge(329, 240, speed, 20);
    ctx.fillStyle = '#080b10';
    ctx.fillRect(268, 274, 31, 36);
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px Arial';
    ctx.fillStyle = '#c9ebff';
    const neutral = p.shift > 0.08;
    ctx.fillText(p.v < -0.05 ? 'R' : neutral ? 'N' : 'M' + p.gearNow, 283, 285);
    ctx.fillStyle = '#26333b';
    ctx.fillRect(269, 310, 29, 3);
    ctx.fillStyle = rpm >= 4000 ? '#ff794d' : '#8fd4ef';
    ctx.fillRect(269, 310, 29 * clamp(p.engineLoad, 0, 1), 3);
    ctx.font = 'bold 14px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.round(speed), 283, 300);
    ctx.font = '5px Arial';
    ctx.fillText('km/h', 283, 307);
    ctx.save();
    ctx.translate(273, 346);
    ctx.rotate(-turn);
    ctx.translate(-273, -346);
    ctx.clip(spokes);
    ctx.drawImage(plate, 0, 0, 1000, 563);
    ctx.restore();
    // Pivot the knob about the lower end of the bellows.
    ctx.fillStyle = '#101013';
    ctx.fill(grip);
    ctx.save();
    ctx.translate(514, 535);
    ctx.rotate(-stick.z * 0.82);
    ctx.translate(-514, -535 + stick.x * 22);
    ctx.clip(grip);
    ctx.drawImage(plate, 0, 0, 1000, 563);
    disk(514, 480, 12.6, '#141519');
    ctx.fillStyle = '#f6f4eb';
    ctx.font = 'bold 6px Arial';
    for (let i = 0; i < 3; i++) {
      const x = 507 + i * 7;
      const active = !neutral && p.v >= -0.05 ? p.gearNow : 0;
      ctx.fillStyle = active === 2 * i + 1 ? '#ff9944' : '#f6f4eb';
      ctx.fillText(String(2 * i + 1), x, 477);
      ctx.fillStyle = active === 2 * i + 2 ? '#ff9944' : '#f6f4eb';
      ctx.fillText(String(2 * i + 2), x, 488);
      ctx.fillStyle = '#f6f4eb';
      ctx.fillRect(x - 0.4, 478, 0.8, 5);
    }
    ctx.fillRect(507, 480, 14, 0.8);
    ctx.restore();
  }
  return {
    show,
    draw,
    ready() {
      if (
        !source.naturalWidth ||
        !source.complete ||
        innerWidth / innerHeight < 1.29 ||
        innerWidth / innerHeight > 2.35
      )
        return false;
      plate ??= extract();
      return true;
    },
  };
}
