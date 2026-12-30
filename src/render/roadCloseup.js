import { nearby } from '../maps/network.js';
import { wear } from '../maps/wear.js';
import { roadProfile, shoulderInset } from '../maps/roadProfile.js';

// One transparent overlay shared by all terrain tiles. Repaint on a 16 m grid,
// never per frame. The fully visible 15 m radius fits inside every grid cell.
export function roadCloseup(texture) {
  // A shared 6 x 9 m aggregate sample. Mirroring matches the edges without
  // baking a seam. Trilinear mipmaps keep the glancing view stable at speed.
  const grit = new THREE.TextureLoader().load(new URL('../../assets/urbanAsphalt.webp', import.meta.url).href);
  grit.wrapS = grit.wrapT = THREE.MirroredRepeatWrapping;
  grit.colorSpace = THREE.NoColorSpace;
  grit.anisotropy = 4;
  const player = new THREE.Vector2();
  const map = texture(1024, 1024, () => {});
  map.anisotropy = 4;
  const center = new THREE.Vector2(Infinity, Infinity);
  const c = map.image.getContext('2d');
  return {
    map, center, player, grit,
    update(p) {
      player.set(p.x, p.s);
      const x = Math.round(p.x / 16) * 16, s = Math.round(p.s / 16) * 16;
      if (center.x === x && center.y === s) return;
      center.set(x, s);
      c.setTransform(16, 0, 0, -16, 512 - 16 * x, 512 + 16 * s);
      c.clearRect(x - 32, s - 32, 64, 64);
      for (const e of nearby(x, s, 42)) {
        if (Math.abs((x - e.a.x) * e.ds - (s - e.a.s) * e.dx) > 53) continue;
        const along = (x - e.a.x) * e.dx + (s - e.a.s) * e.ds;
        if (along < -48 || along > e.len + 48) continue;
        draw(c, e, along);
      }
      map.needsUpdate = true;
    },
  };
}

function draw(c, e, along) {
  const { urban, route, start, end, dirt, axis } = roadProfile(e);
  const { from, to, seed, patches, cover } = wear(e);
  if (to <= from || dirt) return;
  let state = seed;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.save();
  c.transform(e.dx, e.ds, e.ds, -e.dx, e.a.x, e.a.s);
  const rect = (x, y, l, w, color) => {
    c.fillStyle = color;
    c.fillRect(x, y - w / 2, l, w);
  };
  const finish = e.len - end;
  // Each stretch gets its own wear pattern. Keep fixed metre bins so a
  // change of the local map centre cannot move marks under the wheels.
  const first=Math.max(0, Math.floor((along-48-from)/8));
  const last=Math.min(Math.ceil((to-from)/8),Math.ceil((along+48-from)/8));
  for(let k=first;k<last;k++) {
    let state=(seed ^ Math.imul(k+1,0x9e3779b1))>>>0;
    const noise=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
    const a=from+8*k, b=Math.min(a+8,to);
    c.save();
    c.beginPath();
    c.rect(a,-e.width,b-a,e.width*2);
    c.clip();
    for(const side of [-1,1]) {
      const edge=side*(e.width-(route?shoulderInset:.65));
      const dust=c.createLinearGradient(0,edge,0,edge-side*1.16);
      dust.addColorStop(0,'#b99d7966');
      dust.addColorStop(.24,'#aa917337');
      dust.addColorStop(1,'#a8896f00');
      rect(a,edge-side*.58,b-a,1.16,dust);
      // Broken, feathered paths in the usual tyre tracks.
      for(const offset of [-.8,.8]) {
        const y=side*(1.83+offset);
        for(let m=0;m<12;m++){
          const length=.35+noise()*4.1;
          rect(a+noise()*8-length*.5,y+(noise()-.5)*.56,length,.035+noise()*.17,
            noise()<.66?'#211f2226':'#cec0ad12');
        }
      }
      if(!urban) continue;
      // Leaf litter, dust and chips collect in small pockets along the gutter.
      for(let j=0;j<3;j++){
        const u=a+noise()*8, n=4+Math.floor(noise()*16);
        for(let m=0;m<n;m++){
          const x=u+(noise()-.5)*1.55;
          const y=side*(e.width-.15-noise()**2*1.15);
          const r=.03+.092*noise();
          rect(x+.024,y+.033,r*1.3,r*.92,'#1e1615ae');
          rect(x,y,r,r*.75,['#ab773e','#6c4b28','#b9a675','#797045'][m%4]);
        }
      }
    }
    // Long repaired stress fractures, with aggregate showing at the edges.
    if(noise()<.67) {
      let x=a+noise()*3, y=(noise()-.5)*(e.width*1.4);
      const slope=(noise()-.5)*1.3;
      c.beginPath();
      c.moveTo(x,y);
      for(let m=0;m<25;m++){
        x+=.07+noise()*.2;
        y+=slope*.15+(noise()-.5)*.29;
        c.lineTo(x,y);
        if(m%9===3){
          c.lineTo(x+.24,y-.21);
          c.lineTo(x+.45,y-.32);
          c.moveTo(x,y);
        }
      }
      c.lineJoin='round';
      for(const [w,ink] of [[.16,'#c0b3a226'],[.098,'#1d19199f'],[.041,'#161415bd']]){
        c.lineWidth=w;c.strokeStyle=ink;c.stroke();
      }
    }
    c.restore();
  }
  // Replace the coarse atlas strokes at close range. A soft asphalt
  // surround suppresses the halo from the lower resolution map underneath.
  function stripe(y, width, paint, salt) {
    const apron=c.createLinearGradient(0,y-.55,0,y+.55);
    for(const [stop,ink] of [[0,'#605e5d00'],[.26,'#605e5d'],[.74,'#605e5d'],[1,'#605e5d00']])
      apron.addColorStop(stop,ink);
    if(route && Math.abs(y)>1) rect(from,y,to-from,1.1,apron);
    rect(from,y,to-from,width,paint);
    for(let k=first;k<last;k++){
      let state=(seed+salt+Math.imul(k,2654435761))>>>0;
      const noise=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
      for(let j=0;j<42;j++){
        const x=from+8*k+noise()*8;
        if(x>=to)continue;
        const offset=(noise()-.5)*width;
        rect(x,y+offset,Math.min(to-x,.028+.14*noise()),.018+.046*noise(),
          j%3?'#514d489a':'#f9e6b768');
      }
    }
  }
  if(axis==='yellow'){
    // Paint both lines after masking both coarse strokes.
    rect(from,0,to-from,1.02,'#605e5d');
    for(const side of [-1,1]) stripe(side*.25,.16,'#efb547',side*157);
  }
  for (const side of [-1, 1]) {
    if (route) stripe(side*(e.width-shoulderInset),.17,'#eee8d7',side*293);
    if (!urban) continue;
    const y = side * (e.width - .36);
    const grime = c.createLinearGradient(0,y+side*.36,0,y-side*.44);
    grime.addColorStop(0,'#160f0cf3');
    grime.addColorStop(.32,'#211d1b8f');
    grime.addColorStop(1,'#362b1c00');
    rect(start,y-side*.04,finish-start,.80,grime);
    rect(start, y, finish - start, .58, '#aea79951');
    rect(start, y - side * .31, finish - start, .055, '#141416df');
    rect(start, y + side * .22, finish - start, .14, '#171719ab');
    for (let u = from; u < to; u += 3.6) rect(u, y, .055, .6, '#181719b5');
    // Concrete sidewalk joints and a subtle curb highlight, away from crossings.
    const walk = side * (e.width + 1.55);
    // Stable slab colours and saw cuts. Do not consume the road wear RNG.
    for (let u=from, i=0; u<to; u+=1.5, i++) {
      const tone=Math.sin(seed*.001+i*39.7+side*14.1);
      const len=Math.min(to-u,1.5);
      // A different paving treatment per property, in lots of six slabs.
      // The lot index is anchored to the road and survives map recentering.
      const lot=Math.floor(i/6);
      const finish=(Math.abs(seed+side*97+lot*19))%7;
      if(finish<3){
        rect(u,walk,len,2.52,['#994d3890','#75685887','#c79a628a'][finish]);
        for(let row=0;row<6;row++){
          const y=walk+side*(row-2.5)*.42;
          const off=row%2 ? .24 : 0;
          for(let k=0;k<3;k++){
            const at=k*.5+off;
            if(at>=len)continue;
            const w=Math.min(len-at,.5);
            rect(u+at,y,w,.37,Math.sin(13*i+row+2*k)>.36?'#f4dec333':'#4c39251e');
            rect(u+at,y,.037,.42,'#362e2569');
          }
          rect(u,y+.192,len,.04,'#392f2457');
        }
      }
      rect(u,walk,len,2.52,tone>.4?'#eedcc123':tone<-.5?'#49393120':'#81746b12');
      rect(u,walk,.052,2.52,'#41383372');
      rect(u+.052,walk,.044,2.52,'#faeacc48');
      if(finish>=3)for(let j=1;j<3;j++) rect(u+.5*j,walk,.024,2.52,'#53473c40');
    }
    for(let j=1;j<5;j++) rect(from,walk+side*(j*.5-1.25),to-from,.032,'#544a424f');
    rect(from,side*(e.width+2.71),to-from,.28,'#35292039');
    rect(from, side * (e.width + .12), to - from, .065, '#e0d5be88');
    if (finish - start > 22) {
      const u = side < 0 ? start + 5 : finish - 6;
      rect(u, y, 1, .56, '#1a1919');
      for (let j = 1; j <= 8; j++) rect(u + .11 * j, y, .055, .48, '#88847c');
    }
  }
  // Sporadic dark sealant along the longitudinal paving joint.
  if (!axis) {
    const offset = (seed % 7 - 3) * .18;
    for (let u = from; u < to; u += 1.6) {
      const y = offset + .035 * Math.sin(.71 * u);
      rect(u, y, Math.min(1.62, to - u), .07, '#1c1a1980');
    }
  }
  for (const p of patches) {
    const { x, y, length, width } = p;
    // Follow the physics footprint with a chipped, sealed perimeter.
    c.beginPath();
    for(let i=0;i<48;i++){
      const t=2*Math.PI*i/48, u=Math.cos(t), v=Math.sin(t);
      const f=z=>Math.sign(z)*Math.pow(Math.abs(z),.34);
      const rough=.94+.06*Math.sin(seed+i*13)+.03*Math.cos(i*7);
      c.lineTo(x+length*.5*(1+f(u)*rough),y+width*.5*f(v)*rough);
    }
    c.closePath();
    c.strokeStyle='#171518bb';c.lineWidth=.12;c.stroke();
    c.fillStyle=p.depth>0?'#323236e3':'#635e59d5';c.fill();
    c.strokeStyle='#9991856a';c.lineWidth=.035;c.stroke();
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1;
      rect(x + rand() * length, y + side * width / 2, .06 + rand() * .16, .04 + rand() * .17, '#15141680');
    }

  }
  // Fractures with irregular branches and fine tar repairs, all in road coordinates.
  for (let u = from + 1; u < to - 3; u += 4 + rand() * 9) {
    let x = u, y = (rand() - .5) * (e.width * 2 - 3);
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < 16; i++) {
      x += rand() * .19;
      y += (rand() - .5) * .28;
      c.lineTo(x, y);
      if (i === 7) {
        c.lineTo(x + .13, y + .22);
        c.lineTo(x + .38, y + .31);
        c.moveTo(x, y);
      }
    }
    c.strokeStyle = '#1b1918bc';
    c.lineWidth = .028 + rand() * .046;
    c.stroke();
  }
  if (cover !== null) {
    c.translate(cover, -.42);
    for (const [r, col] of [[.48,'#86817a'],[.4,'#181719'],[.32,'#575454'],[.27,'#323034']]) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
    }
    c.rotate(.65);
    for (let j = -2; j <= 2; j++) rect(-.17, j * .088, .34, .04, '#78736b');
  }
  c.restore();
}
