import { obstacle } from '../vehicle/contact.js';
import { reservoirReflection } from './reservoirReflection.js';
import { ripples } from './ripples.js';
import { atmosphere } from './atmosphere.js';
import { height } from '../maps/network.js';
// Facades are interpretations, oriented to the street grid. The XY coordinates
// below are local metres, with north becoming negative Z in the renderer.
export function landmarks(w, track, panorama, solids=[]) {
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
    const east=x,north=s,dx=Math.cos(yaw),ds=Math.sin(yaw);
    const root = new T.Group();
    root.position.set(x, height(x, s), -s);
    root.rotation.y = yaw;
    const parts = new Map();
    groups.push(root);
    scene.add(root);
    function add(x, y, z, a, b, c, col, shape = cube, angle = 0) {
      if(y-b/2<1.6 && y+b/2>.45 && !angle && a<100 && c<100 && Math.min(a,c)>.12)
        solids.push(obstacle(east+dx*x+ds*z,north+ds*x-dx*z,dx,ds,a,c));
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
  const waves=ripples();
  const surface = new T.ShaderMaterial({
    uniforms: { time, waves:{value:waves}, lake: { value: panorama } },
    side: T.DoubleSide,
    vertexShader:
      'varying vec4 bankCoord;uniform mat4 bankMatrix;varying vec3 point;void main(){bankCoord=bankMatrix*vec4(position,1.);point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time;uniform sampler2D lake,waves;
 uniform sampler2D bankImage;
 uniform float bankWeight;
 varying vec4 bankCoord;
 varying vec3 point;
 ${atmosphere}
 void main(){
   vec3 ray=point-cameraPosition;
   float dist=max(.01,length(ray));
   vec3 eye=ray/dist;
   vec2 p=point.xz;
   float r=distance(p,vec2(616.,1860.));
   vec2 drift=vec2(.074,.043)*time;
   vec2 swell=texture2D(waves,p*.034+drift*.31).rg-.5;
   vec2 chop=texture2D(waves,vec2(p.y,-p.x)*.109+drift).rg-.5;
   vec2 fine=texture2D(waves,p*.327+drift*1.91).rg-.5;
   float wind=sin(dot(p,vec2(.048,.037))+time*.45+2.*swell.x);
   vec2 slope=.149*swell+.122*vec2(-chop.y,chop.x)+.085*fine;
   slope*=.79+.19*wind;
   vec2 radial=(p-vec2(616.,1860.))/max(.01,r);
   slope+=.064*radial*cos(r*3.9-time*5.6)*exp(-.105*r);
   vec3 normal=normalize(vec3(slope.x,1.,slope.y));
   vec3 refl=reflect(eye,normal);
   vec3 sky=skyLight(lake,refl);
   // Keep the bank reflection below the sky, with a soft waterline.
   float u=fract(.515+atan(refl.x,-refl.z)*.15915494);
   vec3 shore=texture2D(lake,vec2(u,.165+.92*clamp(refl.y,0.,.16))).rgb;
   sky=mix(shore*vec3(.61,.73,.87)+vec3(.09,.137,.175),sky,smoothstep(.04,.17,refl.y));
   if(bankWeight>.0 && bankCoord.w>.01) {
     vec2 uv=.5+.5*bankCoord.xy/bankCoord.w+slope*vec2(.22,.43);
     vec2 border=min(uv,1.-uv);
     float edge=smoothstep(.0,.055,min(border.x,border.y));
     vec4 reflection=texture2D(bankImage,clamp(uv,.002,.998));
     vec3 mapped=sqrt(max(vec3(.0),reflection.rgb/max(.01,reflection.a)));
     sky=mix(sky,mapped,edge*reflection.a*.87);
   }
   float fresnel=.035+.965*pow(1.-clamp(dot(-eye,normal),0.,1.),5.);
   vec3 deep=mix(vec3(.067,.184,.211),vec3(.117,.243,.261),.5+.5*wind);
   vec3 col=mix(deep,sky,.18+.57*fresnel);
   float sun=max(0.,dot(refl,sunDir));
   col+=vec3(1.,.82,.58)*(.56*pow(sun,220.)+.09*pow(sun,24.));
   float foam=(1.-smoothstep(2.,12.,r+wind))*(.34+.14*sin(r*4.-time*5.+chop.x));
   col=mix(col,vec3(.94,.97,.94),foam);
   gl_FragColor=vec4(mix(col,vec3(.64,.68,.67),.39*smoothstep(110.,410.,dist)),1.);
 }`,
  });
  const lake = mesh(
    scene,
    new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, -3.3, 0),
    surface,
  );
  const reflection=reservoirReflection(lake,-3.3);
  const seeds = new T.BufferGeometry();
  seeds.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 6000 }, w.rand), 3));
  const plume = new T.Points(
    seeds,
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time; varying float opacity;void main(){
 float t=fract(position.x+time*.31),a=position.y*6.283;
 float spread=.53+position.z*6.8;
 vec3 p=vec3(cos(a),0.,sin(a))*t*spread;
 p.x+=sin(time*2.6+position.y*13.)*t*.56;
 opacity=.036+.16*position.z;
 p.x+=t*t*4.;p.y=(18.+1.2*sin(a*11.)-10.*position.z)*4.*t*(1.-t);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(558./-mv.z,1.,28.);}`,
      fragmentShader:
        'varying float opacity;void main(){gl_FragColor=vec4(.92,.94,.96,opacity*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}',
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
  // Fill the strip between the terrain grid and the mapped water edge.
  // The polygon runs counterclockwise in east/north. Skip the concrete dam.
  const banks=new Map();
  const stoneMesh=new T.IcosahedronGeometry(.5,0);
  const stalk=new T.ConeGeometry(.5,1,4);
  function sector(x,s) {
    const e=Math.round(x/128)*128,n=Math.round(s/128)*128;
    const key=e+','+n;
    if(!banks.has(key)) banks.set(key,{e,n,bank:site(e,n),waterY:-3.3-height(e,n)});
    return banks.get(key);
  }
  const granite=[0x605a50,0x85796a,0x726c60,0x564e46];
  for(let i=5;i<reservoir.length;i+=2) {
    const x=reservoir[i],s=reservoir[i+1];
    const j=i+2<reservoir.length?i+2:1;
    const dx=reservoir[j]-x,ds=reservoir[j+1]-s;
    const length=Math.hypot(dx,ds);
    if(length<.1) continue;
    const n=Math.ceil(length/1.65);
    for(let k=0;k<n;k++){
      const t=(k+.5)/n, east=x+dx*t, north=s+ds*t;
      const variation=.5+.5*Math.sin(7.83*east+9.37*north);
      const r=1.05+variation*.91;
      const {bank,e,n:origin,waterY}=sector(east,north);
      const lx=east-e, lz=origin-north;
      bank(lx,waterY-.19,lz,2*r,.94+variation,1.78*r,granite[(i+k)%4],stoneMesh,variation*.37);
      if(variation<.71 || i%5===0) continue;
      // Reed clusters slope toward the water. Avoid the dam and promenade.
      for(let q=0;q<5;q++){
        const f=q*.17-.34;
        const h=.57+.42*Math.cos(2.41*q+i);
        bank(lx+(dx*f-ds*1.29)/length,waterY+h*.41,lz-(ds*f+dx*1.29)/length,
          .091,h+.23,.075,q%2?0x737443:0x99905c,stalk,f*.63);
      }
    }
  }
  for(const {bank} of banks.values()) bank.finish();

  function animate(p) {
    reflection.update(p);
    time.value = p.trafficTime || 0;
    for (const root of groups)
      root.visible = Math.hypot(root.position.x - p.x, root.position.z + p.s) < 450;
  }
  animate.dispose=()=>{
    reflection.dispose();
    waves.dispose();
    for(const group of groups){
      group.removeFromParent();
      for(const item of group.children) {
        if(item.isInstancedMesh) item.dispose();
        if(item.material.map) item.material.map.dispose();
        item.material.dispose();
        if(!item.isInstancedMesh) item.geometry.dispose();
      }
    }
    for(const g of [unit,roof,rock,stoneMesh,stalk,lake.geometry,seeds]) g.dispose();
    lake.removeFromParent();
    plume.removeFromParent();
    surface.dispose();
    plume.material.dispose();
  };
  return animate;
}
