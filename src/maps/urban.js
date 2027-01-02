import { resolveContact } from '../vehicle/contact.js';
import { resolveParking } from './parking.js';
import { isRoute, shoulderInset, roadProfile } from './roadProfile.js';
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
  ['Pinto y Rodríguez', 55, 38],
  ['Paseo 9 de Julio · Centro comercial', 208, 137],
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
  p.brakePressure = 0;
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
  p.terrainOffsets = null;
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
  { nombre: 'Vereda', hasta: 9, agarre: 0.87, resistencia: 0.29, pico: 0.14 },
];
const grass={ nombre:'Pasto', agarre:.49, resistencia:1.08, pico:.23 };
// Blend the sealed margin into loose gravel without changing the driving bounds.
const shoulder = Array.from({ length: 17 }, (_, i) => ({
  nombre: 'Banquina',
  agarre: surfaces[0].agarre - 0.34 * i / 16,
  resistencia: surfaces[0].resistencia + 0.68 * i / 16,
  pico: surfaces[0].pico + 0.05 * i / 16,
}));
// Cache the neighbourhood, never a single street. At a junction use the
// widest overlapping road so the kerb does not cut across a through lane.
let localRoads, centerX, centerS;
function roadAt(x,s) {
  if(!localRoads || Math.abs(x-centerX)>10 || Math.abs(s-centerS)>10) {
    localRoads=nearby(x,s,24);
    centerX=x;
    centerS=s;
  }
  return nearest(x,s,localRoads,true);
}
function contact(x,s) {
  const q=roadAt(x,s);
  if(!q) return grass;
  const margin=q.d-q.e.width;
  if(isRoute(q.e) && margin<=2.5) {
    const distance=margin+shoulderInset;
    if(distance>0) return shoulder[Math.min(16,Math.round(distance*8))];
  }
  if(margin<=0) return surfaces[q.e.type&8 ? 1 : 0];
  if(margin<=(q.e.paseo ? 4.25 : 3) && roadProfile(q.e).urban) return surfaces[2];
  return grass;
}
// Round the 14 cm kerb over the tyre contact arc. Its concrete strip
// is 25 cm wide. Leave the breaks at each junction open for crossing.
function kerb(q) {
  if(!q || Math.abs(q.d-q.e.width-.13)>.43) return 0;
  const {urban,start,end}=roadProfile(q.e);
  if(!urban || q.e.len<5 || q.u<=(start?start+3.5:0) ||
    q.e.len-q.u<=(end?end+3.5:0)) return 0;
  const gap=Math.max(0,Math.abs(q.d-q.e.width-.13)-.125);
  return Math.max(0,Math.sqrt(.382**2-gap**2)-.242);
}
function wheelRelief(x,s) {
  const q=roadAt(x,s);
  const lip=kerb(q);
  if(lip) return lip;
  if(!q || q.d>q.e.width) {
    if(q && q.d<=q.e.width+3) return 0;
    return .022*Math.sin(x*1.7+s*.8)+.013*Math.sin(s*3.1-x*.7);
  }
  if(q.u===0 || q.u===q.e.len) return 0;
  return reliefAt(q.e,q.u,(x-q.x)*q.e.ds-(s-q.s)*q.e.dx);
}
function constrain(p) {
  for(const car of p.traffic) resolveContact(p,car);
  for(const solid of p.obstacles || []) resolveContact(p,solid,true);
  // Outer extent of the elevation grid. Keep tangential speed at its edge.
  const x=Math.max(-6597,Math.min(9397,p.x)), s=Math.max(-9197,Math.min(7797,p.s));
  if(x!==p.x || s!==p.s) {
    const a=Math.sin(p.yaw), b=Math.cos(p.yaw);
    const vx=x===p.x ? p.v*a+p.lateral*b : 0, vs=s===p.s ? p.v*b-p.lateral*a : 0;
    p.x=x; p.s=s; p.v=a*vx+b*vs; p.lateral=b*vx-a*vs;
  }
  const roads=nearby(p.x,p.s,22);
  // A parked vehicle may belong to the other edge at a junction.
  for(const edge of roads) resolveParking(p,edge);
  const q = nearest(p.x, p.s,roads);
  if (!q || q.d>q.e.width+3) {
    p.street = "Fuera de camino";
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
