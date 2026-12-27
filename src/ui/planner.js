import { $ } from '../core/state.js';
import { nearby, locate } from '../maps/network.js';
// Positive lengths and directed edges. The frontier normally contains only a few city blocks.
export function itinerary(start, goal) {
  const from = start.u < start.e.len / 2 && !(start.e.type & 4) ? start.e.a : start.e.b;
  const to = goal.e.a;
  const queue = [from],
    distance = new Map([[from, 0]]),
    parent = new Map();
  while (queue.length) {
    let best = 0;
    for (let i = 1; i < queue.length; i++)
      if (distance.get(queue[i]) < distance.get(queue[best])) best = i;
    const n = queue.splice(best, 1)[0];
    if (n === to) {
      const path = [goal];
      for (let k = n; k; k = parent.get(k)) path.push(k);
      return [start, ...path.reverse()];
    }
    for (const l of n.links) {
      const d = distance.get(n) + l.e.len;
      if (d >= (distance.get(l.to) ?? Infinity)) continue;
      if (!distance.has(l.to)) queue.push(l.to);
      distance.set(l.to, d);
      parent.set(l.to, n);
    }
  }
  return [];
}
function plot(ctx, list, project, scale) {
  for (let level = 0; level < 2; level++) {
    ctx.beginPath();
    for (const e of list)
      if (+((e.type & 3) === 2) === level) {
        ctx.moveTo(...project(e.a));
        ctx.lineTo(...project(e.b));
      }
    ctx.lineWidth = scale * (level ? 1.65 : 1);
    ctx.strokeStyle = level ? '#e8c181' : '#819baf';
    ctx.stroke();
  }
}
function route(ctx, path, project, width) {
  ctx.beginPath();
  for (const v of path) ctx.lineTo(...project(v));
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#08eeff';
  ctx.lineWidth = width;
  ctx.stroke();
}
export function panel(p, resume) {
  const canvas = $('cityPlan'),
    c = canvas.getContext('2d'),
    s = $('destination'),
    t = p.track;
  const wide = () => [1400, -1250, 36],
    core = () => [350, -350, 14];
  let focus = core(),
    pick;
  s.replaceChildren(...t.places.map(([n], i) => new Option(n, i)));
  function draw() {
    const [x, y, k] = focus;
    const proj = (v) => [400 + (v.x - x) / k, 250 - (v.s - y) / k];
    c.fillStyle = '#112232';
    c.fillRect(0, 0, 800, 500);
    for (const a of t.areas) {
      c.beginPath();
      for (let i = 1; i < a.length; i += 2) c.lineTo(...proj({ x: a[i], s: a[i + 1] }));
      c.fillStyle = a[0] === 1 ? '#2079ac' : '#27675c';
      c.fill();
    }
    plot(c, t.edges, proj, 0.97);
    for (const [n, x, s] of t.places) {
      const [a, b] = proj({ x, s });
      if (
        k === 14 &&
        [
          'Plaza Independencia',
          'La Movediza',
          'Campus UNICEN',
          'Dique del Fuerte',
          'El Centinela',
          'Estación Tandil',
          'Cristo de las Sierras',
        ].includes(n)
      ) {
        c.font = 'bold 15px Arial';
        c.lineWidth = 4;
        c.strokeStyle = '#071a28';
        c.strokeText(n, a + 7, b + 5);
        c.fillStyle = 'white';
        c.fillText(n, a + 7, b + 5);
      }
      c.fillStyle = '#ffb23d';
      c.beginPath();
      c.arc(a, b, 4, 0, 7);
      c.fill();
    }
    if (pick.path.length) route(c, pick.path, proj, 4);
    for (const [v, color] of [
      [p, '#d9ff50'],
      [pick.q, '#f54d64'],
    ]) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(...proj(v), 9, 0, 7);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.stroke();
    }
    c.fillStyle = '#091725dc';
    c.fillRect(0, 0, 800, 45);
    c.fillStyle = 'white';
    c.font = 'bold 22px Arial';
    c.fillText(
      (pick.q.e.name || pick.label) +
        '   ·   ' +
        (pick.path.length ? 'GPS disponible' : 'Solo viaje directo'),
      18,
      30,
      640,
    );
    c.fillText('N ↑', 735, 30);
    $('gps').disabled = !pick.path.length;
  }
  function select(label, x, y) {
    const q = locate(x, y);
    pick = { q, label, path: itinerary(locate(p.x, p.s), q) };
    draw();
  }
  s.onchange = () => {
    if (s.value !== 'custom') select(...t.places[+s.value]);
  };
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect(),
      [x, y, k] = focus;
    select(
      'Punto elegido',
      x + (((e.clientX - rect.left) * 800) / rect.width - 400) * k,
      y - (((e.clientY - rect.top) * 500) / rect.height - 250) * k,
    );
    if (s.lastChild.value !== 'custom') s.add(new Option('Punto elegido', 'custom'));
    s.value = 'custom';
  };
  $('extent').onclick = () => {
    focus = focus[2] === 14 ? wide() : core();
    draw();
  };
  $('travel').onclick = () => {
    p.travelPoint = [pick.q.x, pick.q.s];
    t.place(p, ...p.travelPoint);
    resume();
  };
  $('gps').onclick = () => {
    p.route = pick;
    p.recheck = 0;
    resume();
  };
  s.value = '3';
  s.onchange();
}
// Both displays share nearby streets and prebuilt polygons. Keep an extra
// 80 m around the viewport so small movements need no new grid query.
const mapCache = new WeakMap();
function surroundings(track, x, s) {
  let cache = mapCache.get(track);
  if (!cache) {
    const polygons = track.areas.map((a) => {
      const path = new Path2D();
      let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
      for (let i = 1; i < a.length; i += 2) {
        path.lineTo(a[i], a[i + 1]);
        left = Math.min(left, a[i]);
        right = Math.max(right, a[i]);
        bottom = Math.min(bottom, a[i + 1]);
        top = Math.max(top, a[i + 1]);
      }
      path.closePath();
      return { path, left, right, bottom, top, water: a[0] === 1 };
    });
    cache = { polygons, x: Infinity, s: Infinity };
    mapCache.set(track, cache);
  }
  if (Math.abs(x - cache.x) > 80 || Math.abs(s - cache.s) > 80) {
    cache.x = x;
    cache.s = s;
    cache.roads = nearby(x, s, 500);
    cache.visible = cache.polygons.filter((a) =>
      a.left <= x + 500 && a.right >= x - 500 && a.bottom <= s + 500 && a.top >= s - 500);
  }
  return cache;
}

export function drawMap(p, c, w, h) {
  const large = w > 300,
    scale = large ? 0.81 : 0.51,
    cs = Math.cos(p.yaw),
    sn = Math.sin(p.yaw);
  const project = (v) => [
    w / 2 + scale * ((v.x - p.x) * cs - (v.s - p.s) * sn),
    h * 0.67 - scale * ((v.x - p.x) * sn + (v.s - p.s) * cs),
  ];
  c.fillStyle = '#122738';
  c.fillRect(0, 0, w, h);
  const local = surroundings(p.track, p.x, p.s);
  c.save();
  c.translate(w / 2, h * 0.67);
  c.transform(scale * cs, -scale * sn, -scale * sn, -scale * cs, 0, 0);
  c.translate(-p.x, -p.s);
  for (const area of local.visible) {
    c.fillStyle = area.water ? '#2079ac' : '#27675c';
    c.fill(area.path);
  }
  c.restore();
  plot(c, local.roads, project, large ? 5 : 3);
  if (p.route) {
    route(c, p.route.path, project, large ? 9 : 6);
  }
  for (const car of p.traffic) {
    c.beginPath();
    c.arc(...project(car), 3, 0, 7);
    c.fillStyle = '#ffc359';
    c.fill();
  }
  c.fillStyle = '#dcff51';
  c.beginPath();
  c.moveTo(w / 2, h * 0.67 - 15);
  c.lineTo(w / 2 + 10, h * 0.67 + 9);
  c.lineTo(w / 2 - 10, h * 0.67 + 9);
  c.fill();
  c.fillStyle = '#08131fee';
  c.fillRect(0, 0, w, h * 0.18);
  c.font = 'bold ' + (large ? 26 : 16) + 'px Arial';
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.fillText(p.route?.label || p.street || 'Tandil', 9, h * 0.126, w - 18);
}
