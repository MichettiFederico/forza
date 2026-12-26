'use strict';
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.12,410);
let renderer,noticeTimer;
try{renderer=new T.WebGLRenderer({canvas:$('screen3'),alpha:true,antialias:true,powerPreference:'high-performance'})}
catch(e){$('home').hidden=true;$('tip').textContent='Activá la aceleración gráfica en Chrome o Edge y recargá';throw e}
let quality=0,cap=1152,pauseRendered=false;
try{quality=Number(localStorage.sur40Quality)||0}catch{}
function resize(){
 pauseRendered=false;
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
 const wear=cos(x*PI/128)*6+sin(x*PI/16)*1.5;
 let v=road?64+n*41+wear+cos(x*.049)*3+rand()*6:95+n*77+15*sin(x*.061)*cos(y*.061);
 im.data.set(road?[v*.95,v+1,v+7,255]:[v*1.32,v,v*.51,255],4*i)}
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
// Low-cost warm highlights on the worn road and water.
function glints(material,wetness){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 surf;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n surf=position;');
  shader.fragmentShader='varying vec3 surf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 eye=normalize(surf-cameraPosition);
   float fres=pow(1.0-clamp(abs(eye.y),0.,1.),5.);
   float sunline=pow(max(0.,dot(eye.xz,normalize(vec2(.57,-1.)))),13.);
   diffuseColor.rgb+=vec3(1.,.59,.27)*fres*(.04+.55*sunline)*${wetness.toFixed(2)}*(.45+diffuseColor.g*5.);
  `);
 };material.customProgramCacheKey=()=>String(wetness);
}
glints(asphalt,.56);glints(water,1.18);
const road=s=>wet?24*sin(.013*s)-14*sin(.025*s)+47*sin(.005*s)+5*sin(.033*s):34*sin(s*.008)+19*sin(s*.016)-13*sin(s*.022),slope=s=>(road(s+.1)-road(s-.1))*5;
// Elevation in metres. Lake stays at a fixed world height.
const hill=z=>wet?7+4*sin(.015*z)+1.65*cos(.026*z):5+3.3*sin(z*.012)+1.3*sin(z*.021)-1.2*cos(z*.017);
const grade=z=>Math.atan((hill(z+3)-hill(z-3))/6);
function strip(a,b,l,r,h1,h2,m,repeat=1){
 let p=[],uv=[],idx=[],shades=[];
 for(let s=a,i=0;s<=b;s+=3,i+=2){
 let x=road(s),y=m===water?0:hill(s);p.push(x+l,y+h1,-s,x+r,y+h2,-s);uv.push(0,s/12,repeat,s/12);
 for(const edge of [l,r]){
  const shade=wet||m===water?1:canopy(s+edge*.8);
  shades.push(shade*.97,shade,shade*.95+.05)
 }
 if(s>a)idx.push(i-2,i-1,i,i-1,i+1,i)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.setAttribute('color',new T.Float32BufferAttribute(shades,3));m.vertexColors=true;g.computeVertexNormals();mesh(scene,g,m)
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

const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry();
function batch(g,m,list){
 const o=new T.InstancedMesh(g,m,list.length),tmp=new T.Object3D();
 list.forEach(([x,y,z,w,h,d,angle=0,tint],i)=>{
 tmp.position.set(x,y+hill(-z),z);tmp.scale.set(w,h,d);tmp.rotation.y=angle;tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
 if(tint)o.setColorAt(i,new T.Color(tint))});scene.add(o)
}
const shadowGeo=new T.PlaneGeometry().rotateX(-PI/2),shadowMat=new T.MeshBasicMaterial({map:pine,color:0x15122b,transparent:true,opacity:.46,depthWrite:false});
// One atlas and one draw call per 150 m sector for roadside plants and cliffs.
const atlas=new Image(),foliage=new T.MeshBasicMaterial({alphaTest:.4,side:T.DoubleSide,visible:false});
atlas.onload=()=>{
 const map=texture(atlas.width,atlas.height,(c,w,h)=>{
   c.drawImage(atlas,0,0);const pixels=c.getImageData(0,0,w,h),d=pixels.data;
   for(let j=0;j<d.length;j+=4){
     const spill=min(d[j],d[j+2])-d[j+1];
     if(spill>33){d[j+3]=0;d[j]=d[j+1]=d[j+2]=0}
     else if(spill>0){d[j+2]=min(d[j+2],d[j+1]);d[j]-=spill}
   }
   c.putImageData(pixels,0,0)
 });
 foliage.map=map;foliage.visible=true;foliage.needsUpdate=true
};
atlas.src=alpineAtlas;
function grove(trees,rocks,tufts){
 const vertices=[],uv=[],ids=[],tints=[];
 function add(x,y,z,w,h,slot,lum){
  let k=vertices.length/3,l=(slot%4+.014)/4,r=l+.243,b=slot<4?.503:.003,t=b+.494;
  y+=hill(-z);
  vertices.push(x-w/2,y,z,x+w/2,y,z,x+w/2,y+h,z,x-w/2,y+h,z);
  uv.push(l,b,r,b,r,t,l,t);ids.push(k,k+1,k+2,k,k+2,k+3);
  for(let n of [.43,.56,.98,.86])tints.push(lum*n,lum*n,lum*n);
 }
 for(const [x,y,z,w,h] of trees)add(x,y-h*.51,z,h*.94,h,Math.floor(rand()*4),.72+rand()*.32);
 for(const [x,y,z,r] of rocks)add(x,(x>road(-z)?(x-road(-z)-5)/12:0)-.29,z,r*2.7,r*2.2,rand()<.5?4:5,.63);
 for(const [x,y,z,w,h] of tufts)add(x,y-.58*h,z,w*.78,h*1.18,rand()<.72?6:7,.8);
 const g=new T.BufferGeometry();g.setIndex(ids);
 for(const [key,arr,size] of [['position',vertices,3],['uv',uv,2],['color',tints,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
 foliage.vertexColors=true;mesh(scene,g,foliage)
}
const steel=mat(0x878886),white=flat(0xf5efe0),red=flat(0xec4413);
function canopy(z){
 return 1-.53*clamp((sin(z*.136)+sin(z*.037)+.45*sin(z*.86)-.25)*.82,0,1)
}
// A galvanized W-beam with two ridges and a folded top edge.
const galvanized=new T.MeshPhongMaterial({color:0x88949a,specular:0xb6c2ce,shininess:36,side:T.DoubleSide});
function barrier(a,b){
 const profile=[[.05,.31],[-.052,.35],[-.052,.397],[.027,.455],[.027,.48],[-.052,.545],[-.052,.594],[.05,.633],[.094,.625]];
 const pos=[],idx=[];
 for(let z=a;z<=b;z+=3){
  const base=pos.length/3,n=profile.length;
  profile.forEach(([dx,dy],k)=>{
   pos.push(road(z)+6.43+dx,hill(z)+dy,-z);
   if(base&&k){const i=base+k;idx.push(i-n-1,i-1,i,i-n-1,i,i-n)}
  })
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();mesh(scene,g,galvanized)
}
function buildRoad(){
for(let a=-150;a<5400;a+=150){
 const b=a+150;
 strip(a,b,-5,5,0,0,wet?wetSurface:asphalt);strip(a,b,-65,-5,3,-.01,grass,6);const forest=wet&&!(a>=1650&&a<2250||a>=3900&&a<4500);
 if(forest){
  strip(a,b,5,65,-.01,5,grass,6);
  strip(a,b,65,104,5,26,grass,4)
 }
 else{strip(a,b,5,16,-.01,-1.6,grass);strip(a,b,16,34,-1.6,-14,grass,2);
 strip(a,b,15,320,-1.4,-1.4,water,7);}
 barrier(a,b);
 let tufts=[],shadows=[],trees=[],posts=[],rocks=[],markers=[],reflect=[];
 for(let s=a;s<b;s+=3){
 let x=road(s);
 posts.push([x+6.55,.185,-s,.115,.858,.15]);
 if(s%15===0)for(let side of [-1,1]){
 markers.push([x+side*5.55,.37,-s,.13,.86,.14]);reflect.push([x+side*5.55,.64,-s+.08,.14,.13,.02])}
 for(let j=0;j<3;j++){
 let dist=10+rand()*40,h=5+rand()*13;
 trees.push([x-dist,h/2+dist*.042-.7,-s,h*.55,h,1,0,rand()<.5?0xfffedd:0xa7abad]);
 if(forest&&j<2){let offset=10+rand()*33;
 if(j===0&&rand()<.45){const size=.85+rand()*1.45;rocks.push([x+8+size+rand()*8,0,-s,size,size,size,0])}
 trees.push([x+offset,h/2+offset*.084-.74,-s,h*.55,h,1]);}
 else if(!forest&&j===0&&rand()<.115){trees.push([x+10+rand()*4,h*.33-1,-s,h*.38,h*.67,1,0,0xffffff]);shadows.push([x+3,.008,-s+5,h*.38,1,h*1.12,-.8])}
 let r=rand()*2+.3;rocks.push([x-7-r-rand()*13,0,-s,r,r*1.4,r*1.5,rand()*6])}
 }
 for(let s=a;s<b;s+=.8){
 for(let side of [-1,1]){
 let d=5.8+rand()*3.4,h=.17+rand()*.65,z=s+rand()*.6;
 let y=side===1?(forest?(d-5)/12:-(d-5)*1.59/11):(d-5)*3/60;
 tufts.push([road(z)+side*d,y+h*.45-.02,-z,1+rand()*1.7,h,1,rand()-.5])
 }}
 grove(trees,rocks,tufts);
 batch(shadowGeo,shadowMat,shadows);batch(cube,steel,posts);batch(cube,white,markers);batch(cube,red,reflect);
}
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
box(0,1.231,-1.93,.73,.098,1.21,blue,.047);
for(const side of [-1,1]){
 const rib=box(.47*side,1.236,-1.905,.105,.074,1.255,blue,.036);
 rib.rotation.y=side*.14
}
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
 for(let i=0;i<5;i++)for(let offset of [-.06,.06])
  box(.17*s,0,0,.02,.48,.017,chrome,0,wheel).rotation.x=i*PI/5+offset;
 for(let n=0;n<36;n++){
  const a=n*PI/18;
  box(0,.399*cos(a),.399*sin(a),.277,.011,.038,rubber,0,wheel).rotation.x=a
 }
 for(let n=0;n<6;n++){
  const a=n*PI/3;
  box(.185*s,.06*cos(a),.06*sin(a),.013,.016,.016,black,0,wheel)
 }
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
function buildBanners(){
for(let s=1000;s<=5000;s+=1000){
 const banner=texture(512,96,c=>{c.fillStyle='#dfff52';c.fillRect(0,0,512,96);c.fillStyle='#152123';c.font='italic 900 60px Arial';c.textAlign='center';c.fillText(s===5000?'META':'KM 0'+s/1000,256,70)});
 mesh(scene,plane,new T.MeshBasicMaterial({map:banner}),road(s),5+hill(s),-s).scale.set(11,1.3,1);
 for(let d of [-1,1])box(road(s)+5.4*d,2.5+hill(s),-s,.2,5,.2,black,0,scene)
}
}
// Suspension, grip and timing state. Roll and pitch use damped springs.
let roll=0,pitch=0,rollRate=0,pitchRate=0,lateral=0,angle=0,shift=0;
let splits=[],bestSplits=[],splitUntil=0,collisions=0,gearNow=1;
try{bestSplits=JSON.parse(localStorage.sur40Splits||'[]')||[]}catch{}
const shiftPoints=[0,32,56,82,108,135,160,185];
let keys={},x,s,v,yaw,steer,time,paused=false,done=false,view=3,started=false,record=Infinity;
try{
 record=+localStorage.sur40||Infinity;
 const camera=localStorage.getItem('sur40Camera');
 if(camera!==null&&/^[0-3]$/.test(camera))view=Number(camera)
}catch{}
// The opponent follows the same centreline and adjusts speed before each bend.
const opponent=car.clone(true),copper=paint(0xff6024,.12),rear=flat(0xfa1709);
opponent.traverse(o=>{if(o.material===blue)o.material=copper;if(o.material===led)o.material=rear});
scene.add(opponent);
// Thin LED halos and reflections are attached to each truck in world space.
const haloTex=texture(96,96,c=>{
 const g=c.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#ff8868');g.addColorStop(.24,'#ff241488');g.addColorStop(1,'#ef000000');
 c.fillStyle=g;c.fillRect(0,0,96,96)
});
function lamps(vehicle){
 const light=new T.SpriteMaterial({map:haloTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 for(const side of [-1,1]){
  const lamp=new T.Sprite(light);lamp.position.set(side*.857,.92,2.723);lamp.scale.set(.71,.97,1);vehicle.add(lamp);
 }
 return light
}
const playerLight=lamps(car),foeLight=lamps(opponent);
function finishPaint(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localPos=position;');
  shader.fragmentShader='varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float h=localPos.y;
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   float band=smoothstep(.8,1.25,h);
   float glint=pow(max(0.,1.-abs(h-1.125)*14.),3.);
   outgoingLight*=.49+band*.61;
   outgoingLight+=vec3(.36,.51,.68)*glint*.22+vec3(.9,.55,.3)*pow(edge,3.)*.54;
   #include <opaque_fragment>
  `);
 };
}
finishPaint(blue);finishPaint(copper);
const warning=texture(256,256,c=>{
 c.fillStyle='#141921';c.fillRect(0,0,256,256);
 c.fillStyle='#ffcc34';c.beginPath();c.moveTo(20,15);c.lineTo(121,15);c.lineTo(236,128);c.lineTo(121,241);c.lineTo(20,241);c.lineTo(132,128);c.fill()
});
const warningMat=new T.MeshBasicMaterial({map:warning,side:T.DoubleSide});
function buildWarnings(){
let leftSigns=[],rightSigns=[],stake=[];
for(let j=40;j<4950;j+=30){
 const bend=slope(j+20)-slope(j-20);
 if(abs(bend)<.31)continue;
 const d=Math.sign(bend);
 for(let n=0;n<3;n++){
  const z=j+10*n,xx=road(z)-d*5.98;
  (d<0?leftSigns:rightSigns).push([xx,1.38,-z,1.08,1.08,1]);
  stake.push([xx,.69,-z,.085,1.54,.085])
 }
}
batch(plane,warningMat,rightSigns);batch(plane.clone().rotateY(PI),warningMat,leftSigns);batch(cube,steel,stake);
}
// Both stages share the truck and textures. Build road geometry once per stage.
const stages=[new T.Group(),new T.Group()];
const names=['Paso del Lago','Bosque de Niebla'];
let wet=false,selectedTrack=0,recordKey='sur40';
const wetSurface=new T.MeshBasicMaterial({map:asphalt.map,side:T.DoubleSide});
const puddles={value:new T.Vector3()},tail={value:new T.Vector3()};
wetSurface.onBeforeCompile=shader=>{
 shader.uniforms.rival=puddles;
 shader.uniforms.tail=tail;
 shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n pos=position;');
 shader.fragmentShader='varying vec3 pos; uniform vec3 rival, tail;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 dir=normalize(pos-cameraPosition);
 float noise=texture2D(map,vec2(pos.x*.042,pos.z*.112)).r;
 float ripple=sin(pos.z*27.+noise*13.)*.024;
 float pool=smoothstep(.1,.6,noise*1.9+.19*sin(pos.x*3.2+sin(pos.z*.73)));
 float fres=pow(1.-clamp(abs(dir.y),0.,1.),3.);
 float sky=clamp(1.-abs(dir.x+.15*dir.y)*1.9+ripple,0.,1.);
 float scatter=.78+.22*sin(pos.x*5.9+sin(pos.x*3.4)+pos.z*.13+noise*3.);
 diffuseColor.rgb=diffuseColor.rgb*.49+vec3(.48,.64,.76)*fres*sky*(.12+.41*pool)*scatter;
 vec2 beam=pos.xz-tail.xy;
 float depth=-beam.y;
 float lane=abs(beam.x-beam.y*tail.z);
 float width=1.6+max(depth,0.)*.19;
 float cone=smoothstep(2.,6.,depth)*(1.-smoothstep(10.,32.,depth))*(1.-smoothstep(width*.42,width,lane));
 diffuseColor.rgb+=cone*(vec3(.119,.127,.112)+diffuseColor.rgb*.65);
 for(int k=0;k<2;k++){
   vec3 lamp=k==0?tail:rival;
   vec2 p=pos.xz-lamp.xy;
   float spread=abs(abs(p.x-p.y*lamp.z)-.85);
   float line=exp(-spread*7.0-abs(p.y-3.)*.58);
   diffuseColor.rgb+=vec3(1.,.04,.009)*line*pool*.85;
 }
 `);
};
function makeStage(id){
 wet=!!id;const group=stages[id];
 if(!group.children.length){
   const start=scene.children.length;
   seed=wet?7301:40;
   buildRoad();buildBanners();buildWarnings();
   group.add(...scene.children.slice(start));scene.add(group)
 }
 for(const stage of stages)stage.visible=stage===group;
 $('sky').classList.toggle('storm',wet);
 $('stage').textContent=names[id].toUpperCase();
 scene.fog=new T.FogExp2(wet?0x9db2c2:0xffdfb6,wet?.012:.0078);
 sun.color.set(wet?0xe1edff:0xffd293);sun.intensity=wet?1.05:2.2;
 foliage.color.set(wet?0x85b3b9:0xffffff);grass.color.set(wet?0x80ae98:0xffffff);
 shadowMat.opacity=wet?.09:.46;
 recordKey=wet?'sur40Forest':'sur40';record=Infinity;bestSplits=[];bestPace=[];
 try{
  record=+localStorage[recordKey]||Infinity;
  bestSplits=JSON.parse(localStorage[recordKey+'Splits']||'[]')||[];
  const saved=JSON.parse(localStorage[recordKey+'Pace']||'null');
  if(saved?.time===record&&saved.points?.length===3003&&Array.isArray(saved.points)&&saved.points.every(Number.isFinite))bestPace=saved.points
 }catch{}
}
function chooseTrack(n){
 selectedTrack=(n+2)%2;
 document.querySelectorAll('[data-track]').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===selectedTrack)));
 $('forecast').textContent=selectedTrack?'LLUVIA　·　5 KM　·　ASFALTO MOJADO':'ATARDECER　·　5 KM　·　ASFALTO SECO';
 $('home').classList.toggle('rainy',!!selectedTrack)
}
for(const el of document.querySelectorAll('[data-track]'))el.onclick=()=>chooseTrack(+el.dataset.track);
chooseTrack(0);
// Rain streaks fall in a world-space volume recycled around the active camera.
const countRain=1500,streaks=new Float32Array(countRain*6),rainGeo=new T.BufferGeometry();
rainGeo.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd5efff,transparent:true,opacity:.23,depthWrite:false}));
rain.frustumCulled=false;scene.add(rain);
function weather(){
 rain.visible=wet;if(!wet)return;
 tail.value.set(x,-s,-Math.tan(yaw));
 puddles.value.set(race===0?road(foe)-1.94:9999,-foe,-slope(foe));
 const n=quality===1?520:countRain;
 rainGeo.setDrawRange(0,n*2);
 const wrap=(v,w)=>v-Math.floor(v/w)*w;
 for(let i=0;i<n;i++){
  const j=i*6;
  const rx=cam.position.x-15+wrap(i*6.14159+time*2.4-cam.position.x,30);
  const ry=cam.position.y-5+wrap(i*7.773-time*(14+i%6)-cam.position.y,15);
  const rz=cam.position.z-36+wrap(i*3.339-cam.position.z,37);
  streaks[j]=rx;streaks[j+1]=ry;streaks[j+2]=rz;
  streaks[j+3]=rx-.036;streaks[j+4]=ry+.26;streaks[j+5]=rz-v*.012
 }
 rainGeo.attributes.position.needsUpdate=true
}

// One instanced ribbon of arrows samples the upcoming arc, not the driver's steering.
const arrow=texture(128,128,c=>{
 c.fillStyle='white';c.beginPath();c.moveTo(0,65);c.lineTo(64,7);c.lineTo(128,65);c.lineTo(128,118);c.lineTo(64,60);c.lineTo(0,118);c.fill()
});
const route=new T.InstancedMesh(shadowGeo,new T.MeshBasicMaterial({map:arrow,transparent:true,depthWrite:false,opacity:.74,side:T.DoubleSide}),18);
route.frustumCulled=false;scene.add(route);
const sample=new T.Object3D(),tint=new T.Color();
function drivingLine(speed){
 route.visible=guide&&race!==2;
 if(!route.visible)return;
 let count=0;
 for(let i=0;i<18;i++){
  const z=Math.floor(s/5)*5+15+i*5;
  if(z>=5000)break;
  const bend=slope(z+34)-slope(z-12);
  if(abs(bend)<.21)continue;
  sample.position.set(road(z)+1.75+clamp(bend*1.2,-.9,.9),hill(z)+.057,-z);
  sample.rotation.set(grade(z)*cos(Math.atan(slope(z))),-Math.atan(slope(z)),0,'YXZ');
  sample.scale.set(.79,1,1.44);sample.updateMatrix();
  route.setMatrixAt(count,sample.matrix);
  route.setColorAt(count++,tint.set(speed>(wet?112:129)-abs(bend)*68?0xff7236:0x68ffdb))
 }
 route.count=count;route.instanceMatrix.needsUpdate=true;if(route.instanceColor)route.instanceColor.needsUpdate=true;
}

let foe=0,foeSpeed=0,foeFinish=0,duelTouch=0,selected=0,race=0,home=true,guide=true;
const buttons=[...document.querySelectorAll('[data-race]')];
const descriptions=['Superá a tu rival en los 5 km del paso de montaña.','Mejorá tu tiempo y compará cada kilómetro.','Recorré la costa sin rival ni cronómetro.'];
function selectMode(i){
 selected=(i+3)%3;
 buttons.forEach((b,j)=>b.classList.toggle('sel',j===selected));
 $('desc').textContent=descriptions[selected]
}
function launch(i){
 makeStage(selectedTrack);prev=performance.now();total=frames=0;race=i;home=false;$('home').hidden=true;reset();sound();
 $('event').textContent=['DUELO EN RUTA','CONTRARRELOJ','PASEO'][race];
 $('clock').hidden=race===2;$('best').hidden=race!==1;
 $('pos').hidden=race!==0;$('guide').hidden=race===2;
}
buttons.forEach((b,i)=>{b.onmouseenter=()=>selectMode(i);b.onclick=()=>launch(i);b.onfocus=()=>selectMode(i)});
$('back').onclick=()=>{if(paused)pause();reset();home=true;
 if(volume)for(const amp of [volume,windGain,gritGain]){amp.gain.cancelScheduledValues(audio.currentTime);amp.gain.value=0}
 $('home').hidden=false;selectMode(race)};
function aiStep(dt,noContact=false){
 const bend=abs(slope(foe+58)-slope(foe+8));
 const target=(wet?30:33)-min(13,bend*20);
 foeSpeed+=clamp(target-foeSpeed,-6*dt,4.32*dt);
 foe+=foeSpeed*dt/Math.hypot(1,slope(foe));
 if(!foeFinish&&foe>=5000)foeFinish=time;
 if(foe>5150){foe=5150;foeSpeed=0;return}
 duelTouch=max(0,duelTouch-dt);if(noContact)return;
 const dx=x-(road(foe)-1.94),dz=s-foe,h=Math.atan(slope(foe));
 const gap=dx*sin(h)+dz*cos(h),side=dx*cos(h)-dz*sin(h);
 if(abs(gap)<5.1&&abs(side)<1.98){
   if(!duelTouch){collisions++;duelTouch=.5}
   if(abs(gap)>4.35){
    if(gap<0){s=max(0,s-(5.1+gap));v=min(v,foeSpeed*.94)}
    else{foe-=5.1-gap;foeSpeed=min(foeSpeed,max(0,v*.94))}
   }else{
    const push=(side<0?-1:1)*(1.99-abs(side));
    x+=push*cos(h);s=clamp(s-push*sin(h),0,5000);lateral=push*1.4;
   }
 }
}
const dial=$('tach').getContext('2d');
function instruments(speed,rpm){
 dial.clearRect(0,0,380,380);
 for(let i=0;i<62;i++){
  const a=(.79+i/61*1.42)*PI,r=i%5?172:160;
  dial.lineWidth=i%5?3:5;
  dial.strokeStyle=i<rpm/4800*62?(i>50?'#ff6038':'#ddff48'):'#ffffff65';
  dial.beginPath();dial.moveTo(190+r*cos(a),190+r*sin(a));dial.lineTo(190+182*cos(a),190+182*sin(a));dial.stroke()
 }
 opponent.visible=race===0&&foe>s-9&&foe<s+285;
 if(opponent.visible){
  opponent.position.set(road(foe)-1.94,hill(foe)+.018,-foe);
  opponent.rotation.set(grade(foe)*cos(Math.atan(slope(foe))),-Math.atan(slope(foe)),0,'YXZ');
  rear.color.set(foeSpeed>27&&abs(slope(foe+58)-slope(foe+8))>.27?0xffaa85:0xe6150a);
  for(const child of opponent.children)if(child.isGroup&&child.position.y>.3)child.rotation.x=-foe/.403;
 }
 $('pos').textContent=(s>=foe?'1.º':'2.º')+' / 2　'+Math.round(abs(s-foe))+' m';
 const delta=slope(s+65)-slope(s+10),hard=abs(delta)>.44;
 $('guide').textContent=guide&&started&&s<4930&&abs(delta)>.22?(delta>0?'↱  DERECHA':'↰  IZQUIERDA')+(hard&&speed>(wet?82:98)?'　FRENÁ':''):'';
 $('guide').style.color=hard?'#ffb75a':'white';
}

// One sample per 5 m, indexed by distance, so each comparison uses the same point.
let pace=[],bestPace=[],previousSplits=[],newBest=false,topSpeed=0,refIndex=0,showRef=true;
const ghost=car.clone(true);
const ghostMat=new T.MeshBasicMaterial({color:0x63efff,transparent:true,opacity:.21,depthWrite:false});
ghost.traverse(o=>{
 if(o.isSprite||o.material?.transparent)o.visible=false;
 else if(o.isMesh)o.material=ghostMat
});
ghost.visible=false;scene.add(ghost);
function resetPace(){
 pace=[0,1.9,Math.atan(slope(0))];refIndex=0;
 topSpeed=0;newBest=false;previousSplits=bestSplits.slice()
}
function samplePace(){
 topSpeed=max(topSpeed,abs(v)*3.6);
 if(race!==1)return;
 if(s>=pace.length/3*5)pace.push(+time.toFixed(3),+(x-road(s)).toFixed(3),+yaw.toFixed(4))
}
function reference(){
 const delta=$('delta');
 ghost.visible=false;delta.hidden=true;
 if(race!==1||!showRef||!started||bestPace.length!==3003||done)return;
 const i=min(999,Math.floor(s/5))*3,f=s/5-i/3;
 const diff=time-(bestPace[i]*(1-f)+bestPace[i+3]*f);
 delta.hidden=false;delta.style.color=diff>0?'#ffb194':'#88ffff';
 delta.textContent=(diff>0?'+':'')+diff.toFixed(2)+' s　/　RÉCORD';
 while(refIndex<2997&&bestPace[refIndex+3]<time)refIndex+=3;
 const j=refIndex,u=clamp((time-bestPace[j])/max(.001,bestPace[j+3]-bestPace[j]),0,1);
 const z=(j/3+u)*5,xx=road(z)+bestPace[j+1]*(1-u)+bestPace[j+4]*u;
 const a=bestPace[j+2]*(1-u)+bestPace[j+5]*u;
 if(time>record)return;
 if(z>s-15&&z<s+165){
  map.fillStyle='#71f3ff';map.beginPath();map.arc(140+1.28*(xx-road(s)),165-z+s,9,0,7);map.fill()
 }
 if(z<s+2.8||z>s+125||quality===1)return;
 ghost.visible=true;ghost.position.set(xx,hill(z)+.03,-z);
 ghost.rotation.set(grade(z)*cos(a),-a,0,'YXZ');
 ghostMat.opacity=.17*clamp((z-s-2.8)/5,0,1)
}
function showFinish(){
 const summary=$('summary');summary.hidden=!done;
 $('help').hidden=done;
 if(!done)return;
 summary.replaceChildren();
 const row=(a,b,c,color='white')=>{
  for(const text of [a,b,c]){
   const span=document.createElement('span');span.textContent=text;
   span.style.color=color;summary.appendChild(span)
  }
 };
 row('VELOCIDAD MÁX.',Math.round(topSpeed)+' km/h',collisions+' TOQUES','#dbff48');
 if(race===2)return;
 row('TRAMO','TIEMPO',race===1?'VS. RÉCORD':'ACUMULADO','#91a5b5');
 splits.forEach((t,i)=>{
  const sector=t-(splits[i-1]||0),diff=sector-(previousSplits[i]-(previousSplits[i-1]||0));
  const valid=race===1&&Number.isFinite(diff);
  row('KM '+(i+1),fmt(sector),race===0?fmt(t):valid?(diff>0?'+':'')+diff.toFixed(2)+' s':'—',valid?(diff>0?'#ffae7b':'#7fffe6'):'white')
 })
}

function fmt(t){return new Date(Math.round(t*1000)).toISOString().slice(14,22)}
function recover(){angular=reverseDelay=heave=bounce=0;x=road(s)+1.9;v=steer=lateral=roll=pitch=rollRate=pitchRate=shift=accel=0;gearNow=1;braking=false;angle=yaw=Math.atan(slope(s))}
function reset(){resetPace();foe=foeSpeed=foeFinish=duelTouch=0;s=time=splitUntil=collisions=0;splits=[];started=done=false;recover();$('best').textContent=isFinite(record)?'MEJOR　'+fmt(record):'5 KM　 /　 ETAPA 01'}
let heave=0,bounce=0,angular=0,reverseDelay=0;
let accel=0,braking=false;reset();
let audio,volume,tones=[],muted=false,windGain,gritGain,engineFilter;
function sound(){
 if(audio||!window.AudioContext)return;
 audio=new AudioContext();volume=audio.createGain();volume.gain.value=0;
 engineFilter=audio.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=420;
 volume.connect(engineFilter);engineFilter.connect(audio.destination);
 const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function layer(hz,q){
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
  gain.gain.value=0;src.connect(filter);filter.connect(gain);gain.connect(audio.destination);src.start();return gain
 }
 windGain=layer(440,.58);gritGain=layer(1720,1.6);
 for(let n of [1,1.5,3,6.01,9,12.02]){
 let osc=audio.createOscillator(),g=audio.createGain();osc.type=n===3?'triangle':'sine';g.gain.value=n===3?1.2:.64/Math.sqrt(n);osc.connect(g);g.connect(volume);osc.start();tones.push([osc,n])}
}
// Drag to look around. Always return to the road when the pointer is released.
const look={pan:0,tilt:0,tx:0,ty:0,id:null};
const windshieldInput=$('shade');
function releaseLook(){
 look.id=null;look.tx=look.ty=0
}
function centerLook(){
 releaseLook();look.pan=look.tilt=0
}
window.addEventListener('pointerdown',e=>{
 if(home||paused||view!==3||e.button!==0||look.id!==null)return;
 look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;
 windshieldInput.setPointerCapture(e.pointerId)
});
window.addEventListener('pointermove',e=>{
 if(look.id!==e.pointerId)return;
 look.tx=clamp((e.clientX-look.x)/innerWidth*1.45,-.35,.43);
 look.ty=clamp((look.y-e.clientY)/innerHeight*.68,-.225,.08)
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,e=>{
 if(look.id===e.pointerId)releaseLook()
});
function pause(){
 centerLook();
 if(paused){$('menu').close();if(done)reset()}
 else{showFinish();$('result').textContent=done?(race===0?(foeFinish?'Segundo puesto':'Primer puesto'):race===1?(newBest?'NUEVO RÉCORD　':'MEJOR TIEMPO　')+fmt(record):'Llegaste al mirador'):'';
 $('title').textContent=done?(race===2?'FIN DEL PASEO':'META　'+fmt(time)):'PAUSA';$('resume').textContent=done?'Otra carrera':'Continuar';$('menu').showModal()}
 keys={};paused=!paused;pauseRendered=false
}
$('resume').onclick=pause;$('menu').oncancel=e=>{e.preventDefault();pause()};
onblur=()=>{keys={};if(started&&!paused)pause()};
onkeydown=e=>{
 if(e.repeat)return;
 if(e.code==='Space'&&paused)return;
 let k=e.code;
 if(home){
   if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();chooseTrack(1-selectedTrack);return}
   if(k==='Space'&&e.target.hasAttribute?.('data-track'))return;
   if(['ArrowUp','ArrowDown','Enter','Space','KeyW'].includes(k))e.preventDefault();
   if(k==='ArrowUp'||k==='ArrowDown'){selectMode(selected+(k==='ArrowUp'?-1:1));buttons[selected].focus()}
   if(['Enter','Space','KeyW'].includes(k)){launch(selected);if(k==='KeyW')keys[k]=true}
   return
 }
 if(k==='KeyH'){showRef=!showRef;pauseRendered=false}
 if(k==='KeyL'){guide=!guide;pauseRendered=false}
 keys[k]=true;sound();
 if(k==='Escape'){e.preventDefault();pause()}
 if(k==='KeyG'){quality=(quality+1)%3;resize();try{localStorage.sur40Quality=quality}catch{}}
 if(k==='KeyF'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}
 if(k==='KeyM'){muted=!muted;pauseRendered=false}
 if(k==='KeyC'||k==='KeyV'){
   centerLook();view=k==='KeyV'?(view===3?0:3):(view+1)%4;pauseRendered=false;
   try{localStorage.setItem('sur40Camera',String(view))}catch{}
   $('camNotice').textContent=['SEGUIMIENTO','PANORÁMICA','CAPÓ','CABINA'][view];$('camNotice').hidden=false;
   clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('camNotice').hidden=true,1600)
 }
 if(k==='KeyR'&&!paused){recover();if(started)for(let i=0;i<240;i++){time+=1/120;if(race===0)aiStep(1/120,true)}}
 if(k==='KeyT'){centerLook();if(paused)pause();reset()}
};
onkeyup=e=>delete keys[e.code];
// Sample the triangular strip under each contact patch. The mesh has a 3 m pitch.
function pavement(z){
 const a=Math.floor(z/3)*3;
 return hill(a)+(hill(a+3)-hill(a))*(z-a)/3
}
function wheelContact(){
 const cs=cos(yaw),sn=sin(yaw),rise=grade(s)*cs;
 let nose=0,back=0,left=0,right=0;
 for(const w of wheels){
  const wx=w.position.x,wz=w.position.z;
  const z=s-wz*cs-wx*sn;
  const distance=abs(x+wx*cs-wz*sn-road(z));
  const rough=clamp((distance-4.62)*2,0,1);
  const ripple=.0021*sin(z*2.3)+rough*(.019*sin(z*4.5)+.009*sin(z*12.3));
  const h=pavement(z)-hill(s)+wz*rise+ripple;
  w.position.y=.404+h;
  if(wz<0)nose+=h;else back+=h;
  if(wx<0)left+=h;else right+=h
 }
 body.position.y=(nose+back)*.25+heave;
 body.rotation.x=pitch+(nose-back)/6.22;
 body.rotation.z=roll+(right-left)/3.616
}
// Speed-dependent steering, a limited tire force budget and a damped yaw response.
function corner(dt,turn,hand,off,lastV){
 const speed=abs(v),mu=(wet?.76:1)*(off?.58:1);
 const heading=Math.atan(slope(s));
 const steeringAngle=steer*.51/(1+.0078*speed*speed);
 const load=clamp(abs(v-lastV)/(dt*9.81*mu),0,.97);
 const reserve=Math.sqrt(1-load*load);
 const limit=9.81*mu*reserve/max(3,speed);
 const driver=v*Math.tan(steeringAngle)/3.11;
 const alignment=(heading-yaw)*min(2.5,speed*.12)*(turn?.19:1);
 const goal=clamp(driver+alignment,-limit,limit)*(hand?1.7:1);
 angular+=(goal-angular)*(1-Math.exp(-dt*(hand?4.7:10.5)*mu));
 yaw=clamp(yaw+angular*dt,-1.17,1.17);
 lateral+=(-angular*v-(hand?2.4:10)*mu*lateral)*dt;
 lateral=clamp(lateral,-speed*.38,speed*.38);
 const scrub=abs(lateral*angular)*.32;
 v-=Math.sign(v)*min(speed,scrub*dt);
 return angular
}

function step(dt){
 const up=keys.KeyW||keys.ArrowUp,down=keys.KeyS||keys.ArrowDown,hand=keys.Space;
 if(up||down)started=true;if(!started)return;
 time+=dt;if(race===0)aiStep(dt);
 const lastV=v;
 shift=max(0,shift-dt);
 const limits=shiftPoints;
 if(!shift){
 const kmh=v*3.6;
 if(gearNow<8&&kmh>limits[gearNow]){gearNow++;shift=.17}
 else if(gearNow>1&&kmh<limits[gearNow-1]-7){gearNow--;shift=.11}
 }
 const off=abs(x-road(s))>4.55,grip=(hand?.35:off?.6:1)*(wet?.76:1);
 let turn=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
 // Quick countersteer; smaller corrections at highway speed.
 const response=turn*steer<0?10:turn?5.5-min(2,abs(v)*.047):8.5;
 steer+=(turn-steer)*(1-Math.exp(-dt*response));
 const slowing=down&&v>0||up&&v<0;
 braking=Boolean(hand||slowing||down&&v===0);
 // Hold the brake for a moment at rest before engaging reverse.
 if(!down||v>0||up)reverseDelay=0;else reverseDelay+=dt;
 const reverse=down&&(v<0||reverseDelay>.38);
 const motor=up?min(5.6,94/max(abs(v),1)):reverse?-3.4:0;
 const force=slowing?-Math.sign(v)*9.15:hand?0:motor;
 accel=force*grip;
 if(shift>0&&accel>0&&v>0)accel*=.24;
 const hillForce=abs(v)>.55?9.81*sin(grade(s))*cos(yaw):0;
 v+=(accel-hillForce)*dt;
 const drag=.18+.00072*v*v+(off?abs(v)*.24:0)+(hand?6.5:0);
 v=Math.sign(v)*max(0,abs(v)-dt*drag);
 if(slowing&&v*lastV<=0)v=0;
 v=clamp(v,-10,56);
 const heading=Math.atan(slope(s));
 const yawRate=corner(dt,turn,hand,off,lastV);
 x+=(sin(yaw)*v+cos(yaw)*lateral)*dt;
 s=clamp(s+(cos(yaw)*v-sin(yaw)*lateral)*dt,0,5000);
 samplePace();
 if(s>=(splits.length+1)*1000){
   const ref=bestSplits[splits.length];splits.push(time);splitUntil=time+3;
   $('split').textContent='KM '+splits.length+'　'+fmt(time)+(ref?'　'+(time>ref?'+':'')+(time-ref).toFixed(2)+' s':'');
   $('split').style.color=ref&&time>ref?'#ffc4ab':'#dcff51';
 }
 if(s===0&&v<0){v=0;lateral=0}
 if(abs(x-road(s))>5.05){
 let side=Math.sign(x-road(s));x=road(s)+side*5.04;const impact=abs(v*sin(yaw-heading)+lateral);
 v*=clamp(.88-impact*.035,.48,.88);angular=0;collisions++;bounce=-min(1.3,impact*.17);lateral=-side*min(1.3,abs(v)*.1);yaw=heading-side*.115}
 rollRate+=(clamp(yawRate*v*.006,-.085,.085)-roll)*82*dt-13*rollRate*dt;
 pitchRate+=(clamp((v-lastV)/dt*.005,-.067,.038)-pitch)*90*dt-13*pitchRate*dt;
 const vertical=clamp((grade(s+1.6)-grade(s-1.6))*v*v/3.2,-6,6);
 bounce+=(-vertical-128*heave-14*bounce)*dt;
 heave=clamp(heave+bounce*dt,-.06,.06);
 roll+=rollRate*dt;pitch+=pitchRate*dt;
 angle+=(yaw*.78+Math.atan(slope(s+8))*.22-angle)*(1-Math.exp(-6*dt));
 for(let w of wheels){w.rotation.order='YXZ';w.rotation.x-=v*dt/.403;if(w.position.z<0)w.rotation.y=-steer*.35/(1+v*v*.005)}
 if(s>=5000){done=true;if(race===1&&time<record){newBest=true;record=time;bestSplits=splits.slice();bestPace=pace.slice();try{localStorage[recordKey]=time;localStorage[recordKey+'Splits']=JSON.stringify(splits);localStorage[recordKey+'Pace']=JSON.stringify({time,points:bestPace})}catch{}}pause()}
}
const map=$('map').getContext('2d');
function draw(){
 const speed=abs(v)*3.6,gear=gearNow;
 const rpm=clamp(820+speed*[0,97,57,40,31,25,21,18,16][gear]+(accel>0?160:0),820,4600);
 if(audio){
 const listen=!muted&&!paused&&started;
 engineFilter.frequency.setTargetAtTime((view===3?150:300)+rpm*(accel>0?.163:.067),audio.currentTime,.055);
 windGain.gain.setTargetAtTime(listen?.14*(speed/190)**2+(wet?.058:0):0,audio.currentTime,.12);
 const skid=keys.Space||abs(lateral)>2.1||abs(x-road(s))>4.6;
 gritGain.gain.setTargetAtTime(listen&&skid?.105*min(1,speed/26):0,audio.currentTime,.04);
 for(let [o,n] of tones)o.frequency.setTargetAtTime(rpm*n/60,audio.currentTime,.055);
 volume.gain.setTargetAtTime(muted||paused||!started?0:(accel>0?.066:.036)*(shift>0?.6:1)*(view===3?.76:1),audio.currentTime,.04)}
 car.position.set(x,hill(s),-s);car.rotation.order='YXZ';car.rotation.y=-yaw;car.rotation.x=grade(s)*cos(yaw);
 wheelContact();sun.intensity=wet?1.05:2.2*canopy(s);
 led.color.set(braking?0xffb197:0xff2415);
 playerLight.opacity=braking?.99:.42;foeLight.opacity=foeSpeed>25?.77:.33;
 drivingLine(speed);instruments(speed,rpm);$('split').hidden=race!==1||done||time>=splitUntil;
 let a=view>=2?yaw:angle;
 if(view===3)a+=look.pan;
 const fov=view===3?66+min(3,speed*.018):54+min(7,speed*.037);
 if(abs(cam.fov-fov)>.15){cam.fov=fov;cam.updateProjectionMatrix()}
 const dist=[7.65,10.6,-1.975,-.44][view],height=[3.04,4.72,1.56,1.54+heave*.7][view];
 const facing=view===3?yaw:a;
 const rise=grade(s)*cos(facing),sway=roll*.04;
 cam.position.set(x-sin(facing)*dist,height+hill(s)-dist*rise,-s+cos(facing)*dist);
 if(view===3){cam.position.x-=.37*cos(yaw);cam.position.z-=.37*sin(yaw)}
 const pitchCam=(view===3?-.109+pitch*.54+look.tilt:view===2?-.055:-.164)+rise*.89;
 cam.rotation.order='YXZ';cam.rotation.set(pitchCam,-a,view===3?roll*.32:sway);
 const horizon=.50+Math.tan(pitchCam)/2/Math.tan(cam.fov*PI/360);
 $('sky').style.backgroundPosition=clamp(50+a*39,0,100)+'% '+min(0,100*horizon-57.4)+'vh';
 $('speed').textContent=Math.round(speed);$('gear').textContent=v<0?'R':speed<.5?'N':gear;
 $('rpm').value=rpm;$('clock').textContent=fmt(time);$('bar').value=s;
 $('meters').textContent=((5000-s)/1000).toFixed(2).replace('.',',')+' KM A META';
 $('tip').hidden=started&&abs(x-road(s))<4.7;$('tip').textContent=started?'BANQUINA　 /　 R PARA VOLVER':'W / ↑　 ACELERÁ';
 map.clearRect(0,0,300,200);map.beginPath();
 for(let j=-24;j<170;j+=2)map.lineTo(140+1.28*(road(s+j)-road(s)),165-j);
 map.lineCap='round';map.strokeStyle='#11203085';map.lineWidth=20;map.stroke();map.strokeStyle='white';map.lineWidth=6;map.stroke();
 if(race===0){map.fillStyle='#ff632d';map.beginPath();map.arc(140+1.28*(road(foe)-1.94-road(s)),165-foe+s,9,0,7);map.fill()}
 reference();map.save();map.translate(140+1.28*(x-road(s)),165);map.rotate(yaw);map.fillStyle='#dcff51';map.beginPath();map.moveTo(0,-20);map.lineTo(14,14);map.lineTo(0,8);map.lineTo(-14,14);map.fill();map.restore();
 weather();interior(speed,rpm)
}
let prev=0,frames=0,total=0;
function frame(now){
 let delta=prev?max(0,(now-prev)/1000):0;prev=now;
 if(home){requestAnimationFrame(frame);return}
 if(paused&&pauseRendered){requestAnimationFrame(frame);return}
 if(!paused){
 const damping=1-Math.exp(-min(delta,.2)*12);
 look.pan+=(look.tx-look.pan)*damping;look.tilt+=(look.ty-look.tilt)*damping;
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
 if(typeof interior==='function')draw();pauseRendered=paused;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
