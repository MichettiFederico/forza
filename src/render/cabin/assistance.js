// In-game time gap. Traffic positions are centre points in metres. Only
// aligned vehicles inside a narrow forward corridor are candidates.
export function headway(p) {
  if (!p.track.urban || !(p.v > 1)) return null;
  const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
  let nearest = Infinity;
  for (const car of p.traffic) {
    const x = car.x - p.x, s = car.s - p.s;
    const along = x * sn + s * cs;
    if (along <= 0 || along > 85 || along >= nearest) continue;
    if (Math.abs(x * cs - s * sn) > 1.65 || Math.cos(car.yaw - p.yaw) < 0.9) continue;
    nearest = along;
  }
  const seconds = Math.max(0, nearest - 4.9) / p.v;
  return seconds <= 9.9 ? Math.round(seconds * 10) / 10 : null;
}

// The round display is shared by the 3D housing and the wide cockpit.
export function tagDisplay(texture) {
  const face = texture(192, 192, () => {});
  const c = face.image.getContext('2d');
  let previous;
  function update(p) {
    const gap = headway(p);
    if (gap === previous) return;
    previous = gap;
    const light = gap === null ? '#779792' : gap < 1 ? '#ff5b32' : '#87ff68';
    const glass = c.createLinearGradient(32, 0, 96, 180);
    glass.addColorStop(0, '#343940');
    glass.addColorStop(.46, '#12161c');
    glass.addColorStop(.48, '#06080b');
    glass.addColorStop(1, '#11171a');
    c.fillStyle = glass;
    c.fillRect(0, 0, 192, 192);
    c.fillStyle = '#e7e9df';
    c.font = 'bold 14px Arial';
    c.textAlign = 'center';
    c.fillText('SET', 96, 23);
    c.fillText('−', 38, 52);
    c.fillText('+', 154, 52);
    for (let j = 0; j < 3; j++) {
      c.fillStyle = gap === null ? '#586361' : '#eff5e8';
      c.fillRect(28, 64 + j * 26, 7, 20);
      c.fillRect(157, 64 + j * 26, 7, 20);
    }
    c.fillStyle = light;
    c.shadowColor = light;
    c.shadowBlur = gap === null ? 0 : 6;
    c.font = 'bold 54px monospace';
    c.fillText(gap === null ? '– –' : gap.toFixed(1), 96, 108, 103);
    c.beginPath();
    c.roundRect(69, 136, 54, 19, 5);
    c.roundRect(77, 124, 38, 20, 6);
    c.fill();
    c.fillRect(72, 151, 8, 9);
    c.fillRect(112, 151, 8, 9);
    c.shadowBlur = 0;
    c.fillStyle = '#11191c';
    c.fillRect(82, 128, 28, 8);
    c.fillRect(74, 141, 9, 5);
    c.fillRect(109, 141, 9, 5);
    face.needsUpdate = true;
  }
  return { face, update };
}
