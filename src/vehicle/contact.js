// Horizontal footprints in metres. Mesh forward = -Z, simulation north = +s.
// A cut at each corner keeps the empty space beside tapered bumpers drivable.
const pickup = { l:2.675, w:1, end:.31, edge:.17, mirror:1.109, post:1.23 };
const compact = { l:2.02, w:.89, end:.25, edge:.115, mirror:1.032, post:.745 };
const sedan = { ...compact, l:2.20 };
const glass = { l:.095, w:.075, end:0, edge:0 };
// Local forward offsets match the steps and tow receiver of Amarok.glb.
const step = { l:1.045, w:1.04, end:.04, edge:.04 };
const hitch = { l:.09, w:.046, end:0, edge:0 };
const diagonal = shape => Math.hypot(shape.end,shape.edge);
const lastTouch = new WeakMap();

function span(shape,forward,right) {
  const a=Math.abs(forward),b=Math.abs(right);
  return shape.l*a+shape.w*b-Math.min(shape.end*a,shape.edge*b);
}

// Separating-axis test. Return the shortest displacement of A away from B.
// fx,fs are unit forward vectors. Their right vectors are (fs,-fx).
function overlap(x,s,ax,as,a,bx,bs,b) {
  let depth=Infinity,nx=0,ns=0;
  function axis(u,v) {
    const d=u*x+v*s;
    const penetration=span(a,u*ax+v*as,u*as-v*ax)+
      span(b,u*bx+v*bs,u*bs-v*bx)-Math.abs(d);
    if(penetration<=1e-7) return false;
    if(penetration<depth) {
      depth=penetration;
      nx=d<0?-u:u;
      ns=d<0?-v:v;
    }
    return true;
  }
  function axes(f,g,shape) {
    if(!axis(g,-f)||!axis(f,g)) return false;
    if(!shape.end) return true;
    const r=diagonal(shape),u=shape.edge/r,v=shape.end/r;
    return axis(f*u+g*v,g*u-f*v)&&axis(f*u-g*v,g*u+f*v);
  }
  return axes(ax,as,a)&&axes(bx,bs,b)?{depth,nx,ns}:null;
}

function mirrors(x,s,ax,as,bx,bs,b) {
  for(const i of [-1,1]) {
    const lateral=i*(pickup.mirror-glass.w);
    const dx=x+ax*pickup.post+as*lateral,ds=s+as*pickup.post-ax*lateral;
    if(overlap(dx,ds,ax,as,glass,bx,bs,b)) return true;
    for(const j of [-1,1]) {
      const out=j*(b.mirror-glass.w);
      const u=bx*b.post+bs*out,v=bs*b.post-bx*out;
      if(overlap(dx-u,ds-v,ax,as,glass,bx,bs,glass)) return true;
      if(i===-1 && overlap(x-u,s-v,ax,as,pickup,bx,bs,glass)) return true;
    }
  }
  return false;
}

function report(p,c,kind,impact) {
  if(impact<.12) return;
  const now=p.time||0;
  const prior=lastTouch.get(c);
  const repeated=prior?.player===p && now>=prior.time && now-prior.time<.24;
  lastTouch.set(c,{player:p,time:now,kind});
  if(repeated && (prior.kind===kind||kind==='mirror')) return;
  p.notice=kind==='mirror'?'ROCE DE ESPEJOS':impact<1.6?'CONTACTO LEVE':'IMPACTO';
  p.until=now+1;
  if(kind==='body' && !p.hit && impact>.35) {
    p.collisions++;
    p.hit=Math.min(.4,.08+impact*.022);
  }
}

// Both broad and narrow phases run after movement, at the game's 120 Hz tick.
// A vehicle on rails can exchange momentum only along its lane.
export function resolveContact(p,c,parked=false) {
  const x=p.x-c.x,s=p.s-c.s;
  if(x*x+s*s>(c.solid?.radius2 ?? 36)) return;
  const ax=Math.sin(p.yaw),as=Math.cos(p.yaw);
  const bx=parked?c.dx:Math.sin(c.yaw),bs=parked?c.ds:Math.cos(c.yaw);
  const b=c.solid || (parked?(c.hatch?compact:sedan):pickup);
  const speed=parked?0:c.speed;
  const vx=ax*p.v+as*p.lateral-bx*speed,vs=as*p.v-ax*p.lateral-bs*speed;
  let contact=overlap(x,s,ax,as,pickup,bx,bs,b);
  // Separate shapes avoid widening the entire bumper to the hitch length.
  // Resolve the deepest overlap when the running boards touch.
  function include(part) {
    if(part && (!contact||part.depth>contact.depth)) contact=part;
  }
  include(overlap(x+.083*ax,s+.083*as,ax,as,step,bx,bs,b));
  if(!parked) {
    include(overlap(x-.083*bx,s-.083*bs,ax,as,pickup,bx,bs,step));
    include(overlap(x+.083*(ax-bx),s+.083*(as-bs),ax,as,step,bx,bs,step));
  }
  if(!contact) {
    include(overlap(x-2.686*ax,s-2.686*as,ax,as,hitch,bx,bs,b));
    if(!parked) include(overlap(x+2.686*bx,s+2.686*bs,ax,as,pickup,bx,bs,hitch));
  }
  if(!contact) {
    if(c.solid || !mirrors(x,s,ax,as,bx,bs,b)) return;
    report(p,c,'mirror',Math.hypot(vx,vs));
    return 'mirror';
  }
  const {depth,nx,ns}=contact;
  // Separation must still run during the feedback cooldown.
  p.x+=nx*(depth+.0001);
  p.s+=ns*(depth+.0001);
  const approach=-(vx*nx+vs*ns);
  if(approach<=0) return 'body';
  const lane=nx*bx+ns*bs;
  const bounce=approach>2 ? .065 : 0;
  let impulse=approach*(1+bounce);
  if(!parked) {
    const shared=impulse/(1+lane*lane);
    const next=Math.max(0,speed-shared*lane);
    impulse+=(next-speed)*lane;
    c.speed=next;
    c.braking=true;
  }
  // Friction is limited by normal impulse. A glancing touch must not throw
  // the truck into reverse or strip all of its tangential speed.
  const slip=vx*ns-vs*nx;
  const friction=Math.sign(slip)*Math.min(Math.abs(slip)*.25,impulse*.22);
  const dx=nx*impulse-ns*friction,ds=ns*impulse+nx*friction;
  p.v+=dx*ax+ds*as;
  p.lateral+=dx*as-ds*ax;
  if(!p.hit && approach>.35) {
    // Put the effect on the struck side, clamped to the other body.
    const along=Math.max(-b.l,Math.min(b.l,x*bx+s*bs));
    const across=Math.max(-b.w,Math.min(b.w,x*bs-s*bx));
    p.vehicleImpact={x:c.x+along*bx+across*bs,s:c.s+along*bs-across*bx,
      time:p.time, speed:approach,nx,ns};
  }
  report(p,c,'body',approach);
  return 'body';
}

// An oriented obstacle uses the same normal impulse as a parked car.
// Keep its broad phase large enough for walls longer than a vehicle.
export function obstacle(x,s,dx,ds,length,width) {
  const l=length/2, w=width/2;
  return {x,s,dx,ds,solid:{l,w,end:0,edge:0,radius2:(Math.hypot(l,w)+3)**2}};
}
