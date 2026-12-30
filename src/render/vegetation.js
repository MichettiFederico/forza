import { alpineAtlas } from '../../assets/textures.js';
const T = THREE,
  { min } = Math;
export function vegetation({ texture, track, scene, hill, rand, mesh, filter }) {
  // One atlas and one draw call per 150 m sector for roadside plants and cliffs.
  const atlas = new Image(),
    foliage = new T.MeshBasicMaterial({ alphaTest: 0.4, side: T.DoubleSide, visible: false });
  // One repeating, mipmapped bark relief for stems and forks. Integer
  // frequencies close the grain across both the seam and vertical repeats.
  const barkData=new Uint8Array(128*256*4);
  for(let j=0;j<256;j++) for(let i=0;i<128;i++) {
    const v=j*Math.PI/128,u=i*Math.PI/64;
    const a=u+.044*Math.sin(3*v+2*u)+.021*Math.sin(7*v-u);
    const grain=Math.sin(19*a+Math.sin(5*u+v))+.54*Math.cos(37*a-v);
    const split=Math.max(0,Math.cos(13*a+Math.sin(4*v+u)))**8;
    const value=Math.round(163+36*grain-85*split+16*Math.sin(47*u+27*v));
    barkData.set([value,value,value,255],4*(j*128+i));
  }
  const bark=new T.DataTexture(barkData,128,256);
  bark.wrapS=bark.wrapT=T.RepeatWrapping;
  bark.generateMipmaps=true;
  bark.minFilter=T.LinearMipmapLinearFilter;
  bark.magFilter=T.LinearFilter;
  bark.needsUpdate=true;
  foliage.addEventListener('dispose',()=>bark.dispose());
  atlas.onload = () => {
    const map = texture(atlas.width, atlas.height, (c, w, h) => {
      c.drawImage(atlas, 0, 0);
      const pixels = c.getImageData(0, 0, w, h),
        d = pixels.data;
      for (let j = 0; j < d.length; j += 4) {
        const spill = min(d[j], d[j + 2]) - d[j + 1];
        if (track.urban) {
          // Key the purple background before mip generation. Retain the
          // coverage of small leaves and suppress violet fringes at distance.
          const green=d[j+1], blue=d[j+2];
          const coverage=Math.max(0,Math.min(1,(green-blue+38)/68));
          d[j+3]=Math.round(coverage*255);
          d[j]=min(d[j],green*1.14+11);
          d[j+2]=min(blue,green*.81);
          if (!coverage) d[j]=d[j+1]=d[j+2]=0;
        } else if (spill > 33) {
          d[j + 3] = 0;
          d[j] = d[j + 1] = d[j + 2] = 0;
        } else if (spill > 0) {
          d[j + 2] = min(d[j + 2], d[j + 1]);
          d[j] -= spill;
        }
      }
      c.putImageData(pixels, 0, 0);
      // Opaque neutral texel for vertex-coloured wood, outside plant outlines.
      c.fillStyle='#fff';
      c.fillRect(0,0,atlas.width*.002,atlas.height*.004);
    });
    // Keep the atlas closer to natural foliage instead of a saturated green cast.
    if (track.scenery) foliage.color.set(0xe1efcf);
    foliage.map = map;
    filter();
    foliage.visible = true;
    foliage.needsUpdate = true;
  };
  atlas.src = track.urban ? new URL('../../assets/cityTrees.webp',import.meta.url).href : alpineAtlas;
  // Face each tree toward the observer, including the rear camera and side windows.
  const wind={value:0};
  function setWindTime(seconds) { wind.value=Number.isFinite(seconds)?seconds:0; }
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.windTime=wind;
    shader.uniforms.barkMap={value:bark};
    shader.fragmentShader='uniform sampler2D barkMap;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      if(vMapUv.x<0.) {
        diffuseColor.rgb*=texture2D(barkMap,vMapUv).rgb*1.48;
      } else {
        #include <map_fragment>
      }`);

    shader.vertexShader =
      'attribute float offsetX, sway; uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 center=position.xz-vec2(offsetX,0.);
      vec2 dir=cameraPosition.xz-center;
      transformed.xz=center+offsetX*vec2(dir.y,-dir.x)/max(.01,length(dir));
      float phase=dot(center,vec2(.32,.16));
      float gust=.69*sin(phase+windTime*1.42)+.31*sin(phase*.73+windTime*2.21);
      transformed.xz+=vec2(1.,.43)*sway*gust;
    `,
      );
  };
  function grove(trees, rocks, tufts) {
    const offsets = [],sway=[];
    const vertices = [],
      uv = [],
      ids = [],
      tints = [];
    function add(x, y, z, w, h, slot, lum) {
      let k = vertices.length / 3,
        l = ((slot % 4) + 0.014) / 4,
        r = l + 0.243,
        b = slot < 4 ? 0.503 : 0.003,
        t = b + 0.494;
      y += hill(-z);
      const amplitude=slot===4||slot===5?0:h*.007;
      sway.push(0,0,amplitude,amplitude);
      offsets.push(-w / 2, w / 2, w / 2, -w / 2);
      vertices.push(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z);
      uv.push(l, b, r, b, r, t, l, t);
      ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
      // Root contact shade and restrained per-plant colour variation.
      const hue = Math.sin(x * .173 + z * .291);
      for (let n of [0.52, 0.58, 0.98, 0.91])
        tints.push(lum * n * (1 + .055 * hue), lum * n, lum * n * (1 - .065 * hue));
    }
    // Broadleaf street tree. Tapered stems and three forks share the atlas
    // material. The crown clusters have fixed world axes so passing close to
    // a tree produces parallax instead of rotating the trunk toward the car.
    function deciduous(x,ground,z,h,phase,street) {
      const T=THREE;
      const root=new T.Vector3(x,ground-.16,z);
      const fork=root.clone().add(new T.Vector3(.024*h*Math.cos(phase),h*(.275+.039*Math.sin(phase)),.021*h*Math.sin(phase)));
      function stem(a,b,r0,r1,sides,start=0) {
        const base=vertices.length/3;
        const axis=b.clone().sub(a).normalize();
        const u=new T.Vector3(0,0,1).cross(axis).normalize();
        const v=axis.clone().cross(u);
        for(let i=0;i<=sides;i++) {
          const phi=i*2*Math.PI/sides+phase;
          const radial=u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v,Math.sin(phi));
          const shade=(.31+.57*Math.max(0,radial.x-radial.z))*(.91+.15*Math.sin(phase));
          for(const t of [0,1]){
            const p=(t?b:a).clone().addScaledVector(radial,t?r1:r0);
            vertices.push(p.x,p.y,p.z);
            uv.push(-2+i/sides,start+t*a.distanceTo(b)*.86);
            offsets.push(0);
            sway.push(0);
            const occlusion=.46+.54*Math.min(1,Math.max(0,p.y-ground)/.68);
            tints.push(.21*shade*occlusion,.147*shade*occlusion,.103*shade*occlusion);
          }
          if(i===sides) break;
          const j=base+2*i,k=j+2;
          ids.push(j,k,k+1,j,k+1,j+1);
        }
      }
      const flare=root.clone().lerp(fork,.17);
      // Buttress roots taper into the soil, using the existing bark batch.
      if(street) for(let i=0;i<5;i++){
        const a=phase+i*1.25664;
        const reach=Math.min(.54,h*(.048+.009*Math.cos(3*a)));
        const tip=new T.Vector3(x+reach*Math.cos(a),ground-.045,z+reach*Math.sin(a));
        stem(flare,tip,.011*h,.035,4);
      }
      stem(root,flare,.037*h,.021*h,8);
      stem(flare,fork,.021*h,.014*h,8,root.distanceTo(flare)*.86);
      for(let j=0;j<3;j++) {
        const angle=phase+j*2.094395;
        const elbow=fork.clone().add(new T.Vector3(.087*h*Math.cos(angle),.114*h,.087*h*Math.sin(angle)));
        const end=elbow.clone().add(new T.Vector3(.091*h*Math.cos(angle+.39),.145*h,.091*h*Math.sin(angle+.39)));
        stem(fork,elbow,.012*h,.008*h,4);
        stem(elbow,end,.008*h,.004*h,4);
        if(street) {
          const branch=elbow.clone().add(new T.Vector3(.13*h*Math.cos(angle-.71),.073*h,.13*h*Math.sin(angle-.71)));
          stem(elbow,branch,.006*h,.002*h,3);
        }
      }
      const species=Math.sin(phase)>.26 ? 0 : Math.cos(phase)>.08 ? 1 : 3;
      // The seven inner clusters use only the leafy part of a full tree.
      // Small, oblique sprays outside the crown break up its silhouette.
      for(let i=0;i<(street?17:7);i++) {
        const a=phase+2.39996*i, spray=i>=7, high=i>=4 && !spray;
        const radius=h*(spray ? .29+.046*Math.cos(a*3) : high ? .091:.178);
        const cx=x+Math.cos(a)*radius,cz=z+Math.sin(a)*radius;
        const y=ground+h*(spray ? .515+.12*Math.cos(2*a) : (high ? .524:.323)+.047*Math.cos(2*a));
        const top=y+h*(spray ? .148 : .44+.042*Math.sin(a));
        const width=h*(spray ? .092 : .254+.048*Math.sin(3*a));
        const dx=width*Math.cos(a+.98),dz=width*Math.sin(a+.98);
        const k=vertices.length/3;
        const lean=width*.35*Math.cos(a);
        vertices.push(cx-dx,y,cz-dz,cx+dx,y,cz+dz,cx+dx+lean,top,cz+dz,cx-dx+lean,top,cz-dz);
        offsets.push(0,0,0,0);
        const wind=h*(spray ? .009 : .005);
        sway.push(.012,.012,wind,wind);
        const slot=spray ? 6+i%2 : species;
        const left=(slot%4)*.25+.004, right=left+.242;
        const low=spray ? .008 : species===3 ? .602 : .614;
        const upper=spray ? .49 : .996;
        const [u,v]=i%2 ? [left,right] : [right,left];
        uv.push(u,low,v,low,v,upper,u,upper);
        ids.push(k,k+1,k+2,k,k+2,k+3);
        const sun=.83+.54*Math.cos(a+.785);
        for(const light of [.24,.36,1.28,1.07]) {
          const c=sun*light;
          const warm=Math.max(0,sun-.7);
          tints.push(c*(.66+.17*Math.sin(phase)+.29*warm),c*.91,c*(1.04-.34*warm));
        }
      }
    }
    for(const [x,y,z,w,h,street] of trees) {
      const phase=Math.sin(x*.937+z*1.171)*347.1;
      if(track.urban && (street || Math.cos(phase)<.49))
        deciduous(x,y-h*.5,z,h,phase,street);
      else {
        const slot=Math.floor(Math.abs(phase*19)%4);
        add(x,y-h*(track.urban ? .52 : .51),z,h*.94,h,slot,(track.urban ? .82 : .88)+.16*Math.sin(phase));
      }
    }
    for (const [x, y, z, r] of rocks) add(x, 0 - 0.29, z, r * 2.7, r * 2.2, rand() < 0.5 ? 4 : 5, 0.63);
    for (const [x, y, z, w, h] of tufts) {
      const slot=track.urban ? (Math.sin(x*35+z*3)<.51 ? 4 : 5) : (rand()<.72 ? 6 : 7);
      const width=track.urban ? Math.min(w*.82,h*2.35) : w*.78;
      add(x,y-.58*h,z,width,h*1.18,slot,.73);
    }
    const g = new T.BufferGeometry();
    g.setIndex(ids);
    for (const [key, arr, size] of [
      ['position', vertices, 3],
      ['uv', uv, 2],
      ['offsetX', offsets, 1],
      ['sway', sway, 1],
      ['color', tints, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, size));
    foliage.vertexColors = true;
    mesh(scene, g, foliage);
  }
  return { foliage, grove, setWindTime };
}
// Low outcrops are illustrative, not surveyed landmarks. Scatter only on
// upland parks and rural slopes with a clear margin around mapped streets.
export function scrubland(x0,y0,height,clearance,blocked,plant,stone) {
  let state=(Math.imul(x0+11,397)^Math.imul(y0-23,761))>>>0;
  const sample=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  for(let i=0;i<76;i++){
    const x=x0+7+242*sample(), s=y0+7+242*sample();
    const hill=s< -2500 || Math.hypot(x+2872,s-2232)<180 ||
      Math.hypot(x+1353,s-15)<150 || Math.hypot(x-1570,s+569)<150;
    const landscape=hill || Math.hypot(x+97,s+1383)<230 || Math.hypot(x-823,s+1873)<570;
    if(!landscape || clearance(x,s)<6 || blocked(x,s)) continue;
    const slope=Math.hypot(height(x+4,s)-height(x-4,s),height(x,s+4)-height(x,s-4))/8;
    const rocky=(hill || slope>.13) && sample()<.39;
    const angle=sample()*Math.PI;
    const scale=.56+sample()*.84;
    for(let j=0;j<12;j++){
      const u=(sample()-.5)*8, v=(sample()-.5)*3.8;
      const a=x+Math.cos(angle)*u-Math.sin(angle)*v;
      const b=s+Math.sin(angle)*u+Math.cos(angle)*v;
      if(clearance(a,b)<4.2 || blocked(a,b))continue;
      if(rocky && j<3) {
        const r=scale*(1.48-.26*j);
        stone(a,b,r,r*(.42+.42*sample()),angle+sample()*.48);
      } else {
        const h=scale*(.22+.88*sample()**2);
        plant(a,b,h);
      }
    }
  }
}

// Read only the part of a terrain tile around the truck, at the atlas scale
// of four pixels per metre. Use world pixel IDs so the grass never resows
// itself at a cell boundary. Asphalt, water, paving and bare soil stay clear.
export function grassRoots(tile,east,north,radius,emit) {
  const {x0,y0,groundAt,atlas}=tile;
  const left=Math.max(x0,east-radius), right=Math.min(x0+256,east+radius);
  const bottom=Math.max(y0,north-radius), top=Math.min(y0+256,north+radius);
  if(left>=right || bottom>=top)return;
  const w=(right-left)*4,h=(top-bottom)*4;
  const {data}=atlas.getContext('2d').getImageData((left-x0)*4,(y0+256-top)*4,w,h);
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
    const r=data[k],g=data[k+1],b=data[k+2];
    if(g<r || g-b<29 || g<68 || g>152)continue;
    const u=left*4+i,v=top*4-j;
    let seed=Math.imul(u,73856093)^Math.imul(v,19349663);
    seed=Math.imul(seed^(seed>>>16),0x45d9f3b);
    seed^=seed>>>16;
    const x=(u+.08+.84*(seed&255)/255)*.25;
    const s=(v-.08-.84*((seed>>>8)&255)/255)*.25;
    if((x-east)**2+(s-north)**2>radius*radius)continue;
    const y=groundAt(x,s);
    if(y< -3.31 && Math.hypot(x-820,s+1870)<1100)continue;
    const wild=r>g-8;
    const t=(seed>>>16)/65535;
    const mass=.64+.22*Math.sin(.69*x+.28*s)+.14*Math.sin(s*2.3-x*.48);
    const height=(wild ? .31 : .145)*(.29+.94*t*t)*mass;
    emit(x,y,s,height,(seed&65535)/65535,g/135);
  }
}

// One shared dynamic instance buffer. The outer four metres overlap the
// next 8 m cell, with blades fading before they can be recycled.
export function vergeGrass(scene,light,driver){
  const geometry=new T.InstancedBufferGeometry();
  const shape=[];
  for(let i=0;i<6;i++){
    const a=i*2.39996, x=.098*Math.cos(a), z=.098*Math.sin(a);
    const dx=.023*Math.sin(a),dz=.023*Math.cos(a);
    shape.push(x-dx,0,z+dz,x+dx,0,z-dz,x*1.66,.65+.35*Math.sin(i*3.7),z*1.66);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(shape,3));
  const capacity=192*192;
  const root=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const variation=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('root',root);
  geometry.setAttribute('variation',variation);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{sunMask:{value:light.mask},sunCenter:{value:light.center},driver:{value:driver},reach:{value:18},time:{value:0}},
    vertexShader:`
      attribute vec4 root;
      attribute vec2 variation;
      uniform vec2 driver,sunCenter;
      uniform sampler2D sunMask;
      uniform float time,reach;
      varying vec3 pigment;
      void main(){
        vec2 world=vec2(root.x,-root.z);
        float fade=1.-smoothstep(reach*.66,reach,length(world-driver));
        float a=variation.x*6.283185;
        vec2 offset=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
        float wind=sin(dot(world,vec2(.75,.31))+time*1.57);
        offset+=vec2(.34,.15)*wind*root.w*position.y;
        vec3 p=root.xyz+vec3(offset.x,root.w*position.y-.019,offset.y)*fade;
        float shade=texture2D(sunMask,(world-sunCenter)/96.+.5).r;
        vec3 tip=mix(vec3(.104,.147,.037),vec3(.37,.291,.096),variation.x);
        pigment=tip*variation.y*(.38+position.y*1.18)*mix(vec3(1.),vec3(.26,.36,.54),shade);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <colorspace_fragment>
      }`
  });
  const grass=new T.Mesh(geometry,material);
  grass.name='Pastos cercanos';
  grass.frustumCulled=false;
  grass.visible=false;
  scene.add(grass);
  let lastX,lastS,lastRadius;
  return {
    update(p,east,north,tiles){
      const radius=p.options.quality===3?24:p.options.quality===2?16:0;
      material.uniforms.time.value=p.trafficTime||0;
      if(lastX===east && lastS===north && radius===lastRadius)return;
      lastX=east;lastS=north;lastRadius=radius;
      material.uniforms.reach.value=radius-6;
      let count=0;
      if(radius)for(const tile of tiles)grassRoots(tile,east,north,radius,(x,y,s,h,t,l)=>{
        root.setXYZW(count,x,y,-s,h);
        variation.setXY(count++,t,l);
      });
      geometry.instanceCount=count;
      grass.visible=count>0;
      if(count)root.needsUpdate=variation.needsUpdate=true;
    },
    dispose(){grass.removeFromParent();geometry.dispose();material.dispose();}
  };
}
