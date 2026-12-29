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
  const rotor=new T.MeshBasicMaterial({map:rotorMap,color:0xb6b7ba});
  // Disk projection keeps the lettering rigid as the wheel turns.
  const sidewall = texture(768,768,c=>{
    c.fillStyle='#303035';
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
  const alloy = new T.MeshStandardMaterial({
    color: 0xe3e6e7, envMap: chrome.envMap, metalness: 0.64, roughness: 0.28,
  });
  const graphite = new T.MeshStandardMaterial({
    color:0x535960,metalness:.72,roughness:.31,envMap:chrome.envMap,
  });
  // Machined Y-spoke face over a wider recessed gunmetal casting.
  function fork(d, inset) {
    const w=inset ? .016 : .006;
    const points=[[.061,-.019-w],[.124,-.01-w],[.208,.026-w],[.225,.031-w],
      [.224,.049+w],[.19,.04+w],[.115,.014+w],[.069,.015+w]];
    const shape=new T.Shape(points.map(([r,t])=>new T.Vector2(r,t*d)));
    return new T.ExtrudeGeometry(shape,{depth:inset ? .021 : .005,
      bevelSize:.0015,bevelThickness:.0015,bevelSegments:1});
  }
  const faces=[-1,1].flatMap(d=>[fork(d,true),fork(d,false)]);
  const hub = new T.MeshBasicMaterial({ map: badge });
  for (const s of [-1, 1]) {
    box(0.923 * s, 1.225, 1.69, 0.07, 0.08, 1.82, blue, 0.034);
    box(0.84 * s, 1.482, 0.673, 0.156, 0.6, 0.2, blue, 0.07);
    box(1.011 * s, 1.31, -1.23, 0.224, 0.158, 0.166, black, 0.067);
    box(1.011 * s, 1.361, -1.235, 0.224, 0.077, 0.167, chrome, 0.038);
    for (const z of axles) {
      const wheel = new T.Group();
      wheel.position.set(halfTrack * s, tireRadius, z);
      car.add(wheel);
      wheels.push(wheel);
      // Revolve the tyre section, including shoulder radii and tread channels.
      const section = [[0.22,-0.111],[0.298,-0.127],[0.352,-0.12],[0.377,-0.098]];
      for (const y of [-0.084,-0.036,0.036,0.084])
        section.push([tireRadius,y-0.006],[tireRadius-0.009,y],[tireRadius,y+0.006]);
      section.push([0.377,0.098],[0.352,0.12],[0.299,tireWidth/2],[0.24,0.114],[0.22,0.111]);
      const tire = new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),56);
      const {position,uv}=tire.attributes;
      for(let k=0;k<position.count;k++)
        uv.setXY(k,.5-position.getZ(k)/(2*tireRadius),.5+position.getX(k)/(2*tireRadius));
      mesh(wheel,tire,casing).rotation.z = -s*PI/2;
      const disc = (r,depth,x,m) => {
        mesh(wheel,new T.CylinderGeometry(r,r,depth,40),m,s*x).rotation.z = PI/2;
      };
      disc(rimRadius+0.009,0.218,0,black);
      disc(.182,.012,.106,graphite);
      mesh(wheel,new T.CircleGeometry(.181,56),rotor,s*.113).rotation.y=s*PI/2;
      for(const r of [.106,.178])
        mesh(wheel,new T.TorusGeometry(r,.0015,4,40),graphite,s*.114).rotation.y=PI/2;
      for(let k=0;k<48;k++){
        const a=2*PI*k/48;
        for(const d of [-1,1]){
          const tread=box(s*d*.063,.378*cos(a),.378*sin(a),.04,.006,.036,rubber,0,wheel);
          tread.rotation.set(a,d*.23,0);
        }
      }
      disc(.102,.012,.11,graphite);
      disc(0.095,0.01,0.113,rubber);
      disc(0.076,0.035,0.115,alloy);
      for (const [r,t,x,m] of [[rimRadius,0.009,0.116,alloy],[0.251,0.003,0.12,black],
        [0.337,0.003,0.126,black],[0.362,0.003,0.117,black]])
        mesh(wheel,new T.TorusGeometry(r,t,6,48),m,s*x).rotation.y = PI/2;
      for (let i=0;i<5;i++) {
        const angle = i*2*PI/5;
        faces.forEach((geo,j)=>{
          const face=mesh(wheel,geo,j%2?alloy:graphite,s*(j%2 ? .134 : .112));
          face.rotation.set(angle+PI/2,s*PI/2,PI/2,'XYZ');
        });
        const lug = angle+PI/5;
        const y=.059*cos(lug), z=.059*sin(lug);
        discBolt(y,z);
        mesh(wheel,new T.CylinderGeometry(.007,.007,.008,6),chrome,s*.14,y,z).rotation.z=PI/2;
      }
      function discBolt(y,z) {
        mesh(wheel,new T.CylinderGeometry(0.01,0.01,0.009,6),black,s*0.133,y,z).rotation.z=PI/2;
      }
      // Short valve stem inset from the polished rim.
      mesh(wheel,new T.CylinderGeometry(.005,.006,.029,8),rubber,s*.135,.164,.119).rotation.z=PI/2;
      mesh(wheel,new T.CircleGeometry(0.041,24),hub,s*0.138).rotation.y = s*PI/2;
    }
  }
  return wheels;
}
