// node tests/frontage.mjs
import assert from 'node:assert/strict';
import {frontage,hipRoof} from '../src/render/frontage.js';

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
    const kind=wallInfo[i+1];
    if(street && id<4 && width>=4) {
      assert([0,3,4,5,6,7,8].includes(kind));
      assert.equal(kind,wallInfo[i-i%9+1], 'a triangle cannot mix materials');
    } else if(kind===-1){
      assert(street && width>=4 && id>=4);
      assert.equal(kind,wallInfo[i-i%9+1]);
      assert(Math.abs((wallInfo[i+2]-.5)*Math.PI*2-angle)<1e-6);
    } else assert.equal(kind,street?0:1);
    assert(wallInfo[i+2]>=0 && wallInfo[i+2]<=1);
    assert(Math.abs(wallInfo[i]-(faces[i+1]-10.5))<1e-6);
  }
  if(street && width>=4 && id<4) {
    const depth=[];
    for(let i=0;i<faces.length;i+=3) depth.push(-(faces[i]-81)*ds+(-faces[i+2]+51)*dx);
    assert(Math.abs(Math.min(...depth)+.176)<1e-6);
    assert(Math.min(...depth)>-.23,'aperture hidden behind the building shell');
    const plates=wallInfo.filter((t,i)=>i%3===1 && t===3);
    assert.equal(plates.length,width>=11?12:6);
    assert(parts.length<100);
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

// Local tiles own the planter support even when the nearby detail pool fills.
let glazed=0,flowers=0;
for(let id=0;id<4;id++)for(let i=0;i<25;i++){
  const fixed=[],out={faces:[],uv:[],colors:[],wallInfo:[],box(){},permanent:(...p)=>fixed.push(p)};
  const a=i*.219-2.8;
  frontage(out,97+i,0,4,Math.cos(a),Math.sin(a),14,5.7,id,true);
  let leaves=0;
  for(let k=0;k<out.wallInfo.length;k+=3){
    const kind=out.wallInfo[k+1];
    if(kind>=4 && kind<=7){
      assert(Math.abs((out.wallInfo[k+2]-.5)*Math.PI*2-a)<1e-6);
      glazed++;
    }
    if(kind===8)leaves++;
  }
  assert.equal(leaves,fixed.length*9);
  flowers+=leaves;
}
assert(glazed>0 && flowers>0);
console.log('Window orientation and planter supports passed');

{
  const roof={faces:[],uv:[],colors:[],wallInfo:[]};
  hipRoof(roof,()=>{},50,33,4,.8,-.6,15,6,36);
  assert.equal(roof.wallInfo.filter((v,i)=>i%3===1&&v===1).length,24);
  assert(roof.uv.every(n=>Number.isFinite(n)));
  assert.equal(roof.faces.length,roof.wallInfo.length);
  assert.equal(roof.faces.length,roof.colors.length);
  console.log('All four chimney faces passed');
}

for(let id=4;id<16;id++) for(const width of [4,7,11,14,21]){
  const {faces,parts,wallInfo}=generate(id,0,true,width);
  const depth=faces.filter((_,i)=>i%3===2).map(z=>51-z);
  assert(Math.abs(Math.min(...depth)+.32)<1e-6);
  assert(Math.min(...depth)>-.37,'shell must clear the vestibule');
  assert(parts.length<120,'nearby detail pool budget');
  assert(wallInfo.some((n,i)=>i%3===1 && n===-1));
  if(id===8 || id===10) {
    const curve=depth.filter((d,i)=>d<-.31 && faces[i*3+1]>11.54);
    assert(curve.length>=12,'missing curved reveal');
  }
}
console.log('60 storefront, arch and apartment cases passed');

{
  const cells=new Set();
  for(let id=4;id<8;id++)for(let style=0;style<4;style++){
    const out={faces:[],uv:[],colors:[],wallInfo:[],box(){}};
    frontage(out,0,0,0,1,0,14,6,id,true,style);
    const signs=[];
    for(let k=0;k<out.faces.length/3;k++)if(out.wallInfo[k*3+1]===9){
      const u=out.uv[k*2],v=out.uv[k*2+1];
      assert(u>0 && v>0 && u<1 && v<1);
      assert.equal(out.faces[k*3+2],-.127);
      signs.push(4*Math.floor((1-v)*4)+Math.floor(u*4));
    }
    assert.equal(signs.length,12);
    assert.equal(new Set(signs.slice(0,6)).size,1);
    assert.equal(new Set(signs.slice(6)).size,1);
    assert.equal(signs[0],style*4+(id%4));
    cells.add(signs[0]);
  }
  assert.equal(cells.size,16);
  console.log('16 commercial sign variants passed');
}
