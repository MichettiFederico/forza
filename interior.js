const cockpit=$('cab'),glassLayer=$('drops'),windshield=glassLayer.getContext('2d');
const groundImage=new Image(),roadImage=new Image();
let dashboardReady=false;
groundImage.onload=()=>{
 const p=new T.Texture(groundImage);p.colorSpace=T.SRGBColorSpace;
 p.wrapS=p.wrapT=T.RepeatWrapping;p.anisotropy=2;p.needsUpdate=true;
 const old=grass.map;grass.map=p;old.dispose()
};
groundImage.src=groundSource;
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

let renderCabin;
function interior(speed,rpm){
 const inside=view===3;
 cockpit.hidden=!inside;car.visible=!inside;
 document.body.classList.toggle('driving',inside);
 playerSpray(car,v,false);rivalSpray(opponent,foeSpeed,true);
 if(inside){
  if(!renderCabin)renderCabin=createCabin();
  renderCabin(speed,rpm)
 }else renderer.render(scene,cam)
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

dashboardReady=true;
