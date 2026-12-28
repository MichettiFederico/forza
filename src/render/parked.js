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
  const back = hatch ? -1.78 : -1.48, top = hatch ? -1.19 : -.78, roof = hatch ? 1.48 : 1.415;

  for (const side of [-1,1]) {
    const panel = (a,b,low,high,color) => face(color,1,[a,side*.895,low],[b,side*.895,low],
      [b,side*.895,high],[a,side*.895,high]);
    face(body,.72,[back,side*.78,.89],[top,side*.65,roof],[.43,side*.65,roof],[1.23,side*.78,.84]);
    const rail=t=>[top+t*(.43-top),side*.65,roof+.043*Math.sin(t*Math.PI)];
    for(let j=0;j<4;j++){
      const a=j*.25,b=a+.25;
      face(body,.86,rail(a),rail(b),[rail(b)[0],side*.66,roof-.024],[rail(a)[0],side*.66,roof-.024]);
    }
    // Curved daylight opening. Each column connects the rising beltline to
    // the arched upper seal. Keep the glass recessed behind the chrome bead.
    const pillar=-.34;
    for(const rear of [true,false]) {
      const pane=(u,v,depth=0)=>{
        const end=rear ? back+.18 : 1.09;
        const peak=rear ? top+.055 : .375;
        const x=pillar+u*(end-pillar);
        const foot=.946-.023*x+.049*u**5;
        const sideCurve=.99-.076*u**3-.116*u**9;
        const upper=.963+(roof-.024-.963)*sideCurve;
        const base=pillar+u*(peak-pillar);
        const height=foot+(upper-foot)*v;
        const rise=(height-.946)/(roof-.946);
        return [x+(base-x)*v,side*(.811-.138*rise+.017*Math.sin(Math.PI*v)+depth),height];
      };
      for(let j=0;j<6;j++) {
        const a=j/6,b=(j+1)/6;
        const band=(lo,hi,col,depth=0)=>face(col,1,pane(a,lo,depth),pane(b,lo,depth),
          pane(b,hi,depth),pane(a,hi,depth));
        band(-.044,.034,0x121416);
        band(.945,1,0x111316);
        band(-.046,-.023,0xb6b8b5,.007);
        const l=j===0?.056:a, r=j===5?.966:b;
        face(glass,.92,pane(l,.034),pane(r,.034),pane(r,.945),pane(l,.945));
        if(j===0||j===5) {
          const u=j===0?l:r;
          const edge=j===0?0:1;
          face(0x111317,1,pane(edge,.034),pane(u,.034),pane(u,.945),pane(edge,.945));
        }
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
    face(0xc3c7c9,.97,[.769,side*1.03,1.034],[.805,side*1.015,1.034],
      [.805,side*1.015,1.048],[.769,side*1.03,1.048]);
    face(glass,.85,[.66,side*.902,1.003],[.656,side*1.004,1.001],[.668,side*1.003,1.071],[.663,side*.905,1.074]);

    for(const u of [-1.08,-.21]) {
      panel(u-.003,u+.164,.725,.762,0x191a1c);
      panel(u+.007,u+.14,.767,.777,0xabaeaf);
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
    const strip=(v,w,h,t,col,d=.032)=>{
      // Return the outer ends of each insert into the bumper. The lower
      // valance narrows towards the undertray, well behind the licence plate.
      const point=(y,z)=>[tip-side*(d+.136*(Math.abs(y)/.835)**5+
        Math.max(0,.314-z)*.48),y,z];
      const n=w>.25 ? 3 : 1;
      for(let j=0;j<n;j++) {
        const l=v-w+2*w*j/n,r=v-w+2*w*(j+1)/n;
        face(col,1,point(l,h),point(r,h),point(r,h+t),point(l,h+t));
      }
    };
    strip(0,.25,.372,.132,0x151518,.001);
    strip(0,.23,.38,.11,0xd0cfc3,0);
    strip(0,.51,.22,.082,0x16171a,.005);
    strip(0,.50,.218,.011,0x626366,.002);
    if(side<0) {
      for(const k of [-1,1]) {
        strip(k*.534,.13,.228,.05,0x16171a,.006);
        strip(k*.535,.122,.274,.008,0x878283,.004);
      }
    }
    if(side>0) {
      strip(0,.4,.505,.17,0x101216,.019);
      for(let j=0;j<5;j++)strip(0,.43-j*.017,.505+j*.034,.007,0x55565a,.016);
      strip(0,.42,.662,.019,0xb1b6bc,.012);
      for(let j=0;j<3;j++)strip(0,.48,.227+j*.023,.005,0x454749,.002);
    } else {
      strip(0,.37,.54,.021,0x181a1c,.019);
      strip(0,.366,.525,.012,0x848687,.018);
      strip(0,.11,.51,.018,0x121419,.016);

    }
    for(const [radius,col,d] of [[.05,0xc0c2bd,.012],[.04,0x252b30,.009],[.024,0x9ea3a3,.006]]) {
      face(col,1,...Array.from({length:16},(_,j)=>[tip-side*d,
        radius*Math.cos(j*Math.PI/8),.646+radius*Math.sin(j*Math.PI/8)]));
    }
    for(const k of [-1,1]) {
      // Lens wraps onto the fender. The fourth component is the atlas coordinate.
      const profile=[[.354,.029,0],[.595,.049,.42],[.775,.113,.72],[.842,.209,.88],[.888,.422,1]];
      const lens=(i,t)=>{
        const [v,d,f]=profile[i];
        const lift=side<0?(hatch?.108:.078):.113;
        return [tip-side*d,k*v,(side<0?.578:.502)+f*f*lift+
          t*(side<0?(hatch?.213:.176):.171)*(1-.42*f*f),f,t];
      };
      for(let i=0;i<4;i++) face(side<0?0xab0011:0xecefff,1,lens(i,0),lens(i+1,0),lens(i+1,1),lens(i,1));
      if(side<0)strip(k*.548,.085,.308,.029,0xa41919,.007);
      else {
        strip(k*.622,.111,.257,.097,0x101318,.012);
        strip(k*.618,.099,.27,.008,0x7d8385,.007);
        strip(k*.618,.071,.316,.019,0xc4c9ce,.004);
      }
    }
  }
  // Crown the roof and bow the glass. Heater traces follow the same arcs.
  for(let i=-3;i<3;i++) {
    const l=i/3,r=(i+1)/3;
    const crown=v=>.059*(1-v*v);
    const roofAt=(t,v)=>[top+t*(.43-top),.65*v,roof+crown(v)+.043*Math.sin(t*Math.PI)];
    for(let j=0;j<4;j++) {
      const a=j*.25,b=a+.25;
      face(body,1.04,roofAt(a,l),roofAt(a,r),roofAt(b,r),roofAt(b,l));
    }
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
  const sheet=texture(1024,1024,c=>{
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
  // Keep the procedural sheet usable during decoding and on low-memory
  // clients. Upload once to the same sampler, leaving the plate rows intact.
  if(sheet.image?.getContext) {
    const photo=new Image();
    photo.onload=()=>{
      const ctx=sheet.image.getContext('2d');
      ctx.save();ctx.resetTransform();
      const unit=photo.naturalWidth/1254;
      ctx.drawImage(photo,0,0,1254*unit,627*unit,0,0,1024,512);
      for(const i of [0,1]) {
        ctx.drawImage(photo,(627*i+4)*unit,805*unit,618*unit,274*unit,
          512,512+256*i,512,256);
      }
      ctx.restore();
      sheet.needsUpdate=true;
    };
    sheet.addEventListener('dispose',()=>{photo.onload=null;});
    photo.src=new URL('./optics.webp',import.meta.url).href;
    sheet.anisotropy=4;
  }
  return sheet;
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
          localNormal.z=position.z*.31;
          if(position.x<-.75) heater=position.y;
        }
        if(gloss>.9 && abs(normal.z)>.7) {
        localNormal*=sign(normal.z*position.z);
        localNormal.x=.115*position.x;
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
      // Sample above the photographed ridge for sky illumination. Fade
      // shop windows into asphalt below the horizon and soften lettering.
      vec3 env=texture2D(environmentPhoto,vec2(u,clamp(.412+R.y*.58,.412,.96)),1.5).rgb;
      vec3 hit=cameraPosition+eyeVector+R*9.;
      float along=dot(hit.xz,vec2(.815,.58));
      vec2 facadeUV=vec2(.01+.98*fract(along*.022),.563+.143*clamp(.33+R.y*2.4,0.,1.));
      vec3 buildings=texture2D(fronts,facadeUV,2.6).rgb;
      vec3 sky=mix(vec3(.48,.54,.63),env*env,smoothstep(.16,.65,R.y));
      vec3 ground=mix(vec3(.052,.05,.048),vec3(.17,.153,.128),smoothstep(-.47,-.03,R.y));
      vec3 reflection=mix(ground,buildings*.68,smoothstep(-.18,.015,R.y));
      reflection=mix(reflection,sky,smoothstep(.14,.38,R.y));
      vec3 sun=normalize(vec3(6.,5.,-6.));
      float alignment=clamp(dot(R,sun),0.,1.);
      float spec=pow(alignment,155.)+.14*pow(alignment,18.);
      float fresnel=pow(max(0.,grazing),4.);
      vec3 highlight=vec3(1.,.82,.59)*spec;
      if(shine>.9) {
        // Smoked glazing with distinct reflected and transmitted light.
        float h=carPoint.y;
        bool sideGlass=abs(carPoint.z)>.65 && abs(carPoint.x)<1.21;
        vec2 cabin=vec2(sideGlass ? abs(carPoint.x+.16) : abs(carPoint.z),h);
        vec2 centre=vec2(sideGlass ? .49 : .39,1.115);
        float chair=length(max(abs(cabin-centre)-vec2(.091,.045),0.));
        float support=length(max(abs(cabin-vec2(centre.x,.92))-vec2(.13,.045),0.));
        float silhouette=max(1.-smoothstep(.024,.067,chair),1.-smoothstep(.048,.098,support));
        vec3 interior=mix(vec3(.006,.008,.012),vec3(.037,.046,.057),smoothstep(.94,1.29,h));
        interior*=1.-.54*silhouette;
        diffuseColor.rgb=interior+reflection*vec3(.60,.79,.86)*(.14+.57*fresnel)+highlight*.52;
      } else {
        diffuseColor.rgb+=shine*(reflection*(.13+.36*fresnel)+highlight*.67);
      }
      if(heater>0.) {
        float trace=1.-smoothstep(.018,.12,abs(fract(heater*14.)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.04,.033),trace*.37*(1.-smoothstep(4.,16.,length(eyeVector))));
      }
      if(abs(shine-.32)<.002) {
        // Two-layer automotive finish. Use the face orientation for the
        // direct light, since mirrored panels have opposite winding.
        vec3 outward=faceforward(N,V,N);
        float daylight=max(dot(outward,sun),0.);
        float up=max(outward.y,0.);
        float lower=smoothstep(.14,.68,carPoint.y);
        vec3 diffuse=vec3(.36,.402,.46)+vec3(.26,.29,.32)*up+
          vec3(.53,.43,.319)*daylight;
        diffuseColor.rgb*=diffuse*(.49+.51*lower);
        diffuseColor.rgb+=reflection*(.042+.26*fresnel)*lower+highlight*.34;
        // Rolled shoulder and the shadow just above the sill.
        float belt=carPoint.y+.036*carPoint.x;
        float sideWeight=smoothstep(.77,.87,abs(carPoint.z));
        diffuseColor.rgb+=vec3(.085,.092,.099)*sideWeight*exp(-abs(belt-.831)*55.);
        diffuseColor.rgb*=1.-.24*sideWeight*exp(-abs(belt-.364)*22.);
        if(abs(carPoint.z)>.79) diffuseColor.rgb*=.6+.4*smoothstep(.36,.41,arch);
        // Hood pressing and seams curve inwards towards the grille.
        if(carPoint.x>1.18 && carPoint.y>.68) {
          float d=carPoint.x-1.18;
          float ridge=abs(carPoint.z)-(.545-.11*d);
          float weight=smoothstep(.0,.13,d)*(1.-smoothstep(.76,.94,d));
          diffuseColor.rgb+=weight*vec3(.09,.092,.105)*exp(-abs(ridge)*41.);
          diffuseColor.rgb*=1.-.20*weight*exp(-abs(ridge+.067)*21.);
          float gap=abs(ridge-.154);
          diffuseColor.rgb*=1.-.57*weight*(1.-smoothstep(.002,.01,gap));
        }
        // Boot cut line, lower bumper seam and plate recess.
        if(carPoint.x < -1.83) {
          float z=abs(carPoint.z);
          float cut=min(abs(z-(.455+.27*carPoint.y)),abs(carPoint.y-.356));
          float panel=1.-smoothstep(.002,.007,cut);
          diffuseColor.rgb*=1.-.63*panel*smoothstep(.34,.39,carPoint.y)*(1.-smoothstep(.88,.925,carPoint.y));
          float recess=length(max(abs(vec2(z,carPoint.y-.442))-vec2(.24,.071),0.));
          diffuseColor.rgb*=.48+.52*smoothstep(.015,.068,recess);
        }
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
        vec2 wheelUv=vec2(plateUv.y,.75)+axle*.79;
        diffuseColor.rgb=texture2D(plates,wheelUv,-.35).rgb*(.53+.49*smoothstep(-.31,.04,axle.y))*(1.-.4*smoothstep(.15,.32,axle.y));
      }
      if(shine>.40 && shine<.43) {
        vec2 p=lensUv;
        if(length(max(abs(p-.5)-vec2(.41,.32),0.)*vec2(2.,1.))>.18) discard;
        vec2 uvLens=vec2(.501,.251-.25*step(.415,shine))+p*vec2(.498,.248);
        diffuseColor.rgb=texture2D(plates,uvLens,-.48).rgb*.91+reflection*.057+highlight*.16;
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
