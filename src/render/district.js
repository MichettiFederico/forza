import { scrubland, vergeGrass } from './vegetation.js';
import { pintoLot, cornerShadows } from './pinto.js';
import { seating, civicLot, clearWalk, point, bearing } from './centro.js';
import { obstacle } from '../vehicle/contact.js';
import { shoreline } from './shore.js';
import { streetLight } from './sunlight.js';
import { atmosphere } from './atmosphere.js';
import { frontage, streetWalls, hipRoof } from './frontage.js';
import { parking } from '../maps/parking.js';
import { parkedFleet } from './parked.js';
import { roadCloseup } from './roadCloseup.js';
import { roadProfile } from '../maps/roadProfile.js';
import { groundSource, asphaltSource } from '../../assets/textures.js';
import { pavement, kerbProfile } from './pavement.js';
import { landmarks } from './landmarks.js';
import { nearby, nearest, height } from '../maps/network.js';
// A span belongs to the tile of its first pole. Adjacent tiles compute the
// same endpoints from the full road segment, including the clearance test.
export function roadsideLines(e,ground,clear,owned,pole,wire){
  if(e.len<92)return;
  const count=Math.ceil((e.len-38)/43), step=(e.len-38)/count;
  let prev;
  for(let i=0;i<=count;i++){
    const u=19+i*step, d=e.width+5.35;
    const x=e.a.x+u*e.dx+d*e.ds, s=e.a.s+u*e.ds-d*e.dx;
    if(!clear(x,s)){prev=null;continue;}
    const y=ground(x,s), here=owned(x,s);
    if(here)pole(x,y,s);
    if(prev?.here){
      for(const v of [-.87,0,.87]) {
        const at=t=>[prev.x+step*t*e.dx+v*e.ds,
          prev.y+(y-prev.y)*t+9.13-4*t*(1-t)*step*.026,
          prev.s+step*t*e.ds-v*e.dx];
        let start=at(0);
        for(let j=1;j<=6;j++){
          const end=at(j/6);
          wire(start,end);
          start=end;
        }
      }
    }
    prev={x,s,y,here};
  }
}

const size = 256;
function contains(poly, x, y) {
  let inside = false;
  for (let i = 1, j = poly.length - 2; i < poly.length; j = i, i += 2)
    if (
      poly[i + 1] > y !== poly[j + 1] > y &&
      x < ((poly[j] - poly[i]) * (y - poly[i + 1])) / (poly[j + 1] - poly[i + 1]) + poly[i]
    )
      inside = !inside;
  return inside;
}
// Distant ridges use the same 50 m elevation samples as the streets.
// Keep a single indexed patch and move it in whole grid cells, never with
// the camera. x is east and the renderer's negative Z is north.
function relief({ scene, mesh }, detail) {
  const T = THREE, cells = 160, step = 50;
  const geometry = new T.PlaneGeometry(cells * step, cells * step, cells, cells);
  const pos = geometry.attributes.position;
  const material = new T.ShaderMaterial({
    uniforms: { detail: { value: detail } },
    vertexShader: `varying vec3 world;
      varying float exposure;
      void main() {
        world=position;
        exposure=dot(normal,normalize(vec3(.65,.55,-.52)));
        vec4 clip=projectionMatrix*viewMatrix*vec4(position,1.);
        // Reserve the last depth interval behind the detailed 410 m scene.
        // Preserve perspective and relative depth out to the farthest corner.
        clip.z=1.000005*clip.w-.04;
        gl_Position=clip;
      }`,
    fragmentShader: `uniform sampler2D detail;
      varying vec3 world;
      varying float exposure;
      ${atmosphere}
      void main() {
        float r=length(world.xz-cameraPosition.xz);
        if(r<170.) discard;
        vec3 grain=texture2D(detail,world.xz*.0031).rgb;
        grain*=.68+.72*texture2D(detail,world.xz*.013).g;
        vec3 cover=mix(vec3(.26,.31,.19),vec3(.55,.47,.31),
          smoothstep(.15,.54,grain.g));
        float pasture=smoothstep(.22,.55,texture2D(detail,world.zx*.00079).r);
        cover=mix(cover,vec3(.246,.313,.17),.48*pasture);
        vec3 terrain=cover*(.54+.76*max(.0,exposure))+grain*.12;
        terrain+=vec3(.088,.058,.021)*max(0.,exposure);
        float haze=.24+.69*smoothstep(300.,3500.,r);
        vec3 air=airLight(normalize(world-cameraPosition));
        gl_FragColor=vec4(mix(terrain,air,haze),1.);
      }`,
  });
  const patch = mesh(scene, geometry, material);
  patch.frustumCulled = false;
  patch.renderOrder = 6;
  let east = Infinity, north = Infinity;
  return {
    update(x, s) {
      if (Math.abs(x - east) < 450 && Math.abs(s - north) < 450) return;
      east = Math.round(x / step) * step;
      north = Math.round(s / step) * step;
      for (let j = 0, k = 0; j <= cells; j++) {
        const y = north + (cells / 2 - j) * step;
        for (let i = 0; i <= cells; i++, k++) {
          const u = east + (i - cells / 2) * step;
          pos.setXYZ(k, u, height(u, y), -y);
        }
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
    },
    dispose() {
      scene.remove(patch);
      geometry.dispose();
      material.dispose();
    },
  };
}

// One distant skyline pass. Street centerlines are measured, individual
// trees and roof sizes are illustrative. Do not consume the local scenery RNG.
function skyline(scene, track, foliage, atlas) {
  const T = THREE, positions = [], features = [];
  let seed = 703;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (const e of track.edges) {
    for (let u = random() * 18; u < e.len; u += 18) {
      const offset = (random() < 0.5 ? -1 : 1) * (e.width + 6);
      const x = e.a.x + u * e.dx + e.ds * offset;
      const s = e.a.s + u * e.ds - e.dx * offset;
      const wooded = s < -1550 || Math.hypot(x + 65, s + 1333) < 150 || (e.type & 8);
      const tree = random() < (wooded ? 0.94 : 0.36);
      const h = tree ? 7 + 10 * random() : 5 + (x*x + s*s < 900000 ? 23 : 7) * random() ** 3;
      positions.push(x, height(x, s) + h * 0.38, -s);
      features.push(tree ? -h : h, random());
    }
  }
  // Layer distant woodland in irregular stands, following the same lake
  // outline as the water mesh. Never seed trees inside the reservoir.
  const lake=track.areas.find(p=>p[0]===1&&p.includes(739)&&p.includes(-1670));
  if(lake) {
    for(let j=0;j<120;j++){
      const east=245+random()*795,north=-1480-random()*995;
      for(let k=0;k<27;k++){
        const a=random()*Math.PI*2,r=Math.sqrt(random())*54;
        const x=east+r*Math.cos(a),s=north+r*Math.sin(a)*.57;
        if(contains(lake,x,s)) continue;
        const h=5+11*random();
        positions.push(x,height(x,s)+h*.34,-s);
        features.push(-h,random());
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('feature', new T.Float32BufferAttribute(features, 2));
  const viewport = new T.Vector4();
  const material = new T.ShaderMaterial({
    uniforms: { viewport: { value: viewport }, trees: { value: null }, fronts: { value: atlas } },
    vertexShader: `attribute vec2 feature;
      uniform vec4 viewport;
      varying vec2 style;
      varying float range;
      void main(){
        style=feature;
        range=length(position.xz-cameraPosition.xz);
        if(range<300. || range>2750.) {
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        vec4 clip=projectionMatrix*viewMatrix*vec4(position,1.);
        clip.z=1.000005*clip.w-.04;
        gl_Position=clip;
        float meters=max(abs(feature.x),feature.x>0.?14.:0.);
        gl_PointSize=clamp(meters*viewport.w*.5*projectionMatrix[1][1]/max(1.,clip.w),1.,110.);
      }`,
    fragmentShader: `uniform sampler2D trees,fronts;
      varying vec2 style;
      varying float range;
      void main(){
        vec2 p=gl_PointCoord-.5;
        vec3 col;
        if(style.x<0.){
          vec2 uv=vec2((floor(style.y*4.)+.5+p.x*.88)*.25,.75-p.y*.49);

          vec4 crown=texture2D(trees,uv);
          if(crown.a<.26) discard;
          col=pow(crown.rgb,vec3(.455))*(.89-p.y*.32);
          col*=vec3(.78,.85,.82);
        } else {
          float h=min(1.,style.x/14.);
          float width=.95-.32*step(15.,style.x);
          if(abs(p.y)>.5*h || abs(p.x)>.5*width) discard;
          float tile=floor(16.*style.y);
          vec2 uv=vec2(mod(tile,4.),3.-floor(tile/4.))+.5+vec2(p.x/width,-p.y/h)*.96;
          col=pow(texture2D(fronts,uv*.25).rgb,vec3(.455))*.87;
          if(p.y<-.4*h) col*=vec3(.94,.74,.61);
          if(p.x<-.18) col*=.65;
        }
        float fog=.22+.78*smoothstep(220.,2350.,range);
        gl_FragColor=vec4(mix(col,vec3(.72,.76,.78),fog),1.);
      }`,
  });
  const skyline = new T.Points(geometry, material);
  skyline.frustumCulled = false;
  skyline.renderOrder = 7;
  skyline.onBeforeRender = (renderer) => {
    renderer.getCurrentViewport(viewport);
    material.uniforms.trees.value = foliage.map;
  };
  scene.add(skyline);
  return () => {
    scene.remove(skyline);
    geometry.dispose();
    material.dispose();
  };
}

export function district(w, t) {
  const T = THREE,
    { mesh, scene, cam, texture, grove, cube } = w;
  const blocks = new Map();
  const grassDetail = new T.TextureLoader().load(groundSource);
  grassDetail.wrapS = grassDetail.wrapT = T.RepeatWrapping;
  // Share a single weathered granite mesh and the existing terrain texture.
  const granite=new T.DodecahedronGeometry(1,0);
  const stoneMat=new T.MeshLambertMaterial({color:0xffffff});
  stoneMat.onBeforeCompile=sh=>{
    sh.uniforms.grain={value:grassDetail};
    sh.vertexShader='varying vec3 stonePos, stoneLocal;\n'+sh.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      stoneLocal=position;
      stonePos=(instanceMatrix*vec4(position,1.)).xyz;`);
    sh.fragmentShader='uniform sampler2D grain; varying vec3 stonePos, stoneLocal;\n'+sh.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 p=stonePos.xz+vec2(.48,.73)*stonePos.y;
      float rough=texture2D(grain,p*.37).r;
      float lichen=texture2D(grain,p*.081).g;
      diffuseColor.rgb*=clamp(.31+rough*1.74,.48,1.34);
      diffuseColor.rgb*=mix(vec3(.48,.51,.38),vec3(1.),smoothstep(.2,.46,lichen));
      diffuseColor.rgb*=.49+.51*smoothstep(-.24,.52,stoneLocal.y);`);
  };
  const hills = relief(w, grassDetail);
  const closeup = roadCloseup(texture);
  const light = streetLight(texture);
  const kerb=kerbProfile(closeup.grit,light);
  const meadow=vergeGrass(scene,light,closeup.player);
  const roadDetail = new T.TextureLoader().load(asphaltSource);
  roadDetail.anisotropy = 4;
  roadDetail.wrapS = roadDetail.wrapT = T.RepeatWrapping;
  const atlas = new T.TextureLoader().load(new URL('./tandil.webp', import.meta.url).href);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const releaseSkyline = skyline(scene, t, w.foliage, atlas);
  const sideMap=new T.TextureLoader().load(new URL('./partyWalls.webp',import.meta.url).href);
  sideMap.colorSpace=T.SRGBColorSpace;
  sideMap.anisotropy=4;
  const walls = streetWalls(atlas,sideMap,light,texture);
  const solid = new T.MeshLambertMaterial({ color: 0xffffff });
  const panorama = new T.TextureLoader().load(new URL('./lago.webp', import.meta.url).href);
  const fleet=parkedFleet(panorama,atlas,texture);
  panorama.wrapS = T.MirroredRepeatWrapping;
  const sky = mesh(
    scene,
    new T.SphereGeometry(390, 48, 32),
    new T.ShaderMaterial({
      uniforms: { image: { value: panorama } },
      side: T.BackSide,
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
      // Use only the sky above the photographed ridgeline.
      fragmentShader: `uniform sampler2D image;
        varying vec3 ray;
        ${atmosphere}
        void main(){
          gl_FragColor=vec4(skyLight(image,normalize(ray)),1.);
        }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 8;
  sky.onBeforeRender = (_r, _s, c) => {
    sky.position.setFromMatrixPosition(c.matrixWorld);
    sky.updateMatrixWorld(true);
  };
  const fixed = [];
  const animate = landmarks(w, t, panorama, fixed);
  // Clip at the shoreline, except where a mapped road crosses the water.
  for(const poly of t.areas) if(poly[0]===1) {
    for(let i=1,j=poly.length-2;i<poly.length;j=i,i+=2) {
      const dx=poly[i]-poly[j], ds=poly[i+1]-poly[j+1], len=Math.hypot(dx,ds);
      const count=Math.ceil(len/4);
      for(let k=0;k<count;k++) {
        const u=(k+.5)/count, x=poly[j]+dx*u, s=poly[j+1]+ds*u;
        const q=nearest(x,s);
        if(!q || q.d>q.e.width+1)
          fixed.push(obstacle(x,s,dx/len,ds/len,len/count,.15));
      }
    }
  }
  const tileAreas = t.areas.map((p) => {
    const x = [],
      s = [];
    for (let i = 1; i < p.length; i += 2) {
      x.push(p[i]);
      s.push(p[i + 1]);
    }
    return {
      p,
      left: Math.min(...x),
      right: Math.max(...x),
      bottom: Math.min(...s),
      top: Math.max(...s),
    };
  });
  function make(X, Y) {
    const group = new T.Group();
    scene.add(group);
    const x0 = X * size,
      y0 = Y * size,
      x1 = x0 + size,
      y1 = y0 + size;
    const inTile = (x, s) => x >= x0 && x < x1 && s >= y0 && s < y1;
    const list = nearby(x0 + 128, y0 + 128, 174).filter(({ a, b }) =>
      Math.max(a.x, b.x) >= x0 - 40 && Math.min(a.x, b.x) <= x1 + 40 &&
      Math.max(a.s, b.s) >= y0 - 40 && Math.min(a.s, b.s) <= y1 + 40);
    const areas = tileAreas.filter(
      (a) => a.left < x1 + 35 && a.right > x0 - 35 && a.bottom < y1 + 35 && a.top > y0 - 35,
    );
    const park = (x, s) =>
      Math.hypot(x - 2007, s + 5058) < 125 ||
      Math.hypot(x + 65, s + 1333) < 130 ||
      areas.some(({ p }) => contains(p, x, s)) ||
      Math.hypot(x - 14, s + 71) < 65;
    const reservoir=areas.find(({p})=>p[0]===1&&p.includes(739)&&p.includes(-1670))?.p;
    const bank=reservoir && shoreline(reservoir,x0,y0,size);
    function clearance(x,s) {
      const road=nearest(x,s,list);
      return road?road.d-road.e.width:Infinity;
    }
    function surfaceY(x,s) {
      const y=height(x,s);
      return bank?bank(x,s,y,clearance):y;
    }
    const parked = [], foundations = [], solids = [];
    // Keep clusters on the far side of the walk. The individual leaves
    // share the grove mesh and follow the slope independently.
    function bed(x,s,dx,ds,scale) {
      if(clearance(x,s)<4.55 || waterAt(x,s)) return;
      for(let k=-3;k<=3;k++) {
        const v=Math.sin(x*3.19+s*5.31+k*12.05);
        const u=k*.52*scale, d=.24*v;
        const px=x+dx*u+ds*d, ps=s+ds*u-dx*d;
        if(clearance(px,ps)<3.94) continue;
        const h=scale*(.57+.29*v+.25*(1-Math.abs(k)/3));
        tufts.push([px,height(px,ps)+h*.49,-ps,scale*(1.3+.35*v),h]);
        shade.push([px,ps,.68*scale]);
      }
    }
    const waterAt=(x,s)=>areas.some(({p})=>p[0]===1 && contains(p,x,s));
    const trees = [],
      tufts = [],
      rocks = [],
      boxes = [], kerbs = [],
      faces = [], wallInfo = [],
      uv = [],
      colors = [],
      marks = [],
      shade = [],
      casters = [];
    for(const {u,v} of seating){
      const [x,s]=point(u,v);
      if(!inTile(x,s))continue;
      const a=u>0?-2.14:2.14;
      casters.push(['lamp',...point(u+a,v),4.04,.65*Math.cos(bearing),.65*Math.sin(bearing)]);
      casters.push(['wall',x,s,1.02,.94*Math.cos(bearing),.94*Math.sin(bearing)]);
      shade.push([x,s,1.55],[...point(u+a,v),.62],[...point(u-.73*a,v),.59]);
    }
    if(inTile(88,54)) cornerShadows(casters);
    if(inTile(14,-71)){
      casters.push(['wall',14,-71,15.3,.7,-.7]);
      for(const u of [-34,-12,12,34])for(const v of [-6,6])
        casters.push(['lamp',...point(u,v),4.74,0,0]);
    }
    const box = (x, y, s, width, h, d, angle, color) =>
      boxes.push([x, y, -s, width, h, d, angle, color]);
    const details = [];
    const buffers = {faces,uv,colors,wallInfo,permanent:box,box: (...part)=>details.at(-1).parts.push(part)};
    function facade(...args) { frontage(buffers,...args); }
    let seed = (X * 7841 + Y * 3111 + 1000000) >>> 0;
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    function tree(x, s, h, street=false) {
      if(clearWalk(x,s) || pintoLot(x,s))return;
      const trunk=Math.max(.19,h*.029);
      solids.push(obstacle(x,s,1,0,trunk,trunk));
      trees.push([x, surfaceY(x, s) + 0.5 * h, -s, h, h, street]);
      shade.push([x, s, h * 0.42]);
      casters.push(['tree',x,s,h]);
    }
    for (const e of list) {
      if (e.len < 5) continue;
      const { dx, ds, a, width } = e,
        angle = Math.atan2(ds, dx);
      const profile = roadProfile(e);
      for (const car of parking(e)) {
        if (!inTile(car.x, car.s)) continue;
        parked.push(car);
        casters.push(['car',car.x,car.s,car.hatch?1.52:1.42,car.dx,car.ds]);
        for (const k of [-1.25, 0, 1.25]) shade.push([car.x + dx*k, car.s + ds*k, 1.65]);
      }
      // Use the same instanced batch as lamp posts. Follow the local slope.
      if (profile.urban || profile.route) {
        const left = profile.start ? profile.start + 3.5 : 0;
        const right = e.len - (profile.end ? profile.end + 3.5 : 0);
        const n = Math.ceil((right - left) / (profile.route ? 45 : 4));
        for (let i = 0; i < n; i++) {
          const step = (right - left) / n, u = left + step * (i + 0.5);
          for (const side of [-1, 1]) {
            const offset = side * (width + (profile.route ? 1.55 : 0.13));
            const x = a.x + dx * u + ds * offset, s = a.s + ds * u - dx * offset;
            if (!inTile(x, s)) continue;
            const y = height(x, s);
            if (profile.route) {
              if (step < 18 || nearest(x, s, list).d < width + 1) continue;
              box(x, y + 0.4, s, 0.12, 1, 0.16, angle, 0xe6e1d5);
              box(x, y + 0.72, s, 0.13, 0.19, 0.17, angle, 0x26272b);
              box(x, y + 0.73, s, 0.14, 0.07, 0.1, angle, 0xfbb841);
            } else {
              const half = step / 2;
              const rise = height(x + dx * half, s + ds * half) -
                height(x - dx * half, s - ds * half);
              kerbs.push([x, y - 0.05, -s, Math.hypot(step, rise) - 0.018,
                0.38, 0.25, angle, [0xb8afa1,0xa69e90,0xb1aa9b,0x988e7e][(i+Math.abs(a.x))%4],
                Math.atan2(rise, step)]);
            }
          }
        }
      }
      if (profile.route) {
        if(e.len>=92 && a.s>0)roadsideLines(e,height,(x,s)=>{
          const q=nearest(x,s,nearby(x,s,24),true);
          return q && q.d-q.e.width>4.5;
        },inTile,(x,y,s)=>{
          box(x,y+4.33,s,.235,9.42,.235,angle,0x706253);
          box(x,y+8.81,s,.16,.14,2.19,angle,0x504d49);
          box(x,y+.54,s,.27,1.38,.27,angle,0x585048);
          for(const v of [-.87,0,.87]){
            box(x+ds*v,y+9,s-dx*v,.124,.26,.124,angle,0x3e504d);
          }
          solids.push(obstacle(x,s,dx,ds,.27,.27));
          shade.push([x,s,.94]);
          casters.push(['lamp',x,s,9.1,ds,-dx]);
        },([x,y,s],[u,v,t])=>{
          boxes.push([(x+u)/2,(y+v)/2,-(s+t)/2,Math.hypot(u-x,v-y,t-s)+.01,
            .035,.035,angle,0x35383b,Math.atan2(v-y,Math.hypot(u-x,t-s))]);
        });
        // Reproducible clumps separated by stretches of bare verge. Seed
        // the whole segment, never the tile, so adjoining tiles agree.
        let verge=(Math.imul(a.x,104729)^Math.imul(a.s,7919))>>>0;
        const sample=()=> (verge=(Math.imul(verge,1664525)+1013904223)>>>0)/4294967296;
        for (const side of [-1,1]) {
          // Taller vegetation behind the low shoulder grass, with gaps at crossings.
          for(let u=8;u<e.len-4;u+=13){
            const wave=Math.sin((a.x+u)*.22+a.s*.14+side);
            const d=side*(width+7.8+2.2*wave);
            const x=a.x+dx*u+ds*d,s=a.s+ds*u-dx*d;
            if(!inTile(x,s)||wave<-.72||clearance(x,s)<5)continue;
            bed(x,s,dx,ds,1.46+.42*wave);
          }
          for(let u=3+sample()*6;u<e.len-2;u+=4+sample()*11) {
            const margin=2.6+sample()*5.8, count=2+Math.floor(sample()*6);
            for(let k=0;k<count;k++){
              const d=u+sample()*3.2-1.6;
              const offset=side*(width+margin+sample()*2.4-1.2);
              const x=a.x+dx*d+ds*offset, s=a.s+ds*d-dx*offset;
              const h=.12+.46*sample()**2, w=.52+sample()*1.35;
              const tall=k===0 && sample()<.13;
              if(!inTile(x,s) || clearance(x,s)<1.85)continue;
              tufts.push([x,height(x,s)+h*.46,-s,w,h]);
              shade.push([x,s,w*.58]);
              if(tall && !park(x,s)) tree(x,s,4.4+h*6.5);
            }
          }
        }
        continue;
      }
      // Keep a return at each crossing but span the intermediate map node.
      const lead=e.paseo && profile.start ? 8.3 : 0;
      const run=e.len-lead-(e.paseo && profile.end ? 8.3 : 0);
      const count = Math.max(1, Math.floor(run / 14)),
        step = run / count;
      for (let j = 0; j < count; j++) {
        const u = lead + (j + 0.5) * step,
          ax = a.x + dx * u,
          as = a.s + ds * u;
        if (!inTile(ax, as)) continue;
        for (const side of [-1, 1]) {
          const nx = ds * side,
            ns = -dx * side;
          // Preserve the existing building line when the footway widens.
          const setback = width + (e.paseo ? 4.25 : 3.1);
          const bx = ax + nx * setback, bs = as + ns * setback;
          const cx = bx + nx * 5,
            cs = bs + ns * 5;
          if(civicLot(cx,cs) || pintoLot(cx,cs)) continue;
          const center = Math.hypot(cx, cs);
          const local = nearest(cx, cs, list);
          if (local.d < width + 6 || nearest(bx, bs, list).d < width + 2.5) continue;
          if ((e.paseo ? (j+side+1)%3===0 : j%3===0 && side===1) && !(e.type & 8)) {
            const x = ax + nx * (width + 1),
              s = as + ns * (width + 1),
              y = height(x, s);
            solids.push(obstacle(x,s,dx,ds,.105,.105));
            casters.push(['lamp',x,s,7.45,-2.12*nx,-2.12*ns]);
            // Galvanised mast, reinforced foot and a rising bracket terminating
            // in a separate lamp housing. Keep the arm above the traffic lane.
            box(x,y+3.12,s,.121,6.54,.121,angle,0x586165);
            box(x,y+.48,s,.21,1.3,.21,angle,0x424b50);
            box(x,y+1.18,s,.22,.087,.22,angle,0x858683);
            for(const [u,v,r,h] of [[0,6.33,.22,6.9],[.22,6.9,.68,7.27],[.68,7.27,1.65,7.46]]){
              const d=(u+r)*.5;
              boxes.push([x-nx*d,y+(v+h)*.5,-s+ns*d,Math.hypot(r-u,h-v)+.034,
                .101,.106,angle+Math.PI/2,0x626d70,Math.atan2(h-v,r-u)]);
            }
            for(const [at,z,w,t,d,col] of [[1.84,7.45,.43,.158,.84,0x464e55],
              [1.85,7.55,.37,.065,.68,0x798284],[1.95,7.35,.345,.055,.55,0xe6dfc7]])
              box(x-nx*at,y+z,s-ns*at,w,t,d,angle,col);
          }
          const open =
            Math.hypot(cx + 65, cs + 1333) < 136 ||
            Math.hypot(cx - 37, cs - 1905) < 45 ||
            Math.hypot(cx - 620, cs + 1870) < 260 ||
            park(cx, cs) ||
            park(bx, bs) ||
            Math.hypot(cx - 22, cs + 203) < 30 ||
            Math.hypot(cx - 72, cs + 158) < 19;
          const sparse = center > 3150 || cs < -1560 || (e.type & 3) === 3;
          // Mature trees on the built side of streets around the square.
          // Keep the existing scenery stream independent of these extra trees.
          const planted=rand() < (open ? .79 : .4);
          const mature=profile.urban && !open && Math.hypot(ax-14,as+71)<142 &&
            (j%2===0 || planted) && !(j%3===0 && side===1);
          if (planted || mature) {
            const setback=mature ? 1.12 : 1.65;
            const x=ax+nx*(width+setback), s=as+ns*(width+setback);
            const variation=planted ? rand() : .5+.5*Math.sin(ax+as);
            const h=mature ? 12+variation*3 : 6+variation*7;
            // Keep street planting out of the kerb ramps and crossing roads.
            if (profile.urban && !e.paseo && !clearWalk(x,s) && clearance(x,s)>1.1 && u>profile.start+1 && e.len-u>profile.end+1) {
              tree(x,s,h,true);
              const y=height(x,s), parts=[];
              details.push({x,s,parts});
              parts.push([x,y-.046,s,1.57,.17,1.16,angle,0x493427]);
              for(const sign of [-1,1]) {
                parts.push([x+dx*sign*.82,y,s+ds*sign*.82,.09,.2,1.34,angle,0x968573]);
                parts.push([x+nx*sign*.62,y,s+ns*sign*.62,1.55,.2,.09,angle,0xb5a48c]);
              }
              // Low planting in the existing vegetation batch, independent of the layout RNG.
              for(let k=0;k<8;k++) {
                const a=k*.7854+h, size=.22+.12*Math.sin(a*3);
                const tx=x+.55*Math.cos(a)*dx+.36*Math.sin(a)*nx;
                const ts=s+.55*Math.cos(a)*ds+.36*Math.sin(a)*ns;
                tufts.push([tx,height(tx,ts)+size*.53,-ts,.49,size]);
              }
            } else if (!profile.urban) tree(x,s,h);
          }
          // Benches on the grass side of the central square, facing the walk.
          const furnishing=width+(e.paseo ? 1.03 : 4.25);
          const px=ax+nx*furnishing, ps=as+ns*furnishing;
          const slot=(j+side+1)%3;
          const clear=e.paseo && u>profile.start+4 && e.len-u>profile.end+4 && clearance(px,ps)>.86;
          if(clear && slot===2){
            const y=height(px,ps);
            solids.push(obstacle(px,ps,dx,ds,1.52,.78));
            box(px,y+.33,ps,1.49,.65,.74,angle,0x776558);
            box(px,y+.64,ps,1.56,.11,.81,angle,0xc5b5a1);
            box(px,y+.7,ps,1.36,.025,.63,angle,0x473b30);
            for(let k=-2;k<=2;k++){
              const h=.67+.21*Math.cos(k*2.7+px);
              tufts.push([px+k*.26*dx,y+.68+h*.47,-ps-k*.26*ds,.72,h]);
            }
            shade.push([px,ps,1.21]);
          }
          if ((clear && slot===1) || (open && j%2===0 && Math.hypot(px-14,ps+71)<94 && clearance(px,ps)>3.5)) {
            solids.push(obstacle(px,ps,dx,ds,1.94,.48));
            const parts=[], y=height(px,ps);
            details.push({x:px,s:ps,parts});
            const piece=(u,v,z,w,t,d,color)=>parts.push(
              [px+dx*u+nx*z,y+v,ps+ds*u+ns*z,w,t,d,angle,color]);
            for(const sign of [-1,1]) {
              piece(sign*.69,.2,0,.083,.54,.38,0x333532);
              piece(sign*.69,.65,.24,.06,.55,.06,0x333532);
              shade.push([px+dx*.55*sign,ps+ds*.55*sign,1.18]);
            }
            for(let k=0;k<4;k++) {
              const wood=[0x955833,0x744328,0x875334,0x835134][k];
              piece(0,.46,k*.12-.18,1.94,.054,.105,wood);
              piece(0,.59+k*.105,.19,1.94,.088,.04,wood);
            }
          }
          if(open && profile.urban && Math.hypot(px-14,ps+71)<106 && j%2===1) {
            bed(px+nx*1.45,ps+ns*1.45,dx,ds,1.18);
          }
          if (open) continue;
          const vacant=rand()<(sparse ? .67 : .065);
          if(vacant && !e.paseo)continue;
          // Filling an empty lot should not consume additional random samples.
          const previousSeed=seed;
          const urban = center < 870;
          const use = urban ? (rand() < 0.18 ? 3 : rand() < 0.53 ? 2 : 1) : rand() > 0.77 ? 1 : 0;
          // Retain the central shopping core but mix low houses into the
          // surrounding blocks without disturbing the seeded layout.
          const residential=urban && center>205 && use===1 && Math.cos(cx*.63+cs*.28)>.44;
          // Alternate low shops with taller mixed-use buildings on the two blocks.
          const pattern=(j+side+1+Math.abs(a.x))%6;
          const row=e.paseo ? [2,1,2,1,1,3][pattern] : residential ? 0 : use;
          const id = row * 4 + Math.floor(rand() * 4),
            h = [5.1, 5.5, 9.4, 17.2][row] + rand() * 1.6;
          if(vacant)seed=previousSeed;
          const len = Math.min(21, step - (e.paseo ? .06 : .35)),
            y = height(bx, bs) - 0.5;
          if (
            [-1, 1].some(
              (k) => nearest(bx + dx * len * k * 0.5, bs + ds * len * k * 0.5, list).d < width + 1,
            )
          )
            continue;
          box(
            cx,
            y + h / 2 - 1.02,
            cs,
            len,
            h + 2,
            row===0 ? 9.54 : 9.26,
            angle,
            [0xac957d, 0xbaa186, 0xbaafa0, 0xc9bdb0][row],
          );
          box(cx, y + h, cs, len + 0.3, 0.24, 10.28, angle, 0x786859);
          const lot=Math.abs(Math.round(31*cx+17*cs));
          if(row===0 && lot%5!==0) {
            hipRoof(buffers,box,cx,cs,y,dx,ds,len,h,lot);
          } else if(row>=2){
            // Set back the stair headhouse from the parapet on taller blocks.
            const roof=y+h+.12;
            const tx=cx+dx*len*.18, ts=cs+ds*len*.18;
            box(tx,roof+1.01,ts,3.6,2.03,3.2,angle,0xafa99b);
            box(tx,roof+2.08,ts,3.91,.15,3.54,angle,0x696864);
            box(tx,roof+3.53,ts,.064,2.9,.064,angle,0x474b50);
            for(const k of [0,1,2])
              box(tx,roof+4.76-.24*k,ts,1.1+.28*k,.045,.047,angle,0x48474a);
          }
          details.push({x:bx,s:bs,parts:[]});
          facade(bx, y, bs, dx * side, ds * side, len, h, id, true, e.paseo ? (j+side+1+Math.abs(a.s))%4 : null);
          for (const k of [-1, 1])
            facade(cx + dx * k * len * 0.502, y, cs + ds * k * len * 0.502, k * ds, -k * dx, 10, h, id);
          facade(cx + nx * 5, y, cs + ns * 5, -dx * side, -ds * side, len, h, id);
          solids.push(obstacle(cx,cs,dx,ds,len,10));
          foundations.push({cx,cs,dx,ds,len});
          shade.push([bx, bs, 7]);
          if (nx + ns > 0) casters.push(['wall',bx,bs,h-.5,dx*len/2,ds*len/2]);
        }
      }
      if (!(a.x===88 && a.s===54) && inTile(a.x, a.s) && e.name && a.links.length >= 2 && e.len > 18) {
        const x = a.x + ds * (width + 1.2) - dx * (width + 3.8),
          s = a.s - dx * (width + 1.2) - ds * (width + 3.8);
        const cross = a.links.find((l) => l.e.name && l.e.name !== e.name);
        if (cross && nearest(x, s, list).d > width + 0.2)
          marks.push([x, s, cross.e.name, -Math.atan2(dx, ds)]);
      }
    }
    // A side wall needs an open strip alongside it before adding plants.
    // Reject the tiny gaps between adjacent houses.
    for(const house of foundations) {
      const {cx,cs,dx,ds,len}=house;
      for(const sign of [-1,1]) {
        const x=cx+dx*sign*(len*.5+.69),s=cs+ds*sign*(len*.5+.69);
        if(!inTile(x,s) || foundations.some(b=>{
          if(b===house) return false;
          const u=x-b.cx,v=s-b.cs;
          return Math.abs(u*b.dx+v*b.ds)<b.len*.5+1.4 && Math.abs(u*b.ds-v*b.dx)<6.4;
        })) continue;
        bed(x,s,ds,-dx,1.16+.23*Math.sin(x+s));
      }
    }
    // Paired planting along the long east-west walk.
    for(const sign of [-1,1])for(const flank of [-1,1])
      for(const u of [19,26,39,46,74,83,94]){
        const [x,s]=point(u*sign,flank*(9+Math.sin(u)));
        if(inTile(x,s))tree(x,s,11+Math.sin(x)*2,true);
      }
    for (let i = 0; i < 54; i++) {
      const a = i * 2.39996,
        r = 28 + rand() * 46,
        x = 14 + Math.cos(a) * r,
        s = -71 + Math.sin(a) * r;
      if (inTile(x, s) && nearest(x, s, list)?.d > 9) tree(x, s, 8 + rand() * 9);
    }
    for (let i = 0; i < 80; i++) {
      const x = x0 + rand() * size,
        s = y0 + rand() * size;
      if (civicLot(x,s) || nearest(x, s, list)?.d < 10) continue;
      if (areas.some(({ p }) => p[0] === 1 && contains(p, x, s))) continue;
      if (park(x, s) || rand() < 0.11) tree(x, s, 7 + rand() * 10);
    }
    // Broken rows of shrubs inside the perimeter paths of Plaza Independencia.
    if(x0<170 && x1>-144 && y0<75 && y1>-230) {
      for(const side of [-1,1]) for(const end of [-1,1]){
        for(const u of [10,29,43,72,86]){
          const [x,s]=point(end*u,side*61);
          if(inTile(x,s)&&!clearWalk(x,s)) bed(x,s,Math.cos(bearing),Math.sin(bearing),1.39);
        }
        for(const v of [12,31,46]){
          const [x,s]=point(end*97,side*v);
          if(inTile(x,s)&&!clearWalk(x,s)) bed(x,s,-Math.sin(bearing),Math.cos(bearing),1.35);
        }
      }
    }
    // Bankside grasses use the existing grove batch. Skip paved surfaces.
    const reeds=[];
    if(reservoir) for(let i=5;i<reservoir.length;i+=2) {
      const j=i+2<reservoir.length?i+2:1;
      const dx=reservoir[j]-reservoir[i], ds=reservoir[j+1]-reservoir[i+1];
      const length=Math.hypot(dx,ds);
      let state=(i*2237)>>>0;
      const sample=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
      for(let d=0;d<length;d+=.32+sample()*.53){
        const offset=3.5+sample()*4.9;
        if(Math.sin(d*.39+i)+sample()<.28) continue;
        const drift=Math.sin(d*.77+9.3*i);

        const x=reservoir[i]+(d*dx+ds*offset)/length;
        const s=reservoir[i+1]+(d*ds-dx*offset)/length;
        if(!inTile(x,s)||contains(reservoir,x,s)) continue;
        const road=nearest(x,s,list);
        if(road?.e && road.d<road.e.width+2.7) continue;
        const h=.62+.19*drift+.14*Math.cos(7*x);
        reeds.push([x,s,h*(1.17+.36*drift),h]);
        shade.push([x,s,h*1.14]);
      }
    }
    // Only shoreline tiles need 2 m cells. A coarse grid covers the rock
    // border and cuts angular wedges out of the reservoir.
    const waterAreas=areas.filter(({p})=>p[0]===1 && p.length>200);
    const resolution=waterAreas.length?128:32;
    const terrain = new T.PlaneGeometry(size, size, resolution, resolution).rotateX(-Math.PI / 2),
      pos = terrain.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = x0 + 128 + pos.getX(i),
        s = y0 + 128 - pos.getZ(i);
      const lake = waterAreas.some(({p})=>contains(p,x,s));
      let elevation=height(x,s);
      // Match the 8 m neighbour along tile boundaries to avoid T-junction gaps.
      if(resolution===128 && !lake) {
        if(x===x0 || x===x1) {
          const a=Math.floor(s/8)*8;
          elevation=T.MathUtils.lerp(height(x,a),height(x,a+8),(s-a)/8);
        } else if(s===y0 || s===y1) {
          const a=Math.floor(x/8)*8;
          elevation=T.MathUtils.lerp(height(a,s),height(a+8,s),(x-a)/8);
        }
      }
      if(bank&&!lake)elevation=bank(x,s,elevation,clearance);
      pos.setY(i,lake ? -4.6 : elevation);
    }
    // Seat stems on the two actual triangles of the cell, including on
    // steep banks where interpolating the original DEM would leave gaps.
    function groundAt(x,s) {
      const u=(x-x0)*resolution/size,v=(y1-s)*resolution/size;
      const i=Math.min(resolution-1,Math.floor(u)),j=Math.min(resolution-1,Math.floor(v));
      const a=u-i,b=v-j,k=j*(resolution+1)+i;
      const y00=pos.getY(k),y10=pos.getY(k+1);
      const y01=pos.getY(k+resolution+1),y11=pos.getY(k+resolution+2);
      return a+b<=1 ? y00*(1-a-b)+a*y10+b*y01 : y11*(a+b-1)+(1-a)*y01+(1-b)*y10;
    }
    const stones=[];
    if(y0< -1050 || x0< -1100 || (x0>1200 && y0<0)) {
      scrubland(x0,y0,groundAt,clearance,
        (x,s)=>waterAt(x,s)||groundAt(x,s)<-3.3||foundations.some(f=>Math.abs(x-f.cx)<13 && Math.abs(s-f.cs)<13),
        (x,s,h)=>{
          tufts.push([x,groundAt(x,s)+h*.47,-s,h*1.68,h]);
          shade.push([x,s,h*.96]);
        },
        (x,s,r,h,angle)=>{
          stones.push({x,s,r,h,angle});
          shade.push([x,s,r*1.48],[x-.56*h,s-.56*h,r*1.35]);
          if(h>.36)solids.push(obstacle(x,s,Math.cos(angle),Math.sin(angle),1.6*r,1.06*r));
        });
    }
    // Patchy undergrowth along the high side of hill roads. Keep both
    // the footpath and the view over the lake open.
    if(y0< -1200) for(const e of list){
      if(e.len<5 || roadProfile(e).route)continue;
      for(let u=3;u<e.len;u+=6)for(const side of [-1,1]){
        const wave=Math.sin(e.a.x+u+e.a.s*1.71+side);
        if(wave<-.3)continue;
        const cx=e.a.x+u*e.dx, cs=e.a.s+u*e.ds;
        const d=side*(e.width+5.85+2.1*wave);
        const x=cx+e.ds*d,s=cs-e.dx*d;
        if(!inTile(x,s)||waterAt(x,s)||clearance(x,s)<5||
          (groundAt(x,s)-height(cx,cs))<.46 ||
          foundations.some(f=>Math.abs(x-f.cx)<12&&Math.abs(s-f.cs)<12))continue;
        for(let j=-3;j<=3;j++){
          const off=.71*Math.sin(j*3.7+x);
          const a=x+e.dx*j*.61+e.ds*off,b=s+e.ds*j*.61-e.dx*off;
          if(!inTile(a,b)||clearance(a,b)<4.3||waterAt(a,b))continue;
          const h=.77+.32*Math.cos(j*5.37+s)+.33*wave;
          tufts.push([a,groundAt(a,b)+h*.48,-b,h*1.52,h]);
          shade.push([a,b,h]);
        }
      }
    }
    const { g, roadMat } = pavement({
      texture,
      x0,
      y0,
      y1,
      size,
      areas,
      list,
      shade, parked, foundations,
      light,
      rand,
      roadDetail, closeup,
      grassDetail,
    });
    for(const [x,s,width,h] of reeds) {
      const ground=groundAt(x,s);
      if(ground>-3.37)tufts.push([x,ground+.37*h,-s,width,h]);
    }
    mesh(group, terrain, roadMat, x0 + 128, 0, -y0 - 128);
    const geom = new T.BufferGeometry();
    for (const [key, data, d] of [
      ['position', faces, 3],
      ['wallInfo', wallInfo, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geom.setAttribute(key, new T.Float32BufferAttribute(data, d));
    if (faces.length) mesh(group, geom, walls);
    if (trees.length || tufts.length) {
      grove(trees, rocks, tufts);
      group.add(scene.children.at(-1));
    }
    const tmp=new T.Object3D();
    const owned=[g,roadMat,terrain,geom];
    for(const [parts,shape,paint] of [[boxes,cube,solid],[kerbs,kerb.geometry,kerb.material]]){
      if(!parts.length)continue;
      const batch=new T.InstancedMesh(shape,paint,parts.length);
      parts.forEach(([x,y,z,a,b,d,angle,col,tilt=0],i)=>{
        tmp.position.set(x,y,z);
        tmp.scale.set(a,b,d);
        tmp.rotation.set(0,angle,tilt);
        tmp.updateMatrix();
        batch.setMatrixAt(i,tmp.matrix);
        batch.setColorAt(i,new T.Color(col));
      });
      group.add(batch);
      owned.push(batch);
    }
    if(stones.length){
      const outcrops=new T.InstancedMesh(granite,stoneMat,stones.length);
      stones.forEach(({x,s,r,h,angle},i)=>{
        tmp.position.set(x,groundAt(x,s)-.09*h,-s);
        tmp.rotation.set(.12*Math.sin(x),angle,.17*Math.sin(s),'YXZ');
        tmp.scale.set(r,h,r*.69);
        tmp.updateMatrix();
        outcrops.setMatrixAt(i,tmp.matrix);
        outcrops.setColorAt(i,new T.Color([0x90887d,0x807e79,0xa49b8f,0x867364][i%4]));
      });
      group.add(outcrops);
      owned.push(outcrops);
    }
    for(const cars of fleet.batches(parked,height)) {
      group.add(cars);
      owned.push(cars);
    }
    for (const [x, s, label, angle] of marks.slice(0, 9)) {
      const h = height(x, s);
      const sign = texture(384, 92, (c) => {
        c.fillStyle = '#181c27';
        c.beginPath();c.roundRect(0,0,384,92,14);c.fill();
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.font = 'bold 41px Arial';
        c.fillText(label.replace(/^General /,"Gral. "), 192, 60, 354);
      });
      const m = new T.MeshBasicMaterial({ map: sign, alphaTest:.4 }),
        plane = new T.PlaneGeometry(1.95, 0.47);
      mesh(group, plane, m, x, h + 3.12, -s).rotation.y = angle;
      mesh(group, cube, solid, x, h + 1.45, -s).scale.set(0.07, 2.9, 0.07);
      owned.push(sign, m, plane);
    }
    return {
      group, details, casters, solids, x0, y0, groundAt, atlas:g.image,
      release() {
        group.removeFromParent();
        for (const o of group.children) if (o.geometry?.attributes.offsetX) o.geometry.dispose();
        for (const o of owned) o.dispose();
      },
    };
  }
  // Keep one pooled draw for close architecture. Select whole buildings, never
  // individual bars, and reuse the matrices until crossing an 8 metre cell.
  const trim = new T.InstancedMesh(cube,solid,4096);
  trim.name = 'Street details';
  trim.count = 0;
  const pose = new T.Object3D(), tint = new T.Color();
  scene.add(trim);
  let lastEast, lastNorth;
  function updateDetails(p) {
    light.update(p.x,p.s,blocks.values());
    const east = Math.round(p.x/8)*8, north = Math.round(p.s/8)*8;
    meadow.update(p,east,north,blocks.values());
    if(east===lastEast && north===lastNorth) return;
    lastEast=east;
    lastNorth=north;
    // Refresh well beyond the 8 m cell so collisions persist at tile seams.
    const close=[];
    const near=o=>(o.x-east)**2+(o.s-north)**2 < 55**2;
    p.obstacles=fixed.filter(near);
    for(const tile of blocks.values()) {
      for(const solid of tile.solids) if(near(solid)) p.obstacles.push(solid);
      for(const facade of tile.details) {
        const r2=(facade.x-east)**2+(facade.s-north)**2;
        if(r2<112**2) close.push({r2,parts:facade.parts});
      }
    }
    close.sort((a,b)=>a.r2-b.r2);
    let n=0;
    for(const {parts} of close) {
      if(n+parts.length>trim.instanceMatrix.count) break;
      for(const [x,y,s,w,h,d,angle,color] of parts) {
        pose.position.set(x,y,-s);
        pose.rotation.y=angle;
        pose.scale.set(w,h,d);
        pose.updateMatrix();
        trim.setMatrixAt(n,pose.matrix);
        trim.setColorAt(n++,tint.setHex(color));
      }
    }
    trim.count=n;
    trim.visible=n>0;
    trim.instanceMatrix.needsUpdate=true;
    if(trim.instanceColor) trim.instanceColor.needsUpdate=true;
    trim.computeBoundingSphere();
  }
  let centerKey = '';
  return {
    update(p) {
      w.setWindTime?.(p.trafficTime);
      closeup.update(p);
      animate(p);
      hills.update(p.x, p.s);
      const x = Math.floor(p.x / size),
        y = Math.floor(p.s / size);

      if (blocks.has(x + ',' + y) && blocks.size === 9 && centerKey === x + ',' + y) return updateDetails(p);
      const needed = new Set();
      centerKey = x + ',' + y;
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = y - 1; j <= y + 1; j++) {
          const key = i + ',' + j;
          needed.add(key);
          if (!blocks.has(key)) blocks.set(key, make(i, j));
        }
      for (const [key, b] of blocks)
        if (!needed.has(key)) {
          b.release();
          blocks.delete(key);
        }
      updateDetails(p);
    },
    dispose() {
      trim.removeFromParent();
      trim.dispose();
      for (const b of blocks.values()) b.release();
      animate.dispose();
      hills.dispose();
      stoneMat.dispose();
      granite.dispose();
      releaseSkyline();
      atlas.dispose();
      grassDetail.dispose();
      kerb.geometry.dispose();
      kerb.material.dispose();
      meadow.dispose();
      light.dispose();
      closeup.map.dispose();
      closeup.surface.dispose();
      closeup.grit.dispose();
      roadDetail.dispose();
      walls.dispose();
      sideMap.dispose();
      solid.dispose();
      fleet.dispose();
      panorama.dispose();
    },
  };
}
