import { clamp } from '../../core/state.js';
import { dampedFollow } from '../../vehicle/realism.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
export function displays({ p, ctx, nc, lcd, nav, needles }) {
  const { road } = p.track;
  let displayState = '',
    lastNav = NaN,
    lastX = NaN, lastYaw = NaN, lastRoute = null,
    nextTraffic = 0,
    previousMode = null,
    filteredSpeed = 0,
    filteredRpm = 820,
    previousTime = p.time || 0;
  function updateDisplays(speed, rpm) {
    const { s, v, gearNow, foe } = p;
    const dt = clamp((p.time || 0) - previousTime, 0, 0.08);
    previousTime = p.time || previousTime;
    const smoothing = 1 - Math.exp(-dt * 12);
    filteredSpeed = dampedFollow(filteredSpeed, speed, dt, 12);
    filteredRpm = dampedFollow(filteredRpm, rpm, dt, 9);
    const gear = v < -0.05 ? 'R' : p.options.manual && p.shift > 0.08 ? 'N' : (p.options.manual ? 'M' : 'D') + gearNow;
    const load = Math.round((p.engineLoad ?? 0) * 100);
    const state = gear + '/' + Math.round(speed) + '/' + (p.track.urban ? 0 : Math.floor(s / 10)) + '/' + p.options.drive + '/' + load + '/' + Number(!!p.boosting);
    if (state !== displayState) {
      displayState = state;
      const panel = ctx.createLinearGradient(0, 0, 0, 256);
      panel.addColorStop(0, '#303438');
      panel.addColorStop(0.29, '#090b0d');
      panel.addColorStop(1, '#171a1d');
      ctx.fillStyle = panel;
      ctx.fillRect(0, 0, 256, 256);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e0e1dc';
      ctx.font = 'bold 40px Arial';
      ctx.fillText(gear, 128, 42);
      ctx.fillStyle = '#f2faff';
      ctx.font = 'bold 98px Arial';
      ctx.fillText(Math.round(speed), 128, 137);
      ctx.font = '26px Arial';
      ctx.fillText('km/h', 128, 169);
      ctx.fillStyle = '#555b60';
      if (!p.track.urban) ctx.fillRect(10, 178, 236, 4);
      ctx.fillStyle = '#c5c8c5';
      if (!p.track.urban) ctx.fillRect(10, 178, 236 * clamp(s / p.track.end, 0, 1), 4);
      ctx.font = 'bold 19px Arial';
      ctx.fillText(p.options.drive, 42, 36);
      ctx.fillText('V6', 217, 36);
      ctx.fillStyle = '#e0e1dc';
      ctx.font = 'bold 22px Arial';
      ctx.fillText('V6 TDI', 58, 236);
      ctx.fillText(p.options.drive === 'AWD' ? '4MOTION' : '4×2', 194, 236);
      ctx.fillStyle = '#343b40';
      ctx.fillRect(20, 205, 216, 7);
      ctx.fillStyle = p.boosting ? '#e78a42' : '#83b9cf';
      ctx.fillRect(20, 205, 216 * clamp(load / 100, 0, 1), 7);
      ctx.font = '15px Arial';
      ctx.fillStyle = '#c7d5dc';
      ctx.textAlign = 'left';
      ctx.fillText('CARGA', 20, 198);
      ctx.textAlign = 'right';
      ctx.fillText(load + '%', 236, 198);
      lcd.needsUpdate = true;
    }
    // Analog needles have a small mechanical lag; the LCD remains crisp and exact.
    needles[0].rotation.z = -2.44 - 4.54 * clamp(filteredRpm / 6000, 0, 1);
    needles[1].rotation.z = -2.44 - 4.54 * clamp(filteredSpeed / 240, 0, 1);
    if (
      !Number.isFinite(lastNav) ||
      abs(p.x - lastX) > 2 || abs(p.yaw - lastYaw) > 0.04 || lastRoute !== p.route ||
      abs(lastNav - s) > 2 ||
      previousMode !== p.racing ||
      (p.traffic.length && p.trafficTime >= nextTraffic)
    ) {
      lastNav = s;
      lastX = p.x;
      lastYaw = p.yaw;
      lastRoute = p.route;
      nextTraffic = p.trafficTime + 0.2;
      previousMode = p.racing;
      if (p.track.urban) {
        // Fit the live route and a compact vehicle status rail on both screens.
        nc.save();
        nc.fillStyle = '#070f1c';
        nc.fillRect(0, 0, 600, 336);
        nc.translate(48, 0);
        nc.scale(552 / 512, 336 / 300);
        p.track.drawMap(p, nc, 512, 300);
        nc.restore();
        const rail = nc.createLinearGradient(0, 0, 0, 336);
        rail.addColorStop(0, '#134572');
        rail.addColorStop(1, '#071523');
        nc.fillStyle = rail;
        nc.fillRect(0, 0, 48, 336);
        nc.fillStyle = '#8ad7ff';
        nc.fillRect(46, 0, 2, 336);
        nc.fillStyle = '#e9f3ff';
        for (const x of [12, 26]) for (const y of [23, 37]) nc.fillRect(x, y, 10, 10);
        nc.fillStyle = '#2299cf';
        nc.fillRect(0, 117, 46, 61);
        nc.fillStyle = '#fff';
        nc.beginPath();
        nc.moveTo(23, 129);
        nc.lineTo(36, 161);
        nc.lineTo(23, 154);
        nc.lineTo(10, 161);
        nc.fill();
        nc.strokeStyle = '#e0f5ff';
        nc.lineWidth = 3;
        nc.beginPath();
        nc.arc(23, 298, 13, 0, 2 * PI);
        nc.stroke();
        nc.fillStyle = '#e0f5ff';
        nc.fillRect(21, 281, 4, 16);
        nav.needsUpdate = true;
        return;
      }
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
      if (p.track.costa) {
        nc.beginPath();
        nc.moveTo(512, 300);
        for (let i = -84; i < 264; i += 3)
          nc.lineTo(256 + 1.65 * (road(s + i) + p.track.costa(s + i) - p.x), 218 - i);
        nc.lineTo(512, -40);
        nc.closePath();
        nc.fillStyle = '#15568a';
        nc.fill();
        nc.lineWidth = 4;
        nc.strokeStyle = '#51a5ba';
        nc.stroke();
        nc.fillStyle = '#b9e8ff';
        nc.font = 'italic 22px Arial';
        nc.fillText('Lago del Fuerte', 338, 139, 164);
      }
      nc.beginPath();
      for (let i = -80; i < 270; i += 2) nc.lineTo(256 + 1.65 * (road(s + i) - p.x), 218 - i);
      nc.lineWidth = 19;
      nc.strokeStyle = '#061521';
      nc.stroke();
      nc.lineWidth = 9;
      nc.strokeStyle = '#b9c0c1';
      nc.stroke();
      for (const car of p.traffic) {
        const delta = car.s - s;
        if (delta < -80 || delta > 170) continue;
        nc.fillStyle = car.braking ? '#ff7747' : '#f7d46a';
        nc.beginPath();
        nc.arc(256 + 1.65 * (road(car.s) + car.offset - p.x), 218 - delta, 6, 0, 2 * PI);
        nc.fill();
      }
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
