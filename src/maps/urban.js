import { resolveContact } from '../vehicle/contact.js';
import { resolveParking } from './parking.js';
import { isRoute, shoulderInset } from './roadProfile.js';
import { km, areas } from '../../assets/streets.js';
import { reliefAt } from './wear.js';
import { nearby, height, gradient, locate, nearest, edges } from './network.js';
import { drive } from '../vehicle/urbanTraffic.js';
import { itinerary, panel, drawMap } from '../ui/planner.js';
export const places = [
  ['Plaza Independencia', -111, -47],
  ['Municipalidad', 38, -157],
  ['Parque Independencia', -97, -1383],
  ['Dique del Fuerte', 823, -1873],
  ['La Movediza', -2872, 2232],
  ['Monte Calvario', -1353, 15],
  ['El Centinela', -3138, -2312],
  ['Estación Tandil', 37, 1905],
  ['Villa Italia', -214, 2704],
  ['Terminal', 1739, 803],
  ['Campus UNICEN', 4859, 641],
  ['Cerro del Libertador', 1570, -569],
  ['Cristo de las Sierras', 2007, -5058],
  ['Hipódromo', 2161, 2943],
  ['Parque Norte', 723, 2430],
  ['La Elena', -3781, 198],
  ['Camino de los Pioneros', -173, -4019],
];
export function place(p, x, s, align = false) {
  const q = locate(x, s),
    { e } = q;
  const dir = align && !(e.type & 4) && Math.sin(p.yaw) * e.dx + Math.cos(p.yaw) * e.ds < 0 ? -1 : 1;
  p.x = q.x + dir * e.ds * 1.75;
  p.s = q.s - dir * e.dx * 1.75;
  p.yaw = p.angle = Math.atan2(e.dx * dir, e.ds * dir);
  p.street = e.name || 'Camino sin nombre';
  p.ground = contact(p.x, p.s);
  p.reverseDelay = 0;
  p.boosting = p.braking = false;
  p.slip = p.bounce = p.rollRate = p.pitchRate = p.accel = 0;
  p.notice = '';
  p.until = 0;
  p.v =
    p.angular =
    p.lateral =
    p.steer =
    p.wheelAngle =
    p.hit =
    p.shift =
    p.roll =
    p.pitch =
    p.heave =
      0;
  p.engineLoad = p.spin = 0;
  p.wheelTravel = [0, 0, 0, 0];
  p.wheelVelocity = [0, 0, 0, 0];
  p.previousGear = p.gearNow = 1;
  p.started = false;
  p.keys = {};
  p.traffic = [];
  p.vehicleImpact = null;
  p.route = null;
  p.rpm = 820;
}
const surfaces = [
  { nombre: 'Asfalto', hasta: 5, agarre: 1.03, resistencia: 0.19, pico: 0.12 },
  { nombre: 'Tierra', hasta: 7, agarre: 0.73, resistencia: 0.85, pico: 0.17 },
  { nombre: 'Vereda', hasta: 9, agarre: 0.62, resistencia: 1.2, pico: 0.2 },
];
// Blend the sealed margin into loose gravel without changing the driving bounds.
const shoulder = Array.from({ length: 17 }, (_, i) => ({
  nombre: 'Banquina',
  agarre: surfaces[0].agarre - 0.34 * i / 16,
  resistencia: surfaces[0].resistencia + 0.68 * i / 16,
  pico: surfaces[0].pico + 0.05 * i / 16,
}));
function contact(x, s) {
  const q = nearest(x, s);
  if (q && isRoute(q.e)) {
    const distance = q.d - (q.e.width - shoulderInset);
    if (distance > 0) return shoulder[Math.min(16, Math.round(distance * 8))];
  }
  return !q || q.d > q.e.width ? surfaces[2] : surfaces[q.e.type & 8 ? 1 : 0];
}
// Reuse the local street list for the four wheel contacts and nearby steps.
let localRoads, centerX, centerS;
function wheelRelief(x, s) {
  if (!localRoads || Math.abs(x - centerX) > 10 || Math.abs(s - centerS) > 10) {
    localRoads = nearby(x, s, 22);
    centerX = x;
    centerS = s;
  }
  const q = nearest(x, s, localRoads);
  if (!q || q.d > q.e.width || q.u === 0 || q.u === q.e.len) return 0;
  return reliefAt(q.e, q.u, (x - q.x) * q.e.ds - (s - q.s) * q.e.dx);
}
function constrain(p) {
  for(const car of p.traffic) resolveContact(p,car);
  const roads=nearby(p.x,p.s,22);
  // A parked vehicle may belong to the other edge at a junction.
  for(const edge of roads) resolveParking(p,edge);
  const q = nearest(p.x, p.s,roads);
  if (!q) {
    place(p, p.x, p.s);
    return;
  }
  p.street = q.e.name || 'Camino sin nombre';
  if (p.route && p.trafficTime > (p.recheck || 0)) {
    p.recheck = p.trafficTime + 1;
    let best = Infinity,
      k = 0;
    p.route.path.forEach((v, i) => {
      const d = (v.x - p.x) ** 2 + (v.s - p.s) ** 2;
      if (d < best) {
        best = d;
        k = i;
      }
    });
    if (k > 1) p.route.path.splice(0, k - 1);
    if (!p.route.path.some((n) => n === q.e.a || n === q.e.b)) {
      const revised = p.track.itinerary(q, p.route.q);
      if (revised.length) p.route.path = revised;
    }
  }
  const max = q.e.width + 1.35;
  if (q.d <= max) return;
  p.x = q.x + ((p.x - q.x) * max) / q.d;
  p.s = q.s + ((p.s - q.s) * max) / q.d;
  if (Math.abs(p.v) > 3 && !p.hit) {
    p.hit = 0.22;
    p.collisions++;
  }
  p.v *= -0.18;
  p.lateral = 0;
}
export const city = {
  id: 'ciudad',
  nombre: 'Tandil · Ciudad',
  km,
  urban: true,
  bioma: {
    nombre: 'Buenos Aires',
    semilla: 596,
    niebla: 0xd0c4b4,
    densidad: 0.0024,
    sol: 0xffe5c1,
    pasto: 0xa0a677,
  },
  terreno: () => 0,
  ruta: () => 0,
  superficies: surfaces,
  spawns: { jugador: { s: 0, offset: 0 }, rival: { s: 0, offset: 0 } },
  checkpoints: [1],
  height,
  gradient,
  place,
  drive,
  contact,
  wheelRelief,
  constrain,
  places,
  areas,
  edges,
  itinerary,
  panel,
  drawMap,
};
