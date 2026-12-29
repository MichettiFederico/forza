// Simulate the render target stack with actual Three cameras and materials.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { reflections } from '../src/render/reflections.js';
const T=globalThis.THREE=createRequire(import.meta.url)('../three.min.js');
const scene=new T.Scene(), car=new T.Group(), owner=new T.MeshPhysicalMaterial();
const {capture,probe,weight}=reflections(scene,car,owner);
const p={time:0,options:{view:3,quality:3},fps:60};
const saved={}, draws=[];
let target=saved,face=2,mip=1,fail=false;
const renderer={
  xr:{enabled:true},coordinateSystem:T.WebGLCoordinateSystem,
  getRenderTarget:()=>target,getActiveCubeFace:()=>face,getActiveMipmapLevel:()=>mip,
  setRenderTarget(t,f=0,m=0){target=t;face=f;mip=m;},
  render(world,camera){
    assert.equal(world,scene);
    assert.equal(car.visible,false);
    assert.equal(probe.value,null);
    assert.equal(weight.value,0);
    assert.equal(this.xr.enabled,false);
    assert.equal(camera.parent.children[face],camera);
    assert.equal(camera.getWorldPosition(new T.Vector3()).x,car.position.x);
    if(fail) throw Error('interrupted render');
    draws.push([target.width,face]);
  }
};
function tick(){
  const count=draws.length;
  p.time+=1/60;
  capture(renderer,p);
  assert.equal(renderer.xr.enabled,true);
  assert.equal(target,saved);
  assert.equal(face,2);
  assert.equal(mip,1);
  assert.equal(car.visible,true);
  if(!p.inspect) assert(draws.length-count<=1);
}
tick();
p.options.view=0;
p.options.quality=2;
tick();
assert.equal(draws.length,0);
p.options.quality=3;
for(let i=0;i<16;i++) tick();
assert.deepEqual(draws,[[128,4],[128,0],[128,5],[128,1]]);
const first=probe.value;
for(let i=0;i<60;i++){
  car.position.x+=.45;
  tick();
}
assert.equal(probe.value,first);
assert(draws.length>16 && draws.length<=34);
car.position.x+=75;
tick();
assert.notEqual(probe.value,first);
p.inspect={};
const before=draws.length;
tick(); tick();
assert.equal(draws.length,before+6);
assert.equal(draws.at(-1)[0],384);
p.options.quality=2;
tick();
assert.equal(draws.at(-1)[0],192);
p.inspect=null;
p.options.quality=3;
fail=true;
assert.throws(tick,/interrupted render/);
assert.equal(target,saved);
assert.equal(car.visible,true);
assert.equal(renderer.xr.enabled,true);
owner.dispose();
assert.equal(weight.value,0);
assert.equal(probe.value,null);
console.log('OK: reflection budget, moving capture, camera modes, teleport, cleanup and render recovery');
