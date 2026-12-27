import { height } from '../maps/network.js';
// Facades are interpretations, oriented to the street grid. The XY coordinates
// below are local metres, with north becoming negative Z in the renderer.
export function landmarks(w, track, panorama) {
  const T = THREE,
    { scene, mesh, cube } = w;
  const stone = 0xe6c790,
    white = 0xf2e1bd,
    black = 0x213342,
    tile = 0x973e29;
  const unit = new T.CylinderGeometry(0.5, 0.5, 1, 20);
  const roof = new T.ConeGeometry(0.5, 1, 16);
  const rock = new T.DodecahedronGeometry(0.5, 1);
  const groups = [];
  function site(x, s, yaw = 0) {
    const root = new T.Group();
    root.position.set(x, height(x, s), -s);
    root.rotation.y = yaw;
    const parts = new Map();
    groups.push(root);
    scene.add(root);
    function add(x, y, z, a, b, c, col, shape = cube, angle = 0) {
      if (!parts.has(shape)) parts.set(shape, []);
      const o = new T.Object3D();
      o.position.set(x, y, z);
      o.scale.set(a, b, c);
      o.rotation.z = angle;
      o.updateMatrix();
      parts.get(shape).push([o.matrix, col]);
    }
    add.finish = () => {
      for (const [shape, objects] of parts) {
        const batch = new T.InstancedMesh(shape, new T.MeshLambertMaterial(), objects.length);
        objects.forEach(([m, col], i) => {
          batch.setMatrixAt(i, m);
          batch.setColorAt(i, new T.Color(col));
        });
        root.add(batch);
      }
    };
    return add;
  }
  const castle = site(-65, -1333, -0.04);
  castle(0, 2, 0, 32, 14, 13, stone);
  for (let i = -13; i <= 13; i += 2) {
    castle(i, 9.7, 5, 1.1, 1.6, 3, white);
    if (Math.abs(i) > 3) castle(i, 5, 6.57, 1.1, 2.7, 0.25, black);
  }
  castle(0, 4, 6.65, 5, 8, 0.35, 0x413125);
  for (const sign of [-1, 1]) {
    const x = 14 * sign;
    castle(x, 4, 5, 7, 18, 7, stone, unit);
    castle(x, 12.7, 5, 7.8, 0.85, 7.8, white, unit);
    for (let k = 0; k < 12; k++)
      castle(x + 3.2 * Math.cos(k * 0.524), 13.8, 5 + 3.2 * Math.sin(k * 0.524), 1, 1.6, 1, stone);
    castle(x, 8, 8.48, 0.95, 2.8, 0.21, black);
  }
  for (const x of [-14, 14]) {
    castle(x, 3.2, 8.47, 0.95, 2.8, 0.21, black);
    castle(x, 10, 5, 7.35, 0.38, 7.35, white, unit);
  }
  for (let j = 0; j <= 24; j++) {
    const a = (j * Math.PI) / 24;
    castle(3 * Math.cos(a), 5 + 3 * Math.sin(a), 6.92, 0.45, 0.64, 0.47, white, cube, a - Math.PI / 2);
  }
  for (let i = -5; i <= 5; i++) {
    castle(i * 2, 9, 6.62, 2, 0.45, 0.45, white);
    if (Math.abs(i) >= 2) castle(i * 2, 1.8, 6.6, 1.1, 2, 0.19, black);
  }
  // Masonry courses, recessed window surrounds and tower corbels.
  for (const y of [0.5, 7.4, 8.7]) castle(0, y, 6.53, 31, 0.25, 0.38, white);
  for (const side of [-1, 1]) {
    for (const y of [3.2, 8]) {
      const x = side * 14;
      castle(x, y - 1.48, 8.51, 1.55, 0.22, 0.45, white);
      for (const dx of [-0.6, 0.6]) castle(x + dx, y, 8.5, 0.16, 2.9, 0.26, white);
      for (let j = 0; j <= 10; j++) {
        const a = j * Math.PI / 10;
        castle(x + 0.6 * Math.cos(a), y + 1.4 + 0.6 * Math.sin(a), 8.5,
          0.22, 0.23, 0.26, white, cube, a);
      }
    }
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8;
      castle(side * 14 + 3.55 * Math.cos(a), 12, 5 + 3.55 * Math.sin(a), 0.48, 0.75, 0.48, white);
    }
  }
  castle.finish();
  const hall = site(16, -200, Math.PI - 0.447);
  hall(0, 5, 0, 48, 15, 20, stone);
  hall(0, 13, 0, 49, 1, 21, white);
  hall(0, 16, 0, 13, 9, 10, stone);
  hall(0, 22, 0, 14, 6, 12, 0x485751, roof);
  for (let i = -5; i <= 5; i++) {
    hall(i * 4.25, 4, 10, 1, 11, 1, white, unit);
    hall(i * 4.25, 10.4, 10, 1.5, 1.2, 1.5, white);
    if (i < 5) for (const y of [2, 8]) hall(i * 4.25 + 2.1, y, 10, 2.35, 4, 0.4, black);
  }
  hall.finish();
  const church = site(80, -174, Math.PI - 0.447);
  church(0, 5, 0, 17, 15, 24, white);
  church(0, 4, 12, 5, 9, 0.42, black);
  for (const x of [-6, 6]) {
    church(x, 11, 8, 5, 24, 6, stone);
    church(x, 18, 11, 2, 5, 0.3, black);
    church(x, 27, 8, 6, 9, 6, 0x58645d, roof);
    church(x, 32, 8, 0.34, 3, 0.34, black);
    church(x, 32.6, 8, 2, 0.3, 0.3, black);
  }
  church.finish();
  const plaza = site(14, -71);
  plaza(0, 0.25, 0, 18, 1, 18, 0x947968, unit);
  plaza(0, 2, 0, 5, 4, 5, 0xb19579);
  plaza(0, 5, 0, 2, 4, 2, 0x4e5143, unit);
  for (let i = 0; i < 20; i++) {
    const x = Math.cos(i * Math.PI * 0.1) * 41,
      s = Math.sin(i * Math.PI * 0.1) * 41,
      y = height(x + 14, s - 71) - height(14, -71);
    plaza(x, y + 2.3, -s, 0.16, 4.7, 0.16, black, unit);
    plaza(x, y + 4.8, -s, 0.69, 0.79, 0.69, white, rock);
  }
  plaza.finish();
  for (const [x, s] of [
    [-1591, -93],
    [1570, -569],

  ]) {
    const cross = site(x, s);
    cross(0, 10, 0, 1.6, 24, 1.5, white);
    cross(0, 16, 0, 13, 1.7, 1.5, white);
    cross.finish();
  }
  for (const [x, s] of [
    [-2883, 2052],
    [-2953, -2989],
  ]) {
    const stack = site(x, s);
    stack(0, 0, 0, 23, 11, 18, 0x796659, rock);
    stack(0, 8, 0, 9, 9, 7, 0x867365, rock, 0.62);
    stack.finish();
  }
  const station = site(37, 1905, Math.PI - 0.447);
  station(0, 3, 0, 67, 9, 16, stone);
  station(0, 8.5, 0, 69, 2.8, 18, tile, roof);
  station(0, 5, 11, 64, 0.55, 9, 0x424844);
  for (let i = -7; i <= 7; i++) {
    station(i * 4, 2, 8, 1.7, 4, 0.3, black);
    station(i * 4, 2, 14, 0.2, 6, 0.2, black);
  }
  station.finish();
  // The travel point is the access road, not the summit.
  const access = site(2023, -5062, -1.12);
  for (const x of [-1.35, 1.35]) access(x, 1, 0, 0.16, 3.6, 0.16, 0x49372c);
  access(0, 2.45, 0, 3.6, 1.35, 0.16, 0x49372c);
  access.finish();
  const sign = w.texture(768, 288, (c) => {
    c.fillStyle = '#613b25';
    c.fillRect(0, 0, 768, 288);
    c.strokeStyle = c.fillStyle = '#fff7dc';
    c.lineWidth = 6;
    c.strokeRect(14, 14, 740, 260);
    c.textAlign = 'center';
    c.font = 'bold 52px Arial';
    c.fillText('ACCESO', 384, 102);
    c.font = 'bold 72px Arial';
    c.fillText('Cristo de las Sierras', 384, 207, 684);
  });
  mesh(groups.at(-1), new T.PlaneGeometry(3.58, 1.33),
    new T.MeshBasicMaterial({ map: sign }), 0, 2.45, 0.085);
  const reservoir = track.areas.find((a) => a[0] === 1 && a.includes(739) && a.includes(-1670));
  const shape = new T.Shape();
  for (let i = 1; i < reservoir.length; i += 2)
    shape[i === 1 ? 'moveTo' : 'lineTo'](reservoir[i], reservoir[i + 1]);
  const time = { value: 0 };
  const surface = new T.ShaderMaterial({
    uniforms: { time, lake: { value: panorama } },
    side: T.DoubleSide,
    vertexShader:
      'varying vec3 point;void main(){point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;uniform sampler2D lake;varying vec3 point;
 void main(){
 vec3 d=normalize(point-cameraPosition);
 float ripple=.017*sin(point.x*2.+sin(point.z*2.+time)+time)+.009*cos(point.z*9.-time);
 vec3 refl=texture2D(lake,vec2(.5+atan(d.x,-d.z)/3.14159,.15+abs(d.y)*.8+ripple)).rgb;
 float fresnel=pow(1.-clamp(abs(d.y)+ripple,0.,1.),4.);
 float r=distance(point.xz,vec2(616.,1860.));
 float foam=(1.-smoothstep(2.,12.,r))*(.28+.12*sin(4.*r-time*5.));
 gl_FragColor=vec4(mix(vec3(.075,.24,.25),refl,.21+.58*fresnel)+ripple+foam,1.);
 }`,
  });
  const lake = mesh(
    scene,
    new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, -3.3, 0),
    surface,
  );
  const seeds = new T.BufferGeometry();
  seeds.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 6000 }, w.rand), 3));
  const plume = new T.Points(
    seeds,
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;void main(){
 float t=fract(position.x+time*.31),a=position.y*6.283;
 vec3 p=vec3(cos(a),0.,sin(a))*t*(.48+6.*position.z);
 p.x+=t*t*4.;p.y=(19.-10.*position.z)*4.*t*(1.-t);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(770./-mv.z,1.,28.);}`,
      fragmentShader:
        'void main(){gl_FragColor=vec4(1.,.98,.93,.48*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}',
    }),
  );
  seeds.boundingSphere = new T.Sphere(new T.Vector3(2, 9, 0), 16);
  plume.position.set(616, -3.3, 1860);
  scene.add(plume);
  // North bank endpoints from the same local OSM polygon as the water.
  const span = Math.hypot(739 - 477, 1670 - 1636);
  const dam = site(608, -1653, -Math.atan2(34, 262));
  const deck = -2.05 - height(608, -1653);
  dam(0, deck - 3, 0, span, 6, 4, 0x948b80);
  dam(0, deck, 0, span, 0.24, 4.4, 0xc4b6a2);
  for (const z of [-1.91, 1.91]) {
    for (const h of [0.58, 1.12]) dam(0, deck + h, z, span, 0.085, 0.085, black);
    for (let j = 0; j <= 88; j++) {
      const x = span * (j / 88 - 0.5);
      dam(x, deck + 0.6, z, 0.12, 1.16, 0.12, black);
      if (j % 4 === 0) dam(x, deck - 2.9, z, 0.65, 5.8, 0.64, 0x796f65);
    }
  }
  dam.finish();
  return (p) => {
    time.value = p.trafficTime;
    for (const root of groups)
      root.visible = Math.hypot(root.position.x - p.x, root.position.z + p.s) < 450;
  };
}
