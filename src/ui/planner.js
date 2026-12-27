import { $ } from '../core/state.js';
import { nearby, locate } from '../maps/network.js';
// Positive lengths and directed edges. The frontier normally contains only a few city blocks.
export function itinerary(start, goal) {
  if (start.e === goal.e && (goal.u >= start.u || !(start.e.type & 4))) return [start, goal];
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
  let cursor = null, focus = core(),
    pick;
  s.replaceChildren(...t.places.map(([n], i) => new Option(n, i)));
  const base = document.createElement('canvas');
  base.width = canvas.width;
  base.height = canvas.height;
  const backdrop = base.getContext('2d');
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
        (pick.path.length ? 'GPS disponible' : 'Sin ruta vial'),
      18,
      30,
      640,
    );
    c.fillText('N ↑', 735, 30);
    backdrop.drawImage(canvas, 0, 0);
    pointer();
    $('gps').disabled = !pick.path.length;
    $('clearRoute').hidden = !p.route;
  }
  function pointer() {
    if (cursor) {
      c.drawImage(base, 0, 0);
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cursor.x, cursor.y, 11, 0, 7);
      c.moveTo(cursor.x - 17, cursor.y);
      c.lineTo(cursor.x + 17, cursor.y);
      c.moveTo(cursor.x, cursor.y - 17);
      c.lineTo(cursor.x, cursor.y + 17);
      c.stroke();
    }
  }
  function select(label, x, y) {
    const q = locate(x, y);
    pick = { q, label, path: itinerary(locate(p.x, p.s), q) };
    draw();
  }
  function activate() {
    p.route = pick;
    p.recheck = 0;
    $('clearRoute').hidden = false;
  }
  s.onchange = () => {
    cursor = null;
    if (s.value !== 'custom') select(...t.places[+s.value]);
  };
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    mark((e.clientX - rect.left) * 800 / rect.width, (e.clientY - rect.top) * 500 / rect.height);
  };
  function mark(u, v) {
    cursor = null;
    const [x, y, k] = focus;
    select('Punto elegido', x + (u - 400) * k, y - (v - 250) * k);
    if (s.lastChild.value !== 'custom') s.add(new Option('Punto elegido', 'custom'));
    s.value = 'custom';
    // A click sets a waypoint even if the road graph has no connected path.
    pick.custom = true;
    pick.label = pick.q.e.name || 'Punto elegido';
    activate();
  };
  $('extent').onclick = () => {
    cursor = null;
    focus = focus[2] === 14 ? wide() : core();
    draw();
  };
  $('travel').onclick = () => {
    if (cursor) mark(cursor.x, cursor.y);
    p.travelPoint = [pick.q.x, pick.q.s];
    t.place(p, ...p.travelPoint);
    resume();
  };
  $('gps').onclick = () => {
    if (cursor) mark(cursor.x, cursor.y);
    else activate();
    resume();
  };
  $('clearRoute').onclick = () => {
    p.route = null;
    resume();
  };
  if (p.route?.custom) {
    s.add(new Option('Punto elegido', 'custom'));
    s.value = 'custom';
    pick = p.route;
    draw();
  } else {
    const active = t.places.findIndex(([label]) => label === p.route?.label);
    s.value = String(active < 0 ? 3 : active);
    s.onchange();
  }
  return {
    move(dx, dy) {
      const [x, y, k] = focus;
      cursor ??= { x: 400 + (p.x - x) / k, y: 250 - (p.s - y) / k };
      cursor.x = Math.max(1, Math.min(799, cursor.x + dx));
      cursor.y = Math.max(46, Math.min(499, cursor.y + dy));
      pointer();
    },
    choose() {
      if (cursor) mark(cursor.x, cursor.y);
      else activate();
      resume();
    },
  };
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

// The target lies on the heading-up map, or on a ray from the truck
// to its off-screen location. Keep the marker clear of the title strip.
export function waypoint(x, y, w, h) {
  const cx = w / 2, cy = h * 0.67, dx = x - cx, dy = y - cy;
  const margin = w > 300 ? 26 : 17;
  const k = Math.min(1, dx ? (cx - margin) / Math.abs(dx) : Infinity,
    dy < 0 ? (cy - h * 0.18 - margin) / -dy : dy ? (h - cy - margin) / dy : Infinity);
  return { x: cx + dx * k, y: cy + dy * k, outside: k < 1, angle: Math.atan2(dy, dx) };
}

function destination(c, point, w, h) {
  const pin = waypoint(point[0], point[1], w, h);
  c.save();
  c.translate(pin.x, pin.y);
  const size = w > 300 ? 1 : 0.64;
  c.scale(size, size);
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  c.fillStyle = '#ff355c';
  c.beginPath();
  if (pin.outside) {
    c.rotate(pin.angle);
    c.moveTo(20, 0);
    c.lineTo(-14, -15);
    c.lineTo(-8, 0);
    c.lineTo(-14, 15);
  } else {
    c.arc(0, 0, 14, 0, Math.PI * 2);
  }
  c.closePath();
  c.fill();
  c.stroke();
  if (!pin.outside) {
    c.beginPath();
    c.arc(0, 0, 5, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
  }
  c.restore();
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
  if (p.route) destination(c, project(p.route.q), w, h);
  c.fillStyle = '#08131fee';
  c.fillRect(0, 0, w, h * 0.18);
  c.font = 'bold ' + (large ? 26 : 16) + 'px Arial';
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.fillText(p.route?.label || p.street || 'Tandil', 9, h * 0.126, p.route ? w * 0.65 : w - 18);
  if (p.route) {
    const metres = Math.hypot(p.route.q.x - p.x, p.route.q.s - p.s);
    c.save();
    c.textAlign = 'right';
    c.fillStyle = '#ff9aac';
    const value = metres >= 1000 ? (metres / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(metres) + ' m';
    c.fillText(value, w - 9, h * 0.126, w * 0.28);
    c.restore();
  }
}
