import { axles } from '../vehicle/dimensions.js';
// Shared front and rear trim, baked into the body by truck.combineParts.
export function coachwork({ mesh, texture, plane, body, box, chrome, black, flat, blue, led, rail }) {
  const T = THREE,
    white = flat(0xe2f5ff);
  const plate = texture(768, 216, (c) => {
    c.fillStyle = '#09121d';
    c.fillRect(0, 0, 768, 216);
    c.fillStyle = '#f5f4ed';
    c.fillRect(9, 9, 750, 198);
    c.fillStyle = '#194985';
    c.fillRect(9, 9, 750, 41);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = 'bold 25px Arial';
    c.fillText('REPÚBLICA ARGENTINA', 384, 40);
    c.fillStyle = '#16181d';
    c.font = 'bold 154px Arial';
    c.fillText('AF 040 AR', 384, 184, 698);
  });
  const sign = new T.MeshBasicMaterial({ map: plate });
  // All outlines are authored in metres. The front of the truck faces -Z.
  function panel(points, z, depth, material, bevel = 0.005) {
    const outline = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
    const g = new T.ExtrudeGeometry(outline, {
      depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1,
    });
    return mesh(body, g, material, 0, 0, z);
  }
  const graphite = new T.MeshStandardMaterial({
    color: 0x151b22, roughness: 0.29, metalness: 0.38, envMap: chrome.envMap,
  });
  const reflector = new T.MeshStandardMaterial({
    color: 0x93101c, roughness: 0.18, metalness: 0.28, envMap: chrome.envMap,
  });
  const glass = new T.MeshStandardMaterial({color:0x344759,metalness:.57,roughness:.09,envMap:chrome.envMap});
  // Tinted polycarbonate runs over the recessed, faceted reflectors.
  // A single transparent skin avoids coincident front and back faces.
  const projector=new T.MeshPhongMaterial({color:0x42627b,transparent:true,
    opacity:.205,depthWrite:false,side:T.DoubleSide,specular:0xe1f5ff,
    shininess:185,envMap:chrome.envMap,combine:T.MixOperation,reflectivity:.31});
  projector.forceSinglePass=true;
  const cold=new T.MeshStandardMaterial({color:0xb1bec9,roughness:.19,metalness:.68,
    envMap:chrome.envMap,envMapIntensity:1.35});
  // Smoked wraparound cover with a recessed red light guide, segmented
  // reflectors and a separate fluted reversing strip.
  const rearMap=texture(512,512,c=>{
    const ramp=c.createLinearGradient(0,0,512,0);
    for(const [x,tone] of [[0,'#08080d'],[.16,'#242432'],[.48,'#0d0d14'],
      [.64,'#32323c'],[.75,'#17111a'],[1,'#090910']]) ramp.addColorStop(x,tone);
    c.fillStyle=ramp; c.fillRect(0,0,512,512);
    for(const [x,y,w,h,tint] of [[40,28,288,66,'#690619'],[64,113,247,252,'#660216'],
      [133,145,109,147,'#200a13'],[43,402,287,69,'#999299'],[342,40,150,422,'#400516']]){
      c.save();
      c.beginPath();c.roundRect(x,y,w,h,14);c.clip();
      c.fillStyle=tint;c.fillRect(x,y,w,h);
      for(let k=0;k<w;k+=9){
        c.fillStyle='#fff9ed30';c.fillRect(x+k,y,3,h);
        c.fillStyle='#08010a55';c.fillRect(x+k+4,y,4,h);
      }
      for(let k=0;k<h;k+=12){
        c.fillStyle='#1a020761';c.fillRect(x,y+k,w,4);
        c.fillStyle='#ffddd22d';c.fillRect(x,y+k+5,w,2);
      }
      c.restore();
    }
    c.lineJoin='round';
    for(const [w,tone] of [[66,'#44000c'],[53,'#af0a23'],[36,'#ec2736'],[5,'#ff918f']]){
      c.beginPath();c.moveTo(98,126);c.lineTo(98,325);
      c.lineTo(279,325);c.lineTo(279,126);
      c.lineWidth=w;c.strokeStyle=tone;c.stroke();
    }
    for(const y of [13,100,382,487]){
      c.fillStyle='#000009aa';c.fillRect(0,y,512,8);
      c.fillStyle='#fafaff44';c.fillRect(0,y+8,512,2);
    }
  });
  function optic(map) {
    return new T.MeshPhongMaterial({map,emissiveMap:map,emissive:0x979797,
      color:0xacb3bc,specular:0xbecbd6,shininess:145,side:T.DoubleSide,
      envMap:chrome.envMap,combine:T.MixOperation,reflectivity:.095});
  }
  const tail=optic(rearMap);
  tail.emissive.set(0x9d7474);
  tail.reflectivity=.036;
  // Each station describes the lower and upper seals, depth and atlas column.
  // The clear face bows out in between. Both seals follow the same curve.
  function lamp(side,stations,material,direction) {
    const pos=[],uv=[],indices=[];
    let prev;
    for(const [x,z,lo,hi,u] of stations) {
      const upper=[side*x,hi,z],lower=[side*x,lo,z];
      if(prev) {
        rail(prev.upper,upper,direction<0?.009:.006,direction<0?white:black);
        rail(prev.lower,lower,.006,black);
      }
      prev={upper,lower};
      for(let j=0;j<=6;j++){
        const f=j/6,k=pos.length/3;
        const bow=.009*Math.sin(f*Math.PI);
        pos.push(side*(x+bow*u*u),lo+(hi-lo)*f,z+direction*bow*(1-u*u));
        uv.push(u,f);
        if(k>=7 && j) indices.push(k-8,k-1,k,k-8,k,k-7);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    mesh(body,g,material);
  }
  // Recessed radiator fins behind the moulded grille ribs.
  const fins=texture(768,192,c=>{
    c.fillStyle='#07090c';c.fillRect(0,0,768,192);
    for(let i=0;i<192;i+=7){
      c.fillStyle='#22252b';c.fillRect(0,i,768,2);
      c.fillStyle='#363b43';c.fillRect(0,i,768,1);
    }
    for(let i=0;i<768;i+=32){
      c.fillStyle='#050608';c.fillRect(i,0,5,192);
    }
  });
  const core=new T.MeshBasicMaterial({map:fins});
  for(const [y,width,height,z] of [[.975,1.16,.238,-2.653],[.563,1.16,.232,-2.652]]){
    const radiator=mesh(body,plane,core,0,y,z);
    radiator.rotation.y=Math.PI;
    radiator.scale.set(width,height,1);
  }
  // Shoulders, upper grille, trapezoidal air intake and the silver undertray.
  box(0, 0.745, -2.466, 1.918, 0.724, 0.344, blue, 0.102);

  box(0, 0.389, -2.502, 1.796, 0.096, 0.266, graphite, 0.044);
  panel([[-0.91,1.108],[0.91,1.108],[0.91,0.926],[0.722,0.814],
    [-0.722,0.814],[-0.91,0.926]], -2.64, 0.076, graphite, 0.012);
  panel([[-0.741,0.422],[-0.689,0.603],[-0.54,0.711],[0.54,0.711],
    [0.689,0.603],[0.741,0.422]], -2.636, 0.104, black, 0.015);
  for (const y of [0.467,0.536,0.605,0.674,0.87,0.939,1.008,1.077]) {
    const count = y > 0.8 ? 5 : y > 0.6 ? 5 : 6;
    for (let i = -count; i <= count; i++) {
      const x = i * 0.108;
      box(x, y, -2.655, 0.073, 0.014, 0.018, graphite);
      for (const d of [-1,1])
        box(x+d*0.044, y+0.013, -2.655, 0.011, 0.033, 0.016, graphite).rotation.z = -d*0.59;
    }
  }


  box(0,.408,-2.651,1.358,.072,.071,chrome,.022);
  for(let k=-4;k<=4;k++) box(k*.129,.403,-2.686,.086,.017,.006,graphite);
  box(0,.732,-2.648,1.17,.036,.026,graphite,.009);
  box(0,1.113,-2.644,1.802,0.026,0.028,chrome,0.009);
  // End the crossbar inside the inboard lens bezels, leaving one DRL per side.
  box(0,1.098,-2.663,1.19,0.013,0.013,white);
  for(const x of [-.592,.592]) box(x,1.099,-2.676,.019,.021,.028,graphite,.004);
  box(0,0.411,-2.602,1.432,0.074,0.127,chrome,0.033);
  box(0,0.599,-2.65,0.556,0.168,0.039,black,0.016);
  for (const side of [-1,1]) {
    const front = side < 0;
    const number = mesh(body,plane,sign,0,front ? 0.6 : 0.459,front ? -2.674 : 2.684);
    if (front) number.rotation.y = Math.PI;
    number.scale.set(0.51,0.137,1);

    // Formed side skin with a real opening at each axle, then a rolled lip.
    const outline = [[-2.51,0.465]];
    // All sections use the same superellipse, including the cut in the
    // quarter panel. Equal polar steps avoid long skinny corner triangles.
    function arch(t,r,h,p=.52) {
      const a=Math.PI*t, c=Math.cos(a), v=Math.sin(a);
      const scale=(Math.abs(c)**(2/p)+v**(2/p))**(-p/2);
      return [-r*c*scale,.422+h*v*scale];
    }
    for (const z of axles) {
      for (let i=0; i<=32; i++) {
        const [dz,y]=arch(i/32,.481,.483);
        outline.push([z+dz,y]);
      }
    }
    outline.push([2.55,0.464],[2.56,1.145],[0.79,1.164],[-1.72,1.165],[-2.49,1.083]);
    const skin = panel(outline,0,0.185,blue,0.022);
    // Tuck the leading and trailing edges towards the lamp housings.
    const vertices = skin.geometry.attributes.position;
    for (let i=0; i<vertices.count; i++) {
      const end = Math.max(0, Math.abs(vertices.getX(i))-2.27);
      vertices.setZ(i,vertices.getZ(i)+side*0.33*end*end);
    }
    // Keep flat triangles coplanar in the light field. Recomputing face
    // normals after folding the ends casts long diagonal seams across doors.
    const normals=skin.geometry.attributes.normal;
    const n=new T.Vector3();
    for(let i=0;i<vertices.count;i++) {
      const z=vertices.getX(i);
      n.fromBufferAttribute(normals,i);
      n.x-=side*.66*Math.sign(z)*Math.max(0,Math.abs(z)-2.27)*n.z;
      n.normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
    }
    skin.rotation.y = -Math.PI/2;
    skin.position.x = side > 0 ? 0.944 : -0.759;
    // A dark inner wheelhouse screens the chassis above the rolling tyre.
    for (const z of axles) {
      // The liner runs from behind the chassis out to the rolled lip.
      // The two leading radii leave clearance for steering and suspension.
      box(side*.69,.662,z,.055,.525,.964,black,.026);
      const profile=[
        [.681,.452,.449,.52],[.94,.452,.449,.52],[.983,.452,.449,.52],
        [.991,.457,.455,.52],[.993,.466,.466,.52],[.991,.484,.49,.52],
        [.983,.513,.527,.52],[.978,.525,.545,.52],[.974,.528,.551,.52],
        [.966,.533,.558,.52],[.954,.547,.569,.52],[.936,.564,.581,.52],
      ];
      const v=[], uv=[], indices=[], stride=profile.length;
      for(let i=0;i<=48;i++) {
        for (const [x,r,h,power] of profile) {
          const k=v.length/3;
          const [dz,y]=arch(i/48,r,h,power);
          v.push(side*x,y,z+dz);
          uv.push(i/48,x);
          if (i && k%stride) {
            const j=k-stride;
            if(side>0) indices.push(j-1,j,k,j-1,k,k-1);
            else indices.push(j-1,k,j,j-1,k-1,k);
          }
        }
      }
      const flare=new T.BufferGeometry();
      flare.setAttribute('position',new T.Float32BufferAttribute(v,3));
      flare.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      // Keep the paint and liner separate to prevent a glossy wheel well.
      const liner=flare.clone(), lip=[], tunnel=[];
      for(let i=0;i<indices.length;i+=6){
        const dst=indices[i]%stride<2 ? tunnel : lip;
        dst.push(...indices.slice(i,i+6));
      }
      for(const [geo,triangles,finish] of [[flare,lip,blue],[liner,tunnel,black]]){
        geo.setIndex(triangles);
        geo.computeVertexNormals();
        mesh(body,geo,finish);
      }
    }
    const part = (x,...args) => box(x*side,...args);
    const face = (points,...args) => panel(points.map(([x,y])=>[x*side,y]),...args);
    // The central grille blade steps around two dark notches on each side.
    face([[.067,.971],[.148,.971],[.172,.994],[.313,.994],[.341,.972],
      [.404,.972],[.434,.99],[.57,.99],[.599,.971],[.757,.971],
      [.783,.943],[.412,.934],[.383,.925],[.091,.925]],-2.667,.021,chrome,.003);
    rail([side*.109,.93,-2.671],[side*.377,.934,-2.671],.0028,cold);
    // Returns under the hood. Recess each pocket so the lip, lamp bowl
    // and reflector are separated in depth even at grazing angles.
    part(.889,1.007,-2.493,.103,.162,.265,graphite,.048);
    face([[.565,1.102],[.94,1.102],[.945,.932],[.788,.891],[.651,.973]],
      -2.657,.041,black,.003);
    function pocket(points,depth,tilt){
      const cx=points.reduce((v,p)=>v+p[0],0)/4;
      const cy=points.reduce((v,p)=>v+p[1],0)/4;
      const z=-2.684;
      const pt=([x,y],t)=>new T.Vector3(side*(cx+(x-cx)*t),cy+(y-cy)*t,
        z+depth*(1-t)+tilt*(x-cx));
      for(let j=0;j<4;j++){
        const from=points[j], to=points[(j+1)%4];
        rail(pt(from,1).toArray(),pt(to,1).toArray(),.003,graphite);
        const n=j%2===0?12:5;
        for(let k=0;k<n;k++){
          const sample=u=>[from[0]+(to[0]-from[0])*u,from[1]+(to[1]-from[1])*u];
          const a=sample(k/n),b=sample((k+1)/n);
          const v=[pt(a,1),pt(b,1),pt(b,.42),pt(a,.42)];
          // Alternating inward cuts split the sky and ground highlights.
          v[2].z+=k%2 ? .0025:-.0025;
          v[3].z+=k%2?-.0025:.0025;
          const g=new T.BufferGeometry().setFromPoints(v);
          g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
          g.setIndex(side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);
          g.computeVertexNormals();
          mesh(body,g,(k+j)%3===0?cold:j===0?graphite:chrome);
        }
      }
      const width=Math.abs(points[1][0]-points[0][0]);
      part(cx,cy,z+depth*.64,width*.49,.032,.009,glass,.004);
      part(cx,cy+.006,z+depth*.64-.006,width*.34,.006,.005,cold);
      const glassButton=mesh(body,new T.SphereGeometry(1,16,10),glass,side*cx,cy,z+depth*.52);
      glassButton.scale.set(width*.208,.013,.009);
      for(let k=-1;k<=1;k++)
        part(cx+k*.009,cy-.003,z+depth*.52-.009,.005,.004,.001,cold);
    }
    pocket([[.607,1.076],[.731,1.076],[.763,.994],[.67,.994]],.034,0);
    pocket([[.758,1.076],[.911,1.073],[.9,.991],[.791,.991]],.036,.023);
    pocket([[.793,.97],[.909,.97],[.89,.924],[.833,.912]],.028,.045);
    face([[.726,1.082],[.75,1.082],[.788,.986],[.771,.983]],-2.687,.015,graphite,.002);
    face([[.909,1.072],[.939,1.067],[.941,.981],[.908,.99]],-2.676,.02,cold,.002);
    part(.95,1.019,-2.555,.022,.103,.157,black,.01);
    part(.948,1.014,-2.56,.028,.126,.217,graphite,.013);
    for(let j=0;j<13;j++)
      part(.962,1.013,-2.594+j*.011,.006,.068-j*.003,.004,j%3?graphite:cold);
    lamp(side,[
      [.577,-2.696,1.079,1.097,0],[.646,-2.698,.982,1.098,.17],
      [.757,-2.7,.975,1.098,.47],[.795,-2.7,.901,1.097,.58],
      [.887,-2.697,.91,1.094,.77],[.937,-2.69,.936,1.089,.87],
      [.956,-2.659,.946,1.085,.90],[.967,-2.583,.956,1.08,.94],
      [.965,-2.51,.973,1.072,.98],[.961,-2.422,1.009,1.056,1]],projector,-1);
    // Vertical fog-light surround and a pair of fluted reflector cells.
    face([[.751,.673],[.81,.745],[.866,.744],[.891,.709],[.887,.55],
      [.85,.468],[.788,.468],[.781,.557]],-2.646,.062,graphite,.012);
    face([[.765,.674],[.816,.73],[.862,.727],[.873,.69],[.864,.571],
      [.798,.547]],-2.66,.025,black,.006);
    for(let j=0;j<2;j++){
      const h=.612+.072*j;
      part(.829,h,-2.668,.084,.059,.019,cold,.009);
      part(.829,h,-2.679,.074,.047,.01,glass,.004);
      for(let k=-3;k<=3;k++)
        part(.829+k*.009,h,-2.686,.005,.04-.002*Math.abs(k),.005,cold);
      part(.829,h+.005,-2.691,.063,.007,.005,white);
    }
    face([[.575,.748],[.644,.744],[.741,.466],[.707,.416],[.645,.554]],
      -2.65,.026,graphite,.006);
    face([[.643,.752],[.699,.738],[.778,.478],[.751,.429],[.713,.528]],
      -2.644,.028,blue,.008);
    face([[.58,.389],[.679,.399],[.749,.437],[.733,.46],[.663,.432],[.58,.423]],
      -2.666,.03,chrome,.005);
    // Outer seals and the relief at the base of the window.
    part(0.909,1.208,-0.482,0.064,0.026,2.395,black,0.011);
    part(0.927,1.188,-0.482,0.022,0.011,2.398,chrome);
    part(.894,1.439,-.278,.009,.455,.005,graphite);
    part(0.884,1.449,0.605,0.025,0.477,0.026,black);
    part(0.948,0.891,2.498,0.047,0.445,0.132,reflector,0.023);
    // Rear lens. Running light surrounds a dark central reflector.
    part(0.847,0.896,2.556,0.221,0.489,0.163,black,0.043);
    part(0.847,0.896,2.627,0.201,0.459,0.044,reflector,0.02);
    lamp(side,[
      [.751,2.657,.688,1.108,0],[.773,2.668,.677,1.118,.07],
      [.868,2.669,.677,1.117,.51],[.923,2.662,.679,1.113,.64],
      [.955,2.627,.682,1.111,.72],[.972,2.561,.686,1.107,.82],
      [.976,2.49,.697,1.101,.91],[.973,2.422,.717,1.088,1]],tail,1);
    // The physical LED follows the lens bow. The existing brake controller
    // drives it independently for the player and each nearby vehicle.
    const guide=new T.CatmullRomCurve3([
      [.798,1.004,2.678],[.798,.86,2.679],[.803,.844,2.678],
      [.827,.84,2.678],[.873,.84,2.676],[.885,.849,2.675],
      [.885,.868,2.675],[.885,1.004,2.674],
    ].map(([x,y,z])=>new T.Vector3(side*x,y,z)));
    mesh(body,new T.TubeGeometry(guide,24,.007,6,false),led);
    // Body-coloured return between the tail lamp and bumper step.
    part(.849,.624,2.557,.212,.104,.193,blue,.039);
    part(0.786,0.563,2.666,0.256,0.022,0.011,black);
    for (let i=0;i<11;i++) part(0.52+i*0.036,0.6,2.603,0.018,0.009,0.128,graphite);
    part(0.736,0.88,2.634,0.011,0.48,0.01,black);
    // Shut lines, sculpted handles, lower highlight and side steps.
    for (const z of [-1.111,-0.278,0.694,0.793])
      part(0.969,0.814,z,0.005,0.697,0.006,black);
    for (const z of [-0.439,0.523]) {
      // Curved shadow pocket behind the chrome pull.
      mesh(body,new T.SphereGeometry(1,24,12),graphite,side*.974,1.05,z)
        .scale.set(.009,.042,.105);
      part(.991,1.055,z-.079,.032,.033,.038,black,.011);
      part(.991,1.055,z+.079,.032,.033,.038,black,.011);
      part(.998,1.056,z,.043,.035,.184,blue,.016);
      part(1.016,1.056,z+.049,.006,.03,.004,black);
      if(z<0) mesh(body,new T.CylinderGeometry(.009,.009,.005,12),chrome,
        side*1.019,1.056,z+.07).rotation.z=Math.PI/2;
    }

    part(.968,.371,-.083,.145,.079,2.09,chrome,.039);
    for(const z of [-1.109,.943]) part(.968,.371,z,.144,.081,.069,black,.034);
    part(0.961,0.414,-0.08,0.152,0.018,1.99,black,0.008);
    rail([side*.952,1.33,-1.347],[side*1.069,1.334,-1.347],.0055,white);
    rail([side*1.069,1.334,-1.347],[side*1.113,1.338,-1.326],.0055,white);
    rail([side*1.113,1.338,-1.326],[side*1.141,1.342,-1.261],.005,white);
    part(.973,1.043,-1.332,.012,.044,.086,chrome,.005);
    part(.98,1.043,-1.332,.009,.031,.065,black,.004);
    rail([side*0.961,1.149,0.829],[side*0.961,1.149,2.491],0.009,chrome);
  }
  // Longitudinal stampings. Recess the shut lines between individual door skins.
  for (const side of [-1,1]) {
    function stamping(stations, section, material) {
      const coords=[], uv=[], idx=[], stride=section.length;
      for (let i=0;i<stations.length;i++) {
        const [z,weight] = stations[i];
        for (let k=0;k<stride;k++) {
          const [x,y] = section[k];
          // Roll the shoulder into the lamp instead of ending in a vertical step.
          const nose=Math.max(0,-z-2.04);
          coords.push(side*(.961+weight*(x-.961)-.12*nose*nose),
            y-.31*nose*nose,z);
          uv.push(i/(stations.length-1),k/(stride-1));
          const a=i*stride+k;
          if (i && k) {
            const j=a-stride-1;
            if(side>0) idx.push(j,j+1,a,j,a,a-1);
            else idx.push(j,a,j+1,j,a-1,a);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);
      g.computeVertexNormals();
      mesh(body,g,material);
    }
    const shoulder=[[.958,1.005],[.968,1.035],[.977,1.094],[.979,1.115],
      [.978,1.122],[.971,1.134],[.951,1.162],[.93,1.183],[.906,1.19]];
    for (const [start,end] of [[-2.53,-1.111],[-1.111,-.278],[-.278,.694],[.793,2.35]]) {
      if(start>=-1.111 && end<.75) {
        const mid=(start+end)/2;
        stamping([[start+.005,0],[start+.018,.83],[start+.065,.91],[mid,1],
          [end-.065,.91],[end-.018,.83],[end-.005,0]],
          [[.949,.448],[.969,.481],[.974,.54],[.977,.584],[.983,.618],[.982,.64],
           [.976,.664],[.971,.693],[.97,.739],[.973,.835],[.976,.968],[.976,1.029],
           [.975,1.063],[.971,1.077]],blue);
      }
      if(start < -2){
        // The hood now carries the front shoulders down to the arch.
        stamping([[-1.77,.35],[-1.68,.66],[-1.6,.94],[-1.55,1],
          [end-.038,1],[end-.008,.98],[end-.002,0]],shoulder,blue);
        continue;
      }
      const l=.008,r=end>2?.18:.008;
      stamping([[start+.002,0],[start+l,.98],[start+l+.03,1],[end-r-.03,1],[end-r,.98],[end-.002,0]],shoulder,blue);
    }
    // Follow the crowned windshield with bowed blades, low pivots and clips.
    const blade=t=>{
      const x=side*.406+.635*t, y=1.311+.023*t;
      const v=(y-1.194)/.506, crown=(1-(x/(.88-.056*v))**2)*4*v*(1-v);
      return new T.Vector3(x,y,-1.787+.644*v-.047*crown-.009);
    };
    const path=new T.CatmullRomCurve3([-.5,-.25,0,.25,.5].map(blade));
    mesh(body,new T.TubeGeometry(path,14,.008,6,false),black);
    const pivot=[side*.406+.223,1.266,-1.694], tip=blade(0);
    mesh(body,new T.CylinderGeometry(.018,.019,.025,12),graphite,...pivot);
    rail(pivot,[tip.x,tip.y,tip.z-.011],.008,graphite);
    box(tip.x,tip.y,tip.z-.009,.066,.018,.023,black,.006);
    // Flush rings on the bumper and a washer cover below each projector.
    mesh(body,new T.TorusGeometry(.014,.0024,6,20),graphite,side*.504,.786,-2.639).rotation.y=Math.PI;
    box(side*.793,.801,-2.641,.107,.035,.012,graphite,.006);
    box(side*.793,.801,-2.646,.102,.03,.009,blue,.004);
    for (const z of [-.64,.41])
      for(let k=0;k<12;k++) box(side*1.008,.425,z+.031*k-.185,.061,.006,.012,graphite);
    box(side*.863,.348,2.238,.115,.062,.55,black,.027);
  }
  // Petrol flap and pressed centre of tailgate.
  mesh(body,new T.TorusGeometry(.085,.004,6,40),graphite,-.978,1.045,2.148).rotation.y=Math.PI/2;
  mesh(body,new T.CylinderGeometry(.082,.082,.009,40),blue,-.978,1.045,2.148).rotation.z=Math.PI/2;
  box(0,1.128,2.63,1.434,.034,.025,blue,.012);
  box(0,.324,2.554,.42,.111,.199,black,.034);
  box(0,.279,2.681,.091,.085,.182,graphite,.008);
  // Receiver collar, drawbar, safety chain loops and polished tow ball.
  box(0,.279,2.756,.105,.098,.026,black,.009);
  box(0,.28,2.785,.062,.052,.128,graphite,.008);
  box(0,.307,2.823,.084,.019,.095,graphite,.009);
  mesh(body,new T.CylinderGeometry(.022,.029,.017,16),chrome,0,.325,2.83);
  mesh(body,new T.SphereGeometry(.025,16,12),chrome,0,.351,2.83);
  for(const side of [-1,1]){
    mesh(body,new T.TorusGeometry(.029,.007,8,18),graphite,.086*side,.278,2.637);
    mesh(body,new T.CylinderGeometry(.011,.011,.017,12),chrome,.052*side,.279,2.707).rotation.z=Math.PI/2;
  }
  return projector;
}
