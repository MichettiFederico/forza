import { clamp } from '../../core/state.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
export function displays({ p, ctx, nc, lcd, nav, needles }) {
  const { road } = p.track;
  let displayState = '',
    lastNav = -1,
    previousMode = null;
  function updateDisplays(speed, rpm) {
    const { s, v, gearNow, foe } = p;
    const gear = v < 0 ? 'R' : speed < 0.5 ? 'N' : (p.options.manual ? 'M' : 'D') + p.gearNow;
    const state = gear + Math.round(speed) + '/' + Math.floor(s / 10);
    if (state !== displayState) {
      displayState = state;
      ctx.fillStyle = '#06101b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#83cfff';
      ctx.font = 'bold 40px Arial';
      ctx.fillText(gear, 128, 42);
      ctx.fillStyle = '#f2faff';
      ctx.font = 'bold 98px Arial';
      ctx.fillText(Math.round(speed), 128, 137);
      ctx.font = '26px Arial';
      ctx.fillText('km/h', 128, 169);
      ctx.fillStyle = '#32607f';
      ctx.fillRect(10, 188, 236, 3);
      ctx.fillStyle = '#c1e7fc';
      ctx.font = 'bold 26px Arial';
      ctx.fillText(((p.track.end - s) / 1000).toFixed(2) + ' km', 128, 229);
      lcd.needsUpdate = true;
    }
    needles[0].rotation.z = -2.44 - 4.54 * clamp(rpm / 6000, 0, 1);
    needles[1].rotation.z = -2.44 - 4.54 * clamp(speed / 240, 0, 1);
    if (lastNav < 0 || abs(lastNav - s) > 2 || previousMode !== p.racing) {
      lastNav = s;
      previousMode = p.racing;
      nc.fillStyle = '#142534';
      nc.fillRect(0, 0, 512, 300);
      nc.lineWidth = 2;
      nc.strokeStyle = '#263d4a';
      for (let k = 0; k < 14; k++) {
        nc.beginPath();
        for (let j = 0; j < 512; j += 4)
          nc.lineTo(j, 22 * k + sin(j * 0.018 + k * 0.14) * 13 + 8 * sin(j * 0.045));
        nc.stroke();
      }
      nc.beginPath();
      for (let i = -80; i < 270; i += 2) nc.lineTo(256 + 1.65 * (road(s + i) - p.x), 218 - i);
      nc.lineWidth = 19;
      nc.strokeStyle = '#061521';
      nc.stroke();
      nc.lineWidth = 9;
      nc.strokeStyle = '#38dcff';
      nc.stroke();
      nc.fillStyle = '#f5fcff';
      nc.beginPath();
      nc.moveTo(256, 191);
      nc.lineTo(272, 235);
      nc.lineTo(256, 227);
      nc.lineTo(240, 235);
      nc.fill();
      if (p.racing) {
        nc.fillStyle = '#ff7136';
        nc.beginPath();
        nc.arc(
          256 + 1.65 * (road(foe) + p.track.spawns.rival.offset - p.x),
          218 - foe + s,
          10,
          0,
          PI * 2,
        );
        nc.fill();
      }
      nc.fillStyle = '#07111de8';
      nc.fillRect(0, 0, 512, 57);
      nc.fillStyle = '#d9efff';
      nc.font = 'bold 24px Arial';
      nc.fillText(p.track.nombre.toUpperCase(), 18, 38);
      nc.fillText(((p.track.end - s) / 1000).toFixed(1) + ' km', 396, 38);
      nav.needsUpdate = true;
    }
  }
  return updateDisplays;
}
