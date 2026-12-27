const palette = [0xbcc2c5, 0xd9d6c9, 0x38475b, 0x902e2b, 0x414447, 0x7d8689, 0x242831];
function shell(hatch) {
  const positions = [], colors = [], indices = [], gloss = [];
  const tint = new THREE.Color();
  const body=0xffffff, length=hatch?2:2.18;
  const glass=0x182633;
  function face(color, light, ...points) {
    const n = positions.length / 3;
    tint.set(color).multiplyScalar(light);
    for (const [u, v, h] of points) {
      positions.push(u,h,v);
      const gain=color===body ? .62+.34*Math.min(1,h)+.19*Math.exp(-((h-.8)**2)*370) :
        color===glass ? .46+.77*(h-.85) : 1;
      colors.push(tint.r*gain, tint.g*gain, tint.b*gain);
      gloss.push(color===glass ? .94 : color===body ? .32 : .032);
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
    for (const [a,b,c,d] of [[back+.15,-.38,-.38,top+.09],[-.30,1.06,.37,-.30]])
      face(glass,side > 0 ? .72 : .95,[a,side*.79,.97],[b,side*.79,.95],
        [c,side*.682,roof-.06],[d,side*.682,roof-.06]);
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
    strip(0,.69,.26,.105,0x17191d);
    strip(0,.23,.38,.11,0xd0cfc3);
    strip(0,.68,.535,.024,0x393c3e);
    strip(0,.07,.615,.055,0x9b9d9e);
    if (side < 0) {
      strip(0,.69,.805,.041,0x242832);
      strip(0,.61,.76,.025,0x858785);
    }
    for (const k of [-1,1]) {
      const l=side>0 ? .506 : .584;
      const lens=(a,b,z,t,col)=>face(col,1,...[[a,z],[b,z+.016],[b,z+t+.016],[a,z+t]]
        .map(([v,y])=>[end+side*.024,k*v,y]));
      lens(.376,.736,l,.034,side>0?0x626f7b:0x791316);
      lens(.376,.736,l+.034,.029,side>0?0xdee6f2:0xf75c47);
      lens(.376,.736,l+.063,.061,side>0?0x949ba6:0xa41b18);
      if(side<0) strip(k*.54,.092,.286,.035,0xc63328);
    }
    for(let i=-2;i<=2;i++) {
      const v=.063*i;
      face(0x292a30,1,...[[v-.019,.403],[v+.019,.403],[v+.019,.452],[v-.019,.452]]
        .map(([a,z])=>[end+side*.018,a,z]));
    }
  }
  // Rear glass, brake light, defroster and roof lip.
  const rearBand = (t, span, size, color) => {
    const at = (f, v) => [back + (top-back)*f - .012, v, .96 + (roof-.96)*f];
    face(color,1,at(t,-span),at(t,span),at(t+size,span),at(t+size,-span));
  };
  for (let j = 1; j < 6; j++) rearBand(.12*j,.63,.014,0x52606c);
  rearBand(.015,.68,.046,0x15171a);
  rearBand(.92,.22,.056,0x8f1713);
  rearBand(.98,.68,.065,body);
  face(body,1.04,[top,-.65,roof],[top,.65,roof],[.43,.65,roof],[.43,-.65,roof]);
  for (const [a,b,h] of [[back,top,.96],[1.23,.43,.88]])
    face(glass,.73,[a,-.78,h],[a,.78,h],[b,.65,roof],[b,-.65,roof]);
  face(0x17171b,1,[-length,-.77,.16],[-length,.77,.16],[length,.77,.16],[length,-.77,.16]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('gloss',new THREE.Float32BufferAttribute(gloss,1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Opaque paint and smoked glass share a mesh. Use a single panorama lookup
// for the clearcoat, with the strongest reflection on glass at grazing angles.
function parkedFinish(panorama) {
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=(shader)=>{
    shader.uniforms.environmentPhoto={value:panorama};
    shader.vertexShader='attribute float gloss; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.vertexShader.replace('#include <color_vertex>',`
        vColor.rgb=color*mix(vec3(1.),instanceColor,step(.30,gloss)*(1.-step(.34,gloss)));
      `).replace('#include <begin_vertex>',`#include <begin_vertex>
        shine=gloss;
        eyeVector=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
        vec3 localNormal=normal-vec3(instanceMatrix[0].y,0.,instanceMatrix[2].y)*normal.y;
        vec3 rotated=mat3(instanceMatrix)*localNormal;
        surfaceNormal=vec3(rotated.x,normal.y,rotated.z);`);
    shader.fragmentShader='uniform sampler2D environmentPhoto; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 N=normalize(surfaceNormal);
      vec3 V=normalize(eyeVector);
      vec3 R=reflect(V,N);
      float grazing=1.-abs(dot(N,V));
      float u=fract(.515+atan(R.x,-R.z)*.15915494);
      vec3 env=texture2D(environmentPhoto,vec2(u,clamp(.242+R.y*.74,.07,.94))).rgb;
      float spec=pow(max(dot(R,normalize(vec3(6.,5.,-6.))),0.),92.);
      float fresnel=pow(max(0.,grazing),3.);
      diffuseColor.rgb*=mix(.77,1.04,smoothstep(-.24,.76,R.y));
      diffuseColor.rgb+=shine*(env*env*(.14+.44*fresnel)+spec*.64);
      `);
  };
  return m;
}

// Reuse one hatchback and one sedan across all nine loaded sectors.
// The basis maps local longitudinal/vertical/lateral coordinates onto the
// street, including its measured grade and crossfall.
export function parkedFleet(panorama) {
  const material=parkedFinish(panorama);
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
      material.dispose();
    },
  };
}
