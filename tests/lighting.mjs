import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {reservoirReflection} from '../src/render/reservoirReflection.js';
import {shoreline} from '../src/render/shore.js';
import {streetLight} from '../src/render/sunlight.js';

const env={console};
runInNewContext(readFileSync(new URL('../three.min.js',import.meta.url),'utf8'),env);
const T=globalThis.THREE=env.THREE;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(55,16/9,.12,410);
camera.position.set(10,6,2);
camera.lookAt(10,4,-19);
camera.updateMatrixWorld();
const water=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial());
const points=new T.Points();
scene.add(water,points);
const mirror=reservoirReflection(water,-3.3);
let count=0,target=null,alpha=.7,fail=false;
const renderer={
  autoClear:false,
  getRenderTarget:()=>target,
  setRenderTarget:t=>target=t,
  getClearAlpha:()=>alpha,getClearColor:c=>c.setHex(0x555555),
  setClearColor:(_,a)=>alpha=a,
  state:{buffers:{depth:{setMask(){}}}},
  render(s,v){
    count++;
    assert.equal(s,scene);
    assert(!water.visible&&!points.visible);
    assert.equal(target.width,512);
    assert(Math.abs(v.position.y+12.6)<1e-6);
    const z=y=>new T.Vector3(10,y,-19).project(v).z;
    assert(z(-4)<-1&&z(-3)>-1);
    if(fail)throw Error('simulated');
  },
};
function run(q,t) {
  mirror.update({options:{quality:q},trafficTime:t});
  water.onBeforeRender(renderer,scene,camera);
  assert(water.visible&&points.visible);
  assert.equal(renderer.autoClear,false);
  assert.equal(alpha,.7);
}
run(1,0);assert.equal(count,0);
target={};run(3,1);assert.equal(count,0);target=null;
run(3,2);run(3,2.02);assert.equal(count,1);
camera.position.x++;camera.updateMatrixWorld();run(3,2.09);assert.equal(count,2);
assert.equal(water.material.uniforms.bankWeight.value,1);
run(0,3);
assert.equal(water.material.uniforms.bankWeight.value,0);
fail=true;
const warn=console.warn;
try {console.warn=()=>{};run(2,4);run(2,5);} finally {console.warn=warn;}
assert.equal(count,3);
assert.equal(water.material.uniforms.bankWeight.value,0);
assert.equal(target,null);
mirror.dispose();
assert.equal(water.material.uniforms.bankImage.value,null);

const grade=shoreline([1,0,0,80,0,80,80,0,80],0,0,256);
assert.equal(grade(3,20,7,()=>2),7);
assert.equal(grade(26,26,7,()=>20),7);
assert(grade(0,20,7,()=>20)<-3.3);

const ctx=new Proxy({},{get:()=>()=>{}});
const light=streetLight((w,h,fn)=>{fn(ctx);return new T.Texture({getContext:()=>ctx});});
const tiles=[{casters:[['tree',3,1,9],['wall',20,10,7,3,1],['lamp',13,5,7.4,1,0]]}];
light.update(0,0,tiles);
const version=light.mask.version;
light.update(4,4,tiles);
assert.equal(light.mask.version,version);
light.update(8,-9,tiles);
assert.equal(light.mask.version,version+1);
assert.deepEqual(Array.from(light.center.toArray()),[12,-12]);
light.dispose();
console.log('Lighting, reflection fallback, shoreline and shadow cache passed');
