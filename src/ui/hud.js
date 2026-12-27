import { $ } from '../core/state.js';
const { abs, cos, sin, PI } = Math;
export function fmt(t) {
  return (
    Math.floor(Math.round(t * 100) / 6000) +
    ':' +
    ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, '0')
  );
}
const map = $('map').getContext('2d');
const dial = $('tach').getContext('2d');
function instruments(speed, rpm) {
  dial.clearRect(0, 0, 380, 380);
  for (let i = 0; i < 62; i++) {
    const a = (0.79 + (i / 61) * 1.42) * PI,
      r = i % 5 ? 172 : 160;
    dial.lineWidth = i % 5 ? 3 : 5;
    dial.strokeStyle = i < (rpm / 4800) * 62 ? (i > 50 ? '#ff6038' : '#ddff48') : '#ffffff65';
    dial.beginPath();
    dial.moveTo(190 + r * cos(a), 190 + r * sin(a));
    dial.lineTo(190 + 182 * cos(a), 190 + 182 * sin(a));
    dial.stroke();
  }
}
export function hud(p) {
  const { s, x, v, rpm, yaw, foe, options: o, track: t, racing } = p;
  if (t.urban && p.route && Math.hypot(x - p.route.q.x, s - p.route.q.s) < 15) {
    p.notice = 'Llegaste a ' + p.route.label;
    p.until = p.time + 3;
    p.route = null;
  }
  const speed = abs(v) * 3.6;
  if (t.urban) $('stage').textContent = (p.street || 'Tandil').toUpperCase();
  if (o.view !== 3) instruments(speed, rpm);
  $('speed').textContent = Math.round(speed);
  const gear = v < -0.05 ? 'R' : o.manual && p.shift > 0.08 ? 'N' : p.gearNow;
  $('gear').textContent = gear;
  $('clock').textContent = fmt(p.time);
  $('bar').value = s;
  $('pos').textContent = (s >= foe ? '1.º' : '2.º') + ' / 2　' + Math.round(abs(s - foe)) + ' m';
  $('meters').textContent = racing
    ? 'CONTROL ' +
      Math.min(t.checkpoints.length, p.splits.length + 1) +
      ' / ' +
      t.checkpoints.length +
      '　' +
      Math.ceil((t.checkpoints[p.splits.length] ?? t.end) - s) +
      ' m'
    : p.ground.nombre.toUpperCase();
  $('split').hidden = p.time >= p.until;
  $('split').textContent = p.notice;
  $('tip').hidden = p.started;
  if (!p.started) $('tip').textContent = o.manual
    ? 'W / RT　 ACELERÁ　 Q / E · LB / RB　 CAMBIOS'
    : 'W / RT　 ACELERÁ　 M / X　 CAJA　 ESC / START　 MAPA';
  const shifting = p.previousGear !== p.gearNow && p.gearHighlight > 0 && v >= 0;
  const prefix = o.manual ? 'M' : 'D';
  $('readings').classList.toggle('shifting', shifting);
  $('boost').value = p.boost;
  $('status').textContent =
    (p.boosting ? 'BOOST' : o.drive) +
    ' · ' +
    (shifting ? prefix + p.previousGear + ' → ' + prefix + p.gearNow :
      typeof gear === 'number' ? prefix + gear : gear) +
    ' · ' +
    ['AUTO', 'BAJA', 'MEDIA', 'ULTRA'][o.quality] +
    (p.pad?.active ? ' · JOYSTICK' : '');
  $('stats').hidden = !p.telemetry;
  if (p.telemetry)
    $('stats').textContent =
      (p.fps || '—') +
      ' FPS · ' +
      p.ground.nombre +
      ' · ' +
      Math.round(rpm) +
      ' RPM · β ' +
      ((p.slip * 180) / PI).toFixed(1) +
      '° · ' +
      (p.accel / 9.81).toFixed(2) +
      ' g';
  if (t.urban) {
    $('meters').textContent = p.route?.label || 'TANDIL   /   ESC / START · MAPA';
    if (o.view !== 3 && !p.inspect) t.drawMap(p, map, 300, 200);
    return;
  }
  if (o.view === 3) return;
  const px = (z) => 150 + 1.22 * (t.road(z) - x);
  map.clearRect(0, 0, 300, 200);
  map.beginPath();
  for (let j = -36; j < 170; j += 2) map.lineTo(px(s + j), 160 - j);
  map.lineCap = 'round';
  map.strokeStyle = '#11203085';
  map.lineWidth = 20;
  map.stroke();
  map.strokeStyle = 'white';
  map.lineWidth = 6;
  map.stroke();
  for (const c of p.traffic)
    if (Math.abs(c.s - s) < 170) {
      map.fillStyle = '#7cd5fa';
      map.beginPath();
      map.arc(px(c.s) + c.offset * 1.22, 160 - c.s + s, 4, 0, 7);
      map.fill();
    }
  if (racing) {
    map.fillStyle = '#ff632d';
    map.beginPath();
    map.arc(px(foe) + t.spawns.rival.offset, 160 - foe + s, 8, 0, 7);
    map.fill();
  }
  map.save();
  map.translate(150, 160);
  map.rotate(yaw);
  map.fillStyle = '#dcff51';
  map.beginPath();
  map.moveTo(0, -20);
  map.lineTo(14, 14);
  map.lineTo(0, 8);
  map.lineTo(-14, 14);
  map.fill();
  map.restore();
}
