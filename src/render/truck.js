import { reflections } from './reflections.js';
import { tireRadius, wheelbase, halfTrack } from '../vehicle/dimensions.js';
import { geometry } from './geometry.js';
import { wheelSets } from './wheels.js';
import { coachwork } from './coachwork.js';
import { shell } from './cabin/shell.js';
import { seats } from './cabin/seats.js';
import { clamp, $ } from '../core/state.js';
const T = THREE,
  { min, max, cos, sin, abs, PI } = Math;
export function truck(w) {
  const { mesh, texture, scene, plane, cube, mat, flat, rand, white, red } = w;
  const car = new T.Group(),
    body = new T.Group();
  scene.add(car);
  car.add(body);
  const env = texture(512, 256, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 256);
    for (let [y, col] of [
      [0, '#38699c'],
      [0.35, '#b7cddd'],
      [0.46, '#ffce95'],
      [0.5, '#efab72'],
      [0.53, '#2e3226'],
      [0.6, '#414148'],
      [0.9, '#141622'],
    ])
      g.addColorStop(y, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    // Broken bands of skylight and shaded facades create moving reflections.
    for (const [x,y,width,height,tint] of [
      [16,62,94,10,'#ffffffbc'],[147,80,32,20,'#fff6ebac'],
      [286,48,108,12,'#f3fbffb8'],[190,109,64,27,'#1a2330'],
      [371,97,55,38,'#161e2a'],[25,153,154,8,'#bec2c7'],
    ]) {
      c.fillStyle=tint;
      c.fillRect(x,y,width,height);
    }
    c.fillStyle = '#11202a';
    for (let i = 0; i < 350; i++) c.fillRect(rand() * 512, 125 - rand() * 15, rand() * 6, 19);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  const paint = (color, reflectivity) =>
    new T.MeshPhysicalMaterial({
      clearcoat: reflectivity < .5 ? .94 : .18,
      clearcoatRoughness: .115,
      color,
      envMap: env,
      envMapIntensity: 0.83 + reflectivity,
      roughness: 0.205,
      metalness: Math.min(0.9, reflectivity * 2.4),
    });
  const blue = paint(0x10569d, 0.265),
    chrome = paint(0xa8b6bf, 0.56),
    black = mat(0x101116),
    rubber = mat(0x303035),
    led = flat(0xff3931);
  const { box, combineParts } = geometry(mesh, cube, body);
  box(0, 0.47, 0, 1.39, 0.38, 5.04, black, 0.09);
  const glazing = shell({ box, body, blue, black, env, chrome, mesh });
  const upholstery = seats({ texture, mesh, box, combineParts, chrome, black });
  body.add(upholstery);
  // A single transverse profile controls the hood, folded edge and both
  // fenders. The later body press wraps all three around the lamp corners.
  const rows=[
    // z, centre height, outside shoulder height, crease strength
    [-2.632,1.105,1.068,0],[-2.655,1.128,1.091,.06],
    [-2.656,1.14,1.105,.12],[-2.649,1.151,1.116,.24],
    [-2.63,1.163,1.124,.42],[-2.59,1.173,1.134,.57],
    [-2.53,1.183,1.144,.7],[-2.44,1.194,1.156,.82],
    [-2.32,1.207,1.167,.91],[-2.18,1.222,1.178,.98],
    [-2.04,1.236,1.186,1],[-1.9,1.25,1.19,1],
    [-1.78,1.26,1.193,.94],[-1.69,1.266,1.195,.72],
    [-1.605,1.269,1.196,.36],[-1.59,1.267,1.195,.25],
    [-1.585,1.25,1.18,0],[-1.585,1.15,1.12,0],
  ];
  const skin=[],tex=[],faces=[],joints=[[],[]];
  for (const [z,h,outer,strength] of rows) {
    const t=clamp((z+2.65)/1.06,0,1);
    const seam=.791+.077*t, ridge=.566+.139*t;
    const xMax=.957+.022*Math.min(1,t*3)-.022*clamp((z+1.76)/.17,0,1);
    const half=[];
    for(let i=0;i<=32;i++){
      const x=(seam-.012)*i/32;
      const peak=Math.exp(-(((x-ridge)/.065)**2));
      const valley=Math.exp(-(((x-ridge+.105)/.095)**2));
      half.push([x,h-.012*(x/seam)**2+strength*(.021*peak-.006*valley)]);
    }
    // Recessed shut line and a radiused return below the headlight brow.
    const y=h-.012, drop=y-outer;
    half.push([seam-.004,y-.001],[seam-.0025,y-.006],
      [seam+.0025,y-.006],[seam+.004,y-.002],[seam+.012,y-.0025]);
    for(const f of [.35,.56,.73,.85,.94,.986,1]){
      half.push([seam+(xMax-seam)*f,y-.003-(drop-.003)*f**2.5]);
    }
    half.push([xMax-.002,outer-.012],[xMax-.01,outer-.032],
      [xMax-.018,outer-.091],[xMax-.03,outer-.135]);
    const stride=2*half.length-1;
    for(let i=1-half.length;i<half.length;i++){
      const [x,height]=half[abs(i)];
      const k=skin.length/3;
      skin.push(Math.sign(i)*x,height,z);
      tex.push(.5+.5*Math.sign(i)*x,t);
      if(k>=stride && k%stride) faces.push(k-stride-1,k-1,k,k-stride-1,k,k-stride);
    }
    for(const [i,s] of [-1,1].entries()) joints[i].push(new T.Vector3(s*seam,y-.003,z));
  }
  const hood=new T.BufferGeometry();
  hood.setAttribute('position',new T.Float32BufferAttribute(skin,3));
  hood.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  hood.setIndex(faces);
  hood.computeVertexNormals();
  mesh(body,hood,blue);
  for(const points of joints)
    mesh(body,new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.0025,6,false),black);
  box(0, 1.745, -0.22, 1.8, 0.126, 1.98, blue, 0.062);
  box(0, 1.21, 1.71, 1.83, 0.053, 1.76, black, 0.026);
  // Tensioned vinyl between the bed rails, with reinforced folded edges.
  const cover=new T.PlaneGeometry(1.777,1.65,32,64);
  const cv=cover.attributes.position;
  for(let i=0;i<cv.count;i++){
    const x=cv.getX(i),z=cv.getY(i),edge=abs(x)/.889;
    const tension=.014*(1-edge**2)*(.65+.35*cos(11*z));
    const wrinkles=.002*edge**5*sin(102*z+11*x);
    cv.setZ(i,tension+wrinkles);
  }
  cover.computeVertexNormals();
  // UV-locked vinyl grain, welded edge, stitching and contact shade
  // beneath the roll bar. Use a private seed so scenery stays identical.
  const weave=texture(1024,1024,c=>{
    const pixels=c.createImageData(1024,1024);
    let seed=41;
    for(let j=0;j<1024;j++) for(let i=0;i<1024;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const edge=Math.min(i,j,1023-i,1023-j);
      const stitch=(i===17||i===1006) && j%7<5;
      const grain=(seed>>>24)*.055+((j+i)%3===0 ? 3 : 0);
      const shade=clamp(edge/49,0,1)*.22+.78;
      const l=(33+grain+(stitch?42:0)+(edge===13?18:0))*shade;
      const k=4*(i+1024*j);
      pixels.data[k]=l;pixels.data[k+1]=l+1;pixels.data[k+2]=l+4;pixels.data[k+3]=255;
    }
    c.putImageData(pixels,0,0);
    const shade=c.createLinearGradient(0,0,0,255);
    shade.addColorStop(0,'#050918c0');shade.addColorStop(1,'#05091800');
    c.fillStyle=shade;c.fillRect(0,0,1024,255);
  });
  const vinyl=new T.MeshStandardMaterial({map:weave,roughness:.83,
    metalness:0,envMap:env,envMapIntensity:.19});
  mesh(body,cover,vinyl,0,1.239,1.705).rotation.x=-PI/2;
  for(const side of [-1,1]){
    rail([side*.878,1.244,.89],[side*.878,1.244,2.525],.008,rubber);
    rail([side*.864,1.244,.89],[side*.864,1.244,2.525],.002,black);
  }
  box(0, 1.17, 2.585, 1.86, 0.055, 0.09, black, 0.025);
  // Bow the tailgate, pressing a recessed field around the lower badges.
  const gate = new T.PlaneGeometry(1.53,.565,56,40);
  const gv = gate.attributes.position;
  for (let i=0;i<gv.count;i++) {
    const x=gv.getX(i), y=gv.getY(i)+.842;
    const border=Math.min(.699-abs(x),.81-y,.728-abs(x)*.55-y*.45);
    const inset=.014*clamp((border+.01)/.028,0,1);
    gv.setXYZ(i,x,y,2.635-.018*x*x-.06*(y-.887)**2-inset);
  }
  gate.computeVertexNormals();
  mesh(body,gate,blue);
  box(0,.842,2.578,1.53,.565,.06,blue,.024);
  box(0, 1.062, 2.638, 0.265, 0.092, 0.029, chrome, 0.014);
  box(0, 1.061, 2.653, 0.229, 0.064, 0.023, black, 0.011);
  box(0, 1.078, 2.667, 0.193, 0.018, 0.014, chrome, 0.006);
  box(0, 0.45, 2.57, 1.91, 0.21, 0.2, chrome, 0.072);
  box(0, 0.459, 2.621, 0.98, 0.202, 0.118, black, 0.05);
  box(0, 0.57, 2.59, 1.90, 0.055, 0.17, black, 0.024);
  function label(txt, w, h, y, z, bg, fg) {
    const map = texture(512, 100, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, 100);
      c.fillStyle = fg;
      c.font = 'bold 72px Arial';
      c.textAlign = 'center';
      c.fillText(txt, 256, 77, 490);
    });
    const tag = mesh(body, plane, new T.MeshBasicMaterial({ map, transparent: true }), 0, y, z);
    tag.scale.set(w, h, 1);
    return tag;
  }
  // Individual raised letters on the pressed tailgate recess.
  const oval=(rx,ry)=>Array.from({length:24},(_,i)=>
    [5+rx*cos(i*PI/12),5+ry*sin(i*PI/12)]);
  const gateLetters={
    A:[[[0,0],[3.8,10],[6.2,10],[10,0],[7.7,0],[6.9,2.25],[3.1,2.25],[2.3,0]],
      [[3.7,4.2],[5,7.8],[6.3,4.2]]],
    M:[[[0,0],[0,10],[2.4,10],[5,4.5],[7.6,10],[10,10],[10,0],
      [8,0],[8,6.4],[5.75,1.6],[4.25,1.6],[2,6.4],[2,0]]],
    R:[[[0,0],[0,10],[7,10],[9,9.3],[10,7.3],[9.6,5.2],[7.4,3.9],
      [10,0],[7.4,0],[5.1,3.7],[2.2,3.7],[2.2,0]],
      [[2.2,5.6],[6.7,5.6],[7.7,6.3],[7.7,7.4],[6.8,8.1],[2.2,8.1]]],
    O:[oval(5,5),oval(2.9,3.15)],
    K:[[[0,0],[0,10],[2.2,10],[2.2,5.55],[6.9,10],[9.8,10],
      [5.35,5.8],[10,0],[7.25,0],[3.9,4.3],[2.2,2.8],[2.2,0]]],
  };
  for(const [i,char] of Array.from('AMAROK').entries()){
    const [outline,hole]=gateLetters[char];
    const path=points=>points.map(([x,y])=>new T.Vector2((x-5)*.008,(y-5)*.0056));
    const shape=new T.Shape(path(outline));
    if(hole) shape.holes.push(new T.Path(path(hole)));
    const letter=new T.ExtrudeGeometry(shape,{depth:.004,bevelThickness:.001,
      bevelSize:.00085,bevelSegments:2});
    const x=(i-2.5)*.138;
    mesh(body,letter,chrome,x,.684,2.619-.018*x*x).rotation.y=.036*x;
  }
  label('V6', 0.48, 0.083, 0.675, 2.623, 'transparent', '#f6f7f9').position.x = -0.629;
  label('4MOTION', 0.213, 0.053, 0.675, 2.623, '#293741', '#eeeef3').position.x = 0.609;
  const v6 = label('V6',0.373,0.078,1.041,-2.674,'transparent','#e5efff');
  v6.position.x = 0.465;
  v6.rotation.y = PI;
  const projector=coachwork({ mesh, texture, plane, body, box, chrome, black, flat, blue, led, rail });
  const badge = texture(256, 256, (c) => {
    c.fillStyle = '#0d1724';
    c.strokeStyle = '#e1e7ef';
    c.lineWidth = 16;
    c.beginPath();
    c.arc(128, 128, 116, 0, 7);
    c.fill();
    c.stroke();
    for (let line of [
      [
        [75, 26],
        [128, 127],
        [181, 26],
      ],
      [
        [21, 78],
        [80, 228],
        [128, 141],
        [176, 228],
        [235, 78],
      ],
    ]) {
      c.beginPath();
      for (let [x, y] of line) c.lineTo(x, y);
      c.stroke();
    }
  });
  // Raised, bevelled lettering shares the polished trim shader. Keep the
  // small bitmap only on the wheel caps where the relief would be subpixel.
  const enamel=new T.MeshPhysicalMaterial({color:0x060d16,roughness:.23,
    metalness:.32,envMap:env,clearcoat:1});
  for(const s of [-1,1]){
    const y=s>0?.875:.95,z=s>0?2.65:-2.68,r=s>0?.0815:.102;
    const letters=[
      [[-.51,.79],[-.324,.85],[0,.194],[.324,.85],[.51,.79],[.091,.05],[-.091,.05]],
      [[-.92,.332],[-.807,.493],[-.404,-.54],[-.088,-.05],[.088,-.05],
       [.404,-.54],[.807,.493],[.92,.332],[.472,-.793],[.332,-.85],[0,-.313],
       [-.332,-.85],[-.472,-.793]],
    ];
    mesh(body,new T.CylinderGeometry(r,r,.026,64),enamel,0,y,z-s*.013).rotation.x=PI/2;
    mesh(body,new T.TorusGeometry(r*.93,r*.066,10,64),chrome,0,y,z+s*.002);
    for(const points of letters){
      const shape=new T.Shape(points.map(([x,v])=>new T.Vector2(r*x,r*v)));
      const relief=new T.ExtrudeGeometry(shape,{depth:.005,bevelSize:.0015,
        bevelThickness:.0016,bevelSegments:3});
      mesh(body,relief,chrome,0,y,z).rotation.y=s<0?PI:0;
    }
  }
  const wheels = wheelSets({ texture, box, mesh, body, car, black, blue, chrome, rubber, badge });
  function rail(a, b, r, m) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      d = v.clone().sub(u);
    const o = mesh(body, new T.CylinderGeometry(r, r, d.length(), 12), m);
    o.position.copy(u.add(v).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  }
  // Continuous bends on the polished sports bar and roof rails. The
  // tube ends terminate inside the mounting boots, below the visible lip.
  function bentTube(points, radius, steps) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    mesh(body,new T.TubeGeometry(curve,steps,radius,16,false),chrome);
  }
  bentTube([[-.866,1.25,1.03],[-.79,1.585,.98],[-.755,1.664,.966],
    [-.68,1.706,.96],[-.53,1.71,.96],[.53,1.71,.96],[.68,1.706,.96],
    [.755,1.664,.966],[.79,1.585,.98],[.866,1.25,1.03]],.046,56);
  const trim = chrome;
  for (let side of [-1, 1]) {
    const xx = side * 0.866;
    for(const z of [1.04,1.665])
      box(xx,1.289,z,.135,.044,.164,black,.019);
    rail([xx, 1.24, 1.69], [side*.768,1.641,.972], 0.043, trim);
    box(xx, 1.256, 1.42, 0.155, 0.055, 0.91, black, 0.025);
    box(0.793 * side, 0.385, 2.659, 0.16, 0.026, 0.014, red, 0.006);
    box(0.83 * side, 0.313, 1.989, 0.29, 0.34, 0.045, black, 0.02);
    const x=.756*side;
    bentTube([[x,1.806,-1.02],[x,1.849,-.936],[x,1.858,-.821],
      [x,1.858,.418],[x,1.849,.531],[x,1.806,.615]],.023,36);
    for(const z of [-.995,.59]){
      box(x,1.807,z,.084,.036,.215,black,.016);
      box(x,1.821,z,.068,.041,.155,trim,.019);
    }
  }
  box(0,1.71,1.001,.451,.049,.025,black,.012);
  box(0, 1.711, 1.016, 0.41, 0.032, 0.011, led);
  box(0, 1.042, 2.672, 0.031, 0.019, 0.012, black);
  for (const side of [-1,1])
    for (const x of [0.375,0.668])
      mesh(body,new T.CylinderGeometry(0.012,0.012,0.011,12),black,
        side*x,0.48,2.672).rotation.x=PI/2;
  box(0, 0.622, 2.643, 1.43, 0.012, 0.01, trim);
  box(0, 1.165, 2.643, 1.52, 0.018, 0.017, trim);
  pressBody(body);
  combineParts(body);
  wheels.forEach(combineParts);
  const shadow = texture(256, 256, (c) => {
    c.scale(2,2);
    let g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
    g.addColorStop(0, '#06050be8');
    g.addColorStop(0.59, '#070711bd');
    g.addColorStop(1, '#0000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    // A broad underbody umbra and a smaller footprint under each tyre.
    c.save();
    c.translate(64+128*.22/3.95,64-128*.24/7.9);
    c.filter='blur(10px)';
    c.fillStyle='#070811bf';
    c.beginPath();c.roundRect(-26,-37,52,74,8);c.fill();
    c.restore();
    for (const {position:{x,z}} of wheels) {
      c.save();
      c.translate(64+128*(x+.22)/3.95,64+128*(z-.24)/7.9);
      c.scale(12,8);
      const contact=c.createRadialGradient(0,0,.16,0,0,1);
      contact.addColorStop(0,'#020307fc');
      contact.addColorStop(.45,'#020307b5');
      contact.addColorStop(1,'#02030700');
      c.fillStyle=contact;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
  });
  let sh = mesh(
    car,
    plane,
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    -0.22,
    0.022,
    0.24,
  );
  sh.rotation.x = -PI / 2;
  sh.scale.set(3.95, 7.9, 1);
  const opponent = car.clone(true),
    copper = paint(0xff6024, 0.12),
    rear = flat(0xfa1709);
  opponent.traverse((o) => {
    if (o.material === blue) o.material = copper;
    if (o.material === led) o.material = rear;
  });
  scene.add(opponent);
  // Thin LED halos and reflections are attached to each truck in world space.
  const haloTex = texture(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#ff8868');
    g.addColorStop(0.24, '#ff241488');
    g.addColorStop(1, '#ef000000');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  function lamps(vehicle, suspension) {
    const light = new T.SpriteMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const pair = [-1,1].map(side=>{
      const lamp = new T.Sprite(light);
      // Anchor just above the pressed lens, including its corner setback.
      const x=.84, z=2.678-.21*(2.678-2.13)*(x-.27)**2;
      const anchor=new T.Vector3(side*x,.918,z+.004);
      lamp.position.copy(anchor);
      lamp.scale.set(.258,.392,1);
      vehicle.add(lamp);
      return {anchor,lamp};
    });
    return opacity=>{
      light.opacity=opacity;
      // Keep the glow off the shared traffic mesh. Cloned trucks have their
      // own brake states and must never inherit the player's halo.
      if(suspension) for(const {lamp,anchor} of pair)
        lamp.position.copy(anchor).applyQuaternion(suspension.quaternion).add(suspension.position);
    };
  }
  const playerLight = lamps(car,body),
    foeLight = lamps(opponent);
  // One shared, world-aligned reflection panorama. Retain the filtered
  // environment for broad lighting and add sharper detail in the clear coat.
  const streets = texture(1536,768,c=>c.drawImage(env.image,0,0,1536,768));
  streets.wrapS=T.RepeatWrapping;
  const skyline=new Image(), facades=new Image();
  function compose() {
    if(!skyline.naturalWidth || (w.urban && !facades.naturalWidth)) return;
    const c=streets.image.getContext('2d');
    c.drawImage(skyline,0,0,skyline.width,skyline.height*.71,0,0,1536,397);
    if(w.urban) for(const [x,y,width] of [[12,306,180],[192,274,224],[478,327,134],
      [704,283,221],[925,321,150],[1193,301,196],[1389,326,125]]) {
      c.drawImage(facades,0,0,facades.width,facades.height*.48,x,y,width,398-y);
    }
    const shade=c.createLinearGradient(0,270,0,474);
    for(const [t,a] of [[0,0],[.36,.24],[.61,.52],[.64,.92],[1,.65]])
      shade.addColorStop(t,'rgba(16,23,32,'+a+')');
    c.fillStyle=shade;
    c.fillRect(0,270,1536,204);
    // The landscape is a photograph, not a seamless panorama. Crossfade
    // the last strip into the first before generating the mip chain.
    const strip=document.createElement('canvas');
    strip.width=112; strip.height=streets.image.height;
    const join=strip.getContext('2d');
    join.drawImage(streets.image,0,0,112,768,0,0,112,768);
    join.globalCompositeOperation='destination-in';
    const falloff=join.createLinearGradient(0,0,112,0);
    falloff.addColorStop(0,'transparent');
    falloff.addColorStop(1,'black');
    join.fillStyle=falloff;
    join.fillRect(0,0,112,768);
    c.drawImage(strip,1424,0);
    c.drawImage(streets.image,112,0,1424,768,0,0,1536,768);
    streets.needsUpdate=true;
  }
  skyline.onload=facades.onload=compose;
  skyline.src=new URL('./lago.webp',import.meta.url).href;
  blue.addEventListener('dispose',()=>{
    skyline.onload=facades.onload=null;
    streets.dispose();
  });
  if(w.urban) facades.src=new URL('./tandil.webp',import.meta.url).href;
  const {capture,probe,weight}=reflections(scene,car,blue);
  function finishPaint(material) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 worldOffset; varying vec3 localPos; varying vec2 paneUV;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n paneUV=uv; localPos=position; worldOffset=position;\n#ifdef USE_INSTANCING\n worldOffset=mat3(instanceMatrix)*worldOffset;\n#endif\n worldOffset=mat3(modelMatrix)*worldOffset;',
        );
      shader.uniforms.bodyProbe = probe;
      shader.uniforms.probeWeight = weight;
      shader.uniforms.streetLight={value:streets};
      shader.fragmentShader =
        'uniform samplerCube bodyProbe; uniform float probeWeight; uniform sampler2D streetLight; varying vec3 worldOffset; varying vec3 localPos; varying vec2 paneUV;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
   float h=localPos.y;
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   // A finite projection radius gives the near doors and windshield parallax.
   dir=normalize(dir+worldOffset*.075);
   vec2 st=vec2(.5+atan(dir.x,-dir.z)*.159155,.5+asin(clamp(dir.y,-1.,1.))*.31831);
   vec3 street=texture2D(streetLight,st,1.05).rgb;
   if(probeWeight>0.){
     vec4 reflected=textureCube(bodyProbe,dir,.65);
     // Scene skies are CSS backdrops. Preserve the photographic sky in
     // transparent texels and blend the premultiplied edge of silhouettes.
     street=street*(1.-probeWeight*reflected.a)+reflected.rgb*probeWeight;
   }
   edge=clamp(edge,0.,1.);
   ${material===projector ? `
   float lensFresnel=pow(edge,3.);
   outgoingLight=outgoingLight*.18+street*(.53+.43*lensFresnel)+vec3(.009,.016,.022);
   float bevel=exp(-abs(paneUV.y-.88)*42.)+.55*exp(-abs(paneUV.y-.09)*58.);
   outgoingLight+=vec3(.17,.21,.23)*bevel;
   diffuseColor.a=.29+.46*lensFresnel+.15*bevel;
   ` : material===glazing ? `
   // Use the actual pane boundary so tint and ceramic masking follow the curved glass.
   bool windscreen=paneUV.x>1.5;
   bool backlight=localPos.z>.70;
   float rearTint=step(-.278,localPos.z);
   float skyBand=windscreen ? smoothstep(.78,1.,paneUV.y) : 0.;
   float fresnel=pow(edge,4.);
   outgoingLight=outgoingLight*.12+street*(.19+.52*fresnel+.09*edge);
   outgoingLight*=mix(vec3(1.),vec3(.48,.66,.78),skyBand);
   diffuseColor.a=.51+.16*rearTint+.24*edge+.08*skyBand;
   vec2 pane=paneUV-vec2(windscreen ? 2. : 0.,0.);
   vec2 rim=min(pane,1.-pane);
   vec2 width=(windscreen || backlight) ? vec2(.027,.067) : vec2(.014,.036);
   vec2 d=rim/width;
   float border=min(d.x,d.y);
   float aa=max(.01,fwidth(border)*.55);
   float seal=1.-smoothstep(1.-aa,1.+aa,border);
   outgoingLight=mix(outgoingLight,vec3(.006,.009,.013)+street*.075,seal);
   diffuseColor.a=mix(min(diffuseColor.a,1.),1.,seal);
   // Antialiased rear defroster traces. Fade when the pitch becomes subpixel.
   float row=paneUV.y*9.;
   float pixel=max(fwidth(row),.001);
   float wire=1.-smoothstep(.018,.018+pixel*.65,abs(fract(row+.5)-.5));
   if(backlight){
     wire*=min(1.,.042/pixel)*(1.-smoothstep(.25,.55,pixel))*(1.-seal);
     outgoingLight=mix(outgoingLight,vec3(.085,.038,.019),wire);
     diffuseColor.a=mix(diffuseColor.a,1.,wire);
   }
   ` : material===chrome ? `
   outgoingLight=outgoingLight*.56+street*(.54+.34*edge);
   if(localPos.z>2.60 && abs(localPos.x)<.40 && h>.65 && h<.72)
     outgoingLight+=vec3(.27,.29,.31);
   float blade=step(localPos.z,-2.63)*smoothstep(.905,.925,h)*(1.-smoothstep(.99,1.0,h));
   outgoingLight+=vec3(.19,.205,.222)*blade*(1.-smoothstep(.57,.78,abs(localPos.x)));
   // Satin lettering retains a broad highlight even when facing the road.
   vec2 badgeOffset=vec2(localPos.x,h-(localPos.z<0. ? .95 : .875));
   if(abs(localPos.z)>2.64 && length(badgeOffset)<(localPos.z<0. ? .103 : .083))
     outgoingLight+=vec3(.29,.32,.34)*(.9+badgeOffset.y*2.);
   ` : `
   float sidePanel=smoothstep(.86,.96,abs(localPos.x));
   float base=smoothstep(.35,1.16,h);
   float sill=1.-.38*exp(-abs(h-.46)*12.);
   float recess=1.-.21*exp(-abs(h-1.208)*35.);
   outgoingLight*=(.50+.54*base)*sill*recess;
   // Keep a broad sky reflection on vertical panels at normal incidence.
   float shoulder=smoothstep(.57,1.12,h);
   float paintFresnel=.078+.062*shoulder+.59*pow(edge,3.);
   outgoingLight+=street*paintFresnel*(.44+.56*base);
   float panelDepth=abs(localPos.x);
   float door=1.-smoothstep(.88,.94,abs(localPos.z+.21));
   float lipShade=exp(-abs(h-.59)*22.);
   outgoingLight*=1.-.23*lipShade*door*sidePanel;
   float tail=smoothstep(2.54,2.61,localPos.z);
   float grip=1.-smoothstep(.118,.154,abs(localPos.x));
   float bedShade=exp(-abs(h-1.17)*17.);
   outgoingLight*=1.-tail*(.32*bedShade+.43*grip*exp(-abs(h-1.04)*26.));
   float arch=min(abs(localPos.z+1.64),abs(localPos.z-1.457));
   float recessDepth=1.-smoothstep(.956,.99,panelDepth);
   outgoingLight*=1.-.34*sidePanel*recessDepth*(1.-smoothstep(.5,.57,arch))*(1.-smoothstep(.83,.99,h));
   outgoingLight+=sidePanel*vec3(.022,.038,.054)*exp(-abs(h-1.114)*43.);
   `}
   #include <opaque_fragment>
  `);
    };
  }
  // The metal and painted panels use the same physical shader template.
  chrome.customProgramCacheKey=()=>'amarok-polished-trim';
  projector.customProgramCacheKey=()=>'amarok-projector-cover';
  finishPaint(projector);
  finishPaint(chrome);
  finishPaint(blue);
  finishPaint(copper);
  finishPaint(glazing);

  function position(p) {
    const { x, s, yaw, heave, pitch, roll, foe, foeSpeed, braking } = p;
    const { road, hill, grade, slope, spawns } = p.track;
    const urban = p.track.urban,
      altitude = urban ? p.track.height(x, s) : (p.track.elevation ? p.track.elevation(x, s) : hill(s));
    car.position.set(x, altitude, -s);
    car.rotation.set(
      urban ? p.track.gradient(x, s, yaw) : (p.track.gradeAt ? p.track.gradeAt(x, s, yaw) : grade(s) * cos(yaw)),
      -yaw,
      urban ? p.track.gradient(x, s, yaw + PI / 2) : (p.track.gradeAt ? p.track.gradeAt(x, s, yaw + PI / 2) : 0),
      'YXZ',
    );
    // Ackermann geometry: both front wheels turn about the same rear-axis point.
    const curvature = Math.tan(p.wheelAngle || 0) / wheelbase;
    for (const wheel of wheels) {
      const angle = wheel.position.z < 0
        ? Math.atan2(wheelbase * curvature, 1 - wheel.position.x * curvature) : 0;
      wheel.rotation.set(p.wheelSpin || 0, -angle, 0, 'YXZ');
    }
    function pavement(z) {
      const a = Math.floor(z / 3) * 3;
      return hill(a) + ((hill(a + 3) - hill(a)) * (z - a)) / 3;
    }
    function wheelContact() {
      const cs = cos(yaw),
        sn = sin(yaw),
        rise = Math.tan(car.rotation.x),
        bank = Math.tan(car.rotation.z);
      let nose = 0,
        back = 0,
        left = 0,
        right = 0;
      for (const w of wheels) {
        const wx = w.position.x,
          wz = w.position.z;
        const z = s - wz * cs - wx * sn,
          wheelX = x + wx * cs - wz * sn;
        const distance = urban ? 0 : abs(wheelX - road(z));
        const rough = clamp((distance - 4.62) * 2, 0, 1);
        const ripple = 0.0021 * sin(z * 2.3) + rough * (0.019 * sin(z * 4.5) + 0.009 * sin(z * 12.3));
        const ground = urban ? p.track.height(wheelX, z)
          : p.track.elevation ? p.track.elevation(wheelX, z) : pavement(z);
        const index=(wz<0?0:2)+(wx<0?0:1);
        const h = urban && p.terrainOffsets ? clamp(p.terrainOffsets[index],-.18,.18)
          : clamp(ground - altitude + wz * rise - wx * bank, -0.14, 0.14) + ripple;
        w.position.y = tireRadius + h;
        const sprung=urban ? p.wheelTravel[index] : h;
        if (wz < 0) nose += sprung;
        else back += sprung;
        if (wx < 0) left += sprung;
        else right += sprung;
      }
      body.position.y = (nose + back) * 0.25 + heave;
      body.rotation.x = pitch + (nose - back) / (2 * wheelbase);
      body.rotation.z = roll + (right - left) / (4 * halfTrack);
    }

    wheelContact();
    playerLight(braking ? .44 : .025);
    foeLight(foeSpeed > 25 ? .44 : .025);
    led.color.set(braking ? 0xff5031 : 0xe90c1b);

    opponent.visible = p.racing && abs(foe - s) < 280;
    if (opponent.visible) {
      opponent.position.set(road(foe) + spawns.rival.offset, hill(foe) + 0.018, -foe);
      opponent.rotation.set(grade(foe) * cos(Math.atan(slope(foe))), -Math.atan(slope(foe)), 0, 'YXZ');
      rear.color.set(
        foeSpeed > 27 && abs(slope(foe + 58) - slope(foe + 8)) > 0.27 ? 0xffaa85 : 0xe6150a,
      );
      for (const child of opponent.children)
        if (child.isGroup && child.position.y > 0.3) child.rotation.x = -foe / tireRadius;
    }
  }
  return {
    blue,
    led,
    wheels,
    capture,
    shadow: sh,
    body,
    upholstery,
    env,
    box,
    badge,
    combineParts,
    car,
    opponent,
    position,
  };
}

// Form the cab and wrap the nose as a unit, including glazing and trim.
// Work in body space once at assembly. Never mutate shared primitives.
function pressBody(body) {
  const T = THREE, p = new T.Vector3(), n = new T.Vector3();
  for (const piece of body.children) {
    if (!piece.isMesh) continue;
    piece.updateMatrix();
    const g = piece.geometry.clone().applyMatrix4(piece.matrix);
    crossSections(g);
    piece.position.set(0,0,0);
    piece.rotation.set(0,0,0);
    piece.scale.setScalar(1);
    piece.geometry = g;
    const {position, normal} = g.attributes;
    for (let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i);
      n.fromBufferAttribute(normal,i);
      const {x,y,z} = p;
      const rise = Math.max(0,y-1.19);
      // Inward lean of pillars and a crown across the roof.
      const taper = 1-.18*rise;
      const crown = Math.min(1,rise/.5);
      const corner = Math.max(0,Math.abs(z)-2.13);
      const width = Math.max(0,Math.abs(x)-.27);
      const wrap = z<0 ? .54 : .21;
      const dx = 2*wrap*corner*width*Math.sign(x*z);
      const dz = corner>0 ? 1-wrap*width*width : 1;
      position.setXYZ(i,x*taper,y-.055*x*x*crown,
        z-Math.sign(z)*wrap*corner*width*width);
      // Inverse transpose of the local deformation keeps beveled normals smooth.
      const ny = rise>0 && rise<.5 ? 1-.11*x*x : 1;
      const tilt = rise>0 ? -.18*x : 0;
      const slope = -.11*x*crown;
      const nz = n.z/dz, nx = n.x+dx*nz;
      const det = taper*ny-tilt*slope;
      n.set((ny*nx-slope*n.y)/det,(taper*n.y-tilt*nx)/det,nz).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
    g.computeBoundingSphere();
  }
}

// Insert shared cross-sections where a long, flat face spans the curvature.
// Cuts at fixed X also align adjoining bumper, chrome and glass edges.
function crossSections(g) {
  g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  if (max.y < .65 && min.z > -2.5 && max.z < 2.5) return;
  if (max.x-min.x<.39 || (min.z> -2.13 && max.z<2.13 && max.y<1.19)) return;
  const data=[g.attributes.position,g.attributes.normal,g.attributes.uv].filter(Boolean);
  const streams=data.map(a=>Array.from(a.array)),indices=[],cache=new Map();
  const x=i=>streams[0][3*i];
  function cut(a,b,plane) {
    if(x(a)>x(b)) return cut(b,a,plane);
    const key=a+':'+b+':'+plane;
    if(cache.has(key)) return cache.get(key);
    const t=(plane-x(a))/(x(b)-x(a)),i=streams[0].length/3;
    streams.forEach((s,j)=>{
      const stride=data[j].itemSize;
      for(let k=0;k<stride;k++) s.push((1-t)*s[stride*a+k]+t*s[stride*b+k]);
    });
    cache.set(key,i);
    return i;
  }
  function fan(poly) {
    for(let i=2;i<poly.length;i++) indices.push(poly[0],poly[i-1],poly[i]);
  }
  const id=i=>g.index?g.index.getX(i):i;
  for(let i=0;i<(g.index?.count??data[0].count);i+=3) {
    let poly=[id(i),id(i+1),id(i+2)];
    const lo=Math.min(...poly.map(x)),hi=Math.max(...poly.map(x));
    for(let k=Math.floor(lo*7)+1;k<hi*7;k++) {
      const plane=k/7,left=[],right=[];
      for(let j=0;j<poly.length;j++){
        const a=poly[j],b=poly[(j+1)%poly.length];
        if(x(a)<=plane) left.push(a);
        if(x(a)>=plane) right.push(a);
        if((x(a)-plane)*(x(b)-plane)<0){
          const m=cut(a,b,plane);
          left.push(m);right.push(m);
        }
      }
      fan(left);poly=right;
    }
    fan(poly);
  }
  ['position','normal','uv'].slice(0,data.length).forEach((key,i)=>g.setAttribute(key,
    new THREE.Float32BufferAttribute(streams[i],data[i].itemSize)));
  g.setIndex(indices);
  g.boundingBox=null;
}
