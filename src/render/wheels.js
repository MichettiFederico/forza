import { axles, halfTrack, tireWidth, tireRadius, rimRadius } from '../vehicle/dimensions.js';

const T = THREE, { PI, sin, cos } = Math;
export function wheelSets({ box, mesh, body, car, black, blue, chrome, rubber, badge }) {
  const wheels = [];
  const alloy = new T.MeshStandardMaterial({
    color: 0xe3e6e7, envMap: chrome.envMap, metalness: 0.64, roughness: 0.28,
  });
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
      mesh(wheel,tire,rubber).rotation.z = -s*PI/2;
      const disc = (r,depth,x,m) => {
        mesh(wheel,new T.CylinderGeometry(r,r,depth,40),m,s*x).rotation.z = PI/2;
      };
      disc(rimRadius+0.009,0.218,0,black);
      disc(0.179,0.012,0.105,chrome);
      disc(0.141,0.01,0.113,rubber);
      disc(0.076,0.035,0.115,alloy);
      for (const [r,t,x,m] of [[rimRadius,0.009,0.116,alloy],[0.251,0.003,0.12,black],
        [0.337,0.003,0.126,black],[0.362,0.003,0.117,black]])
        mesh(wheel,new T.TorusGeometry(r,t,6,48),m,s*x).rotation.y = PI/2;
      for (let i=0;i<5;i++) {
        const angle = i*2*PI/5;
        for (const d of [-1,1]) {
          const a=angle+d*0.15;
          const spoke = box(s*0.121,0.147*cos(a),0.147*sin(a),0.022,0.172,0.029,alloy,0,wheel);
          spoke.rotation.x = angle+d*0.273;
        }
        const lug = angle+PI/5;
        discBolt(0.059*cos(lug),0.059*sin(lug));
      }
      function discBolt(y,z) {
        mesh(wheel,new T.CylinderGeometry(0.01,0.01,0.009,6),black,s*0.133,y,z).rotation.z=PI/2;
      }
      mesh(wheel,new T.CircleGeometry(0.041,24),hub,s*0.138).rotation.y = s*PI/2;
    }
  }
  return wheels;
}
