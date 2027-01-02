import assert from 'node:assert/strict';
import { axles, halfTrack, tireRadius, tireWidth } from '../src/vehicle/dimensions.js';
assert(Math.abs(axles[1] - axles[0] - 3.097) < 1e-9);
assert(Math.abs(tireRadius - 0.3816) < 1e-9);
assert(2 * halfTrack + tireWidth <= 1.954);

import { createState } from '../src/core/state.js';
import { maps, resolveMap } from '../src/maps/registry.js';
assert.equal(maps.length, 1, 'the game exposes one fixed driving location');
assert.equal(maps[0].id, 'ciudad', 'Tandil city is the single continuous world');
import { dique } from '../src/maps/dique.js';
import { step, reset, recover, shiftGear } from '../src/vehicle/physics.js';
import { axleGrip, lateralReserve, springStep, wheelSuspensionStep, dieselTorque, engineRpm, dampedFollow } from '../src/vehicle/realism.js';

assert(axleGrip(0.7, 1) + axleGrip(0.3, 1) < 2 * axleGrip(0.5, 1));
assert.equal(lateralReserve(0, 5), 1);
assert(Math.abs(lateralReserve(5, 5) - Math.sqrt(0.065)) < 1e-12);
assert(dieselTorque(2200) > dieselTorque(900));
assert(dieselTorque(2200) > dieselTorque(4500));
assert(dieselTorque(2200) <= 1 && dieselTorque(2200) > 0.95);
assert.equal(engineRpm(0, 35), 820);
assert(dampedFollow(0, 1, 1 / 60, 12) > 0 && dampedFollow(0, 1, 1 / 60, 12) < 1);
assert.equal(dampedFollow(0, 1, 0, 12), 0);
assert(dampedFollow(0, 1, 1 / 30, 12) > dampedFollow(0, 1, 1 / 120, 12), 'cabin response remains time-step aware');
assert(engineRpm(30, 35) > engineRpm(30, 65), 'shorter gear spins the engine faster at the same road speed');
assert(engineRpm(500, 35) <= 4600);

const fourWheel = wheelSuspensionStep([0, 0, 0, 0], [0, 0, 0, 0], [0.08, 0, 0, 0], 1 / 120);
assert.equal(fourWheel.travel.length, 4);
assert(fourWheel.travel[0] > fourWheel.travel[1], 'each wheel has its own suspension response');
assert(fourWheel.travel.every(Number.isFinite) && Number.isFinite(fourWheel.roll + fourWheel.pitch + fourWheel.heave));
const settledSpring = springStep(0, 0, 0.05, 1 / 120, 82, 13, 0.085);
assert(settledSpring[0] > 0 && settledSpring[0] < 0.05);
let springPosition = 0, springVelocity = 0;
for (let i = 0; i < 1200; i++)
  [springPosition, springVelocity] = springStep(springPosition, springVelocity, 0, 1 / 120, 82, 13, 0.085);
assert(Math.abs(springPosition) < 1e-5 && Math.abs(springVelocity) < 1e-4);
const limitedSpring = springStep(0.084, 2, 0.2, 1 / 30, 90, 4, 0.085);
assert(Math.abs(limitedSpring[0]) <= 0.085 && limitedSpring.every(Number.isFinite));


{
  const t = resolveMap(dique),
    p = createState();
  p.track = t;
  p.racing = false;
  reset(p);
  assert.equal(t.openWorld, true);
  p.started = true;
  p.traffic = [];
  p.s = t.end + 12;
  p.x = t.road(p.s) + 1.65;
  p.yaw = Math.atan(t.slope(p.s));
  p.v = 8;
  p.keys = {};
  step(p, 1 / 120);
  assert(p.s > t.end, 'free drive continues beyond the race finish');

  p.s = 100;
  p.x = t.road(p.s) + t.limit + 1;
  p.yaw = Math.atan(t.slope(p.s));
  p.v = 0;
  p.lateral = 0;
  p.hit = 0;
  step(p, 1 / 120);
  assert(p.x - t.road(p.s) > t.limit - 1, 'free drive can leave the asphalt without a map clamp');

  p.s = 1600;
  p.x = t.road(p.s) + t.collisionEdges.right + 0.5;
  p.yaw = Math.atan(t.slope(p.s)) + Math.PI / 2;
  p.v = 10;
  p.lateral = 0;
  p.hit = 0;
  const previousCollisions = p.collisions;
  step(p, 1 / 120);
  assert(p.collisions > previousCollisions, 'the lakeside guardrail produces a real collision');
  assert(p.x - t.road(p.s) <= t.collisionEdges.right + 0.001, 'the guardrail blocks further passage');
}
for (const map of [dique]) {
  const p = createState(),
    t = resolveMap(map);
  p.track = t;
  p.racing = false;
  reset(p);
  const run = (n) => {
    for (let i = 0; i < n; i++) step(p, 1 / 120);
  };
  p.keys.KeyW = true;
  run(120);
  assert.equal(p.gearNow, 1);
  assert.equal(p.shift, 0);
  p.options.manual = true;
  shiftGear(p, 1);
  run(50);
  assert.equal(p.gearNow, 2);
  p.keys.ShiftLeft = true;
  run(80);
  assert(p.boost < 1);
  for (const [i, a] of t.superficies.entries()) {
    p.x = t.road(p.s) + (a.hasta + (t.superficies[i - 1]?.hasta ?? 0)) / 2;
    run(1);
    assert.equal(p.ground, a);
  }
  p.s = t.end;
  recover(p);
  run(5);
  assert(!p.done);
  p.racing = true;
  p.options.manual = false;
  reset(p);
  p.s = t.checkpoints[0];
  p.x = t.road(p.s) + 15;
  p.keys.KeyW = true;
  run(1);
  assert.equal(p.splits.length, 0);
  assert(p.s < t.checkpoints[0]);
  assert(p.time > 2);
  reset(p);
  // Simple feedback driver uses preview and digital inputs only.
  let worst = 0;
  for (let i = 0; i < 50000 && !p.done; i++) {
    const look = 9 + p.v * 0.65;
    const error = Math.atan2(t.road(p.s + look) + 1.6 - p.x, look) - p.yaw - p.angular * 0.115;
    p.keys = { KeyW: p.v < 32, KeyA: error < -0.009, KeyD: error > 0.009 };
    run(1);
    worst = Math.max(worst, Math.abs(p.x - t.road(p.s)));
    assert(Number.isFinite(p.v + p.s + p.x + p.yaw + p.foe));
  }
  console.log(t.nombre, p.done, p.time, p.foe, p.splits.length, worst);
  assert(p.done && p.foe > 0);
  assert.equal(p.splits.length, t.checkpoints.length);
}

// Profiles independent of FPS adaptation, including very large desktops.
import { dimensions } from '../src/core/quality.js';
import { compatible, controls } from '../src/core/bindings.js';
import { spawnTraffic, moveTraffic } from '../src/vehicle/traffic.js';
assert.deepEqual(dimensions(1920, 1080, 1, 3, 704, 8192), [3840, 2160]);
assert.deepEqual(dimensions(1920, 1080, 1, 3, 1536, 8192), [3840, 2160]);
const [width, height] = dimensions(7680, 4320, 2, 3, 704, 8192);
assert(width * height <= 16777216 && width <= 8192);
const pad = { mapping:'standard', id:'Test', axes:[0.08,0], buttons:Array(17).fill({value:0, pressed:false}) };
assert(compatible(pad));
assert(!compatible({...pad, mapping:''}));
assert(!compatible({...pad, id:'Driving Force Wheel'}));
assert.equal(controls(pad).turn, 0);
pad.buttons[7] = {value:1, pressed:true};
assert.equal(controls(pad).gas, 1);
for (const map of [dique]) {
  const t = resolveMap(map);
  const p = createState();
  p.track = t;
  p.racing = false;
  reset(p);
  const outbound = p.traffic.find((c) => c.dir === 1 && c.s > 0);
  const inbound = p.traffic.find((c) => c.dir === -1 && c.s > 0);
  const starts = [outbound.s, inbound.s];
  for (let i = 0; i < 120; i++) step(p, 1 / 120);
  assert(outbound.s > starts[0] && inbound.s < starts[1] && p.time === 0);
  p.started = true;
  p.s = 100;
  p.x = t.road(p.s) + outbound.offset;
  p.v = 30;
  outbound.s = p.s + 5;
  moveTraffic(p, 1 / 120);
  assert.equal(p.collisions, 1);
  assert(p.v <= outbound.speed && outbound.s - p.s >= 5.25);
  assert.equal(spawnTraffic(t, true).length > 0, t.traffic.duringRace);
}
console.log('OK: Ultra, analog axes, traffic, contacts');

{
  const p = createState();
  p.track = resolveMap(maps[0]);
  reset(p);
  assert.equal(p.options.manual, true);
  assert.equal(p.options.panorama, true);
  p.options.manual = true;
  assert.equal(p.options.view, 3, 'cockpit view remains the default interior');
  assert.equal(p.engineLoad, 0);
  for (let g = 2; g <= 6; g++) {
    shiftGear(p, 1);
    assert.equal(p.gearNow, g);
    for (let i = 0; i < 31; i++) step(p, 1 / 120);
  }
  shiftGear(p, 1);
  assert.equal(p.gearNow, 6);
  p.v = 55;
  shiftGear(p, -4);
  assert.equal(p.gearNow, 6);
  p.options.manual = false;
  shiftGear(p, 2);
  assert.equal(p.gearNow, 8);
  p.options.manual = true;
  step(p, 1 / 120);
  assert.equal(p.gearNow, 6);
  console.log('OK: six-speed manual, downshift lock, automatic switch');
}

import { city } from '../src/maps/urban.js';
import { locate, nearest } from '../src/maps/network.js';
import { itinerary } from '../src/ui/planner.js';
{
  const p = createState();
  p.track = resolveMap(city);
  reset(p);
  const start = locate(p.x, p.s);
  assert.equal(start.e.name, 'General Pinto');
  for (const [name, x, s] of city.places) {
    const goal = locate(x, s),
      path = itinerary(start, goal);
    assert(path.length > 1, name);
    for (let i = 1; i < path.length - 2; i++)
      assert(
        path[i].links.some((l) => l.to === path[i + 1]),
        name,
      );
    city.place(p, x, s);
    assert(nearest(p.x, p.s).d < 2);
    assert(Number.isFinite(city.height(p.x, p.s) + city.gradient(p.x, p.s, p.yaw)));
  }
  reset(p);
  p.keys.KeyW = true;
  for (let i = 0; i < 740; i++) step(p, 1 / 120);
  assert(Math.hypot(p.x - start.x, p.s - start.s) > 27);
  assert(p.traffic.length > 0);
  assert(city.km > 950);
  console.log('OK: urban network, traffic, directed routes to', city.places.length, 'destinations');
}

import { engineBraking, manualCoupling } from '../src/vehicle/realism.js';
assert.equal(typeof city.drawMap, 'function', 'both navigation displays require the urban map');
assert.equal(manualCoupling(0.24), 0);
assert.equal(manualCoupling(0.08), 0);
assert.equal(manualCoupling(0.04), 0.5);
assert.equal(manualCoupling(0), 1);
assert.equal(engineBraking(820, 1, 0), 0);
assert.equal(engineBraking(3000, 2, 1), 0);
assert(engineBraking(3000, 2, 0) > engineBraking(3000, 5, 0));
{
  const coast = (gear, shift = 0) => {
    const p = createState();
    p.track = resolveMap(city);
    reset(p);
    p.options.manual = true;
    p.v = 8;
    p.started = true;
    p.gearNow = gear;
    p.shift = shift;
    step(p, 1 / 120);
    return p;
  };
  const first = coast(1), third = coast(3), open = coast(1, 0.2);
  assert(first.v < third.v && third.v < open.v);
  assert.equal(Math.abs(open.accel), 0);
  first.engineLoad = first.spin = 1;
  city.place(first, ...city.places[3].slice(1));
  assert.equal(first.street, 'Avenida Doctor Osvaldo Zarini');
  assert.equal(first.engineLoad + first.spin, 0);
  console.log('OK: manual overrun, clutch take-up, Dique arrival and reset');
}

import { roadProfile } from '../src/vehicle/realism.js';
{
  const ramp = { height: (x, s) => 40 + 0.18 * x - 0.12 * s };
  for (const heading of [0, Math.PI / 2, -0.73, Math.PI]) {
    const profile = roadProfile(ramp, 18, -9, heading);
    assert(profile.offsets.every((d) => Math.abs(d) < 1e-10));
    assert(Math.abs(profile.curvature) < 1e-10);
  }
  const crest = { height: (x) => -0.01 * x * x };
  assert(roadProfile(crest, 0, 0, Math.PI / 2).curvature < -0.019);
  assert.equal(Math.abs(roadProfile(crest, 0, 0, 0).curvature), 0);
  console.log('OK: no spring preload on planar slopes, directional crest response');
}

import { headway } from '../src/render/cabin/assistance.js';
{
  const lead = { x: 0, s: 24.9, yaw: 0 };
  const driver = { x: 0, s: 0, yaw: 0, v: 10, track: city, traffic: [lead] };
  assert.equal(headway(driver), 2);
  driver.traffic.push({ ...lead, s: 14.9 });
  assert.equal(headway(driver), 1);
  driver.traffic = [{ ...lead, x: 3 }, { ...lead, s: -6 }, { ...lead, yaw: Math.PI }];
  assert.equal(headway(driver), null);
  driver.yaw = Math.PI / 2;
  driver.traffic = [{ x: 14.9, s: 0, yaw: driver.yaw }];
  assert.equal(headway(driver), 1);
  driver.v = -5;
  assert.equal(headway(driver), null);
  driver.v = 0;
  assert.equal(headway(driver), null);
  console.log('OK: headway, crossing directions, adjacent lanes, reverse and stop');
}

import { waypoint } from '../src/ui/planner.js';
for (const [w, h] of [[300, 200], [512, 300]]) {
  const close = waypoint(0.6 * w, 0.4 * h, w, h);
  assert(!close.outside && close.x === 0.6 * w && close.y === 0.4 * h);
  for (const [x, y] of [[-900, 0], [2000, 0], [0, -5000], [w/2, 5000]]) {
    const edge = waypoint(x, y, w, h);
    assert(edge.outside && edge.x > 0 && edge.x < w && edge.y > h * .18 && edge.y < h);
    const cross = (edge.x - w / 2) * (y - h * .67) - (edge.y - h * .67) * (x - w / 2);
    assert(Math.abs(cross) < 1e-6, 'offscreen pointer stays on bearing');
  }
}
console.log('OK: GPS pins and edge bearings on both displays');

import { roadProfile as markings, shoulderInset } from '../src/maps/roadProfile.js';
{
  const q = locate(-4300, 4286);
  assert.equal(q.e.name, 'Ruta Nacional 226');
  assert.equal(markings(q.e).route, true);
  const at = d => city.contact(q.x + q.e.ds * d, q.s - q.e.dx * d);
  const edge = q.e.width - shoulderInset;
  const asphalt = at(edge - 0.1), margin = at(edge + 0.6), loose = at(edge + 2);
  assert.equal(asphalt.nombre, 'Asfalto');
  assert.equal(margin.nombre, 'Banquina');
  assert(asphalt.agarre > margin.agarre && margin.agarre > loose.agarre);
  assert(asphalt.resistencia < margin.resistencia && margin.resistencia < loose.resistencia);
  for (const e of city.edges) {
    const r = markings(e);
    if (r.crossingA || r.crossingB) {
      assert(!r.route && !r.dirt && e.len > r.start + r.end + 13);
      if (r.crossingA) assert(r.start > e.a.span);
      if (r.crossingB) assert(r.end > e.b.span);
    }
    if (e.type & 4) assert.notEqual(r.axis, 'yellow');
    if (r.dirt) assert.equal(r.axis, null);
  }
  console.log('OK: RN 226 shoulder grip, junction clearance and lane markings');
}

{
  const p = createState();
  p.track = resolveMap(city);
  reset(p);
  p.pad = { active: true, turn: 0, gas: 1, brake: 0 };
  for (let i = 0; i < 360; i++) step(p, 1 / 120);
  assert.equal(p.gearNow, 1, 'RT cannot change gears by itself');
  p.pad.gas = 0;
  p.pad.brake = 1;
  for (let i = 0; i < 500 && p.v > 0; i++) step(p, 1 / 120);
  assert.equal(p.v, 0);
  for (let i = 0; i < 30; i++) step(p, 1 / 120);
  assert.equal(p.v, 0, 'LT holds at zero before reverse');
  for (let i = 0; i < 60; i++) step(p, 1 / 120);
  assert(p.v < 0, 'LT selects reverse after the hold');
  console.log('OK: manual hold, brake to stop and held LT reverse');
}

{
  const p = createState();
  p.track = resolveMap(city);
  reset(p);
  p.v = 9.2;
  p.started = true;
  shiftGear(p, 1);
  step(p, 1 / 120);
  assert.equal(p.previousGear, 1);
  assert.equal(p.gearNow, 2);
  assert(p.gearHighlight > 0);
  for (let i = 0; i < 150; i++) step(p, 1 / 120);
  assert.equal(p.gearHighlight, 0);
  console.log('OK: manual M1 to M2 highlight');
}

import { wear, reliefAt } from '../src/maps/wear.js';
{
  const e = locate(0, 0).e;
  const surface = wear(e);
  assert.equal(e.name, 'General Pinto');
  assert.deepEqual(surface, wear({ ...e }), 'same repairs after a tile reload');
  assert(surface.patches.length > 0);
  for (const patch of surface.patches) {
    const u = patch.x + patch.length / 2;
    assert(patch.x > surface.from && patch.x + patch.length <= surface.to);
    assert(Math.abs(patch.depth) <= .025);
    assert.equal(reliefAt(e, u, patch.y), patch.depth);
    assert.equal(reliefAt(e, u, patch.y + patch.width / 2 + .2), 0);
    const x = e.a.x + e.dx * u + e.ds * patch.y;
    const s = e.a.s + e.ds * u - e.dx * patch.y;
    assert.equal(city.wheelRelief(x, s), patch.depth);
    // Centre the front right tyre on this repair. Chassis slope must not change.
    const cx = x - e.ds * halfTrack + e.dx * axles[0];
    const cs = s + e.dx * halfTrack + e.ds * axles[0];
    const yaw = Math.atan2(e.dx, e.ds);
    const contact = roadProfile(city, cx, cs, yaw);
    const bare = roadProfile({ height: city.height }, cx, cs, yaw);
    assert.equal(contact.curvature, bare.curvature);
    assert(Math.abs(contact.offsets[1] - bare.offsets[1] - patch.depth) < 1e-8);
    assert(Math.abs(contact.offsets[0] - bare.offsets[0]) < 1e-8);
  }
  const dirt = city.edges.find(e => e.type & 8);
  assert.equal(wear(dirt).patches.length, 0);
  assert(Math.abs(reliefAt(dirt, 12, 1)) <= .02);
  console.log('OK: stable road repairs, individual tyre contact and unchanged grade');
}

import { parking, resolveParking } from '../src/maps/parking.js';
{
  const street = locate(0, 0).e;
  assert(parking(street).length > 0);
  assert.deepEqual(parking(street), parking({ ...street }));
  assert.equal(parking(locate(-4300, 4286).e).length, 0);
  for (const car of parking(street)) {
    assert(car.u >= markings(street).start + 10 && car.u <= street.len - markings(street).end - 10);
    const p = { x: car.x - car.dx*4.4, s: car.s - car.ds*4.4, yaw: Math.atan2(car.dx, car.ds),
      v: 6, lateral: 0, hit: 0, collisions: 0 };
    if (car === parking(street)[0]) {
      resolveParking(p, street);
      assert(p.v < 0 && p.collisions === 1);
    }
    // Check both sides, below and above the 2 m/s restitution threshold.
    // Tangential friction removes 22% of the normal impulse in these cases.
    for (const sign of [-1, 1]) {
      for (const [speed, rebound] of [[1.5, 0], [3, .195]]) {
        const side = { ...p, x: car.x + sign*1.8*car.ds, s: car.s - sign*1.8*car.dx,
          v: 4, lateral: -sign*speed, hit: 0, collisions: 0 };
        resolveParking(side, street);
        assert(Math.abs(side.lateral - sign*rebound) < 1e-8);
        assert(Math.abs(side.v - (4 - .22*(speed + rebound))) < 1e-8);
        assert.equal(side.collisions, 1);
        const after = { ...side };
        resolveParking(side, street);
        assert.deepEqual(side, after, 'separated vehicles must not receive a second impulse');
      }
    }
    const lane = { ...p, x: car.x + 3*car.ds, s: car.s - 3*car.dx, v: 9 };
    resolveParking(lane, street);
    assert.equal(lane.v, 9);
  }
  console.log('OK: parking clearance, repeatable placement and collisions');
}

import { obstacle, resolveContact } from '../src/vehicle/contact.js';
{
  const p=createState();
  p.track={ ...resolveMap(city), drive() {} };
  reset(p);
  const q=locate(-111,-47), {dx,ds,width}=q.e;
  const across=d=>[q.x+ds*d,q.s-dx*d];
  assert.equal(city.contact(...across(0)).nombre,'Asfalto');
  assert.equal(city.contact(...across(width+1.8)).nombre,'Vereda');
  assert.equal(city.contact(...across(width+5)).nombre,'Pasto');
  assert(Math.abs(city.wheelRelief(...across(width+.13))-.14)<1e-5);
  p.yaw=Math.atan2(ds,-dx);
  [p.x,p.s]=across(0);
  p.v=4;
  p.keys.KeyW=true;
  let front=0,rear=0;
  for(let i=0;i<250;i++) {
    step(p,1/120);
    if(!front && p.terrainOffsets[0]>.1) front=i;
    if(!rear && p.terrainOffsets[2]>.1) rear=i;
  }
  assert(front>0 && rear>front);
  assert(p.v>0 && p.ground.nombre==='Pasto' && p.collisions===0);
  assert((p.x-q.x)*ds-(p.s-q.s)*dx>12);
  p.yaw+=Math.PI;
  for(let i=0;i<300 && p.ground.nombre!=='Asfalto';i++) step(p,1/120);
  assert.equal(p.ground.nombre,'Asfalto');
  p.x=9000; p.s=7000; p.v=8;
  city.constrain(p);
  assert.deepEqual([p.x,p.s,p.v,p.street],[9000,7000,8,'Fuera de camino']);
  recover(p,true);
  assert(nearest(p.x,p.s).d<2 && p.v===0);
  // Offset the impact far from the centre of a long facade.
  const wall=obstacle(0,0,1,0,30,10);
  Object.assign(p,{x:12,s:-7.5,yaw:0,v:7,lateral:2});
  assert.equal(resolveContact(p,wall,true),'body');
  assert(p.s<=-7.675 && p.v<=0 && p.lateral>0);
  assert.equal(resolveContact(p,wall,true),undefined);
  console.log('OK: curb axle sequence, grass, return, free terrain, recovery and glancing wall impact');
}

// Flat test strip with the same surfaces as Tandil, no traffic or gradient.
function brakeRun(surface) {
  const p=createState(), grass=city.contact(9000,7000);
  p.track={...resolveMap(city),drive(){},gradient:()=>0,height:()=>0,
    wheelRelief:()=>0,constrain(){},
    contact:x=>surface==='grass'||(surface==='split'&&x>0)?grass:city.superficies[0]};
  reset(p);
  p.v=50/3.6;
  p.s=p.x=p.yaw=0;
  p.keys.KeyS=true;
  p.options.abs=true;
  for(let i=0;i<1200 && p.v>0;i++) step(p,1/120);
  assert.equal(p.v,0);
  return p;
}
{
  const road=brakeRun('road'), mixed=brakeRun('split'), field=brakeRun('grass');
  assert(road.s<mixed.s && mixed.s<field.s);
  assert(road.yaw===0 && mixed.yaw<0 && field.yaw===0);
  console.log('OK: 50 km/h braking on asphalt, split grip and grass');
}

{
  function strip(speed) {
    const p=createState();
    p.track={...resolveMap(city),drive(){},gradient:()=>0,height:()=>0,
      wheelRelief:()=>0,constrain(){},contact:()=>city.superficies[0]};
    reset(p);
    Object.assign(p,{v:speed,s:0,x:0,yaw:0,started:true});
    return p;
  }
  for (const dir of [-1,1]) {
    const p=strip(dir*2.8);
    p.keys.KeyD=true;
    for(let i=0;i<100;i++) step(p,1/120);
    assert(dir*p.yaw>.15);
    assert(Math.abs(p.lateral-axles[1]*p.angular)<.025);
    const old=p.steer;
    p.keys={KeyA:true};
    step(p,1/120);
    assert(old-p.steer<=2.66/120);
  }
  const p=strip(0);
  p.keys.KeyW=true;
  step(p,1/120);
  const initial=p.accel;
  for(let i=0;i<48;i++) step(p,1/120);
  assert(initial>0 && p.accel>initial*2);
  p.keys={KeyS:true};
  step(p,1/120);
  assert(p.brakePressure>0 && p.brakePressure<.2);
  for(let i=0;i<15;i++) step(p,1/120);
  assert(p.brakePressure>.9);
  recover(p);
  assert.equal(p.brakePressure,0);
  console.log('OK: parking both ways, steering rate, torque rise and brake pressure');
}

{
  // The centre line stays on tarmac while only one side leaves the road.
  function edgeBrake(side) {
    const p=createState(), t=resolveMap(dique);
    const asphalt=t.surface(0), dirt={...asphalt,agarre:asphalt.agarre*.45};
    p.track={...t,road:()=>0,slope:()=>0,gradeAt:()=>0,
      surface:x=>x*side>.5 ? dirt : asphalt};
    reset(p);
    Object.assign(p,{x:0,s:100,v:14,yaw:0,traffic:[],keys:{KeyS:true}});
    for(let i=0;i<12;i++)step(p,1/120);
    assert.equal(p.ground,asphalt);
    return p;
  }
  const left=edgeBrake(-1), right=edgeBrake(1), road=edgeBrake(0);
  assert(left.yaw>0 && right.yaw<0 && road.yaw===0);
  assert(left.v>road.v && right.v>road.v);
  console.log('OK: independent left and right shoulder contacts outside the city');
}

{
  const { streetIndex } = await import('../src/ui/planner.js');
  const network = await import('../src/maps/network.js');
  const streets = streetIndex(network.edges);
  const origin = {x:88,s:54};
  const corner = streets.find('san martin y rodriguez',origin);
  if (corner?.[0] !== 'San Martín y General Rodríguez' ||
      streets.find('Gral. Rodríguez & San Martín',origin)?.[1] !== corner[1] ||
      streets.find('San Martín 545',origin) || streets.find('Pinto y calle inexistente',origin))
    throw Error('Error en búsqueda de calles y esquinas');
  for (const name of ['San Martín','General Rodríguez']) {
    if (!network.edges.some(e=>e.name === name && [e.a,e.b].some(n=>n.x===corner[1] && n.s===corner[2])))
      throw Error('El destino no pertenece a ambas calles');
  }
  console.log('OK ·',streets.names.length,'calles con nombre y búsqueda de esquinas');
}

{
  const {edges,locate} = await import('../src/maps/network.js');
  const {parking} = await import('../src/maps/parking.js');
  const paseo=edges.filter(e=>e.paseo).sort((a,b)=>a.a.s-b.a.s);
  assert.deepEqual(paseo.map(e=>[e.a.x,e.a.s,e.b.x,e.b.s]),
    [[218,116,190,174],[190,174,156,246],[156,246,96,375]]);
  for (const e of paseo) {
    assert.equal(e.name,'9 de Julio');
    assert(e.type&4);
    assert.equal(parking(e).length,0);
    for(const side of [-1,1]){
      const at=d=>maps[0].contact(e.a.x+e.dx*e.len/2+side*e.ds*d,
        e.a.s+e.ds*e.len/2-side*e.dx*d).nombre;
      assert.equal(at(3.2),'Asfalto');
      assert.equal(at(4.1),'Vereda');
      assert.equal(at(7.45),'Vereda');
    }
  }
  const [,x,s]=maps[0].places.find(([name])=>name.startsWith('Paseo 9 de Julio'));
  assert.equal(locate(x,s).e,paseo[0]);
  assert.equal(locate(230,91).e.width,4.7);
  assert.equal(locate(65,440).e.width,4.7);
  console.log('9 de Julio · Pinto to Sarmiento, sidewalks, parking and GPS passed');
}
