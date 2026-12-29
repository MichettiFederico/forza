import { axles } from '../vehicle/dimensions.js';
// Shared front and rear trim, baked into the body by truck.combineParts.
export function coachwork({ mesh, texture, plane, body, box, chrome, black, flat, blue, led, rail }) {
  const T = THREE,
    white = flat(0xe2f5ff),
    ruby = flat(0x7b0814);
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
  // Microprisms and silvered cups sit behind smoked outer lenses.
  const lens = texture(512,256,c=>{
    const g=c.createLinearGradient(0,0,0,256);
    for(const [y,tone] of [[0,'#080d16'],[.2,'#566579'],[.46,'#0c1623'],
        [.69,'#bfc9d2'],[.84,'#535e66'],[1,'#0e1116']]) g.addColorStop(y,tone);
    c.fillStyle=g;
    c.fillRect(0,0,512,256);
    for(let i=0;i<512;i+=12){
      c.fillStyle='#ffffff42';c.fillRect(i,0,3,256);
      c.fillStyle='#00000055';c.fillRect(i+4,0,4,256);
    }
  });
  const cups=new T.MeshBasicMaterial({map:lens});
  const redLens=new T.MeshBasicMaterial({map:lens,color:0xba1720});
  // Shoulders, upper grille, trapezoidal air intake and the silver undertray.
  box(0, 0.745, -2.466, 1.918, 0.724, 0.344, blue, 0.102);
  box(0, 1.112, -2.509, 1.81, 0.098, 0.184, blue, 0.048);
  box(0, 0.389, -2.502, 1.796, 0.096, 0.266, graphite, 0.044);
  panel([[-0.91,1.108],[0.91,1.108],[0.91,0.926],[0.722,0.814],
    [-0.722,0.814],[-0.91,0.926]], -2.64, 0.076, graphite, 0.012);
  panel([[-0.741,0.422],[-0.689,0.603],[-0.54,0.711],[0.54,0.711],
    [0.689,0.603],[0.741,0.422]], -2.636, 0.104, black, 0.015);
  for (const y of [0.467,0.536,0.605,0.674,0.87,0.939,1.008,1.077]) {
    const count = y > 0.8 ? 5 : y > 0.6 ? 5 : 6;
    for (let i = -count; i <= count; i++) {
      const x = i * 0.108;
      box(x, y, -2.651, 0.069, 0.012, 0.016, graphite);
      for (const d of [-1,1])
        box(x+d*0.044, y+0.013, -2.651, 0.011, 0.033, 0.016, graphite).rotation.z = -d*0.59;
    }
  }
  box(0,0.952,-2.655,1.32,0.062,0.022,chrome,0.009);
  box(0,0.97,-2.668,1.31,0.008,0.004,white);

  box(0,.408,-2.651,1.358,.072,.071,chrome,.022);
  for(let k=-4;k<=4;k++) box(k*.129,.403,-2.686,.086,.017,.006,graphite);
  box(0,.732,-2.66,1.137,.038,.032,chrome,.01);
  box(0,1.113,-2.644,1.802,0.026,0.028,chrome,0.009);
  box(0,1.098,-2.663,1.84,0.014,0.013,white);
  box(0,0.411,-2.602,1.432,0.074,0.127,chrome,0.033);
  box(0,0.599,-2.65,0.556,0.168,0.039,black,0.016);
  for (const side of [-1,1]) {
    const front = side < 0;
    const number = mesh(body,plane,sign,0,front ? 0.6 : 0.459,front ? -2.674 : 2.684);
    if (front) number.rotation.y = Math.PI;
    number.scale.set(0.51,0.137,1);

    // Formed side skin with a real opening at each axle, then a rolled lip.
    const outline = [[-2.51,0.465]];
    for (const z of axles) {
      for (let i=0; i<=24; i++) {
        const a = Math.PI * i / 24;
        outline.push([z - 0.477 * Math.cos(a),0.45 + 0.45 * Math.sin(a)]);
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
      mesh(body, new T.CylinderGeometry(0.468,0.468,0.055,40), black,
        side * 0.72, 0.427, z).rotation.z = Math.PI / 2;
      // The inner liner faces the tread, hiding the painted underside
      // of the fender even at grazing angles on light-coloured trucks.
      const liner = new T.LatheGeometry(
        [.135,-.135].map(d=>new T.Vector2(.427,d)),40,0,Math.PI);
      mesh(body,liner,black,side*.837,.422,z).rotation.z = Math.PI/2;
      // Roll the lip outwards, then ease the stamping back into the doors.
      // The round inner arch gradually squares off at the shoulder.
      const profile = [[.927,.442,.445,1],[.982,.442,.445,1],
        [.992,.452,.455,.96],[.994,.468,.483,.87],[.986,.494,.535,.74],
        [.978,.501,.546,.72],[.957,.513,.560,.71],[.938,.54,.573,.71]];
      const v=[], uv=[], indices=[], stride=profile.length;
      for(let i=0;i<=48;i++) {
        const a=Math.PI*i/48, c=Math.cos(a);
        for (const [x,r,h,power] of profile) {
          const k=v.length/3;
          v.push(side*x,.422+h*Math.sin(a)**power,z-r*Math.sign(c)*Math.abs(c)**power);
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
      flare.setIndex(indices);
      flare.computeVertexNormals();
      mesh(body,flare,blue);
      mesh(body,new T.TorusGeometry(0.435,0.018,6,36,Math.PI),black,
        side*0.963,0.422,z).rotation.y = Math.PI/2;
    }
    const part = (x,...args) => box(x*side,...args);
    const face = (points,...args) => panel(points.map(([x,y])=>[x*side,y]),...args);
    // Wrap the projector casing around the front corner.
    part(0.899,1.003,-2.518,0.10,0.173,0.241,graphite,0.045);
    part(0.944,1.055,-2.51,0.01,0.025,0.119,chrome);
    part(.951,1.027,-2.504,.015,.089,.158,cups,.007);
    part(.962,1.053,-2.495,.009,.013,.142,white);
    part(.949,.945,-2.514,.016,.023,.142,chrome,.006);
    // LED eyebrow and the two reflector chambers behind the smoked housing.
    face([[0.545,1.098],[0.915,1.098],[0.915,0.945],[0.791,0.895],
      [0.637,0.927]],-2.658,0.047,black);
    for (const x of [0.707,0.842]) {
      part(x,1.014,-2.662,0.121,0.092,0.016,chrome,0.007);
      part(x,1.014,-2.672,0.112,0.081,0.012,cups,0.005);
      mesh(body,new T.TorusGeometry(.034,.0045,6,24),chrome,x*side,1.014,-2.68);
      mesh(body,new T.SphereGeometry(.03,20,12),glass,x*side,1.014,-2.682).scale.z=.45;
      part(x,1.017,-2.696,.038,.009,.004,white);
      part(x,1.032,-2.693,.016,.003,.004,white);
    }
    face([[.56,.977],[.638,.973],[.77,.914],[.917,.954],[.913,.928],
      [.766,.875],[.635,.929],[.56,.929]],-2.673,.017,chrome,.003);
    part(0.764,1.098,-2.679,0.319,0.014,0.012,white);
    for(let k=0;k<9;k++)
      part(.655+k*.031,1.072,-2.683,.026,.007,.006,chrome);
    face([[.607,.38],[.749,.392],[.84,.456],[.739,.449],[.656,.418]],
      -2.655,.059,chrome,.005);
    part(0.876,0.951,-2.677,0.076,0.018,0.012,white).rotation.z=side*0.32;
    face([[0.739,0.736],[0.903,0.795],[0.903,0.489],[0.825,0.468]],
      -2.644,0.096,graphite,0.011);
    face([[.533,.745],[.716,.739],[.809,.465],[.764,.412],
      [.708,.58],[.642,.65]],-2.667,.034,chrome,.006);
    face([[.746,.716],[.907,.758],[.896,.604],[.79,.596]],
      -2.668,.032,black,.006);
    part(.836,.662,-2.68,.117,.076,.022,chrome,.01);
    part(.836,.662,-2.695,.099,.059,.014,glass,.006);
    part(.836,.67,-2.705,.077,.012,.006,white);
    for(let j=0;j<3;j++)
      part(.853,.57-j*.032,-2.66,.083-j*.012,.009,.016,graphite);
    // Outer seals and the relief at the base of the window.
    part(0.909,1.208,-0.482,0.064,0.026,2.395,black,0.011);
    part(0.927,1.188,-0.482,0.022,0.011,2.398,chrome);
    part(0.899,1.447,-0.286,0.024,0.469,0.012,graphite);
    part(0.884,1.449,0.605,0.025,0.477,0.026,black);
    part(0.948,0.891,2.498,0.047,0.445,0.132,reflector,0.023);
    // Rear lens. Running light surrounds a dark central reflector.
    part(0.847,0.896,2.556,0.221,0.489,0.163,black,0.043);
    part(0.847,0.896,2.627,0.201,0.459,0.044,reflector,0.02);
    part(0.847,0.9,2.651,0.174,0.414,0.016,graphite,0.007);
    part(0.847,0.899,2.661,0.155,0.245,0.014,reflector);
    part(0.847,0.899,2.671,0.111,0.184,0.01,redLens);
    for (const s of [-1,1]) {
      part(0.847+s*0.067,0.899,2.676,0.009,0.226,0.012,led);
      part(0.847,0.899+s*0.111,2.676,0.145,0.009,0.012,led);
      part(0.847,0.899+s*0.152,2.665,0.152,0.032,0.012,s<0 ? cups : redLens);
    }
    for (let i=0;i<8;i++) part(0.781+i*0.019,0.71,2.666,0.012,0.031,0.008,reflector);
    part(0.786,0.563,2.666,0.256,0.022,0.011,black);
    for (let i=0;i<11;i++) part(0.52+i*0.036,0.6,2.603,0.018,0.009,0.128,graphite);
    part(0.736,0.88,2.634,0.011,0.48,0.01,black);
    // Shut lines, sculpted handles, lower highlight and side steps.
    for (const z of [-1.111,-0.278,0.694,0.793])
      part(0.969,0.814,z,0.005,0.697,0.006,black);
    for (const z of [-0.439,0.523]) {
      part(0.981,1.059,z,0.012,0.062,0.177,graphite,0.006);
      part(0.994,1.067,z,0.04,0.036,0.192,chrome,0.017);
    }
    part(0.967,0.563,-0.081,0.012,0.038,1.982,graphite);
    part(0.976,0.574,-0.081,0.008,0.009,1.923,chrome);
    part(0.96,0.375,-0.083,0.16,0.085,2.09,chrome,0.04);
    part(0.961,0.414,-0.08,0.152,0.018,1.99,black,0.008);
    part(1.025,1.319,-1.316,0.155,0.012,0.01,white);
    part(0.971,1.043,-1.332,0.013,0.07,0.193,black);
    for (const y of [1.029,1.054]) part(0.981,y,-1.332,0.01,0.008,0.15,chrome);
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
          coords.push(side*(.961+weight*(x-.961)-.24*nose*nose),
            y-.41*nose*nose,z);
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
          [[.96,.465],[.968,.485],[.974,.55],[.978,.594],[.972,.623],[.969,.648],
           [.972,.714],[.977,.835],[.978,.928],[.976,.99],[.972,1.014],
           [.969,1.023],[.966,1.033]],blue);
      }
      const l=start<-2?.38:.008,r=end>2?.18:.008;
      stamping([[start+.002,0],[start+l,.98],[start+l+.03,1],[end-r-.03,1],[end-r,.98],[end-.002,0]],shoulder,blue);
      if(start>=-1.111 && end<.75)
        stamping([[start+.004,0],[start+.025,.75],[start+.062,1],[end-.055,1],[end-.021,.75],[end-.004,0]],
          [[.961,.491],[.969,.52],[.98,.581],[.98,.596],[.975,.613],[.965,.643]],blue);
    }
    // Edge of the hood and blade wipers with separate pivot arms.
    rail([side*.824,1.159,-2.48],[side*.857,1.212,-1.746],.005,black);
    rail([side*.41-.31,1.277,-1.702],[side*.41+.32,1.295,-1.679],.009,black);
    rail([side*.41+.235,1.24,-1.765],[side*.41,1.283,-1.701],.011,graphite);
    for (const z of [-.64,.41])
      for(let k=0;k<12;k++) box(side*1.008,.425,z+.031*k-.185,.061,.006,.012,graphite);
    // Raised running light within a dark recess and wraparound lens ribs.
    for(let k=0;k<6;k++) box(side*.973,.77+k*.05,2.51,.006,.012,.093,ruby);
    for(let k=0;k<5;k++) box(side*.847,.838+k*.03,2.678,.091,.005,.005,reflector);
    box(side*.863,.348,2.238,.115,.062,.55,black,.027);
  }
  // Petrol flap and pressed centre of tailgate.
  mesh(body,new T.TorusGeometry(.085,.004,6,40),graphite,-.978,1.045,2.148).rotation.y=Math.PI/2;
  mesh(body,new T.CylinderGeometry(.082,.082,.009,40),blue,-.978,1.045,2.148).rotation.z=Math.PI/2;
  box(0,1.128,2.63,1.434,.034,.025,blue,.012);
  box(0,.324,2.554,.42,.111,.199,black,.034);
  box(0,.279,2.681,.091,.085,.182,graphite,.008);
  box(0,.279,2.774,.068,.061,.004,black);
}
