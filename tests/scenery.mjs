// node tests/scenery.mjs from the repository root on Node 22+.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {parkedFleet} from '../src/render/parked.js';
import {ripples} from '../src/render/ripples.js';

const env={console};
runInNewContext(readFileSync(new URL('../three.min.js',import.meta.url),'utf8'),env);
const T=globalThis.THREE=env.THREE;
const {vegetation}=await import("../src/render/vegetation.js");
const water=ripples();
assert(water.generateMipmaps);
assert.deepEqual(water.image.data,ripples().image.data);
assert.equal(water.wrapS,T.RepeatWrapping);
const fronts=new T.Texture(), plates=new T.Texture();
let released=0;
plates.addEventListener('dispose',()=>released++);
const fleet=parkedFleet(new T.Texture(),fronts,()=>plates);
const hill=(x,s)=>.12*x-.03*s;
const cars=[0,1,2,3].map(i=>({x:i*20,s:4*i,dx:.6,ds:.8,paint:i,hatch:i<2}));
const batches=fleet.batches(cars,hill);
assert.equal(batches.length,2);
for(const batch of batches){
  assert.equal(batch.count,2);
  const g=batch.geometry;
  for(const attr of Object.values(g.attributes)){
    assert.equal(attr.count,g.attributes.position.count);
    assert(attr.array.every(Number.isFinite));
  }
  assert(g.index.array.every(i=>i<g.attributes.position.count));
  // Bound per-car geometry and verify the lens UVs on both ends.
  assert(g.index.count/3<=2500);
  const {position,gloss,detail}=g.attributes;
  for(const [finish,sign] of [[.41,-1],[.42,1]]){
    const corners=new Set();
    for(let i=0;i<position.count;i++){
      if(Math.abs(gloss.getX(i)-finish)>.001) continue;
      assert.equal(Math.sign(position.getX(i)),sign);
      const u=detail.getX(i),v=detail.getY(i);
      assert(u>=0 && u<=1 && v>=0 && v<=1);
      if(u===0 || u===1) corners.add([Math.sign(position.getZ(i)),u,v].join());
    }
    assert.equal(corners.size,8);
  }
  assert.equal(g.attributes.detail.itemSize,2);
  assert(g.attributes.detail.array.every(v=>v>=0 && v<=1));
  for(let i=0;i<g.attributes.normal.count;i++)
    assert(new T.Vector3().fromBufferAttribute(g.attributes.normal,i).lengthSq()>.99);
  g.computeBoundingBox();
  const halfLength=batch.name==='Hatchbacks'?2.02:2.20;
  for(const end of [g.boundingBox.min,g.boundingBox.max]) {
    assert(Math.abs(Math.abs(end.x)-halfLength)<.001);
    assert(Math.abs(Math.abs(end.z)-1.032)<.001);
  }
  const transform=new T.Matrix4();
  batch.getMatrixAt(0,transform);
  const sample=new T.Vector3(.3,0,-.42).applyMatrix4(transform);
  assert(Math.abs(sample.y-hill(sample.x,-sample.z))<.00001);
  const shader={...T.ShaderLib.basic,uniforms:{}};
  batch.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.fronts.value,fronts);
  assert.equal(shader.uniforms.plates.value,plates);
  assert(shader.vertexShader.includes('instanceColor'));
  assert(shader.fragmentShader.includes('environmentPhoto'));
}
assert.equal(fleet.batches(cars,hill)[0].geometry,batches[0].geometry);
fleet.dispose();
assert.equal(released,1);
globalThis.Image=class {};
const scene=new T.Scene();
const {grove,setWindTime,foliage}=vegetation({
  scene,track:{urban:true},hill:()=>0,rand:()=>.52,
  mesh:(group,g,m)=>group.add(new T.Mesh(g,m))
});
const trees=Array.from({length:80},(_,i)=>[i*3,4,1,8,8]);
grove(trees,[],[]);
grove(trees,[],[]);
const [a,b]=scene.children.map(o=>o.geometry);
assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
assert(a.attributes.position.count>trees.length*4);
assert(a.attributes.sway.array.some(v=>v>0));
for(const attr of Object.values(a.attributes)){
  assert.equal(attr.count,a.attributes.position.count);
  assert(attr.array.every(Number.isFinite));
}
assert(a.index.array.every(i=>i<a.attributes.position.count));
const shader={...T.ShaderLib.basic,uniforms:{}};
foliage.onBeforeCompile(shader);
setWindTime(2);
assert.equal(shader.uniforms.windTime.value,2);
// A street tree must retain a solid stem even at a phase that normally
// selects a billboard. Only leaves sway, and all bark UVs use the bark map.
grove([[0,4,0,8,8,true]],[],[]);
const street=scene.children.at(-1).geometry;
let wood=0;
for(let i=0;i<street.attributes.uv.count;i++){
  if(street.attributes.uv.getX(i)>=0) continue;
  assert.equal(street.attributes.sway.getX(i),0);
  wood++;
}
assert(wood>0 && wood<street.attributes.position.count);
// Urban tree crowns use the top row and sprays use only the two right cells
// below it. Ground planting must never borrow those branch textures.
const crownUV=street.attributes.uv;
const sprays=new Set();
let canopy=0;
for(let i=0;i<crownUV.count;i++){
  const u=crownUV.getX(i),v=crownUV.getY(i);
  if(u<0) continue;
  if(v>.5) canopy++;
  else sprays.add(Math.floor(4*u));
}
assert(canopy>0);
assert.deepEqual([...sprays].sort(),[2,3]);
grove([],[],Array.from({length:20},(_,i)=>[i,0,1,.9,.45]));
const herbs=scene.children.at(-1).geometry.attributes.uv;
for(let i=0;i<herbs.count;i++){
  assert(herbs.getX(i)<.5 && herbs.getY(i)<.5);
}
assert(shader.uniforms.barkMap.value.generateMipmaps);
let disposed=false;
shader.uniforms.barkMap.value.addEventListener('dispose',()=>disposed=true);
foliage.dispose();
assert(disposed);
console.log('Scenery tests passed');

// Both fountains must stop the truck at the rim, leaving the outer walk
// passable. Probe between segments too, in both plaza orientations.
import {civicLot,clearWalk,point,plazaDetails,seating} from '../src/render/centro.js';
import {resolveContact} from '../src/vehicle/contact.js';
{
  assert(civicLot(27,-181) && civicLot(71,-164));
  assert(!civicLot(14,-71));
  const solids=[],owned=[];
  const site=()=>Object.assign(()=>{},{finish(){}});
  plazaDetails({site,unit:{},rock:{},owned,height:()=>0,solids});
  assert.equal(solids.length,48+seating.length*3);
  assert.equal(solids.filter(o=>o.solid.l===1.81/2).length,48);
  for(const {u,v} of seating){
    const [x,s]=point(u,v);
    assert(clearWalk(x,s));
    assert(solids.some(o=>o.x===x && o.s===s && o.solid.l===1.89/2));
    assert(Math.abs(v)+.26<65);
  }
  for(const u of [-59,59]){
    const [x,s]=point(u,0);
    assert(clearWalk(x,s));
    for(let i=0;i<96;i++){
      const yaw=i*Math.PI/48;
      function touch(d){
        const car={x:x-d*Math.sin(yaw),s:s-d*Math.cos(yaw),yaw,v:2,lateral:0,time:1,collisions:0};
        return solids.some(o=>resolveContact(car,o,true)==='body');
      }
      assert(touch(9.3));
      assert(!touch(10));
    }
  }
  for(const g of owned)g.dispose();
  console.log('Plaza Independencia: both rims, outer walks and civic lots passed');
}

// Keep the custom lots out of both mapped carriageways and reserve both
// corner entrances, including the first bay of each return.
import {cornerPoint,cornerShadows,pintoLot} from '../src/render/pinto.js';
import {locate} from '../src/maps/network.js';
{
  const [x,s]=cornerPoint(0,0);
  assert.deepEqual([x,s],[88,54]);
  const q=locate(x,s);
  const junction=q.u===0?q.e.a:q.e.b;
  const names=new Set(junction.links.map(({e})=>e.name));
  assert(names.has('General Pinto') && names.has('General Rodríguez'));
  for(let i=-40;i<=40;i++){
    for(const offset of [-4.7,0,4.7]){
      assert(!pintoLot(...cornerPoint(i,offset)));
      assert(!pintoLot(...cornerPoint(offset,i)));
    }
  }
  for(const side of [-1,1]){
    for(const [u,v] of [[11,11],[20,9],[9,20]])
      assert(pintoLot(...cornerPoint(u,side*v)));
  }
  const shadows=[];
  cornerShadows(shadows);
  assert.equal(shadows.length,5);
  for(const [,a,b,h,dx,ds] of shadows){
    assert(h>7 && Math.hypot(dx,ds)>2);
    assert(locate(a,b).d>7);
  }
  console.log('Pinto / Rodríguez: mapped junction, lot clearance and five shadow edges passed');
}

// Roof faces use the existing wall batch. Check the parallel vertex
// attributes and the triangle counts on narrow, square and wide lots.
{
  const {hipRoof}=await import('../src/render/frontage.js');
  for(const length of [5.3,10.3,19.4]){
    const b={faces:[],uv:[],colors:[],wallInfo:[]};
    const trim=[];
    hipRoof(b,(...part)=>trim.push(part),15,30,4,.6,.8,length,5,37);
    assert.equal(b.faces.length,length===10.3?36:54);
    assert.equal(b.faces.length,b.colors.length);
    assert.equal(b.faces.length,b.wallInfo.length);
    assert.equal(b.faces.length*2,b.uv.length*3);
    assert(Object.values(b).flat().every(Number.isFinite));
    for(let i=0;i<b.faces.length;i+=3) {
      assert(b.faces[i+1]>=9.119);
      assert.equal(b.wallInfo[i+1],2);
    }
    assert(trim.every(p=>p.slice(3,6).every(n=>n>0)));
  }
  const {scrubland}=await import('../src/render/vegetation.js');
  function hillside(){
    const rocks=[],plants=[];
    scrubland(1792,-5120,(x,s)=>.14*x, x=>Math.abs(x-1900)-4,
      (x,s)=>s < -5050,(...p)=>plants.push(p),(...p)=>rocks.push(p));
    return {rocks,plants};
  }
  const patch=hillside();
  assert.deepEqual(patch,hillside());
  assert(patch.rocks.length>0 && patch.rocks.length<=228);
  assert(patch.plants.length>0 && patch.plants.length<=912);
  for(const [x,s] of patch.rocks.concat(patch.plants)){
    assert(x>=1792 && x<2048 && s>=-5050 && s< -4864);
    assert(Math.abs(x-1900)>=8.2);
  }
  console.log('Roof dimensions, repeatable outcrops and road clearance passed');
}

{
  const {roadsideLines}=await import('../src/render/district.js');
  const e={a:{x:0,s:45},dx:1,ds:0,width:6,len:611};
  function render(owns){
    const poles=[],lines=[];
    roadsideLines(e,x=>x*.03,x=>Math.abs(x-138)>7,owns,
      (...p)=>poles.push(p),(a,b)=>lines.push([a,b]));
    return {poles,lines};
  }
  const all=render(()=>true), west=render(x=>x<256), east=render(x=>x>=256);
  assert.deepEqual(all.lines,west.lines.concat(east.lines));
  assert.deepEqual(all.poles,west.poles.concat(east.poles));
  assert(all.lines.length>100);
  for(const [a,b] of all.lines) {
    assert(a[1]-a[0]*.03>7.9 && b[1]-b[0]*.03>7.9);
    assert(!(a[0]<138 && b[0]>138));
  }
  console.log('Cable sag, crossing gap and tile ownership passed');
}

// Atlas reads must preserve the same world-space roots across a 256 m seam.
// Alternating grass, water, paving and asphalt strips exercise the mask.
{
  const {grassRoots,vergeGrass}=await import('../src/render/vegetation.js');
  let reads=0;
  const atlas={getContext:()=>({getImageData(x,y,w,h){
    assert(x>=0 && y>=0 && x+w<=1024 && y+h<=1024);
    reads++;
    const data=new Uint8ClampedArray(w*h*4);
    const swatches=[[133,135,79,255],[66,123,137,255],[183,173,159,255],[96,94,93,255]];
    for(let j=0;j<w*h;j++)data.set(swatches[(x+j%w)%4],j*4);
    return {data};
  }})};
  const groundAt=(x,s)=>x*.01+s*.02;
  const tiles=[-256,0].map(x0=>({x0,y0:0,groundAt,atlas}));
  function overlap(east){
    const roots=[];
    for(const tile of tiles)grassRoots(tile,east,32,24,(x,y,s,h,t,l)=>{
      assert.equal(groundAt(x,s),y);
      assert.equal(Math.floor(x*4)%4+0,0);
      if(Math.abs(x)<9 && Math.abs(s-32)<8)roots.push([x,y,s,h,t,l]);
    });
    return roots;
  }
  const first=overlap(0);
  assert(first.length>500);
  assert.deepEqual(first,overlap(8));
  const scene=new T.Scene(), meadows=vergeGrass(scene,{mask:new T.Texture(),center:new T.Vector2()},new T.Vector2());
  const p={options:{quality:3},trafficTime:0};
  meadows.update(p,0,32,tiles);
  const mesh=scene.children[0], count=mesh.geometry.instanceCount, start=reads;
  assert(count>0 && count<=192*192);
  meadows.update(p,0,32,tiles);
  assert.equal(reads,start);
  p.options.quality=1;
  meadows.update(p,0,32,tiles);
  assert(!mesh.visible && !mesh.geometry.instanceCount);
  p.options.quality=2;
  meadows.update(p,0,32,tiles);
  assert(mesh.visible && mesh.geometry.instanceCount<count);
  meadows.dispose();
  assert.equal(scene.children.length,0);
  console.log('Grass mask, slope, seam, cell reuse, quality and disposal passed');
}
