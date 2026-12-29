import { axles, halfTrack, tireWidth, tireRadius, rimRadius } from '../vehicle/dimensions.js';

const T = THREE, { PI, sin, cos } = Math;
export function wheelSets({ texture, box, mesh, body, car, black, blue, chrome, rubber, badge }) {
  const wheels = [];
  // The machined brake face sits behind the spoke casting, clear of the hub.
  const rotorMap=texture(512,512,c=>{
    c.translate(256,256);
    const steel=c.createConicGradient(.27,0,0);
    for(const [t,color] of [[0,'#605e5a'],[.15,'#aaa79f'],[.29,'#4b4947'],
        [.46,'#797977'],[.58,'#b8b7b2'],[.79,'#55534e'],[1,'#605e5a']])
      steel.addColorStop(t,color);
    c.fillStyle=steel;
    c.fillRect(-256,-256,512,512);
    for(let i=130;i<256;i+=2) {
      c.beginPath();
      c.arc(0,0,i,0,2*PI);
      c.strokeStyle=i%6?'#12100c45':'#fafaf332';
      c.stroke();
    }
    for (let i=0;i<30;i++){
      c.rotate(PI/15);
      for(const [x,y] of [[209,0],[231,8],[183,-7]]){
        c.beginPath();c.arc(x,y,3.4,0,PI*2);
        c.fillStyle='#191713';c.fill();
      }
    }
  });
  const rotor=new T.MeshBasicMaterial({map:rotorMap,color:0x83858a});
  // Disk projection keeps the lettering rigid as the wheel turns.
  const sidewall = texture(768,768,c=>{
    c.fillStyle='#36363a';
    c.fillRect(0,0,768,768);
    c.translate(384,384);
    for (let j=0;j<144;j++) {
      c.rotate(PI/72);
      c.fillStyle=j%2 ? '#404044' : '#27272b';
      c.fillRect(-2,-367,5,19);
    }
    for (const r of [262,269,324,330,346]) {
      c.beginPath();
      c.arc(0,0,r,0,2*PI);
      c.strokeStyle='#45454a';
      c.lineWidth=3;
      c.stroke();
    }
    c.textAlign='center';
    c.font='900 34px sans-serif';
    for(const [angle,label] of [[0,'ALL TERRAIN'],[PI,'255 / 60 R18']]){
      c.save();
      c.rotate(angle-(label.length-1)*.048);
      for(const char of label){
        c.fillStyle='#161619';
        c.fillText(char,2,-280);
        c.fillStyle='#555559';
        c.fillText(char,0,-283);
        c.rotate(.096);
      }
      c.restore();
    }
  });
  const casing = new T.MeshStandardMaterial({map:sidewall,roughness:.8});
  casing.userData.casing = true;
  // Use wheel-local coordinates for the moving tread and world height
  // for the stationary shadow underneath the arch.
  casing.onBeforeCompile=shader=>{
    const vary='varying vec3 tyrePoint; varying float hubHeight;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tyrePoint=position.yxz;
      hubHeight=(mat3(modelMatrix)*position).y;
    `);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lateral=abs(tyrePoint.x);
      float theta=atan(tyrePoint.y,tyrePoint.z);
      float lane=abs(lateral-.06);
      float pitch=theta*10.185916+lane*5.8;
      float dist=abs(fract(pitch)-.5);
      float dx=min(.5,fwidth(pitch));
      float groove=1.-smoothstep(.04,.085+dx*.5,dist);
      float rib=smoothstep(.017,.026,lane);
      float channel=1.-smoothstep(.002,.007,min(abs(lateral-.084),abs(lateral-.036)));
      float tread=1.-smoothstep(.097,.119,lateral);
      float cut=(.34+.51*rib)*groove*(1.-smoothstep(.22,.5,dx));
      float height=clamp(hubHeight/.382,-1.,1.);
      float shade=1.-.73*smoothstep(.05,.96,height)-.43*smoothstep(.65,1.,-height);
      outgoingLight=mix(outgoingLight,vec3(.032,.033,.035)*(1.-cut)*(1.-.83*channel),tread);
      outgoingLight*=shade;
      #include <opaque_fragment>
    `);
  };
  const alloy = new T.MeshStandardMaterial({
    color: 0xe5e8eb, envMap: chrome.envMap, metalness: 0.64, roughness: 0.28,
  });
  const graphite = new T.MeshStandardMaterial({
    color:0x17191e,metalness:.52,roughness:.23,envMap:chrome.envMap,
  });
  // Dark load-bearing arms with a separate machined facet at the tip.
  // Leave the bolt circle exposed instead of overlapping the spoke roots.
  function fork(d, inset) {
    const points=inset
      ? [[.066,.001],[.142,.002],[.203,.017],[.222,.039],[.202,.095],
         [.174,.11],[.158,.074],[.115,.043],[.066,.028]]
      : [[.143,.004],[.202,.025],[.214,.042],[.197,.087],
         [.179,.099],[.179,.055],[.15,.033]];
    const shape=new T.Shape(points.map(([r,t])=>new T.Vector2(r,t*d)));
    const g=new T.ExtrudeGeometry(shape,{depth:inset ? .018 : .004,
      bevelSize:.0016,bevelThickness:.0015,bevelSegments:2});
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const r=Math.hypot(pos.getX(i),pos.getY(i));
      pos.setZ(i,pos.getZ(i)+.009*Math.sin((r-.066)*18));
    }
    g.computeVertexNormals();
    return g;
  }
  const faces=[-1,1].flatMap(d=>[fork(d,true),fork(d,false)]);
  const hub = new T.MeshBasicMaterial({ map: badge });
  for (const s of [-1, 1]) {
    box(0.923 * s, 1.225, 1.69, 0.07, 0.08, 1.82, blue, 0.034);
    box(0.84 * s, 1.482, 0.673, 0.156, 0.6, 0.2, blue, 0.07);
    box(1.016 * s, 1.332, -1.23, .252, .188, .227, black, .078);
    box(1.016 * s, 1.376, -1.239, .252, .111, .221, chrome, .055);
    for (const z of axles) {
      const wheel = new T.Group();
      wheel.position.set(halfTrack * s, tireRadius, z);
      car.add(wheel);
      wheels.push(wheel);
      // Revolve the tyre section, including shoulder radii and tread channels.
      const section = [[.22,-.111],[.298,-.127],[.352,-.12],[.37,-.111],[.377,-.098]];
      for (const y of [-0.084,-0.036,0.036,0.084])
        section.push([tireRadius,y-0.006],[tireRadius-0.009,y],[tireRadius,y+0.006]);
      section.push([.377,.098],[.372,.108],[.363,.116],[.346,.122],[.327,.126],[.299,tireWidth/2],[.265,.125],[.246,.12],[.24,.114],[.22,.111]);
      const tire = new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),56);
      const {position,uv}=tire.attributes;
      for(let k=0;k<position.count;k++)
        uv.setXY(k,.5-s*position.getZ(k)/(2*tireRadius),.5-s*position.getX(k)/(2*tireRadius));
      mesh(wheel,tire,casing).rotation.z = -s*PI/2;
      const disc = (r,depth,x,m) => {
        mesh(wheel,new T.CylinderGeometry(r,r,depth,40),m,s*x).rotation.z = PI/2;
      };
      disc(rimRadius+0.009,0.218,0,black);
      disc(.182,.012,.106,graphite);
      mesh(wheel,new T.CircleGeometry(.181,56),rotor,s*.113).rotation.y=s*PI/2;
      for(const r of [.106,.178])
        mesh(wheel,new T.TorusGeometry(r,.0015,4,40),graphite,s*.114).rotation.y=PI/2;
      disc(.102,.012,.11,graphite);
      disc(0.095,0.01,0.113,rubber);
      disc(.076,.035,.115,graphite);
      for (const [r,t,x,m] of [[rimRadius,.009,.116,graphite],[.231,.002,.124,alloy],[0.251,0.003,0.12,black],
        [0.337,0.003,0.126,black],[0.362,0.003,0.117,black]])
        mesh(wheel,new T.TorusGeometry(r,t,6,48),m,s*x).rotation.y = PI/2;
      for (let i=0;i<5;i++) {
        const angle = i*2*PI/5;
        faces.forEach((geo,j)=>{
          const face=mesh(wheel,geo,j%2?alloy:graphite,s*(j%2 ? .135 : .115));
          face.rotation.set(angle+PI/2,s*PI/2,PI/2,'XYZ');
        });
        const lug = angle+PI/5;
        const y=.059*cos(lug), z=.059*sin(lug);
        discBolt(y,z);
        mesh(wheel,new T.CylinderGeometry(.007,.007,.008,6),chrome,s*.14,y,z).rotation.z=PI/2;
      }
      function discBolt(y,z) {
        mesh(wheel,new T.CylinderGeometry(0.013,0.013,0.009,12),black,s*0.133,y,z).rotation.z=PI/2;
      }
      // Short valve stem inset from the polished rim.
      mesh(wheel,new T.CylinderGeometry(.005,.006,.029,8),rubber,s*.135,.164,.119).rotation.z=PI/2;
      mesh(wheel,new T.CircleGeometry(0.041,24),hub,s*0.138).rotation.y = s*PI/2;
    }
  }
  return wheels;
}
