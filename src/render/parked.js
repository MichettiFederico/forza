const palette = [0xbcc2c5, 0xd9d6c9, 0x38475b, 0x902e2b, 0x414447, 0x7d8689, 0x242831];
function shell(hatch) {
  const detail = [], positions = [], colors = [], indices = [], gloss = [];
  const tint = new THREE.Color();
  const body=0xffffff, length=(hatch?2.02:2.20)-.19;
  const glass=0x182633;
  function face(color, light, ...points) {
    const n = positions.length / 3;
    tint.set(color).multiplyScalar(light);
    for (const [u, v, h, f=0, t=0] of points) {
      detail.push(f,t);
      positions.push(u,h,v);
      const gain=color===body ? .62+.34*Math.min(1,h)+.19*Math.exp(-((h-.8)**2)*370) :
        color===glass ? .46+.77*(h-.85) : 1;
      colors.push(tint.r*gain, tint.g*gain, tint.b*gain);
      gloss.push(color===0x272829 ? .21 : color===0xab0011 ? .41 : color===0xecefff ? .42 :
        color===0xd0cfc3 ? .12 : color===glass ? .94 : color===body ? .32 : .032);
    }
    for (let i = 2; i < points.length; i++) indices.push(n, n + i - 1, n + i);
  }
  // Paired stations join the crowned bonnet to the doors and wrap each
  // bumper around the corners. Share vertices to interpolate the clearcoat.
  const end=hatch?2.02:2.20;
  const stations=[[-end+.31,.82,.91],[-end+.39,.88,.974],[-1.28,.89,.985],
    [-.35,.88,.955],[.65,.88,.92],[1.23,.89,.89],[end-.45,.873,.84],[end-.31,.81,.776]];
  const outline=[];
  for(const k of [-1,1]) {
    for(const [x,w,h] of k<0?stations:stations.slice().reverse())
      outline.push([x,k*w,h,0,k]);
    for(const v of [-.94,-.8,-.52,0,.52,.8,.94]) {
      const r=Math.abs(v),d=-k;
      outline.push([d*(end-.052-.136*r**5),d*v*.835,(d>0?.737:.906)-.029*r*r,d,.22*v*d]);
    }
  }
  const levels=[[.175,-.049,.26],[.256,.016,.44],[.353,.052,.79],[.409,.046,1.07],
    [.46,.004,.58],[-.222,.002,.67],[-.136,.009,1.12],[-.113,.003,.62],[-.061,-.021,1.22],[0,-.094,1.02]];
  const rail=outline.map(([x,z,h,nx,nz])=>{
    const base=positions.length/3;
    for(const [y,d,l] of levels) {
      const inset=nx===0?Math.min(0,d):d;
      detail.push(0,0);
      const tipInset=y===0 && nx!==0 ? -.048 : d;
      positions.push(x+nx*tipInset,y<=0?h+y:y,z+nz*inset);
      colors.push(l,l,l);
      gloss.push(.32);
    }
    return base;
  });
  rail.forEach((n,i)=>{
    const b=rail[(i+1)%rail.length];
    for(let j=0;j<levels.length-1;j++) indices.push(n+j,b+j,b+j+1,n+j,b+j+1,n+j+1);
  });
  // Common normals across the bonnet, boot and curved nose.
  const cap=i=>rail[i%30]+levels.length-1;
  for(let i=0;i<7;i++) indices.push(cap(i),cap(i+1),cap(21-i),cap(i),cap(21-i),cap(22-i));
  for(const i of [7,22]) {
    const p=cap(i)*3,hub=positions.length/3;
    positions.push(positions[p],positions[p+1],0);
    colors.push(1,1,1);gloss.push(.32);detail.push(0,0);
    for(let j=0;j<8;j++)indices.push(hub,cap(i+j),cap(i+j+1));
  }
  const back = hatch ? -1.76 : -1.42, top = hatch ? -1.48 : -.85, roof = hatch ? 1.52 : 1.42;

  for (const side of [-1,1]) {
    const panel = (a,b,low,high,color) => face(color,1,[a,side*.895,low],[b,side*.895,low],
      [b,side*.895,high],[a,side*.895,high]);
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
    panel(-.91,.91,.21,.249,0x1d1e21);
    // Door mirrors, black stalk and two-tone cap.
    const mirror=(v,rise,r,i)=>[.75+.094*r*Math.cos(i*Math.PI/5),side*v,1.03+rise+.074*r*Math.sin(i*Math.PI/5)];
    for(const [v0,v1,r0,r1,dy] of [[.774,.87,.48,.54,-.032],[.87,.913,.54,1,-.032],
      [.913,1.009,1,.93,0],[1.009,1.032,.93,.6,0]]) {
      for(let i=0;i<10;i++) {
        const paint=i<5 && v0>.86 ? body : 0x141618;
        face(paint,.88,mirror(v0,dy,r0,i),mirror(v1,v1===.87?-.032:0,r1,i),
          mirror(v1,v1===.87?-.032:0,r1,i+1),mirror(v0,dy,r0,i+1));
      }
    }
    face(0x252629,.85,...Array.from({length:10},(_,i)=>mirror(1.032,0,.6,i)));
    face(glass,.85,[.66,side*.902,1.003],[.656,side*1.004,1.001],[.668,side*1.003,1.071],[.663,side*.905,1.074]);

    for(const u of [-1.08,-.21]) {
      panel(u,u+.159,.733,.768,0x231c1b);
      face(body,1.3,[u,side*.9,.751],[u+.16,side*.9,.751],[u+.15,side*.9,.782],[u+.01,side*.9,.782]);
    }
    for(const u of [-1.29,1.29]) {
      const at=(r,v,i)=>[u+r*Math.cos(i*Math.PI/16),side*v,.327+r*Math.sin(i*Math.PI/16)];
      const disc=[];
      for(let i=0;i<32;i++) {
        disc.push(at(.312,.892,i));
        const j=i+1;
        face(0x121318,.7,at(.327,.694,i),at(.327,.866,i),at(.327,.866,j),at(.327,.694,j));
        face(0x222328,.84,at(.327,.866,i),at(.312,.892,i),at(.312,.892,j),at(.327,.866,j));
        if(i<16) {
          face(0x0b0c0d,.7,at(.365,.847,i),at(.365,.893,i),at(.365,.893,j),at(.365,.847,j));
          face(body,.97,at(.365,.893,i),at(.391,.882,i),at(.391,.882,j),at(.365,.893,j));
        }
      }
      face(0x272829,1,...disc);
      // Dark cavity behind the tyre.
      face(0x101114,.6,...Array.from({length:17},(_,i)=>at(.367,.825,i)));
    }
    const tip=side*end;
    const strip=(v,w,h,t,col,d=.032)=>face(col,1,...[[v-w,h],[v+w,h],[v+w,h+t],[v-w,h+t]]
      .map(([y,z])=>[tip-side*d,y,z]));
    strip(0,.25,.372,.132,0x151518,.001);
    strip(0,.23,.38,.11,0xd0cfc3,0);
    strip(0,.51,.216,.072,0x16171a,.003);
    if(side<0) {
      for(const k of [-1,1]) {
        strip(k*.534,.13,.213,.05,0x16171a,.01);
        strip(k*.535,.122,.259,.008,0x878283,.008);
      }
    }
    if(side>0) {
      for(let j=0;j<5;j++)strip(0,.43-j*.017,.505+j*.034,.034,0x131417,.019);
      for(let j=0;j<5;j++)strip(0,.43-j*.017,.505+j*.034,.007,0x55565a,.016);
      strip(0,.42,.662,.019,0xb1b6bc,.012);
      for(let j=0;j<3;j++)strip(0,.48,.227+j*.023,.005,0x454749,.002);
    } else {
      strip(0,.418,.514,.012,0x301a1a,.021);
      strip(0,.40,.532,.012,0xafabab,.024);
    }
    for(const [radius,col,d] of [[.05,0xc0c2bd,.012],[.04,0x252b30,.009],[.024,0x9ea3a3,.006]]) {
      face(col,1,...Array.from({length:16},(_,j)=>[tip-side*d,
        radius*Math.cos(j*Math.PI/8),.646+radius*Math.sin(j*Math.PI/8)]));
    }
    for(const k of [-1,1]) {
      // Lens wraps onto the fender. The fourth component is the atlas coordinate.
      const profile=[[.372,.039,0],[.609,.055,.42],[.793,.121,.72],[.842,.255,.88],[.889,.433,1]];
      const lens=(i,t)=>{
        const [v,d,f]=profile[i];
        return [tip-side*d,k*v,(side<0?.581:.501)+f*.064+t*(side<0?.206:.16)*(1-.38*f),f,t];
      };
      for(let i=0;i<4;i++) face(side<0?0xab0011:0xecefff,1,lens(i,0),lens(i+1,0),lens(i+1,1),lens(i,1));
      if(side<0)strip(k*.548,.085,.308,.029,0xa41919,.007);
      else strip(k*.552,.072,.293,.037,0xb5bdc6,.006);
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
  if(hatch) {
    for(let i=-3;i<3;i++) {
      const lip=(v,x,y)=>[top+x,v*.66,roof+y+.059*(1-v*v)];
      const a=i/3,b=(i+1)/3;
      face(body,1.05,lip(a,-.12,.004),lip(a,.02,.004),lip(b,.02,.004),lip(b,-.12,.004));
      face(body,.64,lip(a,-.12,.004),lip(b,-.12,.004),lip(b,-.117,-.026),lip(a,-.117,-.026));
      face(0x18181a,.72,lip(a,-.117,-.026),lip(b,-.117,-.026),lip(b,0,-.026),lip(a,0,-.026));
    }
  }
  face(0x17171b,1,[-length,-.77,.16],[-length,.77,.16],[length,.77,.16],[length,-.77,.16]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('gloss',new THREE.Float32BufferAttribute(gloss,1));
  geometry.setAttribute('detail',new THREE.Float32BufferAttribute(detail,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// One shared atlas for four fictional plates, two alloy styles and lamp lenses.
function plateSheet(texture) {
  return texture(1024,1024,c=>{
    // Upper atlas strip contains the tyre sidewalls, brake rotor and alloys.
    const circle=(r,col)=>{
      c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();
    };
    const metal=c.createLinearGradient(0,-170,0,170);
    ['#72787d','#f4f5f7','#797e82','#b2b5b4','#4e5054'].forEach((v,i)=>metal.addColorStop(i/4,v));
    for(let i=0;i<2;i++) {
      c.save(); c.translate(256+i*512,256);
      c.fillStyle='#151518';c.fillRect(-256,-256,512,512);
      const tyre=c.createRadialGradient(0,0,143,0,0,256);
      ['#090909','#262729','#202123','#0d0e10'].forEach((v,j)=>tyre.addColorStop(j/3,v));
      circle(254,tyre);
      for(const r of [234,228,193,185,177]) {
        c.strokeStyle='#121315';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();
      }
      circle(168,metal); circle(159,'#121316');circle(135,'#454648');circle(128,'#313236');
      c.fillStyle='#69615a';c.fillRect(82,-48,36,96);
      for(let j=0;j<(i?7:5);j++) {
        c.rotate(Math.PI*2/(i?7:5));
        for(const sign of [-1,1]) {
          c.save();c.scale(sign,1);c.beginPath();c.moveTo(1,28);c.lineTo(25,37);
          c.lineTo(48,161);c.lineTo(24,163);c.lineTo(1,66);c.closePath();
          c.strokeStyle='#101214';c.lineWidth=6;c.stroke();c.fillStyle=metal;c.fill();c.restore();
        }
      }
      circle(49,metal);circle(22,'#21252a');circle(16,'#81878d');
      for(let j=0;j<5;j++) {
        c.rotate(Math.PI*.4);c.save();c.translate(0,35);circle(8,'#191b1c');circle(5,'#65676a');c.restore();
      }
      c.restore();
    }
    for(let front=0;front<2;front++) {
      c.save();c.translate(512,512+256*front);
      c.fillStyle='#14171a';c.fillRect(0,0,512,256);
      const lens=c.createLinearGradient(0,0,0,256);
      const stops=front?['#24262a','#a9b3bd','#404753','#e2e7ee','#222935']:
        ['#350409','#a90a15','#48030c','#ae1018','#320308'];
      stops.forEach((v,j)=>lens.addColorStop(j/4,v));
      c.fillStyle=lens;c.fillRect(7,10,498,236);
      if(front) {
        for(const x of [107,255]) {
          c.save();c.translate(x,124);circle(77,metal);circle(64,'#222934');circle(46,'#687784');
          circle(34,'#273544');c.translate(-9,-14);circle(13,'#c8d0d9');c.restore();
        }
      } else {
        c.fillStyle='#d8d2c8';c.fillRect(16,136,171,36);
        c.fillStyle='#240507';c.fillRect(196,0,8,256);
        for(let x=14;x<480;x+=11) { c.fillStyle='rgba(255,180,134,.14)';c.fillRect(x,70,3,127); }
      }
      c.strokeStyle=front?'#dce5eb':'#ef3834';c.lineWidth=15;
      c.beginPath();c.moveTo(22,52);c.lineTo(365,45);c.lineTo(319,201);c.lineTo(29,201);c.stroke();
      c.fillStyle='rgba(245,240,233,.29)';c.fillRect(12,18,478,9);
      c.restore();
    }
    c.translate(0,512);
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
    shader.vertexShader='varying vec3 carPoint; varying vec2 lensUv; varying vec2 plateUv; varying float heater; attribute vec2 detail; attribute float gloss; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.vertexShader.replace('#include <color_vertex>',`
        vColor.rgb=color*mix(vec3(1.),instanceColor,step(.30,gloss)*(1.-step(.34,gloss)));
      `).replace('#include <begin_vertex>',`#include <begin_vertex>
        shine=gloss; carPoint=position; lensUv=detail;
        float row=mod(floor(dot(instanceMatrix[3].xz,vec2(7.,13.))),4.);
        plateUv=.5*vec2(.5-sign(position.x)*position.z/.46,(row+.02+.96*(position.y-.38)/.11)*.25);
        if(abs(gloss-.21)<.002) plateUv.y=.25+.5*mod(row,2.);
        eyeVector=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
        vec3 localNormal=normal-vec3(instanceMatrix[0].y,0.,instanceMatrix[2].y)*normal.y;
        heater=-1.;
        if(gloss>.9 && abs(normal.x)>.35 && abs(normal.z)<.4) {
          localNormal*=sign(normal.y);
          localNormal.z=position.z*.295;
          if(position.x<-.75) heater=position.y;
        }
        if(gloss>.9 && abs(normal.z)>.7) {
        localNormal*=sign(normal.z*position.z);
        localNormal.x=.058*position.x;
        localNormal.y=.15+.31*(position.y-.94);
      }
      vec3 rotated=mat3(instanceMatrix)*localNormal;
        surfaceNormal=vec3(rotated.x,localNormal.y,rotated.z);`);
    shader.fragmentShader='varying vec3 carPoint; varying vec2 lensUv; varying vec2 plateUv; varying float heater; uniform sampler2D plates, fronts; uniform sampler2D environmentPhoto; varying float shine; varying vec3 eyeVector; varying vec3 surfaceNormal;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 axle=vec2(abs(carPoint.x)-1.29,carPoint.y-.327);
      float arch=length(vec2(axle.x,max(axle.y,0.)));
      if(abs(shine-.32)<.002 && abs(carPoint.z)>.59 && abs(carPoint.z)<.891 && arch<.365) discard;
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
      if(shine>.9) {
        // Subtle seat silhouettes behind the smoked glass.
        vec2 cabin=vec2(abs(carPoint.z),carPoint.y);
        float chair=length(max(abs(cabin-vec2(.394,1.103))-vec2(.103,.083),0.));
        float silhouette=1.-smoothstep(.026,.057,chair);
        if(abs(carPoint.x)>.96 && abs(carPoint.z)<.69)
          diffuseColor.rgb*=1.-.44*silhouette;
        diffuseColor.rgb*=.62+.21*smoothstep(.9,1.4,carPoint.y);
      }
      if(heater>0.) {
        float trace=1.-smoothstep(.018,.12,abs(fract(heater*14.)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.04,.033),trace*.37*(1.-smoothstep(4.,16.,length(eyeVector))));
      }
      if(abs(shine-.32)<.002) {
        float sky=abs(N.y);
        diffuseColor.rgb*=.52+.41*sky+.29*smoothstep(.22,.82,carPoint.y);
        diffuseColor.rgb+=reflection*(.044+.14*fresnel)*smoothstep(.26,.65,carPoint.y);
        diffuseColor.rgb+=vec3(.041,.038,.035)*smoothstep(.1,.72,sky);
        // Paint the shut lines on the curved doors so they cannot detach.
        if(abs(carPoint.z)>.805 && carPoint.y>.236 && carPoint.y<.931) {
          float x=carPoint.x, h=carPoint.y;
          float seam=min(abs(x+.341),abs(x-.93+.064*max(0.,h-.55)));
          if(h>.686) seam=min(seam,abs(x+1.29-.16*smoothstep(0.,.16,.915-h)));
          float fade=1.-smoothstep(6.,17.,length(eyeVector));
          diffuseColor.rgb*=1.-.78*fade*(1.-smoothstep(.003,.009,seam));
          diffuseColor.rgb+=.029*fade*(1.-smoothstep(.003,.012,abs(seam-.012)));
        }
      }
      if(abs(shine-.21)<.002) {
        vec2 wheelUv=vec2(plateUv.y,.75)+axle*.797;
        diffuseColor.rgb=texture2D(plates,wheelUv).rgb*(.56+.31*smoothstep(-.31,.12,axle.y));
      }
      if(shine>.40 && shine<.43) {
        vec2 p=lensUv;
        if(length(max(abs(p-.5)-vec2(.41,.32),0.)*vec2(2.,1.))>.18) discard;
        vec2 uvLens=vec2(.501,.251-.25*step(.415,shine))+p*vec2(.498,.248);
        diffuseColor.rgb=texture2D(plates,uvLens).rgb*.82+reflection*.08;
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
