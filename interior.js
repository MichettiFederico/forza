// The cutout and instrument paths share a fixed design space of 800 × 450.
const cockpit=$('cab'),dialFace=$('panel'),glassLayer=$('drops');
const panel=dialFace.getContext('2d'),windshield=glassLayer.getContext('2d');
const cabImage=new Image(),roadImage=new Image();
let dashboardReady=false;
cabImage.onload=()=>{
 const c=$('trim'),context=c.getContext('2d');
 c.width=cabImage.width;c.height=cabImage.height;
 context.drawImage(cabImage,0,0);
 const pixels=context.getImageData(0,0,c.width,c.height),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
  const magenta=Math.min(data[i],data[i+2])-data[i+1];
  if(magenta>12){
   data[i+3]=Math.max(0,255-3.5*magenta);
   data[i]=data[i+1];data[i+2]=data[i+1]+4
  }
 }
 context.putImageData(pixels,0,0);dashboardReady=true
};
cabImage.src=cabinSource;
roadImage.onload=()=>{
 const old=asphalt.map;
 const detailed=texture(1024,1024,(c,w,h)=>{
  c.drawImage(roadImage,0,0,w,h);
  c.globalAlpha=.34;c.drawImage(old.image,0,0,w,h);c.globalAlpha=1;
  const g=c.createLinearGradient(0,0,w,0);
  for(let [pos,col] of [[0,'#060914ad'],[.1,'#14233523'],[.44,'#17263b06'],[.56,'#17263b06'],[.9,'#14233523'],[1,'#060914ad']])g.addColorStop(pos,col);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(const x of [38,974,498,516]){
   c.fillStyle=x===498||x===516?'#e5ac42':'#ece8dd';
   c.globalAlpha=.89;c.fillRect(x,0,10,h);
   c.fillStyle='#32333a';
   for(let k=0;k<1750;k++){c.globalAlpha=.1+Math.random()*.38;c.fillRect(x+Math.random()*10,Math.random()*h,Math.random()*2.5,Math.random()*4)}
  }
 });
 detailed.wrapS=detailed.wrapT=T.RepeatWrapping;detailed.anisotropy=4;
 asphalt.map=wetSurface.map=detailed;old.dispose()
};
roadImage.src=asphaltSource;
const rearCam=new T.PerspectiveCamera(28,3.55,.16,147);
const mirror=document.createElement('canvas');mirror.width=352;mirror.height=100;
const rearContext=mirror.getContext('2d');
let lastMirror=-1;
function rearView(){
 if(quality===1||quality===0&&cap<=800)return;
 if(time<lastMirror||time-lastMirror>.09){
  lastMirror=time;
  const a=yaw,cs=cos(a),sn=sin(a);
  rearCam.position.set(x-sn*2.76,hill(s)+1.57+grade(s)*cs*2.76,-s+cs*2.76);
  rearCam.rotation.set(-.094-grade(s)*cs,PI-a,0,'YXZ');
  const w=Math.min(352,renderer.domElement.width),h=Math.round(w/3.55);
  const hidden=opponent.visible;
  opponent.visible=race===0&&foe<s-2&&foe>s-147;
  if(opponent.visible){
   opponent.position.set(road(foe)-1.94,hill(foe),-foe);
   opponent.rotation.set(grade(foe),-Math.atan(slope(foe)),0,'YXZ')
  }
  renderer.setScissorTest(true);renderer.setScissor(0,0,w,h);renderer.setViewport(0,0,w,h);
  renderer.setClearColor(wet?0x8e9daa:0xfac990,1);renderer.render(scene,rearCam);
  rearContext.drawImage(renderer.domElement,0,renderer.domElement.height-h,w,h,0,0,352,100);
  renderer.setScissorTest(false);renderer.setViewport(0,0,renderer.domElement.width,renderer.domElement.height);
  renderer.setClearColor(0,0);opponent.visible=hidden
 }
 panel.save();panel.beginPath();panel.roundRect(613,30,173,47,8);panel.clip();
 panel.translate(786,30);panel.scale(-1,1);panel.drawImage(mirror,0,0,173,47);
 panel.fillStyle='#0c1f3390';panel.fillRect(0,0,173,47);panel.restore()
}
function needle(x,y,ratio){
 panel.save();panel.translate(x,y);
 // Opaque dial face masks the parked needle in the cabin artwork.
 const g=panel.createRadialGradient(0,0,1,0,0,35);
 g.addColorStop(0,'#1a1d22');g.addColorStop(1,'#080d12');
 panel.fillStyle=g;panel.beginPath();panel.moveTo(0,0);panel.arc(0,0,35,2.47,6.99);panel.closePath();panel.fill();
 const tach=x<400,steps=tach?6:12;
 panel.font='4.5px Arial';panel.textAlign='center';panel.textBaseline='middle';
 for(let k=0;k<=steps*4;k++){
  const a=2.55+4.34*k/(steps*4),big=k%4===0;
  panel.strokeStyle=tach&&k>=18?'#fa5136':'#c4d1da';
  panel.lineWidth=big?1:.45;panel.beginPath();panel.moveTo(34*cos(a),34*sin(a));panel.lineTo((big?31:33)*cos(a),(big?31:33)*sin(a));panel.stroke();
  if(big){panel.fillStyle=panel.strokeStyle;panel.fillText(tach?k/4:k*5,26*cos(a),26*sin(a))}
 }
 panel.rotate(2.55+clamp(ratio,0,1)*4.34);
 panel.fillStyle='#ff4026';panel.beginPath();panel.moveTo(0,-1.25);panel.lineTo(33,0);panel.lineTo(0,1.25);panel.fill();
 panel.fillStyle='#25292f';panel.beginPath();panel.arc(0,0,3,0,PI*2);panel.fill();panel.restore()
}
const beads=Array.from({length:390},()=>({x:40+Math.random()*760,y:Math.random()*332,r:.45+Math.random()*1.5,t:Math.random()*3}));
function wipe(){
 const c=windshield;c.setTransform(1.5,0,0,1.5,0,0);c.clearRect(0,0,800,450);
 if(!wet)return;
 const phase=(time%1.85)/1.85,arc=Math.min(1,phase*1.32);
 const theta=-.051-1.67*Math.sin(arc*PI)**2;
 for(const b of beads){
  const age=(time+b.t)%3;
  const y=b.y+age*2.5;
  if(age>2.75)continue;
  let cleared=false;
  for(let pivot of [177,462]){
   const dx=b.x-pivot,dy=y-327,r=Math.hypot(dx,dy);
   if(r>39&&r<293){
    const a=Math.atan2(dy,dx);
    if(a<-.051&&a>-1.721){
     const pass=Math.asin(Math.sqrt((-a-.051)/1.67))/PI;
     for(const f of [pass,1-pass]){
      const since=(phase-f/1.32+1)%1*1.85;
      if(since<age)cleared=true
     }
    }
   }
  }
  if(cleared)continue;
  c.beginPath();c.arc(b.x,y,b.r,0,PI*2);c.fillStyle='#10243352';c.fill();
  c.strokeStyle='#edffff96';c.lineWidth=.64;c.beginPath();c.arc(b.x,y,b.r,.5,2.8);c.stroke()
 }
 for(let pivot of [177,462]){
  c.save();c.translate(pivot,327);c.rotate(theta);
  c.fillStyle='#111720';c.fillRect(0,-3.4,178,6.8);c.fillRect(40,-6,253,5);
  c.fillStyle='#4a5564';c.fillRect(3,-2,169,1);c.restore()
 }
}
function interior(speed,rpm){
 const inside=view===3;
 cockpit.hidden=!inside;car.visible=!inside;
 document.body.classList.toggle('driving',inside);
 playerSpray(car,v,false);rivalSpray(opponent,foeSpeed,true);
 if(!inside)return;
 panel.setTransform(2,0,0,2,0,0);panel.clearRect(0,0,800,450);
 rearView();wipe();
 needle(330,395,rpm/6000);needle(468,395,speed/240);
 panel.fillStyle='#080d13';panel.beginPath();panel.roundRect(374,367,50,32,4);panel.fill();
 panel.textAlign='center';panel.fillStyle='#f1f9ff';panel.font='bold 16px Arial';panel.fillText(Math.round(speed),399,383);
 panel.font='bold 7px Arial';panel.fillStyle='#aad7ff';panel.fillText((v<0?'R':speed<.5?'N':'D'+gearNow)+'   KM/H',399,394)
}

// Two batched plumes, attached to the wake of each rear axle.
const vapor=texture(96,96,c=>{
 const gradient=c.createRadialGradient(48,48,0,48,48,48);
 gradient.addColorStop(0,'#ffffffac');gradient.addColorStop(.42,'#ffffff50');gradient.addColorStop(1,'#ffffff00');
 c.fillStyle=gradient;c.fillRect(0,0,96,96)
});
function plume(){
 const mist=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map:vapor,transparent:true,depthWrite:false}),64);
 mist.frustumCulled=false;mist.visible=false;scene.add(mist);
 const tmp=new T.Object3D();
 return (vehicle,velocity,rival)=>{
   const dirt=!rival&&abs(x-road(s))>4.3;
   mist.visible=vehicle.visible&&velocity>4&&(wet||dirt)&&(!rival||foe>s-5&&foe<s+80);
   if(!mist.visible)return;
   mist.count=quality===1?24:64;
   const strength=clamp((velocity-4)/22,0,1);
   mist.material.color.set(dirt?0xbfa281:0xd3e3f5);
   mist.material.opacity=(quality===1?.22:.115)*strength;
   for(let i=0;i<mist.count;i++){
     const f=(time*2.9+i*.618034)%1,side=i%2===0?1:-1;
     const distance=2+f*min(4.2,velocity*.16);
     const spread=side*(.9+f*(.6+.8*sin(i*3.7)));
     tmp.position.set(spread,.14+f*(.58+.42*cos(i*12.19)),distance).applyEuler(vehicle.rotation).add(vehicle.position);
     tmp.quaternion.copy(cam.quaternion);
     const size=.37+f*(1.56+.4*sin(i*6.1));
     tmp.scale.set(size,size*.76,1);tmp.updateMatrix();mist.setMatrixAt(i,tmp.matrix)
   }
   mist.instanceMatrix.needsUpdate=true
 }
}
const playerSpray=plume(),rivalSpray=plume();
