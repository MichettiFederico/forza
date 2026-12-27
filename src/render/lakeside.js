// One panorama for the sky and the reflected shoreline. The local geometry
// stays in world space so waves, docks and the fountain share a waterline.
export function lakeside({ track, scene, cam, mesh, rand, strip, grass, batch, cube, grove, texture }) {
  const T = THREE,
    { road, hill, slope } = track;
  const lake = new T.TextureLoader().load(new URL('./lago.webp', import.meta.url).href);
  lake.wrapS = T.MirroredRepeatWrapping;
  const jet = new T.Vector2(road(73) + 31, -73);
  const uniforms = { lake: { value: lake }, time: { value: 0 }, jet: { value: jet } };
  const shader = (fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader:
        `uniform sampler2D lake; uniform float time;uniform vec2 jet;
 varying vec3 world;
 vec3 horizon(vec3 d){
 vec2 uv=vec2(.5+atan(d.x,-d.z)/3.14159,.147+asin(clamp(d.y,-1.,1.))*.79);
 return texture2D(lake,uv).rgb;}` + fragmentShader,
    });
  const sky = mesh(
    scene,
    new T.SphereGeometry(386, 48, 24),
    shader(`
 void main(){gl_FragColor=vec4(horizon(normalize(world-cameraPosition)),1.);}`),
  );
  sky.material.map = lake;
  sky.renderOrder = 10;
  sky.onBeforeRender = () => {
    sky.position.copy(cam.position);
    sky.updateMatrixWorld(true);
  };
  sky.frustumCulled = false;
  const water = mesh(
    scene,
    new T.PlaneGeometry(840, 840).rotateX(-Math.PI / 2),
    shader(`
 void main(){
 vec3 eye=normalize(world-cameraPosition);
 float dist=length(world-cameraPosition);
 vec2 p=world.xz;
 float r=distance(p,jet);
 float wind=sin(dot(p,vec2(1.4,3.1))+time*.92);
 float w=sin(p.y*6.+wind+time*1.3)+.6*sin(p.x*3.+p.y*10.-time*1.95+wind);
 float f=sin(p.x*4.6-p.y*23.+time*2.7+3.*wind)*.45;
 float wave=(w+f)*.029/(1.+.009*dist)+.037*sin(6.*r-time*5.)*exp(-.16*r);
 vec3 dir=normalize(vec3(eye.x+.8*wave,-eye.y+wave,eye.z));
 // Schlick-style Fresnel: darker water when looking down, stronger sky reflection at grazing angles.
 float fresnel=.025+.975*pow(1.-clamp(-eye.y,0.,1.),5.);
 vec3 waterTint=mix(vec3(.085,.23,.22),vec3(.15,.32,.30),.5+.5*wind);
 vec3 col=mix(waterTint,horizon(dir),.18+.77*fresnel);
 float shine=pow(max(dot(dir,normalize(vec3(.43,.29,-.9))),0.),70.);
 col+=vec3(1.,.84,.63)*shine*max(0.,wave*12.)*(1.-smoothstep(90.,260.,dist));
 col+=vec3(.65)*(1.-smoothstep(0.,5.,r+wind+.6*w));
 gl_FragColor=vec4(mix(col,vec3(.47,.56,.64),smoothstep(175.,362.,dist)),1.);}`),
  );
  water.onBeforeRender = () => {
    water.position.z = cam.position.z;
    water.updateMatrixWorld(true);
  };
  water.frustumCulled = false;
  water.renderOrder = 9;
  // Ballistic spray with wind drift. All droplets are evaluated on the GPU.
  const seeds = new T.BufferGeometry();
  seeds.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 9000 }, rand), 3));
  const spray = new T.Points(
    seeds,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float fade;
 void main(){
 float t=fract(position.x+time*.31);
 float a=position.y*6.283;
 float h=(12.+4.*fract(position.y*34.))*(1.-.85*pow(position.z,4.));
 vec3 p=vec3(cos(a),0.,sin(a))*t*(.35+5.*position.z);
 p.x+=t*t*(4.+sin(time+a*.03));p.y=h*4.*t*(1.-t);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((184.+t*430.)/-mv.z,1.,42.);
 fade=(.65-.54*t)*(.35+.65*position.z);}`,
      fragmentShader: `varying float fade;void main(){float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(1.,.97,.9,fade*(1.-smoothstep(.05,.5,d)));}`,
    }),
  );
  spray.position.set(jet.x, 0, jet.y);
  seeds.boundingSphere = new T.Sphere(new T.Vector3(), 18);
  scene.add(spray);
  const mat = (color) => new T.MeshLambertMaterial({ color });
  const stone = mat(0x93877a),
    steel = mat(0x778186),
    path = mat(0xc7b499),
    wood = mat(0x965d3b);
  const sign = texture(768, 228, (c) => {
    c.fillStyle = '#114742';
    c.fillRect(0, 0, 768, 228);
    c.strokeStyle = '#faf3dc';
    c.lineWidth = 6;
    c.strokeRect(10, 10, 748, 208);
    c.fillStyle = '#fff9ed';
    c.textAlign = 'center';
    c.font = 'bold 76px Arial';
    c.fillText('Dique del Fuerte', 384, 104);
    c.font = 'bold 48px Arial';
    c.fillText('T A N D I L', 384, 180);
  });
  const board = new T.MeshBasicMaterial({ map: sign });
  const orange = mat(0xff5022);
  function sector(a, b) {
    const trees = [],
      rocks = [],
      tufts = [],
      metal = [],
      walls = [],
      planks = [],
      floats = [];
    const dam = a >= 900 && a < 1200;
    if (a >= 0 && a % 300 === 0) {
      const s = a + 92,
        x = road(s) + 58 + rand() * 11;
      const hull = mesh(scene, new T.SphereGeometry(1, 16, 8), mat(0xfaf5eb), x, 0.17, -s);
      hull.scale.set(3.65, 0.53, 1.23);
      metal.push([x, 5 - hill(s), -s, 0.09, 9.6, 0.09]);
      const sail = new T.BufferGeometry();
      sail.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [0, 9.6, 0, -3.24, 1, 0, 0, 1, 0, 0.18, 1.2, 0, 2.52, 1.2, 0, 0.18, 8.2, 0],
          3,
        ),
      );
      const cloth = new T.MeshBasicMaterial({
        color: a % 600 ? 0xe3d9bf : 0xfff5de,
        side: T.DoubleSide,
      });
      mesh(scene, sail, cloth, x, 0, -s);
    }
    strip(a, b, -5.6, -4.9, 0, 0, stone);
    strip(a, b, 4.9, 5.6, 0, 0, stone);
    strip(a, b, -9, -5.6, 0, 0, grass, 1);
    strip(a, b, -89, -9, 27, 0, grass, 8);
    strip(a, b, 5.6, 7.5, 0, 0, grass);
    strip(a, b, 7.5, 9.5, 0.06, 0.06, path);
    strip(a, b, 9.5, dam ? 9.6 : 19, 0.06, -10, dam ? stone : grass);
    for (let s = a; s < b; s += 3) {
      const x = road(s),
        k = slope(s),
        angle = -Math.atan(k);
      if (rand() < 0.38) rocks.push([x - 8.8 - rand(), 0, -s, 0.45 + rand()]);
      for (let j = 0; j < 2; j++) {
        const d = rand() * 47,
          h = 7 + rand() * 14;
        trees.push([x - 9 - d, h * 0.48 + (d * 27) / 80, -s, h, h]);
        tufts.push([x - 6 - rand() * 2, 0.21, -s, 1.2, 0.58]);
      }
      if (!dam && s > 130 && Math.sin(s * 0.026) > 0.45 && rand() < 0.32) {
        const h = 6 + rand() * 7;
        trees.push([x + 7.9, h * 0.5, -s, h, h]);
      }
      metal.push([x + 9.35, 0.51, -s, 0.085, 1.03, 0.085]);
      for (const y of [0.45, 0.98])
        metal.push([x + 9.35 + 1.5 * k, y, -s - 1.5, 0.073, 0.066, 3.14 * Math.hypot(1, k), angle]);
      if (dam) walls.push([x + 9.33, -4, -s, 0.48, 8.68, 3.25, angle]);
      if (s % 30 === 0) floats.push([x + 25, -hill(s) + 0.1, -s, 0.31, 0.42, 0.31]);
      if (s === 27 || s === 1305) {
        mesh(scene, new T.PlaneGeometry(5.1, 1.51), board, x - 7.75, hill(s) + 2.7, -s);
        for (const dx of [-1.9, 1.9]) metal.push([x - 7.75 + dx, 1, -s - 0.1, 0.12, 2.2, 0.12]);
      }
      if (s >= 0 && s % 450 === 0 && !dam) {
        const base = road(s) + track.costa(s) + 5;
        planks.push([base, 0.52 - hill(s), -s, 12, 0.24, 2.5]);
        for (let j = 0; j < 6; j++)
          for (let side of [-1, 1]) {
            const z = -s + side * 1.13;
            planks.push([base - 5 + 2 * j, 0.25 - hill(-z), z, 0.16, 1.96, 0.16]);
          }
      }
    }
    grove(trees, rocks, tufts);
    for (const [m, list] of [
      [steel, metal],
      [stone, walls],
      [wood, planks],
      [orange, floats],
    ])
      if (list.length) batch(cube, m, list);
  }
  sector.update = (p) => {
    uniforms.time.value = p.trafficTime;
  };
  return sector;
}
