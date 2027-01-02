// Bounds measured on tandil.webp, from the top of the image. The shop strip
// is shorter than the others. Keep a small gutter on every side for mipmaps.
const bands = [[.005,.232],[.243,.446],[.455,.721],[.734,.994]];
const shades = [0x805445,0x28554e,0xb99870,0x354766];
const trim = [0xcab59d,0xe1ccaf,0x998979,0xe2dbcf];
const iron = 0x374048;

// Local U goes to the viewer's right. Positive depth points toward the street.
// Geometry goes straight into the tile's wall buffer and nearby detail batch.
export function frontage({faces,uv,colors,box,wallInfo,permanent=box}, x,y,s,dx,ds,width,h,id,street=false,shopRow=null) {
  const row = Math.floor(id/4);
  const [top,bottom] = bands[row];
  const angle = Math.atan2(ds,dx);
  const light = Math.max(0,(-ds+dx)*.7071);
  const daylight = .59+.55*light;
  const bays = street && row<2 && width>=11 ? 2 : 1;
  const span = width/bays;
  const seed = Math.abs(Math.round(x*17+s*31));
  for(let bay=0;bay<bays;bay++) {
    const col = (id+bay*(1+seed%3))%4;
    const offset = (bay+.5)*span-width*.5;
    const at = (u,depth) => {
      const along = offset+(u-.5)*span;
      return [x-dx*along-ds*depth,s-ds*along+dx*depth];
    };
    const flank=!street;
    const wall=row<2 ? (seed+col)%2 : row;
    const tint=((seed+17*col)%11-5)*.017;
    function vertex(u,v,z,brightness,glass=false) {
      const [east,north]=at(u,z);
      faces.push(east,y+h*v,-north);
      if(flank) uv.push((wall%2)*.5+.008+.484*u, .508-.5*Math.floor(wall/2)+.484*v);
      else uv.push(col*.25+.004+.242*u,1-bottom+(bottom-top)*v);
      wallInfo?.push(h*v-.5,glass ? -1 : flank?1:0,glass ? .5+angle/(2*Math.PI) : light);
      const l = daylight*brightness*(.72+.27*v);
      const wash=row===0 && street ? ((seed+bay*11)%5-2)*.077 : 0;
      colors.push(l*(1+tint+.07*light+wash),l*(.99-.018*light-.34*wash),l*(1.07-.19*light-tint-wash));
    }
    function strip(u0,u1,v0,v1,z0,z1,b0=1,b1=1) {
      vertex(u0,v0,z0,b0);vertex(u1,v0,z0,b0);vertex(u1,v1,z1,b1);
      vertex(u0,v0,z0,b0);vertex(u1,v1,z1,b1);vertex(u0,v1,z1,b1);
    }
    if (!street || span<4) {
      strip(0,1,0,.16,0,0,.43,.89);
      strip(0,1,.16,.96,0,0,.89,1.04);
      strip(0,1,.96,1,0,0,1.04,.57);
      continue;
    }
    function part(u,v,depth,w,t,d,color,emit=box) {
      const [east,north]=at(u,depth);
      emit(east,y+v*h,north,w,t,d,angle,color);
    }
    const stone=trim[(seed+bay)%4];
    // Ground darkening and contact shade immediately below the coping.
    const canopy=row===1;

    // Recess the actual doors and windows behind their stone surrounds.
    // Low houses have a deeper shell setback to accommodate the reveals.
    if(row===0) {
      const openings=[
        [[.144,.535,.20,.683],[.71,.923,.024,.727]],
        [[.042,.525,.025,.642],[.657,.97,.249,.624]],
        [[.143,.474,.185,.648],[.614,.961,.026,.689]],
        [[.099,.388,.203,.68],[.506,.963,.023,.576]]
      ][col];
      // The wall batch also carries number plates (material 3) and glass
      // (4..7). Keep their UVs independent of the photographs behind them.
      function panel(lo,hi,base,head,depth,kind,coords) {
        const [left,right,bottom,top]=coords;
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const [east,north]=at(a?hi:lo,depth);
          const v=b?head:base;
          faces.push(east,y+h*v,-north);
          uv.push(a?right:left,b?top:bottom);
          colors.push(1,1,1);
          wallInfo.push(h*v-.5,kind,kind>=4 && kind<=7 ? .5+angle/(2*Math.PI) : light);
        }
      }
      const variant=(seed+bay*7+col*3)%64;
      const frame=[0x344043,0x613c25,0x39483f,0xb7aa91][variant%4];
      const back=-.176;
      let last=0;
      for(const [lo,hi,base,head] of openings) {
        const mid=(lo+hi)*.5,w=(hi-lo)*span,t=(head-base)*h;
        const window=base>.12;
        const glazed=window && (variant%4!==0 || col===1);
        strip(last,lo,0,.974,0,0,.52,1);
        strip(lo,hi,0,base,0,0,.49,.8);
        strip(lo,hi,head,.974,0,0,1,.95);
        if(glazed)panel(lo,hi,base,head,back,4+variant%4,[0,1,0,1]);
        else strip(lo,hi,base,head,back,back,.79,.56);
        strip(lo,hi,base,base,0,back,.95,.52);
        strip(lo,hi,head,head,back,0,.42,.72);
        for(const edge of [lo,hi]){
          vertex(edge,base,0,.72);vertex(edge,base,back,.46);vertex(edge,head,back,.46);
          vertex(edge,base,0,.72);vertex(edge,head,back,.46);vertex(edge,head,0,.72);
          part(edge,(base+head)/2,.033,.086,t,.12,stone);
        }
        part(mid,head,.066,w+.24,.12,.20,stone);
        if(window) {
          part(mid,base,.048,w+.17,.094,.46,stone);
          part(mid,base-.058/h,.23,w+.21,.045,.095,0x766554);
          if(glazed){
            for(const u of [lo,mid,hi])part(u,(base+head)*.5,-.12,.067,t,.10,frame);
            for(const v of [base,head-.18*t/h,head])part(mid,v,-.114,w,.062,.115,frame);
          }
          if(variant%3!==2){
            const rail=base+Math.min(.73,t*.46)/h;
            for(const v of [base+.055/h,rail])part(mid,v,.173,w+.045,.044,.047,iron);
            const count=Math.min(13,Math.ceil(w/.19));
            for(let i=0;i<=count;i++)part(lo+(hi-lo)*i/count,(rail+base)*.5,
              .17,.02,(rail-base)*h,.026,iron);
          }
          if(variant%5<2 && w>1.62){
            const pot=Math.min(w*.82,1.55);
            const clay=[0x894932,0x654132,0x9f5636][seed%3];
            part(mid,base+.114/h,.292,pot,.233,.31,clay,permanent);
            part(mid,base+.22/h,.292,pot+.06,.059,.36,0xac694b,permanent);
            part(mid,base+.246/h,.292,pot-.045,.025,.285,0x36291f);
            for(const k of [-1,0,1]){
              const u=mid+k*pot*.31/span;
              const slot=(variant+4+k)%4;
              panel(u-pot*.215/span,u+pot*.215/span,base+.22/h,
                base+(.69+.082*Math.cos(seed+k))/h,.31+.05*k,8,
                [slot*.25+.003,slot*.25+.247,.253,.435]);
            }
          }
        } else {
          // Shallow entrance canopy with timber fascia and stone corbels.
          if(w<2.48 && variant%3!==0){
            const over=w+.34;
            part(mid,head+.075/h,.43,over,.128,.93,0x594333);
            part(mid,head+.138/h,.43,over+.085,.066,.99,0x776e61);
            for(const sign of [-1,1]){
              const u=mid+sign*(w*.5+.068)/span;
              part(u,head-.098/h,.246,.139,.196,.46,stone);
              part(u,head-.24/h,.13,.112,.132,.235,stone);
            }
          }
          // Stone threshold, narrow brass pull and weather strip on the entry.
          part(mid,.5/h,.065,w+.07,.103,.48,0x8e8070);
          const handle=w>2.35?mid:hi-.16/span;
          part(handle,1.53/h,-.135,.082,.34,.059,0x463226);
          part(handle,1.53/h,-.081,.033,.248,.052,0xc5a066);
        }
        last=hi;
      }
      strip(last,1,0,.974,0,0,.52,1);
      // Cover the numbers baked into the four source facades. These are
      // illustrative addresses, stable when leaving and revisiting the block.
      const [u,v]=[[.619,.501],[.582,.412],[.516,.449],[.474,.488]][col];
      const colUV=variant%8/8, rowUV=Math.floor(variant/8)/32;
      panel(u-.050,u+.050,v-.032,v+.032,.021,3,[colUV+.001,colUV+.124,rowUV+.001,rowUV+.030]);
      part(u,v,.005,.103*span,.068*h,.023,0x524c43);
    } else {
      // Cut each elevation into non-overlapping strips. The original atlas
      // stays continuous across the reveal, lintel and recessed display.
      const modern=row===3;
      const entrances=[[.45,.64],[.385,.615],[.41,.60],[.69,.94]];
      const [left,right]=entrances[col];
      const openings=canopy ? [[.058,left-.009],[left,right],...(right<.9?[[right+.009,.94]]:[])] :
        modern ? [[[.12,.36],[.55,.85]],[[.10,.39],[.52,.88]],
          [[.12,.37],[.54,.88]],[[.14,.39],[.57,.86]]][col] :
        [[[.065,.215],[.318,.59],[.642,.92]],[[.08,.28],[.32,.61],[.73,.93]],
          [[.075,.225],[.315,.593],[.65,.922]],[[.122,.342],[.39,.73],[.778,.916]]][col];
      const arched=row===2 && (col===0 || col===2);
      const head=canopy ? .55 : modern ? .158 : .255;
      const crown=arched ? .33 : head;
      const base=.51/h;
      let last=0;
      for(const [i,[lo,hi]] of openings.entries()) {
        const entry=row===2 ? i===[0,2,0,2][col] : i===1;
        const z=entry?-.32:-.145, mid=(lo+hi)/2, w=span*(hi-lo);
        if(lo>last) strip(last,lo,0,crown,0,0,.58,.94);
        strip(lo,hi,0,base,0,0,.46,.74);
        strip(lo,hi,base,base,0,z,.85,.44);
        // Spring the two historic entrance arches from the door jambs.
        const arch=arched && entry;
        const glass=!arch && !(modern && !entry);
        const steps=arch?12:1;
        let a=lo, b=head;
        for(let step=1;step<=steps;step++){
          const theta=Math.PI*step/steps;
          const c=step===steps ? hi : mid-(hi-lo)*.5*Math.cos(theta);
          const d=step===steps ? head : head+.064*Math.sin(theta);
          const shade=entry ? .59 : .81;
          vertex(a,base,z,.92,glass);vertex(c,base,z,.92,glass);vertex(c,d,z,shade,glass);
          vertex(a,base,z,.92,glass);vertex(c,d,z,shade,glass);vertex(a,b,z,shade,glass);
          vertex(a,b,z,.35);vertex(c,d,z,.35);vertex(c,d,0,.56);
          vertex(a,b,z,.35);vertex(c,d,0,.56);vertex(a,b,0,.56);
          if(arched){
            vertex(a,b,0,.89);vertex(c,d,0,.89);vertex(c,crown,0,1);
            vertex(a,b,0,.89);vertex(c,crown,0,1);vertex(a,crown,0,1);
          }
          a=c;b=d;
        }
        for(const edge of [lo,hi]){
          vertex(edge,base,0,.87);vertex(edge,base,z,.56);vertex(edge,head,z,.36);
          vertex(edge,base,0,.87);vertex(edge,head,z,.36);vertex(edge,head,0,.68);
        }
        const frame=modern?iron:[0x453833,0x455651,0x463329,0x384451][col];
        const high=(head-base)*h;
        for(const u of [lo,hi]) part(u,(head+base)/2,z+.034,.056,high,.074,frame);
        if(!arch)part(mid,head-.036/h,z+.045,w,.072,.091,frame);
        if(entry){
          part(mid,.54/h,z/2+.06,w,.078,.12-z,0x897d6f);
          const handle=mid+Math.min(.31,w*.26)/span;
          part(handle,1.56/h,z+.09,.029,.44,.04,0xb7a484);
          for(const v of [1.39,1.73]) part(handle,v/h,z+.046,.034,.032,.094,frame);
        } else if(!modern){
          part(mid,.61/h,-.043,w+.04,.11,.23,stone);
          if(w>2.2)part(mid,(base+head)/2,z+.027,.037,high,.055,frame);
        }
        last=hi;
      }
      strip(last,1,0,crown,0,0,.58,.94);
      strip(0,1,crown,.974,0,0,canopy ? .64:1,.72);
      if(row===2){
        // Projecting cornice and paired stone brackets on shop houses.
        part(.5,.935,.118,span,.137,.31,stone);
        part(.5,.917,.075,span,.069,.19,0x867669);
        for(const u of [.069,.5,.931]){
          part(u,.899,.09,.23,.31,.25,stone);
          part(u,.914,.146,.31,.103,.288,stone);
        }
        for(const [lo,hi] of openings){
          if(arched && lo<.1) continue;
          part((lo+hi)/2,head+.025,.087,(hi-lo)*span+.19,.15,.245,stone);
        }
      }
    }
    strip(0,1,.974,1,0,0,.72,.47);
    part(.5,.99,.12,span,.16,.34,stone);
    for(const edge of [.012,.988])
      part(edge,.521,.045,.13,h*.91,.145,stone);
    if (canopy) {
      const ink=shades[col];
      // Project the actual striped fabric from the image over the entrance.
      strip(.038,.962,.585,.752,1.05,.025,1.14,1.25);
      strip(.038,.962,.55,.585,1.05,1.05,.68,.95);
      part(.5,.57,.51,span*.92,.045,1.04,ink);
      part(.5,.552,1.041,span*.925,.055,.044,ink);
      // Folded side panels keep the awning closed at oblique angles.
      for(const u of [.038,.962]) {
        vertex(u,.55,0,.48);
        vertex(u,.585,1.05,.62);
        vertex(u,.752,.025,.72);
      }
      if(col===2 && span>5) {
        // Café terrace furniture stays under the awning, clear of the kerb.
        for(const u of [.225,.775]) {
          const top=1.26/h;
          part(u,top,.74,.72,.055,.6,0x77452d);
          part(u,.86/h,.74,.07,.79,.07,iron);
          part(u,.544/h,.74,.42,.065,.36,iron);
          for(const k of [-1,1]) {
            const seat=u+k*.58/span;
            part(seat,.95/h,.74,.36,.055,.38,0x785237);
            part(seat+k*.16/span,1.18/h,.74,.044,.46,.38,0x633b28);
            for(const side of [-1,1])
              part(seat,.71/h,.74+side*.14,.26,.44,.033,iron);
          }
        }
      }
      for(const edge of [.05,.95])
        part(edge,.572,.48,.042,.075,.98,iron);
      part(.5,.77,.079,span*.94,.074,.17,stone);
      part(.5,.96,.079,span*.94,.074,.17,stone);
      if(shopRow!==null){
        const style=(shopRow+bay)%4;
        // Match the sign face to its two metal returns and keep UVs inside
        // the gutters so distant lettering cannot bleed into the next shop.
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          const [east,north]=at(u ? .962 : .038,.127);
          const level=v ? .963 : .752;
          faces.push(east,y+level*h,-north);
          uv.push((col+.009+.982*u)/4,1-(style+.025+.95*(1-v))/4);
          wallInfo.push(h*level-.5,9,light);
          colors.push(daylight*.91,daylight*.89,daylight*.87);
        }
      }
      // Metal returns on the shop fascia, visible along the pavement.
      for(const u of [.039,.961]) part(u,.861,.058,.062,h*.18,.14,ink);
    } else if(row>=2) {
      const modern=row===3;
      const levels=modern?[.206,.464,.721]:[.453];
      const lo=modern ? .135:[.27,.09,.24,.09][col];
      const hi=modern ? .886:[.96,.92,.96,.93][col];
      const w=(hi-lo)*span,mid=(hi+lo)*.5;
      const reach=modern?1.04:.69;
      for(const v of levels){
        part(mid,v,reach*.48,w+.18,.19,reach+.1,stone);
        part(mid,v+.091/h,reach,w+.19,.063,.086,iron);
        part(mid,v+1.07/h,reach,w,.056,.061,iron);
        // Railings share a single draw call even on long apartment blocks.
        const n=Math.max(3,Math.ceil(w/(modern?1.12:.72)));
        for(let i=0;i<=n;i++) part(lo+(hi-lo)*i/n,v+.56/h,reach,.038,1,.038,iron);
        for(const u of [lo,hi]) part(u,v+1.07/h,reach/2,.048,.05,reach,iron);
        if(modern) {
          for(const k of [.38,.71]) part(mid,v+k/h,reach,w,.024,.033,iron);
        } else {
          part(mid,v+.33/h,reach,w,.036,.039,iron);
          for(const u of [lo+.08*(hi-lo),mid,hi-.08*(hi-lo)]) {
            part(u,v-.18/h,.207,.241,.28,.49,stone);
            part(u,v-.33/h,.127,.164,.16,.31,stone);
          }
        }
        if((seed+Math.round(v*10))%3===0) {
          const u=lo+.23*(hi-lo);
          part(u,v+.265/h,reach*.67,1.14,.34,.33,0x88533b);
          part(u,v+.48/h,reach*.67,1.18,.23,.37,0x435534);
        }
      }
    } else {
      // Downpipes and steel brackets at the party line.
      const u=(seed+bay)%2 ? .035:.965;
      part(u,.51,.086,.078,h*.92,.085,0x665e54);
      for(const v of [.24,.69]) part(u,v,.095,.116,.042,.115,iron);
      part(.5,.837,.086,span,.097,.19,stone);
    }
  }
}

// Four pitched planes share the wall batch. UVs are measured along the eave
// and up the slope, so clay courses keep their size across different lots.
export function hipRoof({faces,uv,colors,wallInfo},box,x,s,y,dx,ds,len,h,seed) {
  const angle=Math.atan2(ds,dx);
  const a=len*.5+.09, b=5.24, pitch=.31+.045*(seed%5);
  const inset=Math.min(a,b), rise=pitch*inset;
  const palette=[[.48,.155,.069],[.33,.106,.053],[.22,.23,.215],[.39,.205,.124]];
  const tint=palette[seed%palette.length];
  const eave=y+h+.12;
  function point(u,v) { return [x+dx*u-ds*v,s+ds*u+dx*v]; }
  for(const side of [-1,1]) for(const end of [true,false]){
    const along=end?b:a, across=end?a:b;
    const sun=side*(end?dx+ds:dx-ds);
    const direct=Math.max(0,(.508+.609*pitch*sun)/Math.hypot(1,pitch));
    function vertex(u,t) {
      const v=side*(across-t);
      const [east,north]=end?point(v,u):point(u,v);
      faces.push(east,eave+t*pitch,-north);
      wallInfo.push(h-.38+t*pitch,2,direct);
      uv.push(u/3.2,t*Math.hypot(1,pitch)/3.2);
      const l=(.47+direct*1.13)*(t?1:.82);
      colors.push(tint[0]*l,tint[1]*l,tint[2]*l);
    }
    vertex(-along,0);vertex(along,0);vertex(along-inset,inset);
    if(along>inset){
      vertex(-along,0);vertex(along-inset,inset);vertex(inset-along,inset);
    }
  }
  box(x,eave+rise,s,2*(a-inset)+.16,.145,2*(b-inset)+.16,angle,0x69473a);
  if(seed%3!==1){
    const [cx,cs]=point(a*.56,b*.36);
    const top=eave+rise+.69;
    // Sample a clear patch of brickwork on the side-wall atlas. The
    // courses continue around the four faces below the flue cap.
    for(const side of [-1,1])for(const end of [false,true]){
      const direct=Math.max(0,side*(end?dx+ds:dx-ds)*.7071);
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const du=end?side*.315:(u-.5)*.63, dv=end?(u-.5)*.51:side*.255;
        faces.push(cx+dx*du-ds*dv,v?top:eave,-cs-ds*du-dx*dv);
        uv.push(.67+u*(end ? .052 : .064),.614+v*(top-eave)*.071);
        wallInfo.push((v?top:eave)-y-.5,1,direct);
        const shade=(v ? .92 : .45)*(.5+.68*direct);
        colors.push(shade,shade*.95,shade*.87);
      }
    }
    box(cx,top-.109,cs,.70,.08,.58,angle,0x744f40);
    box(cx,top,cs,.77,.12,.65,angle,0x57453b);
    box(cx,top+.15,cs,.38,.21,.29,angle,0x3c3633);
    box(cx,top+.285,cs,.57,.063,.47,angle,0x5b5551);
  }
}

// One shared texture for the fabric behind the glass and 64 enamel plates.
// The room is sampled with a different parallax offset from its reflection.
function homeDetails(texture) {
  const map=texture(1024,1024,c=>{
    c.save();c.scale(1,.75);
    for(let i=0;i<4;i++){
      const x=i*256;
      const velvet=['#b5ab97','#e1caa8','#bdbcb0','#b59a7d'][i];
      const room=c.createLinearGradient(x,0,x,768);
      room.addColorStop(0,'#1b1b1d');room.addColorStop(.35,'#504539');
      room.addColorStop(.82,'#28201c');room.addColorStop(1,'#14171b');
      c.fillStyle=room;c.fillRect(x,0,256,768);
      // Pool of warm light and a silhouette set behind the drawn curtains.
      if(i===1||i===3){
        const lamp=c.createRadialGradient(x+139,441,4,x+139,441,110);
        lamp.addColorStop(0,'#ffcf7c');lamp.addColorStop(1,'#e0903a00');
        c.fillStyle=lamp;c.fillRect(x,300,256,300);
        c.fillStyle='#251f1b';c.fillRect(x+137,469,4,155);
        c.fillStyle='#ffe4ad';c.beginPath();c.moveTo(x+112,477);c.lineTo(x+124,414);
        c.lineTo(x+154,414);c.lineTo(x+166,477);c.fill();
      }
      c.fillStyle='#211b1a';c.fillRect(x+63,610,136,26);
      for(let k=0;k<256;k++){
        const fold=Math.sin(k*.41+i)+.48*Math.sin(k*.87)+.24*Math.sin(k*1.53);
        const gap=Math.abs(k-123)-[8,47,25,36][i];
        const bottom=gap>0?768:Math.max(18,140+gap*6);
        c.fillStyle=velvet;c.fillRect(x+k,0,1,bottom);
        c.fillStyle='rgba(24,19,17,'+(.38+.21*fold)+')';c.fillRect(x+k,0,1,bottom);
      }
      const shade=c.createLinearGradient(0,0,0,768);
      shade.addColorStop(0,'#100f10e6');shade.addColorStop(.39,'#16131429');shade.addColorStop(1,'#18141b88');
      c.fillStyle=shade;c.fillRect(x,0,256,768);
    }
    c.restore();
    // Four cutout clusters for the window boxes, with their own random
    // stream. The gutters between variants prevent mip bleed.
    let state=47;
    const random=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
    for(let i=0;i<4;i++){
      c.save();c.translate(i*256,576);
      c.beginPath();c.rect(3,3,250,186);c.clip();
      for(let j=0;j<45;j++){
        const x=31+random()*194,y=29+random()*102;
        c.strokeStyle='#364622';c.lineWidth=2;
        c.beginPath();c.moveTo(129,192);c.quadraticCurveTo(x,159,x,y);c.stroke();
        for(let k=0;k<16;k++){
          const a=random()*6.283;
          c.fillStyle=['#1e301e','#4f652d','#293c22','#8a973f','#57672c'][k%5];
          c.beginPath();c.ellipse(x+Math.cos(a)*15,y+Math.sin(a)*12,6+random()*10,3+random()*4,a,0,6.284);c.fill();
        }
      }
      for(let j=0;j<22;j++){
        const x=31+random()*194,y=33+random()*88;
        for(let k=0;k<20;k++){
          const a=random()*6.283;
          c.fillStyle=['#b62929','#e5cba2','#a63955','#e75e37'][i];
          if(k%5===0)c.fillStyle='#f1a97a';
          c.beginPath();c.arc(x+Math.cos(a)*random()*13,y+Math.sin(a)*random()*10,2+random()*3.1,0,6.284);c.fill();
        }
      }
      c.restore();
    }
    c.textAlign='center';c.textBaseline='middle';c.font='bold 23px serif';
    for(let i=0;i<64;i++){
      const x=i%8*128,y=992-Math.floor(i/8)*32;
      c.fillStyle=['#202d38','#243935','#342d27'][i%3];c.fillRect(x,y,128,32);
      c.strokeStyle='#bcac85';c.strokeRect(x+4,y+2,120,28);
      c.fillStyle='#f4ebd4';c.save();c.translate(x+64,y+17);c.scale(1.52,1);
      c.fillText(String(102+i*13),0,0);c.restore();
      for(const d of [12,116])c.fillRect(x+d,y+15,3,3);
    }
  });
  map.anisotropy=4;
  return map;
}

function clayCourses(texture) {
  const map=texture(256,256,c=>{
    for(let row=0;row<10;row++)for(let i=0;i<16;i++){
      const x=i*16,y=row*25.6;
      const grad=c.createLinearGradient(x,y,x+16,y);
      const strength=.89+.11*Math.cos(i*3.5+row*79);
      for(const [t,l] of [[0,119],[.18,207],[.39,255],[.64,211],[.9,161],[1,119]]){
        const k=Math.round(l*strength);
        grad.addColorStop(t,'rgb('+k+','+k+','+k+')');
      }
      c.fillStyle=grad;c.fillRect(x,y,16,26.6);
      c.fillStyle='#26190e77';c.fillRect(x,y,16,2.7);
      c.fillStyle='#fff5dc66';c.fillRect(x,y+23,16,1.6);
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

// Illustrative shop names. Each column follows the product display in tandil.webp.
// Four lettering styles share the existing wall draw call.
function shopSigns(texture){
  const labels=[
    ['La Espiga','Botica del Centro','Café de la Plaza','REVISTAS'],
    ['Pan de Sierra','FARMACIA','El Andén','KIOSCO'],
    ['Trigo y Miel','Perfumería','La Tostada','Punto Nueve'],
    ['El Trigal','Salud y Vida','Café Serrano','DIARIOS']
  ];
  const subtitles=['PANADERÍA   ·   CONFITERÍA','SALUD   Y   CUIDADO','CAFÉ   ·   PASTELERÍA','LIBRERÍA   ·   GOLOSINAS'];
  const signs=texture(2048,512,c=>{
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      c.save();c.translate(col*512,row*128);
      const light=(col+row)%3===1;
      const ink=light?'#173f3c':'#ffedcc';
      c.fillStyle=light?'#e1d3b5':['#592d21','#154940','#372e29','#1c344b'][col];
      c.fillRect(0,0,512,128);
      c.strokeStyle=ink;c.lineWidth=2;
      c.strokeRect(13,11,486,106);
      c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=ink;
      c.font=['italic bold 60px Georgia','bold 55px Arial','bold 59px Georgia','bold 57px Arial'][row];
      c.fillText(labels[row][col],256,49,438);
      c.font='bold 19px Arial';
      c.fillText(subtitles[col],256,94,408);
      const g=c.createLinearGradient(0,0,0,128);
      g.addColorStop(0,'#140e09a0');g.addColorStop(.26,'#ffffff0e');
      g.addColorStop(.83,'#120f0c1a');g.addColorStop(1,'#120f0c99');
      c.fillStyle=g;c.fillRect(0,0,512,128);
      c.restore();
    }
  });
  signs.anisotropy=4;
  return signs;
}

// A reflected view of the opposite block, projected onto a plane across
// the road. Restrict the effect to the shop band below the fabric awnings.
export function streetWalls(atlas,sideMap,light,texture) {
  const courses=clayCourses(texture), homes=homeDetails(texture), signs=shopSigns(texture);
  const walls=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,side:THREE.DoubleSide});
  walls.addEventListener('dispose',()=>{courses.dispose();homes.dispose();signs.dispose();});
  walls.extensions={derivatives:true};
  walls.onBeforeCompile=shader=>{
    shader.uniforms.shopMap={value:signs};
    shader.uniforms.homes={value:homes};
    shader.uniforms.courses={value:courses};
    shader.uniforms.sideMap={value:sideMap};
    shader.uniforms.streetShade={value:light.mask};
    shader.uniforms.shadowOrigin={value:light.center};
    const header='varying vec3 streetPosition, wallData;\n';
    shader.vertexShader='attribute vec3 wallInfo;\n'+header+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       wallData=wallInfo;
       streetPosition=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader='uniform sampler2D sideMap,streetShade,courses,homes,shopMap; uniform vec2 shadowOrigin;\n'+header+
      shader.fragmentShader.replace('#include <map_fragment>',`
        if(wallData.y>8.5) diffuseColor*=texture2D(shopMap,vMapUv);
        else if(wallData.y>7.5){
          vec4 plant=texture2D(homes,vMapUv);
          if(plant.a<.37)discard;
          diffuseColor.rgb=plant.rgb*(.61+.74*wallData.z);
        } else if(wallData.y>3.5) diffuseColor.rgb=vec3(1.);
        else if(wallData.y>2.5) diffuseColor*=texture2D(homes,vMapUv);
        else if(wallData.y>1.5) diffuseColor.rgb*=texture2D(courses,vMapUv).rgb*1.52;
        else if(wallData.y>.5) diffuseColor*=texture2D(sideMap,vMapUv);
        else {
          #include <map_fragment>
        }`).replace('#include <color_fragment>',
      `#include <color_fragment>

       vec3 ray=streetPosition-cameraPosition;
       float range=length(ray);
       float bayU=(fract(vMapUv.x*4.)-.016)/.968;

       float exposure=wallData.z;
       if(wallData.y>3.5 && wallData.y<7.5){
         // The panes reflect a virtual block across the street. Curtain
         // folds sit behind the mullions and shift with the viewing angle.
         // Store the actual wall bearing. Screen derivatives of kilometre-scale
         // world positions introduce jitter in the reflected image.
         float az=(wallData.z-.5)*6.2831853;
         vec3 n=vec3(-sin(az),0.,-cos(az));
         exposure=max(0.,dot(n,vec3(.7071,0.,-.7071)));
         vec3 dir=ray/max(range,.01);
         vec3 bounce=reflect(dir,n);
         float facing=clamp(abs(dot(n,dir)),.1,1.);
         vec2 right=vec2(-n.z,n.x);
         float lateral=dot(dir.xz,right);
         vec2 through=clamp(vMapUv+vec2(lateral*.13,dir.y*.18)/facing,.015,.985);
         vec2 inside=vec2((wallData.y-4.+through.x)*.25,.438+.561*through.y);
         vec3 curtain=texture2D(homes,inside).rgb;
         vec3 hit=streetPosition+bounce*(14./facing);
         float u=fract(dot(hit.xz,right)*.036);
         float v=clamp(.28+1.3*bounce.y,.01,.99);
         vec3 reflected=texture2D(map,vec2(.012+.976*u,.281+.255*v)).rgb;
         reflected=mix(reflected,vec3(.43,.57,.68),smoothstep(.34,.56,bounce.y));
         float fresnel=.22+.68*pow(1.-facing,3.);
         vec2 rim=min(vMapUv,1.-vMapUv);
         float edge=smoothstep(.0,.074,min(rim.x,rim.y));
         diffuseColor.rgb=mix(curtain*.57,reflected*vec3(.76,.91,1.12),fresnel)
            *(.39+.61*edge)+vec3(.008,.015,.021);
         float seams=min(abs(vMapUv.x-.5),abs(vMapUv.y-.82));
         diffuseColor.rgb*=.24+.76*smoothstep(.008,.019,seams);
       }
       if(wallData.y<.5 && vMapUv.y>.76){
         float v=(vMapUv.y-.768)/.227;
         // Contact shade under the cornice, capillary staining at the base.
         float cornice=smoothstep(.77,.84,v)*(1.-smoothstep(.84,.864,v));
         float damp=1.-smoothstep(.01,.22,v);
         // Fine plaster roughness at a fixed world scale, sampled from an
         // unpainted section of the side-wall material.
         vec2 stuccoUV=vec2(dot(streetPosition.xz,vec2(.89,.64)),streetPosition.y);
         vec2 plaster=.5-.5*cos(stuccoUV*2.8);
         float grit=texture2D(sideMap,vec2(.028,.75)+plaster*vec2(.214,.115)).g;
         diffuseColor.rgb*=clamp(1.+(grit-.27)*.95,.81,1.19);
         float frameShade=smoothstep(.0,.034,min(bayU,1.-bayU));
         diffuseColor.rgb*=(1.-.47*cornice-.32*damp)*(.61+.39*frameShade);
       }
       if(wallData.y<-.5){
         float az=(wallData.z-.5)*6.2831853;
         vec3 n=vec3(-sin(az),0.,-cos(az));
         exposure=max(0.,dot(n,vec3(.7071,0.,-.7071)));
         vec3 dir=ray/max(range,.01);
         float facing=clamp(abs(dot(n,dir)),.12,1.);
         vec3 bounce=reflect(dir,n);
         vec3 hit=streetPosition+bounce*(15./facing);
         float along=dot(hit.xz,vec2(-n.z,n.x));
         vec2 block=vec2(.012+.976*fract(along*.023),.281+.255*clamp(.16+bounce.y*1.42,.01,.99));
         vec3 reflected=texture2D(map,block).rgb;
         reflected=mix(reflected,vec3(.39,.53,.67),smoothstep(.26,.57,bounce.y));
         float gloss=(.15+.61*pow(1.-facing,3.))*(1.-smoothstep(26.,59.,range));
         diffuseColor.rgb=mix(diffuseColor.rgb,reflected*vec3(.73,.87,1.)+vec3(.009,.014,.02),gloss);
       }
       // Trace each wall point down the same sun vector as the street
       // shadow pass. Fade out before reaching the edge of its cached mask.
       vec2 sunPoint=streetPosition.xz*vec2(1.,-1.)-1.2*max(0.,wallData.x)-shadowOrigin;
       float occlusion=texture2D(streetShade,sunPoint/96.+.5).r;
       occlusion*=exposure*(1.-smoothstep(30.,45.,max(abs(sunPoint.x),abs(sunPoint.y))));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.43,.59),occlusion);
       // Contact shade under the projected slabs. Distances in UV space
       // match the printed floors of the three upper balcony rows.
       if(abs(wallData.y)<.5 && vMapUv.y<.545) {
         float level=(vMapUv.y-.006)/.26;
         float drop=.206-level;
         if(level>.206) drop=level<=.464 ? .464-level : .721-level;
         if(vMapUv.y>.27) drop=.453-(vMapUv.y-.279)/.266;
         float edge=smoothstep(.04,.16,bayU)*(1.-smoothstep(.87,.97,bayU));
         if(drop>0.) diffuseColor.rgb*=1.-.48*edge*(1.-smoothstep(.003,.072,drop));
       }`);
  };
  return walls;
}
