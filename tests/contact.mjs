import assert from 'node:assert/strict';
import { resolveContact } from '../src/vehicle/contact.js';
import { parking } from '../src/maps/parking.js';
import { city } from '../src/maps/urban.js';
import { resolveMap } from '../src/maps/registry.js';
import { reset,step } from '../src/vehicle/physics.js';

const truck=(v=16)=>({x:0,s:0,yaw:0,lateral:0,v,time:1,hit:0,collisions:0});
const other=(x,s,speed=8,yaw=0)=>({x,s,speed,yaw});
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} vs ${b}`);

// Full overtakes, with a few centimetres of clearance between mirrors.
for(const angle of [0,.448,1.57,2.78,-1.8]) for(const sign of [-1,1]) {
  const p=truck(27),c=other(0,0,8,angle);
  p.yaw=angle;
  for(let i=0;i<120;i++) {
    const u=9-i*19/120;
    c.x=u*Math.sin(angle)+sign*2.26*Math.cos(angle);
    c.s=u*Math.cos(angle)-sign*2.26*Math.sin(angle);
    assert.equal(resolveContact(p,c),undefined);
    assert.equal(p.v,27);
    assert.equal(c.speed,8);
    assert.equal(p.collisions,0);
  }
}
{
  const p=truck();
  assert.equal(resolveContact(p,other(2.18,0)),'mirror');
  assert.equal(p.v,16);
  assert.equal(p.hit,0);
  assert.equal(p.collisions,0);
  assert.match(p.notice,/ESPEJOS/);
}
{
  const p=truck(),c=other(1.99,0,10);
  p.lateral=.65;
  assert.equal(resolveContact(p,c),'body');
  assert(p.lateral<=0 && p.v>15.8 && p.x<-.009);
  assert.equal(p.collisions,1);
  p.x=0;p.lateral=.5;
  resolveContact(p,c);
  assert(p.x<-.009 && p.collisions===1);
}
{
  const p=truck(),c=other(0,5.35,8);
  assert.equal(resolveContact(p,c),'body');
  assert(p.v>8 && p.v<12 && c.speed>12);
  near(p.v+c.speed,24);
  assert(c.s-p.s>=5.36);
  assert.equal(p.collisions,1);
}
{
  const p=truck(14),c=other(0,5.31,14,Math.PI);
  resolveContact(p,c);
  assert(Math.abs(p.v)<2 && c.speed===0);
  assert.equal(p.collisions,1);
}
{
  const p=truck(8),c=other(0,-5.25,17);
  resolveContact(p,c);
  assert(p.v>8 && c.speed<17);
  const crossing=truck();
  assert.equal(resolveContact(crossing,other(0,3.64,8,Math.PI/2)),'body');
  assert(crossing.v<1);
}
for(const hatch of [false,true]){
  const p=truck(-5),c={x:0,s:hatch?-4.69:-4.86,dx:0,ds:1,hatch};
  assert.equal(resolveContact(p,c,true),'body');
  assert(p.v>=0 && p.v<.5);
  assert.equal(p.collisions,1);
}
{
  const p=truck(),c=other(0,-5.33,6);
  resolveContact(p,c);
  near(p.v,16);near(c.speed,6);
  assert.equal(p.collisions,0);
}

// Use an actual mapped segment including its parked cars, fixed 120 Hz step.
const track=resolveMap(city);
const e=track.edges.find(e=>e.name==='General Pinto'&&e.a.x===88&&e.a.s===54);
assert(e && parking(e).length);
const yaw=Math.atan2(e.dx,e.ds);
function run(gap,lead) {
  const p={track,options:{manual:true},travelPoint:[110,66]};
  reset(p);
  p.started=true;
  p.yaw=p.angle=yaw;
  const offset=1.85-gap;
  p.x=e.a.x+e.dx*44+e.ds*offset;
  p.s=e.a.s+e.ds*44-e.dx*offset;
  p.v=14;
  const u=44+lead;
  p.traffic=[{e,u,dir:1,x:e.a.x+e.dx*u+e.ds*1.85,s:e.a.s+e.ds*u-e.dx*1.85,
    speed:8,angle:0,yaw}];
  step(p,1/120);
  return p;
}
assert.equal(run(2.5,0).collisions,0);
assert.equal(run(0,5.37).collisions,1);
console.log('1200 clear overtake positions sampled, mirror, sideswipe, rear, head-on, crossing, reverse, cooldown and General Pinto OK');
// Narrow attachments should not increase the footprint everywhere.
{
  const p=truck();
  assert.equal(resolveContact(p,other(0,5.42)),'body');
  assert.equal(resolveContact(truck(),other(.99,5.42)),undefined);
  assert.equal(resolveContact(truck(),other(2.07,.1)),'body');
  assert.equal(resolveContact(truck(),other(2.09,0)),'mirror');
  assert.equal(resolveContact(truck(),other(2.23,0)),undefined);
  assert.equal(resolveContact(truck(),other(1.95,5.28)),undefined);
  assert(p.vehicleImpact.s>2.6 && p.vehicleImpact.s<2.8);
}
{
  const car=parking(e)[0];
  const p=truck(14);
  p.yaw=yaw;
  for(let i=-72;i<=72;i++){
    p.x=car.x+2.16*e.ds+i*.1*e.dx;
    p.s=car.s-2.16*e.dx+i*.1*e.ds;
    assert.equal(resolveContact(p,car,true),undefined);
  }
  p.x=car.x+2.10*e.ds-.485*e.dx;
  p.s=car.s-2.10*e.dx-.485*e.ds;
  assert.equal(resolveContact(p,car,true),"mirror");
  assert.equal(p.v,14);
  p.x=car.x-4.51*e.dx;
  p.s=car.s-4.51*e.ds;
  assert.equal(resolveContact(p,car,true),'body');
  assert(Math.abs(p.v)<1);
}
// Integration at high closing speed, using the game's fixed step.
for(let sign of [-1,1]){
  const p=truck(55*sign),c=other(0,sign*10,25,sign===1?Math.PI:0);
  for(let i=0;i<40&&!p.collisions;i++){
    p.s+=p.v/120;c.s+=Math.cos(c.yaw)*c.speed/120;
    resolveContact(p,c);
  }
  assert.equal(p.collisions,1);
  assert(Math.abs(p.s-c.s)>=5.34);
}
console.log('Clearances, high closing speeds and real parked-car placement OK');
