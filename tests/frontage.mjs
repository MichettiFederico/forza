// node tests/frontage.mjs
import assert from 'node:assert/strict';
import {frontage} from '../src/render/frontage.js';

function generate(id,angle,street,width){
  const parts=[];
  const out={faces:[],uv:[],colors:[],wallInfo:[],box:(...args)=>parts.push(args)};
  const dx=Math.cos(angle),ds=Math.sin(angle);
  frontage(out,81,10,-51,dx,ds,width,6,id,street);
  const {faces,uv,colors}=out;
  const {wallInfo}=out;
  assert.equal(wallInfo.length,faces.length);
  assert(wallInfo.every(Number.isFinite));
  for(let i=0;i<wallInfo.length;i+=3) {
    assert.equal(wallInfo[i+1],street?0:1);
    assert(wallInfo[i+2]>=0 && wallInfo[i+2]<=1);
    assert(Math.abs(wallInfo[i]-(faces[i+1]-10.5))<1e-6);
  }
  if(street && width>=4 && id<4) {
    const depth=[];
    for(let i=0;i<faces.length;i+=3) depth.push(-(faces[i]-81)*ds+(-faces[i+2]+51)*dx);
    assert(Math.min(...depth)<-.04 && Math.min(...depth)>-.065);
  }
  assert.equal(faces.length%9,0);
  assert.equal(colors.length,faces.length);
  assert.equal(uv.length*3,faces.length*2);
  for(const data of [faces,uv,colors,...parts]) assert(data.every(Number.isFinite));
  assert(uv.every(t=>t>=0&&t<=1));
  // Looking from the road, U must increase to the observer's right.
  assert(uv[2]>uv[0]);
  assert((faces[3]-faces[0])*(-dx)+(faces[5]-faces[2])*ds>0);
  assert.equal(parts.length>0,street&&width>=4);
  for(const [x,y,s,w,h,d] of parts) {
    assert(w>0&&h>0&&d>0);
    const depth=-(x-81)*ds+(s+51)*dx;
    assert(depth+d/2<1.3);
  }
  return {faces,uv,colors,wallInfo,parts};
}
for(let id=0;id<16;id++)
  for(const angle of [0,Math.PI/2,Math.PI,-.448])
    for(const street of [true,false])
      for(const width of [3.7,8,14,21])
        assert.deepEqual(generate(id,angle,street,width),generate(id,angle,street,width));
console.log('512 deterministic facade cases passed');
