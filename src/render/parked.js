const palette = [0xbcc2c5, 0xd9d6c9, 0x38475b, 0x902e2b, 0x414447, 0x7d8689, 0x242831];
function shell(hatch) {
  const positions = [], colors = [], indices = [], gloss = [];
  const tint = new THREE.Color();
  const body=0xffffff, length=(hatch?2.02:2.20)-.0565;
  const glass=0x182633;
  function face(color, light, ...points) {
    const n = positions.length / 3;
    tint.set(color).multiplyScalar(light);
    for (const [u, v, h] of points) {
      positions.push(u,h,v);
      const gain=color===body ? .62+.34*Math.min(1,h)+.19*Math.exp(-((h-.8)**2)*370) :
        color===glass ? .46+.77*(h-.85) : 1;
      colors.push(tint.r*gain, tint.g*gain, tint.b*gain);
      gloss.push(color===0xd0cfc3 ? .12 : color===glass ? .94 : color===body ? .32 : .032);
    }
    for (let i = 2; i < points.length; i++) indices.push(n, n + i - 1, n + i);
  }
  // Each ring is a longitudinal station with tapered shoulders and roof.
  const ring = (u, w, h) => [[u,-w+.04,.2],[u,-w,.34],[u,-w,h-.13],[u,-w+.024,h-.055],
    [u,-w+.10,h],[u,w-.10,h],[u,w-.024,h-.055],[u,w,h-.13],[u,w,.34],[u,w-.04,.2]];
  const rings = [ring(-length,.78,.87),ring(-length+.24,.88,.98),
    ring(-.32,.892,.958),ring(1.24,.89,.88),ring(length-.16,.85,.79),ring(length,.75,.67)];
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i-1], b = rings[i];
    for (let j = 0; j < 9; j++)
      face(body, [.37,.74,.92,1.14,1,.97,.78,.58,.34][j], a[j], a[j+1], b[j+1], b[j]);
  }
  const back = hatch ? -1.76 : -1.42, top = hatch ? -1.48 : -.85, roof = hatch ? 1.52 : 1.42;

  for (const side of [-1,1]) {
    const panel = (a,b,low,high,color) => face(color,1,[a,side*.894,low],[b,side*.894,low],
      [b,side*.894,high],[a,side*.894,high]);
    face(body,.72,[back,side*.78,.89],[top,side*.65,roof],[.43,side*.65,roof],[1.23,side*.78,.84]);
    for (const [a,b,c,d] of [[back+.15,-.38,-.38,top+.09],[-.30,1.06,.37,-.30]]) {
      const pane=(u,t,z)=>[(a+(b-a)*u)*(1-t)+(d+(c-d)*u)*t,
        side*(.8-.118*t+z),.98-.024*u+(roof-.06-.98+.024*u)*t];
      face(0x101316,1,pane(0,0,0),pane(1,0,0),pane(1,1,0),pane(0,1,0));
      for(const l of [.03,.5]) {
        const r=l+.47;
        const at=(u,t)=>pane(u,t,.003+.013*Math.sin(Math.PI*u));
        face(glass,.84,at(l,.045),at(r,.045),at(r,.95),at(l,.95));
      }
    }
    panel(-1.2,1.19,.826,.84,0xb0b1ac);
    panel(1.04,1.054,.33,.835,0x202125);
    panel(-1.23,-1.218,.68,.83,0x24262a);
    // Door mirrors, black stalk and two-tone cap.
    for(const [lo,hi,z] of [[.954,1.019,.962],[1.019,1.096,1.032]]){
      const pts=[[.66,side*.78,lo],[.83,side*.78,lo],[.81,side*z,lo],[.69,side*z,lo]];
      const lid=pts.map(([a,b])=>[a,b,hi]);
      face(body,.94,...lid);
      for(let j=0;j<4;j++) {
        const k=(j+1)%4;
        face(j===3?glass:lo<1?0x17191b:body,.65,pts[j],pts[k],lid[k],lid[j]);
      }
    }
    panel(-1.76,1.7,.27,.32,0x222328);
    panel(-.35,-.332,.33,.82,0x292b30);
    for (const u of [-1.18,-.21]) panel(u,u+.16,.74,.775,0xb2afa6);
    for (const u of [-1.31,1.29]) {
      // Rounded shoulder and broad tyre contact surface.
      const circumference=(r,v,i)=>[u+r*Math.cos(i*Math.PI/8),side*v,.34+r*Math.sin(i*Math.PI/8)];
      for(let i=0;i<16;i++){
        face(0x17181b,.78,circumference(.34,.707,i),circumference(.34,.887,i),
          circumference(.34,.887,i+1),circumference(.34,.707,i+1));
      }
      for (const [r,col,z] of [[.345,0x141519,.90],[.217,0xa2a4a4,.91],[.158,0x46484b,.92],[.062,0xb4b5b5,.93]]) {
        const disc = [];
        for (let i = 0; i < 16; i++) disc.push(circumference(r,z,i));
        face(col,.87,...disc);
      }
      for(let j=0;j<5;j++) {
        const i=j*3.2;
        face(0xb0aeaa,.88,circumference(.05,.925,i-.69),circumference(.187,.925,i-.29),
          circumference(.187,.925,i+.29),circumference(.05,.925,i+.69));
      }
    }
    const end = side * length;
    face(body,.45,...(side > 0 ? rings.at(-1) : rings[0]));
    const strip = (v,w,h,t,col) => face(col,1,...[[v-w,h],[v+w,h],[v+w,h+t],[v-w,h+t]]
      .map(([y,z]) => [end+side*.012,y,z]));
    // Rolled bumper with recessed black valance.
    for(const [lo,hi,w,z,q,col,light] of [
      [.19,.28,.735,.001,.045,0x191b1d,.74],[.28,.339,.748,.045,.056,body,.53],
      [.339,.368,.748,.056,.001,body,1.22],[.49,.514,.69,.001,.032,body,.36],
      [.514,.535,.69,.032,.001,body,1.17]]) {
      const edge=(k,t,d)=>[end+side*d,k*w,t];
      face(col,light,edge(-1,lo,z),edge(1,lo,z),edge(1,hi,q),edge(-1,hi,q));
      for(const k of [-1,1])
        face(col,light*.78,edge(k,lo,z),edge(k,hi,q),[end,k*w,hi],[end,k*w,lo]);
    }
    strip(0,.23,.38,.11,0xd0cfc3);
    strip(0,.68,.535,.024,0x393c3e);
    for(const [radius,col,d] of [[.051,0xc0c2bd,.014],[.039,0x252b30,.017],[.023,0x9ea3a3,.02]]) {
      face(col,1,...Array.from({length:12},(_,j)=>[end+side*d,
        radius*Math.cos(j*Math.PI/6),.656+radius*Math.sin(j*Math.PI/6)]));
    }
    if (side < 0) {
      strip(0,.69,.805,.015,0x242832);
      for(const k of [-1,1]) {
        strip(k*.353,.005,.525,.235,0x23191b);
        strip(k*.262,.005,.376,.12,0x281f20);
      }
      strip(0,.61,.76,.025,0x858785);
    }
    for (const k of [-1,1]) {
      const l=side>0 ? .506 : .584;
      const lens=(a,b,z,t,col)=>face(col,1,...[[a,z],[b,z+.016],[b,z+t+.016],[a,z+t]]
        .map(([v,y])=>[end+side*.024,k*v,y]));
      lens(.376,.736,l,.034,side>0?0x626f7b:0x791316);
      lens(.376,.736,l+.034,.029,side>0?0xdee6f2:0xf75c47);
      lens(.376,.736,l+.063,.061,side>0?0x949ba6:0xa41b18);
      for(const [z,t,col] of [[0,.038,0x701117],[.038,.026,0xf44836],[.064,.058,0xac1718]]) {
        const wrap=(u,v,h)=>[end-side*u,k*v,l+.016+h];
        face(side<0?col:0x929da6,.89,wrap(-.024,.736,z),wrap(.238,.886,z+.05),
          wrap(.238,.886,z+t+.025),wrap(-.024,.736,z+t));
      }
      if(side<0) {
        face(0xbb1b12,1,...[[.45,.292],[.65,.292],[.65,.312],[.45,.312]].map(([v,h])=>[end-.057,k*v,h]));
        strip(k*.426,.048,.717,.018,0xd1c6b2);
      }
    }
  }
  // Crown the roof and bow the glass. Heater traces follow the same arcs.
  for(let i=-3;i<3;i++) {
    const l=i/3,r=(i+1)/3;
    const crown=v=>.059*(1-v*v);
    const roofAt=(x,v)=>[x,.65*v,roof+crown(v)];
    face(body,1.04,roofAt(top,l),roofAt(top,r),roofAt(.43,r),roofAt(.43,l));
    for (const [a,b,h,dir] of [[back,top,.96,-1],[1.23,.43,.88,1]]) {
      const at=(v,t,d)=>[a+(b-a)*t+dir*(d+crown(v)*(1-t)*1.65),v*(.78-.13*t),
        h+(roof+crown(v)-h)*t];
      const band=(lo,hi,col,d=0,span=1)=>face(col,.86,at(l*span,lo,d),at(r*span,lo,d),
        at(r*span,hi,d),at(l*span,hi,d));
      const base=v=>[a,.78*v,h-.046];
      face(body,.69,base(l),base(r),at(r,0,0),at(l,0,0));
      band(0,.065,0x111419);
      band(.94,1,0x111419);
      if(i===-3||i===2) {
        const v=i<0?-1:1;
        face(0x111419,1,at(v,.065,0),at(v,.94,0),at(v*.966,.94,0),at(v*.966,.065,0));
      }
      band(.065,.94,glass,0,.966);
      if(dir<0) {
        if(hatch && (i===0||i===1)) {
          band(.108,.138,0x101114,.022,.91);
          if(i===0) face(0x16181a,1,at(0,.04,.021),at(.04,.04,.021),at(.31,.117,.023),at(.23,.117,.023));
        }
        if(i===-1||i===0) band(.942,.976,0xb32216,.018);
        band(.98,1,body,.037);
      }
    }
  }
  face(0x17171b,1,[-length,-.77,.16],[-length,.77,.16],[length,.77,.16],[length,-.77,.16]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('gloss',new THREE.Float32BufferAttribute(gloss,1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Four fictional plates share one canvas across the entire district.
function plateSheet(texture) {
  return texture(512,512,c=>{
    c.textAlign='center';
    ['AC 427 LM','AE 368 TR','AB 516 ND','AF 852 JS'].forEach((id,i)=>{
      const y=i*128;
      c.fillStyle='#dddeda'; c.fillRect(0,y,512,128);
      c.fillStyle='#214181'; c.fillRect(0,y,512,26);
      c.fillStyle='#fff'; c.font='bold 18px sans-serif';
      c.fillText('REPÚBLICA ARGENTINA',256,y+20);
      c.fillStyle='#12151a'; c.font='bold 94px sans-serif';
      c.fillText(id,256,y+110,460);
      for(const x of [10,496]) c.fillRect(x,y+62,7,7);
    });
  });
}

function parkedFinish(panorama,fronts,plates) {
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=(shader)=>{
    shader.uniforms.environmentPhoto={value:panorama};
    shader.uniforms.fronts={value:fronts};
    shader.uniforms.plates={value:plates};
    shader.vertexShader='varying vec2 plateUv; varying float heater; attribute float gloss; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.vertexShader.replace('#include <color_vertex>',`
        vColor.rgb=color*mix(vec3(1.),instanceColor,step(.30,gloss)*(1.-step(.34,gloss)));
      `).replace('#include <begin_vertex>',`#include <begin_vertex>
        shine=gloss;
        float row=mod(floor(dot(instanceMatrix[3].xz,vec2(7.,13.))),4.);
        plateUv=vec2(.5-sign(position.x)*position.z/.46,(row+.02+.96*(position.y-.38)/.11)*.25);
        eyeVector=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
        vec3 localNormal=normal-vec3(instanceMatrix[0].y,0.,instanceMatrix[2].y)*normal.y;
        heater=-1.;
        if(gloss>.9 && abs(normal.x)>.35 && abs(normal.z)<.4) {
          localNormal*=sign(normal.y);
          localNormal.z=position.z*.295;
          if(position.x<-.75) heater=position.y;
        }
        vec3 rotated=mat3(instanceMatrix)*localNormal;
        surfaceNormal=vec3(rotated.x,localNormal.y,rotated.z);`);
    shader.fragmentShader='varying vec2 plateUv; varying float heater; uniform sampler2D plates, fronts; uniform sampler2D environmentPhoto; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 N=normalize(surfaceNormal);
      vec3 V=normalize(eyeVector);
      vec3 R=reflect(V,N);
      float grazing=1.-abs(dot(N,V));
      float u=fract(.515+atan(R.x,-R.z)*.15915494);
      vec3 env=texture2D(environmentPhoto,vec2(u,clamp(.242+R.y*.74,.07,.94))).rgb;
      // A virtual street at curb distance gives the environment some parallax.
      vec3 hit=cameraPosition+eyeVector+R*8.;
      vec2 facadeUV=vec2(.008+.234*fract((hit.x+hit.z)*.082),.56+.19*clamp(.24+R.y*1.53,0.,1.));
      vec3 buildings=texture2D(fronts,facadeUV).rgb;
      vec3 reflection=mix(buildings*.84,env*env,smoothstep(.25,.59,R.y));
      float spec=pow(max(dot(R,normalize(vec3(6.,5.,-6.))),0.),92.);
      float fresnel=pow(max(0.,grazing),3.);
      diffuseColor.rgb*=mix(.77,1.04,smoothstep(-.24,.76,R.y));
      diffuseColor.rgb+=shine*(reflection*(.235+.49*fresnel)+spec*.64);
      if(heater>0.) {
        float trace=1.-smoothstep(.018,.12,abs(fract(heater*14.)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.04,.033),trace*.37*(1.-smoothstep(4.,16.,length(eyeVector))));
      }
      if(shine>.11 && shine<.13) diffuseColor.rgb=texture2D(plates,plateUv).rgb*.65;
      `);
  };
  return m;
}

// Reuse one hatchback and one sedan across all nine loaded sectors.
// The basis maps local longitudinal/vertical/lateral coordinates onto the
// street, including its measured grade and crossfall.
export function parkedFleet(panorama,fronts=panorama,texture) {
  const plates=texture && plateSheet(texture);
  const material=parkedFinish(panorama,fronts,plates || panorama);
  const shapes=[shell(false),shell(true)];
  const matrix=new THREE.Matrix4(), tint=new THREE.Color();
  return {
    batches(cars,height) {
      const out=[];
      for(const hatch of [false,true]) {
        const subset=cars.filter(c=>c.hatch===hatch);
        if(!subset.length) continue;
        const m=new THREE.InstancedMesh(shapes[Number(hatch)],material,subset.length);
        m.name=hatch?'Hatchbacks':'Sedans';
        subset.forEach(({x,s,dx,ds,paint},i)=>{
          const slope=(height(x+dx*2,s+ds*2)-height(x-dx*2,s-ds*2))/4;
          const bank=(height(x+ds,s-dx)-height(x-ds,s+dx))/2;
          matrix.set(dx,0,ds,x, slope,1,bank,height(x,s), -ds,0,dx,-s, 0,0,0,1);
          m.setMatrixAt(i,matrix);
          m.setColorAt(i,tint.setHex(palette[paint]));
        });
        out.push(m);
      }
      return out;
    },
    dispose() {
      for(const g of shapes) g.dispose();
      plates?.dispose();
      material.dispose();
    },
  };
}
