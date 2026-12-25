'use strict';
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.12,410);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('screen3'),alpha:true,antialias:true,powerPreference:'high-performance'})}
catch(e){$('tip').textContent='Activá la aceleración gráfica en Chrome o Edge y recargá';throw e}
let quality=0,cap=1152;
try{quality=Number(localStorage.sur40Quality)||0}catch{}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
 const k=Math.min(1,(quality===0?cap:quality===1?854:1920)/innerWidth);
 renderer.setSize(innerWidth*k,innerHeight*k,false);
 $('mode').textContent=['AUTO','LIVIANO','ALTO'][quality];
}
onresize=resize;resize();
const {sin,cos,abs,min,max,PI}=Math,clamp=(x,l,h)=>max(l,min(h,x));
let seed=40;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
scene.fog=new T.FogExp2(0xffdfb6,.0078);
scene.add(new T.HemisphereLight(0xfff8ed,0xaf9286,1.45));
const sun=new T.DirectionalLight(0xffd293,2.2);sun.position.set(6,5,-6);scene.add(sun);
const flat=color=>new T.MeshBasicMaterial({color}),mat=color=>new T.MeshLambertMaterial({color});
function mesh(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function surface(road){
 const t=texture(512,512,(c,w,h)=>{
 let im=c.createImageData(w,h);
 for(let i=0;i<w*h;i++){
 const x=i%w,y=i>>9,n=rand()+rand()-1;
 let v=road?83+n*38+sin(x*.15)*2+cos(x*.049)*5+sin(x*.025)*3+rand()*6:126+n*90+12*sin(x*.061)*cos(y*.061);
 im.data.set(road?[v,v+1,v+5,255]:[v*1.32,v,v*.51,255],4*i)}
 c.putImageData(im,0,0);
 if(road){
 c.fillStyle='#eee6d5';for(let x of [19,487])c.fillRect(x,0,6,512);
 c.fillStyle='#ffbd39';for(let x of [249,258])c.fillRect(x,0,5,512);
 for(let i=0;i<3500;i++){c.fillStyle='#15111738';c.fillRect(rand()*512,rand()*512,rand()*2,rand()*7)}
 }});
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide})
}
const lake=texture(512,512,c=>{c.fillStyle="#427588";c.fillRect(0,0,512,512);for(let i=0;i<6200;i++){c.fillStyle=rand()>.55?"#bfded640":"#0e41452a";c.fillRect(rand()*512,rand()*512,rand()*66,rand()*2)}});lake.wrapS=lake.wrapT=T.RepeatWrapping;
const asphalt=surface(true),grass=surface(false),water=new T.MeshBasicMaterial({map:lake,side:T.DoubleSide});
const road=s=>34*sin(s*.008)+19*sin(s*.016)-13*sin(s*.022),slope=s=>(road(s+.1)-road(s-.1))*5;
function strip(a,b,l,r,h1,h2,m,repeat=1){
 let p=[],uv=[],idx=[];
 for(let s=a,i=0;s<=b;s+=3,i+=2){
 let x=road(s);p.push(x+l,h1,-s,x+r,h2,-s);uv.push(0,s/12,repeat,s/12);
 if(s>a)idx.push(i-2,i-1,i,i-1,i+1,i)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();mesh(scene,g,m)
}
const pine=texture(256,512,c=>{
 c.fillStyle='#3d281f';c.fillRect(123,60,10,452);
 for(let j=0;j<380;j++){
 let y=rand()*431+5,d=(rand()>.5?1:-1),len=d*(y*.25+6)*(.3+rand()*.8);
 c.strokeStyle=['#172922','#273924','#364127','#101f20','#51532c'][Math.floor(rand()*5)];c.lineWidth=2;
 for(let k=0;k<45;k++){
 let f=rand(),x=128+f*len,v=y+abs(len)*f*.34;
 c.beginPath();c.moveTo(x,v);c.lineTo(x+d*(rand()*11),v-rand()*16+rand()*26);c.stroke()}
 }});
const pineMat=new T.MeshBasicMaterial({map:pine,alphaTest:.38,side:T.DoubleSide});
const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,0);
function batch(g,m,list){
 const o=new T.InstancedMesh(g,m,list.length),tmp=new T.Object3D();
 list.forEach(([x,y,z,w,h,d,angle=0,tint],i)=>{
 tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.y=angle;tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
 if(tint)o.setColorAt(i,new T.Color(tint))});scene.add(o)
}
const shadowGeo=new T.PlaneGeometry().rotateX(-PI/2),shadowMat=new T.MeshBasicMaterial({map:pine,color:0x15122b,transparent:true,opacity:.46,depthWrite:false});
// Instanced grass at the two shoulders. Individual blades share one texture.
const tuft=texture(128,96,c=>{
 for(let i=0;i<105;i++){
   let x=rand()*128,y=rand()*80+5;
   c.fillStyle=['#765325','#977434','#ac8641','#dab267','#634c29'][i%5];
   c.beginPath();c.moveTo(x,96);c.lineTo(x+rand()*34-11,y);c.lineTo(x+4,96);c.fill()
 }
});
const tuftMat=new T.MeshBasicMaterial({map:tuft,alphaTest:.44,side:T.DoubleSide});
const steel=mat(0x878886),stone=mat(0x746758),white=flat(0xf5efe0),red=flat(0xec4413);
for(let a=-150;a<5400;a+=150){
 const b=a+150;
 strip(a,b,-5,5,0,0,asphalt);strip(a,b,-65,-5,3,-.01,grass,6);strip(a,b,5,16,-.01,-1.6,grass);
 strip(a,b,12,320,-1.4,-1.4,water,7);
 strip(a,b,6.5,6.5,.32,.63,new T.MeshBasicMaterial({color:0x96918a,side:T.DoubleSide}));
 let tufts=[],shadows=[],trees=[],posts=[],rocks=[],markers=[],reflect=[];
 for(let s=a;s<b;s+=3){
 let x=road(s);
 posts.push([x+6.5,.23,-s,.13,.9,.15]);
 if(s%15===0)for(let side of [-1,1]){
 markers.push([x+side*5.55,.37,-s,.13,.86,.14]);reflect.push([x+side*5.55,.64,-s+.08,.14,.13,.02])}
 for(let j=0;j<3;j++){
 let dist=10+rand()*40,h=5+rand()*13;
 trees.push([x-dist,h/2+dist*.042-.7,-s,h*.55,h,1,0,rand()<.5?0xfffedd:0xa7abad]);
 if(j===0&&rand()<.083){trees.push([x+10+rand()*4,h*.33-1,-s,h*.38,h*.67,1,0,0xffffff]);shadows.push([x+3,.008,-s+5,h*.38,1,h*1.12,-.8])}
 let r=rand()*2+.3;rocks.push([x-7-r-rand()*13,0,-s,r,r*1.4,r*1.5,rand()*6])}
 }
 for(let s=a;s<b;s+=.8){
 for(let side of [-1,1]){
 let d=5.8+rand()*3.4,h=.17+rand()*.65,z=s+rand()*.6;
 let y=side===1?-(d-5)*1.59/11:(d-5)*3/60;
 tufts.push([road(z)+side*d,y+h*.45-.02,-z,1+rand()*1.7,h,1,rand()-.5])
 }}
 batch(plane,tuftMat,tufts);
 batch(shadowGeo,shadowMat,shadows);batch(plane,pineMat,trees);batch(cube,steel,posts);batch(rock,stone,rocks);batch(cube,white,markers);batch(cube,red,reflect);
}
const car=new T.Group(),body=new T.Group();scene.add(car);car.add(body);
const env=texture(512,256,c=>{let g=c.createLinearGradient(0,0,0,256);for(let [y,col] of [[0,'#080e19'],[.35,'#26262a'],[.46,'#131518'],[.5,'#efab72'],[.53,'#ffe6bd'],[.6,'#a0b6ca'],[.9,'#163356']])g.addColorStop(y,col);c.fillStyle=g;c.fillRect(0,0,512,256);c.fillStyle='#11202a';for(let i=0;i<350;i++)c.fillRect(rand()*512,108,rand()*7,rand()*31)});env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
const paint=(color,reflectivity)=>new T.MeshPhongMaterial({color,envMap:env,combine:T.MixOperation,reflectivity,shininess:90,specular:0x999999});
const blue=paint(0x1268be,.095),glass=paint(0x09131f,.067),chrome=paint(0xa8b6bf,.56),black=mat(0x101116),rubber=mat(0x19191b),led=flat(0xff3931);
function box(x,y,z,w,h,d,m,r=0,parent=body){
 let g=cube;
 if(r){
 g=new T.BoxGeometry(w,h,d,6,6,6);let p=g.attributes.position,v=new T.Vector3(),half=new T.Vector3(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i);let q=v.clone().clamp(half.clone().negate(),half);v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals()}
 let o=mesh(parent,g,m,x,y,z);if(!r)o.scale.set(w,h,d);return o
}
box(0,.47,0,1.64,.38,5.12,black,.09);
box(0,.88,0,1.93,.64,5.23,blue,.12);
box(0,1.18,-1.92,1.89,.15,1.33,blue,.07);
box(0,1.41,-.32,1.79,.59,2.16,glass,.11);
box(0,1.46,-1.46,1.72,.068,.89,glass,.03).rotation.x=-.69;
box(0,1.745,-.22,1.8,.126,1.98,blue,.062);
box(0,1.47,.75,1.81,.6,.15,blue,.07);
box(0,1.5,.83,1.56,.405,.035,glass,.017);
box(0,1.76,.782,.45,.042,.035,led);
box(0,1.21,1.71,1.83,.053,1.76,black,.026);
for(let j=0;j<18;j++)box(0,1.24,.91+j*.095,1.77,.009,.012,rubber);
box(0,1.17,2.585,1.86,.055,.09,black,.025);
box(0,.842,2.602,1.53,.565,.06,blue,.03);
box(0,1.075,2.644,.34,.076,.04,black,.018);
box(0,.45,2.59,1.97,.21,.21,chrome,.09);
box(0,.5,2.64,.66,.22,.145,black,.05);
box(0,.57,2.63,1.94,.055,.15,black);
box(0,.9,-2.62,1.82,.43,.06,black);
for(let j=0;j<3;j++)box(0,.79+j*.12,-2.66,1.78,.025,.04,chrome);
function label(txt,w,h,y,z,bg,fg){
 const map=texture(512,100,c=>{c.fillStyle=bg;c.fillRect(0,0,512,100);c.fillStyle=fg;c.font='bold 72px Arial';c.textAlign='center';c.fillText(txt,256,77,490)});
 mesh(body,plane,new T.MeshBasicMaterial({map,transparent:true}),0,y,z).scale.set(w,h,1)
}
label('A M A R O K',1.15,.126,.713,2.642,'transparent','#e5efff');
label('AF 040 AR',.48,.117,.47,2.718,'#fff','#0a1320');
const badge=texture(256,256,c=>{c.fillStyle='#0d1724';c.strokeStyle='#e1e7ef';c.lineWidth=16;c.beginPath();c.arc(128,128,116,0,7);c.fill();c.stroke();for(let line of [[[75,26],[128,127],[181,26]],[[21,78],[80,228],[128,141],[176,228],[235,78]]]){c.beginPath();for(let [x,y] of line)c.lineTo(x,y);c.stroke()}});
for(let s of [-1,1]){
 let o=mesh(body,plane,new T.MeshBasicMaterial({map:badge,transparent:true}),0,.91,s*2.69);o.rotation.y=s===1?0:PI;o.scale.setScalar(.205);
}
let wheels=[];
for(let s of [-1,1]){
 box(.847*s,.91,2.58,.213,.468,.15,mat(0x631018),.06);
 for(let y of [.78,.96,1.067])box(.853*s,y,2.664,.165,.044,.02,led);
 box(.925*s,.929,2.658,.026,.33,.026,led);
 box(.85*s,.87,2.662,.141,.047,.025,white);
 box(.78*s,1,-2.65,.37,.135,.05,white);
 box(.923*s,1.225,1.69,.07,.08,1.82,blue,.034);
 box(.84*s,1.482,.673,.156,.6,.2,blue,.07);
 box(.887*s,1.46,-.36,.04,.52,.115,black);
 box(.85*s,1.466,-1.46,.095,.105,.9,blue,.046).rotation.x=-.69;
 box(1.024*s,1.31,-1.23,.255,.158,.166,black,.07);
 box(1.025*s,1.361,-1.235,.254,.077,.167,blue,.038);
 box(.99*s,.32,-.08,.16,.08,2.26,chrome,.04);
 for(let z of [.55,-.53]){box(.971*s,1.075,z,.041,.038,.196,chrome,.018);box(.967*s,.829,z+.17,.007,.59,.01,black)}
 for(let z of [-1.64,1.47]){
 const wheel=new T.Group();wheel.position.set(.904*s,.403,z);car.add(wheel);wheels.push(wheel);
 function cyl(radius,len,m,x){
 mesh(wheel,new T.CylinderGeometry(radius,radius,len,32),m,s*x).rotation.z=PI/2}
 cyl(.403,.29,rubber,0);cyl(.274,.021,chrome,.15);cyl(.249,.022,black,.154);cyl(.086,.03,chrome,.166);
 for(let i=0;i<6;i++)box(.17*s,0,0,.02,.48,.033,chrome,0,wheel).rotation.x=i*PI/6;
 mesh(body,new T.TorusGeometry(.462,.059,6,24,PI),black,.973*s,.415,z).rotation.y=PI/2
 }
}
function rail(a,b,r,m){
 const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
 const o=mesh(body,new T.CylinderGeometry(r,r,d.length(),12),m);
 o.position.copy(u.add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
const trim=paint(0x232a32,.14);
for(let side of [-1,1]){
 const xx=side*.813;
 rail([xx,1.24,1.03],[xx*.91,1.708,.96],.047,trim);
 rail([xx,1.24,1.69],[xx*.91,1.708,.96],.043,trim);
 box(xx,1.256,1.42,.155,.055,.91,black,.025);
 box(.86*side,.397,2.672,.179,.034,.04,red,.01);
 box(.83*side,.313,1.989,.29,.34,.045,black,.02);
 box(.77*side,1.829,-.19,.054,.047,1.59,trim,.022)
}
rail([-.757,1.71,.96],[.757,1.71,.96],.048,trim);
box(0,1.711,1.008,.41,.032,.011,led);
box(0,.622,2.643,1.43,.012,.01,trim);
box(0,1.165,2.643,1.52,.018,.017,trim);
// Combine static parts in local space. Wheels and suspension still move separately.
function combineParts(group){
 const sets=new Map();
 for(const part of group.children){
  if(!part.isMesh||part.material.transparent)continue;
  if(!sets.has(part.material))sets.set(part.material,[]);
  sets.get(part.material).push(part)
 }
 for(const [material,parts] of sets){
  if(parts.length<2)continue;
  const data={position:[],normal:[],uv:[]},indices=[];
  for(const part of parts){
   part.updateMatrix();
   const geo=part.geometry.clone().applyMatrix4(part.matrix);
   const base=data.position.length/3;
   for(const key in data)data[key].push(...geo.attributes[key].array);
   for(let j=0;j<(geo.index?.count??geo.attributes.position.count);j++){
    indices.push(base+(geo.index?geo.index.getX(j):j))
   }
   group.remove(part);geo.dispose()
  }
  const joined=new T.BufferGeometry();
  for(const key in data)joined.setAttribute(key,new T.Float32BufferAttribute(data[key],key==='uv'?2:3));
  joined.setIndex(indices);mesh(group,joined,material)
 }
}
combineParts(body);wheels.forEach(combineParts);
const shadow=texture(128,128,c=>{let g=c.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'#06050be8');g.addColorStop(.59,'#070711bd');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)});
let sh=mesh(car,plane,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),-.22,.022,.24);sh.rotation.x=-PI/2;sh.scale.set(3.95,7.9,1);
for(let s=1000;s<=5000;s+=1000){
 const banner=texture(512,96,c=>{c.fillStyle='#dfff52';c.fillRect(0,0,512,96);c.fillStyle='#152123';c.font='italic 900 60px Arial';c.textAlign='center';c.fillText(s===5000?'META':'KM 0'+s/1000,256,70)});
 mesh(scene,plane,new T.MeshBasicMaterial({map:banner}),road(s),5,-s).scale.set(11,1.3,1);
 for(let d of [-1,1])box(road(s)+5.4*d,2.5,-s,.2,5,.2,black,0,scene)
}
// Suspension, grip and timing state. Roll and pitch use damped springs.
let roll=0,pitch=0,rollRate=0,pitchRate=0,lateral=0,angle=0,shift=0;
let splits=[],bestSplits=[],splitUntil=0,collisions=0,gearNow=1;
try{bestSplits=JSON.parse(localStorage.sur40Splits||'[]')||[]}catch{}
const shiftPoints=[0,32,56,82,108,135,160,185];
let keys={},x,s,v,yaw,steer,time,paused=false,done=false,view=0,started=false,record=Infinity;
try{record=+localStorage.sur40||Infinity}catch{}
function fmt(t){return new Date(Math.round(t*1000)).toISOString().slice(14,22)}
function recover(){x=road(s)+1.9;v=steer=lateral=roll=pitch=rollRate=pitchRate=shift=accel=0;gearNow=1;braking=false;angle=yaw=Math.atan(slope(s))}
function reset(){s=time=splitUntil=collisions=0;splits=[];started=done=false;recover();$('best').textContent=isFinite(record)?'MEJOR　'+fmt(record):'5 KM　 /　 ETAPA 01'}
let accel=0,braking=false;reset();
let audio,volume,tones=[],muted=false;
function sound(){
 if(audio||!window.AudioContext)return;
 audio=new AudioContext();volume=audio.createGain();volume.gain.value=0;volume.connect(audio.destination);
 for(let n of [1,1.51,3,6.01]){
 let osc=audio.createOscillator(),g=audio.createGain();osc.type=n===3?'triangle':'sine';g.gain.value=1/Math.sqrt(n);osc.connect(g);g.connect(volume);osc.start();tones.push([osc,n])}
}
function pause(){
 if(paused){$('menu').close();if(done)reset()}
 else{$('result').textContent=done?'Mejor tiempo '+fmt(record)+' · Toques '+collisions:'';
 $('title').textContent=done?'META　'+fmt(time):'PAUSA';$('resume').textContent=done?'Otra carrera':'Continuar';$('menu').showModal()}
 keys={};paused=!paused
}
$('resume').onclick=pause;$('menu').oncancel=e=>{e.preventDefault();pause()};
onblur=()=>{keys={};if(started&&!paused)pause()};
onkeydown=e=>{
 if(e.repeat)return;
 if(e.code==='Space'&&paused)return;
 let k=e.code;keys[k]=true;sound();
 if(k==='Escape'){e.preventDefault();pause()}
 if(k==='KeyG'){quality=(quality+1)%3;resize();try{localStorage.sur40Quality=quality}catch{}}
 if(k==='KeyF'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}
 if(k==='KeyM')muted=!muted;
 if(k==='KeyC')view=(view+1)%3;
 if(k==='KeyR'&&!paused){recover();if(started)time+=2}
 if(k==='KeyT'){if(paused)pause();reset()}
};
onkeyup=e=>delete keys[e.code];
function step(dt){
 const up=keys.KeyW||keys.ArrowUp,down=keys.KeyS||keys.ArrowDown,hand=keys.Space;
 if(up||down)started=true;if(!started)return;
 time+=dt;
 const lastV=v,oldYaw=yaw;
 shift=max(0,shift-dt);
 const limits=shiftPoints;
 if(!shift){
 const kmh=v*3.6;
 if(gearNow<8&&kmh>limits[gearNow]){gearNow++;shift=.17}
 else if(gearNow>1&&kmh<limits[gearNow-1]-7){gearNow--;shift=.11}
 }
 const off=abs(x-road(s))>4.7,grip=hand?.35:off?.6:1;
 let turn=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
 steer+=(turn-steer)*(1-Math.exp(-dt*(turn?4:8)));
 braking=down&&v>0||hand;
 accel=hand?0:up?(v<0?9:5.5/(1+abs(v)*.022))*grip:down?(v>0?-9:-3.2)*grip:0;
 if(shift>0&&accel>0&&v>0)accel*=.23;
 v+=accel*dt;
 v=Math.sign(v)*max(0,abs(v)-dt*(.23+.00087*v*v+(off?abs(v)*.33:0)+(hand?7:0)));
 v=clamp(v,-10,56);
 const heading=Math.atan(slope(s));
 yaw+=dt*(steer*v*.175/(1+.009*v*v)*(hand?1.65:1)+(heading-yaw)*min(2.5,abs(v)*.12)*(turn?.24:1));
 yaw=clamp(yaw,-1.17,1.17);
 // Tire slip grows on loose ground or with locked rear wheels.
 const yawRate=(yaw-oldYaw)/dt;
 lateral+=(-yawRate*v-9*grip*lateral)*dt;
 lateral=clamp(lateral,-abs(v)*.35,abs(v)*.35);
 x+=(sin(yaw)*v+cos(yaw)*lateral)*dt;
 s=clamp(s+(cos(yaw)*v-sin(yaw)*lateral)*dt,0,5000);
 if(s>=(splits.length+1)*1000){
   const ref=bestSplits[splits.length];splits.push(time);splitUntil=time+3;
   $('split').textContent='KM '+splits.length+'　'+fmt(time)+(ref?'　'+(time>ref?'+':'')+(time-ref).toFixed(2)+' s':'');
   $('split').style.color=ref&&time>ref?'#ffc4ab':'#dcff51';
 }
 if(s===0&&v<0)v=0;
 if(abs(x-road(s))>5.35){
 let side=Math.sign(x-road(s));x=road(s)+side*5.34;v*=.72;collisions++;lateral=-side*min(1.3,abs(v)*.1);yaw=heading-side*.115}
 rollRate+=(clamp(yawRate*v*.006,-.085,.085)-roll)*82*dt-13*rollRate*dt;
 pitchRate+=(clamp((v-lastV)/dt*.005,-.067,.038)-pitch)*90*dt-13*pitchRate*dt;
 roll+=rollRate*dt;pitch+=pitchRate*dt;
 angle+=(yaw*.78+Math.atan(slope(s+8))*.22-angle)*(1-Math.exp(-6*dt));
 for(let w of wheels){w.rotation.order='YXZ';w.rotation.x-=v*dt/.403;if(w.position.z<0)w.rotation.y=-steer*.35/(1+v*v*.005)}
 if(s>=5000){done=true;if(time<record){record=time;bestSplits=splits.slice();try{localStorage.sur40=time;localStorage.sur40Splits=JSON.stringify(splits)}catch{}}pause()}
}
const map=$('map').getContext('2d');
function draw(){
 const speed=abs(v)*3.6,gear=gearNow;
 const rpm=850+speed*[0,97,57,40,31,25,21,18,16][gear];
 if(audio){
 for(let [o,n] of tones)o.frequency.setTargetAtTime(rpm*n/60,audio.currentTime,.055);
 volume.gain.setTargetAtTime(muted||paused||!started?0:accel>0?.066:.036,audio.currentTime,.04)}
 car.position.set(x,0,-s);car.rotation.y=-yaw;
 body.rotation.z=roll;body.rotation.x=pitch;
 body.position.y=sin(s*1.8)*min(1,abs(v)*.06)*(abs(x-road(s))>4.7?.042:.005);
 led.color.set(braking?0xffb197:0xff2415);
 $('split').hidden=done||time>=splitUntil;
 let a=view===2?yaw:angle;
 const fov=54+min(7,speed*.037);
 if(abs(cam.fov-fov)>.15){cam.fov=fov;cam.updateProjectionMatrix()}
 const dist=[7.65,10.6,-1.94][view],height=[3.04,4.72,1.53][view];
 cam.position.set(x-sin(a)*dist,height,-s+cos(a)*dist);
 cam.rotation.order='YXZ';cam.rotation.set(view===2?-.055:-.164,-a,0);
 $('sky').style.backgroundPosition=(50+a*39)+'% '+(view===2?'10vh':'0px');
 $('speed').textContent=Math.round(speed);$('gear').textContent=v<0?'R':speed<.5?'N':gear;
 $('rpm').value=rpm;$('clock').textContent=fmt(time);$('bar').value=s;
 $('meters').textContent=((5000-s)/1000).toFixed(2).replace('.',',')+' KM A META';
 $('tip').hidden=started&&abs(x-road(s))<4.7;$('tip').textContent=started?'BANQUINA　 /　 R PARA VOLVER':'W / ↑　 ACELERÁ';
 map.clearRect(0,0,300,200);map.beginPath();
 for(let j=-24;j<170;j+=2)map.lineTo(140+1.28*(road(s+j)-road(s)),165-j);
 map.lineCap='round';map.strokeStyle='#11203085';map.lineWidth=20;map.stroke();map.strokeStyle='white';map.lineWidth=6;map.stroke();
 map.save();map.translate(140+1.28*(x-road(s)),165);map.rotate(yaw);map.fillStyle='#dcff51';map.beginPath();map.moveTo(0,-20);map.lineTo(14,14);map.lineTo(0,8);map.lineTo(-14,14);map.fill();map.restore();
 renderer.render(scene,cam)
}
let prev=0,frames=0,total=0;
function frame(now){
 let delta=prev?(now-prev)/1000:0;prev=now;
 if(!paused){
 for(let left=min(delta,.2);left>0&&!paused;left-=1/120)step(min(left,1/120));
 if(quality===0){
  total+=delta;
  if(++frames>=50){
   const limit=total>2?max(800,cap-176):total<1.03?min(1152,cap+88):cap;
   if(limit!==cap){cap=limit;resize()}
   frames=total=0
  }
 }
 }
 draw();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
