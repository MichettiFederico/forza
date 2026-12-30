import { obstacle } from '../vehicle/contact.js';
// Metres east/north from the intersection of Belgrano and Fuerte Independencia.
// Positive u follows Belgrano towards Rodríguez. Positive v is behind the front.
export const bearing=Math.atan2(21,45);
const dx=Math.cos(bearing), ds=Math.sin(bearing);
export function civicLot(x,s) {
  const u=(x-41)*dx+(s+155.5)*ds, v=(x-41)*ds-(s+155.5)*dx;
  return u>-54 && u<43 && v>1 && v<52;
}
const ivory=0xeae1cc, granite=0xc5b093, limestone=0xd8c4a6, shade=0x867565;
const iron=0x302e2c, bronze=0x5a4835;
const pi=Math.PI;

// Build a single coursed elevation in metres for each facade. Projecting
// stonework, stairs, columns, drums and lanterns remain separate geometry.
function elevation(c,width,H,church) {
  c.setTransform(c.canvas.width/width,0,0,-c.canvas.height/H,c.canvas.width/2,c.canvas.height);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x-w/2,y,w,h);};
  const grad=(x,y,a,b,...colors)=>{
    const g=c.createLinearGradient(x,y,a,b);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  };
  let seed=278;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  rect(0,0,width,H,church?'#e7e1d4':'#d1baa1');
  for(let j=0;j<H/.52;j++){
    const y=j*.52;
    for(let x=-width/2+(j%2)*.63;x<width/2+1;x+=1.26){
      rect(x,y,1.25,.51,'rgba(90,59,34,'+rand()*.085+')');
      rect(x,y,.012,.52,'#52433734');
    }
    rect(0,y,width,.022,'#4f3d2c55');
    rect(0,y-.03,width,.028,'#ffffff88');
  }
  for(let i=0;i<38000;i++) rect((rand()-.5)*width,rand()*H,.025+rand()*.08,.028,rand()>.5?'#fff2':'#24170d17');
  rect(0,0,width,1.35,grad(0,0,0,1.35,'#64594f','#958b80','#a69b8c'));
  function ledge(x,y,w){
    rect(x,y-.62,w,.62,grad(0,y-.62,0,y,'#54362400','#4a322294'));
    rect(x,y,w,.21,'#a2907a');
    rect(x,y+.13,w,.08,'#ffeed7');
  }
  function windowBay(x,y,w,h,arched=true,door=false){
    const r=w/2,top=y+h-(arched?r:0);
    function path(pad){
      c.beginPath();c.moveTo(x-r-pad,y);c.lineTo(x-r-pad,top);
      if(arched)c.arc(x,top,r+pad,pi,0,true);
      else c.lineTo(x+r+pad,top);
      c.lineTo(x+r+pad,y);c.closePath();
    }
    for(const [pad,col] of [[.34,'#756659'],[.29,'#f7e6ce'],[.19,'#ac9883'],[.12,'#d6c6af'],[.06,'#38291f']]){
      path(pad);c.fillStyle=col;c.fill();
    }
    c.save();path(0);c.clip();
    rect(x,y,w,h,grad(0,y,0,y+h,'#473529','#625143','#292625','#131618'));
    if(!door){
      rect(x,y+.15,w-.25,h-.27,grad(0,y,0,y+h,'#473a2f','#857b69','#474748','#151719'));
      for(let k=0;k<12;k++)rect(x+(rand()-.5)*w,y,.13,rand()*h*.7,'#191a2055');
    }
    for(const d of [-1,0,1])rect(x+d*(r-.09),y,.14,h,'#2b211c');
    for(let t=y+.4;t<top;t+=.92)rect(x,t,w,.055,'#2c231d');
    if(arched){
      rect(x,top-.1,w,.17,'#312318');
      for(let j=1;j<8;j++){
        c.beginPath();c.moveTo(x,top);c.lineTo(x+r*Math.cos(j*pi/8),top+r*Math.sin(j*pi/8));
        c.strokeStyle='#31251d';c.lineWidth=.042;c.stroke();
      }
    }
    c.restore();
    if(!door)ledge(x,y-.16,w+.65);
  }
  if(!church){
    for(const sign of [-1,1]){
      for(const offset of [7.6,12.45,17.3]){
        const x=sign*offset;
        windowBay(x,1.7,2.4,4.28);
        windowBay(x,8.3,2.3,4.33,false);
        ledge(x,12.87,3.03);
        for(let i=0;i<10;i++)rect(x-1.15+i*.255,8.34,.065,.69,'#272522');
        rect(x,8.98,2.46,.07,'#272522');
      }
      for(const u of [5,10,14.88,19.75]){
        const x=sign*u;
        rect(x,7.54,1.12,6.65,grad(x-.56,0,x+.56,0,'#8d7760','#ffe5c2','#dfc7aa','#bfa68a'));
        for(let i=-2;i<=2;i++)rect(x+.17*i,8,.043,5.65,'#6b533d55');
        ledge(x,13.76,1.45);
      }
    }
    windowBay(0,1.15,3.8,5.3,true,true);
    windowBay(0,7.6,3.3,5.7);
    ledge(0,7.2,width);ledge(0,14.55,width);
    for(let i=-20;i<=20;i++)rect(i,15.05,.47,.55,'#847260');
  }else{
    windowBay(0,1.1,4,6.4,true,true);
    for(const side of [-1,1]){
      windowBay(side*6.45,1.1,3.25,5.38);
      for(const x of [10.6,12.05])windowBay(x*side,3.6,.88,2.42);
      for(const x of [4.55,6.28,8.01,10.55,12.3])windowBay(x*side,9.74,1.08,2.82);
    }
    ledge(0,8.08,width);ledge(0,13.74,width);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      c.beginPath();c.arc(Math.cos(a)*1.18,11.12+Math.sin(a)*1.18,.34,0,pi*2);
      c.fillStyle=i%2?'#3f4f61':'#765551';c.fill();
    }
    for(const [r,col] of [[1.87,'#655444'],[1.68,'#fff0db'],[1.54,'#392e24'],[.7,'#a2814c']]){
      c.beginPath();c.arc(0,11.12,r,0,pi*2);c.strokeStyle=col;c.lineWidth=.14;c.stroke();
    }
  }
}

export function historicCentre({site,unit,rock,w,owned}) {
  const T=THREE;
  function building(u,width,h,depth,church){
    const v=10.6+depth/2;
    const add=site(41+u*dx+v*ds,-155.5+u*ds-v*dx,pi+bearing);
    const z=depth/2, skin=church?ivory:limestone;
    add(0,h/2-.7,0,width,h+1.4,depth,skin);
    const map=w.texture(church?1280:1792,768,c=>elevation(c,width,h,church));
    map.anisotropy=4;
    const face=w.mesh(add.root,new T.PlaneGeometry(width,h),new T.MeshLambertMaterial({map}),0,h/2,z+.035);
    face.renderOrder=1;
    for(const [y,b,d,col] of [[.55,1.2,.1,shade],[h-.14,.21,.41,shade],[h+.11,.35,.64,skin],
      [h+.5,.43,.27,granite],[h+.84,.18,.45,skin],[church?8.28:7.4,.19,.36,skin]]){
      add(0,y,z+d*.45,width+.16,b,d,col);
    }
    for(let j=0;j<7;j++)add(0,.085+j*.17,z+1.6-j*.18,church?8.4:10.2,.17,3.2-j*.36,granite);
    for(const side of [-1,1]){
      for(const y of [2.1,8.1])for(let i=0;i<5;i++){
        const p=z-3-i*(depth-5)/5;
        add(side*(width/2+.02),y+1.77,p,.1,3.55,1.7,bronze);
        add(side*(width/2+.08),y-.08,p,.25,.18,2.1,skin);
      }
    }
    function arch(x,y,r,d,color,n=19,span=pi) {
      for(let j=0;j<n;j++){
        const a=(pi-span)/2+(j+.5)*span/n;
        add(x+r*Math.cos(a),y+r*Math.sin(a),z+d,.36,span*r/n+.018,.34,color,undefined,a);
      }
    }
    if(!church){
      for(const side of [-1,1]){
        for(const x of [3.08,4.18]){
          add(side*x,4.05,z+2.34,.78,5.95,.78,limestone,unit);
          for(const [y,r] of [[1.35,1],[1.7,.89],[6.49,.92],[6.8,1.07]])
            add(side*x,y,z+2.34,r,.31,r,granite);
          add(side*x,11.27,z+.42,.73,7.6,.73,limestone,unit);
          add(side*x,14.72,z+.42,.97,.53,.97,ivory);
        }
        for(const x of [7.6,12.45,17.3])arch(side*x,4.78,1.41,.16,limestone,13);
      }
      add(0,7.11,z+1.55,10.38,.54,3.38,granite);
      for(let j=-14;j<=14;j++)add(j*.345,7.94,z+3,.143,1.09,.143,limestone,unit);
      add(0,8.5,z+3,10.4,.19,.41,limestone);
      add(0,16.16,z+.2,10.15,2.22,1,limestone);
      arch(0,10.34,6.85,.9,limestone,23,1.47);
      add(0,16.34,z+.93,2.1,1.62,.7,granite,rock);
      for(const side of [-1,1]){
        for(const x of [7.6,12.45,17.3]){
          add(side*x,13.08,z+.2,3.28,.22,.45,limestone);
          add(side*x,8.21,z+.17,3,.16,.39,granite);
        }
        for(const x of [5,10,14.88,19.75]){
          add(side*x,10.85,z+.12,.72,6.29,.29,limestone);
          add(side*x,13.95,z+.23,1.19,.37,.48,granite);
        }
      }
      add(0,19.75,z-.58,.076,6.9,.076,iron,unit);
      for(let i=0;i<14;i++) for(let j=0;j<3;j++)
        add(-.125-i*.24,22.87-j*.54-i*.026,z-.58+Math.sin(i*.55)*.18,
          .31,.56,.19,j===1?0xffffff:0x78bde7);
    }else{
      const cap=new T.LatheGeometry([[0,0],[1,0],[.94,.26],[.74,.58],[.44,.81],[.18,.95],[0,1]].map(p=>new T.Vector2(...p)),24);
      owned.push(cap);
      for(const x of [-11.15,0,11.15]){
        const main=x===0, r=main?3.14:2.18, half=main?3.67:2.69;
        const ledge=main?22.75:14.95, base=ledge+(main?6.6:4.4), top=base+r*.91;
        const center=z-half+.37;
        if(main) {
          add(0,18.4,center,half*2,8.87,half*2,ivory);
          for(const side of [-1,1]) {
            const u=side*1.24;
            add(u,18.65,z+.4,1.62,5.95,.15,iron);
            for(let i=0;i<4;i++)add(u,16.25+i*1.34,z+.58,.87,.72,.86,bronze,unit);
            arch(u,21.55,.97,.55,ivory,12);
            add(side*2.6,18.61,z+.45,.41,6.15,.3,ivory);
            add(side*1.24,18.61,z+.54,.073,5.67,.087,bronze);
            for(const v of [-1.6,1.6])add(side*half,18.61,center+v,.14,6.15,1.82,iron);
            add(side*2.04,14.74,z+.85,5.06,.46,.52,ivory,undefined,-side*.58);
          }
          add(0,18.61,z+.47,.42,6.13,.31,ivory);
          for(let i=0;i<3;i++)arch(0,5.47,2.26+i*.37,.65-i*.16,ivory);
          for(const y of [8.01,8.38])add(0,y,z+.66,7.75,.25,1.12,limestone);
        }
        const second=base-ledge;
        add(x,ledge+second/2,center,half*1.96,second,half*1.96,ivory);
        const slit=main?1.2:.87;
        for(const side of [-1,1]){
          const off=x+side*slit*.68;
          add(off,ledge+second*.35,z+.36,slit,second*.61,.07,iron);
          arch(off,ledge+second*.655,slit*.57,.47,limestone,10);
          add(x+side*half*.48,base-.48,z+.57,half*1.39,.35,.35,limestone,undefined,-side*.76);
          for(const k of [-1,1])add(x+side*half*.99,ledge+second*.36,center+k*slit*.68,
            .15,second*.61,slit,iron);
          add(x+side*(half-.19),ledge+second*.38,z+.52,.36,second*.91,.56,limestone);
        }
        for(const y of [ledge-.37,ledge,base-.35])
          add(x,y,center,half*2+.41,.26,half*2+.41,y===ledge?ivory:granite);
        add(x,base+r*.39,center,1.66*r,r,1.66*r,iron,unit);
        for(let i=0;i<14;i++){
          const a=i*pi/7;
          add(x+.86*r*Math.sin(a),base+r*.42,center+.86*r*Math.cos(a),
            r*.258,r,r*.258,ivory,unit);
        }
        add(x,top,center,2.03*r,.24,2.03*r,limestone,unit);
        add(x,top,center,r,1.91*r,r,ivory,cap);
        add(x,top+1.96*r,center,.105,2.38,.105,iron);
        add(x,top+1.96*r+.52,center,1.14,.11,.11,iron);
      }
      for(const x of [-9.25,-3.68,3.68,9.25])add(x,7.5,z+.24,.52,14.8,.5,ivory);
    }
    // Return the roof and sill mouldings around both exposed side walls.
    for(const side of [-1,1]){
      for(const y of [1.21,church?8.28:7.4,h+.11])
        add(side*(width*.5+.05),y,0,.4,.23,depth,granite);
      for(let i=0;i<5;i++){
        const at=z-3-i*(depth-5)/5;
        for(const y of [2.1,8.1]){
          add(side*(width*.5+.12),y+1.73,at,.11,3.52,.075,iron);
          for(const offset of [-.92,.92])
            add(side*(width*.5+.11),y+1.73,at+offset,.2,3.68,.14,granite);
          add(side*(width*.5+.12),y+3.58,at,.23,.18,2.1,granite);
        }
      }
    }
    add.finish();
  }
  building(-26,42,15.8,23,false);
  building(21,28,14.4,34,true);
}

// Keep paths, lamps, water and the memorial in the same rotated plaza frame.
export function point(u,v) {
  return [14+u*dx-v*ds,-71+u*ds+v*dx];
}
// Retain mature crowns but leave trunks out of the walks, basins and
// sight line across the main steps. Rotation is shared with the ground atlas.
export function clearWalk(x,s) {
  const u=Math.abs((x-14)*dx+(s+71)*ds), v=Math.abs((s+71)*dx-(x-14)*ds);
  if(u>113 || v>77) return false;
  const r=Math.hypot(u,v);
  if(Math.abs(v-63.65)<1.8 && seating.some(site=>Math.abs(u-Math.abs(site.u))<3))return true;
  return u<4 || v<4 || r<17 || Math.abs(r-33)<2.5 || Math.hypot(u-59,v)<13 ||
    Math.abs(u-59)<2.4 || Math.abs(v-u*68/103)<2.9 ||
    (u>57 && Math.abs(v-(u-59)*66/49)<3.1) ||
    (v>56 && Math.abs(u-16)<6);
}
// Local offsets along the outer footpaths. Keep the geometry, ground pads
// and projected shadows tied to the same sites as the terrain streams in.
export const seating=[];
for(const side of [-1,1])for(const u of [-84,-48,-28,28,48,84]){
  seating.push({u,v:side*63.65,side});
}

function promenade(plaza,unit,globe,height,solids){
  const base=height(14,-71);
  for(const {u,v,side} of seating){
    const y=height(...point(u,v))-base;
    function part(a,h,d,w,t,l,col,shape){
      plaza(u+a,y+h,-v-side*d,w,t,l,col,shape,0,false);
    }
    const finish=0x263a36;
    // Painted cast iron ends with separate timber seat and back slats.
    for(const k of [-1,1]){
      for(const d of [-.18,.18])part(k*.71,.21,d,.073,.55,.081,finish);
      part(k*.71,.425,0,.095,.08,.55,finish);
      part(k*.71,.71,-.21,.065,.66,.066,finish);
      part(k*.71,.65,.01,.065,.047,.51,finish);
      part(k*.71,.54,.22,.065,.23,.066,finish);
    }
    for(let j=0;j<4;j++){
      const wood=[0x935638,0x713725,0x8b4724,0x985d37][j];
      part(0,.483,j*.115-.15,1.89,.052,.105,wood);
      part(0,.606+j*.116,-.162,1.89,.097,.051,wood);
    }
    solids.push(obstacle(...point(u,v),dx,ds,1.89,.51));
    // Stepped plinth, collar, twin frosted globes and finial.
    const a=u>0?-2.14:2.14;
    solids.push(obstacle(...point(u+a,v),dx,ds,.39,.39));
    const lift=height(...point(u+a,v))-base-y;
    for(const [h,w,t] of [[.12,.42,.39],[.43,.295,.55],[.77,.34,.105],
      [2.17,.123,2.84],[3.41,.215,.095],[3.68,.17,.41],[3.94,.106,.31]]){
      part(a,h+lift,0,w,t,w,finish,unit);
    }
    part(a,4.1+lift,0,.161,.19,.161,bronze,globe);
    part(a,3.62+lift,0,1.38,.081,.099,finish);
    for(const k of [-.61,.61]){
      part(a+k,3.73+lift,0,.165,.24,.165,finish,unit);
      part(a+k,3.83+lift,0,.29,.062,.29,bronze,unit);
      part(a+k,4.05+lift,0,.47,.49,.47,0xf9eed3,globe);
    }
    // Ribbed litter basket at the opposite end, with a recessed opening.
    const bin=-a*.73;
    solids.push(obstacle(...point(u+bin,v),dx,ds,.44,.44));
    part(bin,.41,0,.4,.82,.4,finish,unit);
    part(bin,.823,0,.46,.075,.46,iron,unit);
    part(bin,.864,0,.34,.012,.34,0x15181b,unit);
    for(let j=0;j<12;j++){
      const t=j*pi/6;
      part(bin+.207*Math.cos(t),.45,.207*Math.sin(t),.035,.63,.035,0x74624b);
    }
  }
}

export function plazaGround(c) {
  c.save();
  c.translate(14,-71);
  c.rotate(bearing);
  c.fillStyle='#778949';
  c.fillRect(-109,-73,218,146);
  c.lineJoin='round';
  for(const [color,extra] of [['#574838',.48],['#e3ceb2',.18],['#c7b297',0]]){
    c.strokeStyle=color;
    function line(x,y,u,v,width) {
      c.lineWidth=width+extra;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    function ring(x,r,w){
      c.beginPath();c.arc(x,0,r,0,2*pi);c.lineWidth=w+extra;c.stroke();
    }
    line(-112,0,112,0,6.6);
    line(0,-76,0,76,6.6);
    for(const i of [-1,1]){
      ring(i*59,10,5);
      line(i*59,-72,i*59,72,3.5);
      for(const j of [-1,1]){
        line(0,0,i*103,j*68,3.8);
        line(i*59,0,i*108,j*66,3.2);
      }
    }
    ring(0,33,3.5);
    ring(0,8,13.5);
    c.lineWidth=4+extra;c.strokeRect(-103,-67,206,134);
  }
  for(const {u,v} of seating){
    c.fillStyle='#706553';
    c.fillRect(u-2.65,v-1.59,5.3,3.18);
    for(let j=0;j<10;j++)for(let k=0;k<6;k++){
      c.fillStyle=(j+3*k)%4===0?'#b39e85':'#c6b49c';
      c.fillRect(u-2.63+j*.53,v-1.57+k*.53,.49,.49);
    }
    c.fillStyle='#33251c62';
    c.fillRect(u-1.03,v-.38,2.06,.76);
  }
  for(const [x,r] of [[0,6],[-59,9],[59,9]]){
    const occlusion=c.createRadialGradient(x,0,r*.56,x,0,r);
    occlusion.addColorStop(0,'#372718af');occlusion.addColorStop(1,'#37271800');
    c.fillStyle=occlusion;c.fillRect(x-r,-r,r*2,r*2);
  }
  c.restore();
  c.save();
  c.translate(41,-155.5);
  c.rotate(bearing);
  c.fillStyle='#b4a698';
  for(const [u,width] of [[-49,44],[6,31]]){
    c.fillRect(u,-13,width,8);
    for(let i=0;i<width;i++) {
      c.fillStyle='#51423242';c.fillRect(u+i,-13,.052,8);
    }
    c.fillStyle='#b4a698';
  }
  c.restore();
}

export function plazaDetails({site,unit,rock,owned,height,solids}) {
  const T=THREE;
  const plaza=site(14,-71,bearing);
  const taper=new T.CylinderGeometry(.34,1.54,10.55,4).rotateY(pi*.25);
  const globe=new T.SphereGeometry(.5,10,8);
  owned.push(taper,globe);
  // Stone pedestal, cornices and bronze tablets on the four faces.
  for(const [y,w,h,color] of [[.12,6.45,.36,shade],[.43,5.72,.31,granite],
    [.88,5.05,.62,ivory],[1.31,4.73,.24,limestone],[2.64,4.16,2.54,ivory],
    [3.99,4.63,.21,shade],[4.2,4.77,.24,ivory],[4.45,3.83,.28,granite],
    [4.68,3.36,.23,ivory]])
    plaza(0,y,0,w,h,w,color);
  plaza(0,10.06,0,1,1,1,ivory,taper);
  for(const sign of [-1,1]){
    for(const [y,w,h,d] of [[.88,1.58,.45,2.55],[2.55,1.19,1.04,2.1],[3.14,.61,.17,2.11]]){
      plaza(0,y,sign*d,w,h,.08,bronze);
      plaza(sign*d,y,0,.08,h,w,bronze);
    }
    for(const side of [-1,1])plaza(side*1.49,4.62,sign*1.49,.6,.45,.65,bronze,rock);
  }
  for(let j=0;j<16;j++){
    const a=j*pi/8+pi/16;
    const u=15.4*Math.cos(a),v=15.4*Math.sin(a);
    const y=height(...point(u,v))-height(14,-71);
    plaza(u,y+.4,-v,.14,.86,.14,iron,unit);
    plaza(u,y+.86,-v,.22,.22,.22,bronze,globe);
  }
  for(const u of [-34,-12,12,34])for(const v of [-6,6]){
    const y=height(...point(u,v))-height(14,-71);
    plaza(u,y+2.06,-v,.14,4.35,.14,iron,unit);
    plaza(u,y+.46,-v,.32,.97,.32,iron,unit);
    plaza(u,y+3.84,-v,1.38,.094,.11,iron);
    for(const k of [-1,0,1]){
      const h=k?4.15:4.74;
      plaza(u+k*.61,y+h-.26,-v,.12,.41,.12,iron,unit);
      plaza(u+k*.61,y+h,-v,.48,.54,.48,0xfff9df,globe);
    }
  }
  promenade(plaza,unit,globe,height,solids);
  plaza.finish();
  for(const u of [-59,59]){
    const fountain=site(...point(u,0),bearing);
    // Individual rim segments give a circular collision outline.
    fountain(0,.02,0,13.84,.79,13.84,granite,unit);
    for(let j=0;j<24;j++){
      const a=2*pi*j/24;
      const [x,s]=point(u+6.75*Math.cos(a),6.75*Math.sin(a));
      solids.push(obstacle(x,s,Math.sin(a+bearing),-Math.cos(a+bearing),1.81,.34));
    }
    fountain(0,.42,0,13.16,.045,13.16,0x618786,unit);
    fountain(0,.58,0,2.81,.37,2.81,ivory,unit);
    fountain(0,1.47,0,.68,1.83,.68,granite,unit);
    fountain(0,1.18,0,1.17,1.02,1.17,ivory,globe);
    fountain(0,2.34,0,3.52,.49,3.52,0x49645b,globe);
    fountain(0,2.54,0,3.68,.14,3.68,0x4b635b,unit);
    for(let j=0;j<30;j++){
      const a=2*pi*j/30;
      fountain(1.74*Math.cos(a),1.48,1.74*Math.sin(a),.035,2.13,.035,0x97b9b8,unit);
    }
    fountain.finish();
  }
}
