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
    c.fillStyle = '#11202a';
    for (let i = 0; i < 350; i++) c.fillRect(rand() * 512, 125 - rand() * 15, rand() * 6, 19);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  const paint = (color, reflectivity) =>
    new T.MeshStandardMaterial({
      color,
      envMap: env,
      envMapIntensity: 0.65 + reflectivity,
      roughness: 0.205,
      metalness: Math.min(0.9, reflectivity * 2.4),
    });
  const blue = paint(0x0754a6, 0.215),
    chrome = paint(0xa8b6bf, 0.56),
    black = mat(0x101116),
    rubber = mat(0x19191b),
    led = flat(0xff3931);
  function box(x, y, z, w, h, d, m, r = 0, parent = body) {
    let g = cube;
    if (r) {
      // Round only the edge bands. Uniform subdivisions leave flat, chamfered corners.
      r = Math.min(r, w * 0.499, h * 0.499, d * 0.499);
      const n = 5;
      g = new T.BoxGeometry(2, 2, 2, n, n, n);
      const pos = g.attributes.position,
        normal = g.attributes.normal;
      const half = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
        point = new T.Vector3(),
        direction = new T.Vector3();
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i);
        direction.copy(point);
        for (const axis of ['x', 'y', 'z']) {
          direction[axis] =
            Math.sign(point[axis]) * Math.max(0, (Math.abs(point[axis]) * n - 1) / (n - 1));
          point[axis] = Math.sign(point[axis]) * half[axis];
        }
        direction.normalize();
        point.addScaledVector(direction, r);
        pos.setXYZ(i, point.x, point.y, point.z);
        normal.setXYZ(i, direction.x, direction.y, direction.z);
      }
    }
    let o = mesh(parent, g, m, x, y, z);
    if (!r) o.scale.set(w, h, d);
    return o;
  }
  box(0, 0.47, 0, 1.64, 0.38, 5.12, black, 0.09);
  shell({ box, body, blue, black, env, chrome, mesh });
  const upholstery = seats({ texture, mesh, box, combineParts, chrome, black });
  body.add(upholstery);
  box(0, 1.18, -1.92, 1.89, 0.15, 1.33, blue, 0.07);
  box(0, 1.231, -1.93, 0.73, 0.098, 1.21, blue, 0.047);
  for (const side of [-1, 1]) {
    const rib = box(0.47 * side, 1.236, -1.905, 0.105, 0.074, 1.255, blue, 0.036);
    rib.rotation.y = side * 0.14;
  }
  box(0, 1.745, -0.22, 1.8, 0.126, 1.98, blue, 0.062);
  box(0, 1.76, 0.782, 0.45, 0.042, 0.035, led);
  box(0, 1.21, 1.71, 1.83, 0.053, 1.76, black, 0.026);
  for (let j = 0; j < 18; j++) box(0, 1.24, 0.91 + j * 0.095, 1.77, 0.009, 0.012, rubber);
  box(0, 1.17, 2.585, 1.86, 0.055, 0.09, black, 0.025);
  box(0, 0.842, 2.602, 1.53, 0.565, 0.06, blue, 0.03);
  box(0, 1.075, 2.644, 0.34, 0.076, 0.04, black, 0.018);
  box(0, 0.45, 2.59, 1.97, 0.21, 0.21, chrome, 0.09);
  box(0, 0.5, 2.64, 0.66, 0.22, 0.145, black, 0.05);
  box(0, 0.57, 2.63, 1.94, 0.055, 0.15, black);
  box(0, 0.9, -2.62, 1.82, 0.43, 0.06, black);
  for (let j = 0; j < 3; j++) box(0, 0.79 + j * 0.12, -2.66, 1.11, 0.025, 0.04, chrome);
  function label(txt, w, h, y, z, bg, fg) {
    const map = texture(512, 100, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, 100);
      c.fillStyle = fg;
      c.font = 'bold 72px Arial';
      c.textAlign = 'center';
      c.fillText(txt, 256, 77, 490);
    });
    mesh(body, plane, new T.MeshBasicMaterial({ map, transparent: true }), 0, y, z).scale.set(w, h, 1);
  }
  label('A M A R O K', 1.15, 0.126, 0.713, 2.642, 'transparent', '#e5efff');
  coachwork({ mesh, texture, plane, body, box, chrome, black, flat, blue, led, rail });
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
  for (let s of [-1, 1]) {
    let o = mesh(
      body,
      plane,
      new T.MeshBasicMaterial({ map: badge, transparent: true }),
      0,
      0.91,
      s * 2.69,
    );
    o.rotation.y = s === 1 ? 0 : PI;
    o.scale.setScalar(0.205);
  }
  let wheels = [];
  for (let s of [-1, 1]) {
    box(0.923 * s, 1.225, 1.69, 0.07, 0.08, 1.82, blue, 0.034);
    box(0.84 * s, 1.482, 0.673, 0.156, 0.6, 0.2, blue, 0.07);
    box(1.024 * s, 1.31, -1.23, 0.255, 0.158, 0.166, black, 0.07);
    box(1.025 * s, 1.361, -1.235, 0.254, 0.077, 0.167, blue, 0.038);
    box(0.99 * s, 0.32, -0.08, 0.16, 0.08, 2.26, chrome, 0.04);
    for (let z of [0.55, -0.53]) {
      box(0.971 * s, 1.075, z, 0.041, 0.038, 0.196, chrome, 0.018);
      box(0.966 * s, 0.844, z + 0.22, 0.003, 0.65, 0.008, black);
    }
    for (let z of [-1.64, 1.47]) {
      const wheel = new T.Group();
      wheel.position.set(0.904 * s, 0.403, z);
      car.add(wheel);
      wheels.push(wheel);
      function cyl(radius, len, m, x) {
        mesh(wheel, new T.CylinderGeometry(radius, radius, len, 32), m, s * x).rotation.z = PI / 2;
      }
      cyl(0.403, 0.29, rubber, 0);
      cyl(0.274, 0.021, chrome, 0.15);
      cyl(0.249, 0.022, black, 0.154);
      cyl(0.205, 0.009, chrome, 0.165);
      cyl(0.187, 0.01, rubber, 0.167);
      cyl(0.086, 0.03, chrome, 0.166);
      for (const r of [0.284, 0.355, 0.371])
        mesh(
          wheel,
          new T.TorusGeometry(r, 0.004, 5, 40),
          r < 0.3 ? chrome : rubber,
          s * (r < 0.3 ? 0.153 : 0.14),
        ).rotation.y = PI / 2;
      mesh(
        wheel,
        new T.CircleGeometry(0.049, 24),
        new T.MeshBasicMaterial({ map: badge }),
        0.19 * s,
      ).rotation.y = (s * PI) / 2;
      for (let i = 0; i < 5; i++)
        for (let offset of [-0.06, 0.06])
          box(0.17 * s, 0, 0, 0.02, 0.48, 0.017, chrome, 0, wheel).rotation.x = (i * PI) / 5 + offset;
      for (let n = 0; n < 36; n++) {
        const a = (n * PI) / 18;
        box(0, 0.399 * cos(a), 0.399 * sin(a), 0.277, 0.011, 0.038, rubber, 0, wheel).rotation.x = a;
      }
      for (let n = 0; n < 6; n++) {
        const a = (n * PI) / 3;
        box(0.185 * s, 0.06 * cos(a), 0.06 * sin(a), 0.013, 0.016, 0.016, black, 0, wheel);
      }
      mesh(body, new T.TorusGeometry(0.462, 0.059, 6, 24, PI), black, 0.973 * s, 0.415, z).rotation.y =
        PI / 2;
    }
  }
  function rail(a, b, r, m) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      d = v.clone().sub(u);
    const o = mesh(body, new T.CylinderGeometry(r, r, d.length(), 12), m);
    o.position.copy(u.add(v).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  }
  const trim = paint(0x232a32, 0.14);
  for (let side of [-1, 1]) {
    const xx = side * 0.813;
    rail([xx, 1.24, 1.03], [xx * 0.91, 1.708, 0.96], 0.047, trim);
    rail([xx, 1.24, 1.69], [xx * 0.91, 1.708, 0.96], 0.043, trim);
    box(xx, 1.256, 1.42, 0.155, 0.055, 0.91, black, 0.025);
    box(0.86 * side, 0.397, 2.672, 0.179, 0.034, 0.04, red, 0.01);
    box(0.83 * side, 0.313, 1.989, 0.29, 0.34, 0.045, black, 0.02);
    box(0.77 * side, 1.829, -0.19, 0.054, 0.047, 1.59, trim, 0.022);
  }
  rail([-0.757, 1.71, 0.96], [0.757, 1.71, 0.96], 0.048, trim);
  box(0, 1.711, 1.008, 0.41, 0.032, 0.011, led);
  box(0, 0.622, 2.643, 1.43, 0.012, 0.01, trim);
  box(0, 1.165, 2.643, 1.52, 0.018, 0.017, trim);
  // Combine static parts in local space. Wheels and suspension still move separately.
  function combineParts(group) {
    const sets = new Map();
    for (const part of group.children) {
      if (!part.isMesh || part.material.transparent) continue;
      if (!sets.has(part.material)) sets.set(part.material, []);
      sets.get(part.material).push(part);
    }
    for (const [material, parts] of sets) {
      if (parts.length < 2) continue;
      const data = { position: [], normal: [], uv: [] },
        indices = [];
      for (const part of parts) {
        part.updateMatrix();
        const geo = part.geometry.clone().applyMatrix4(part.matrix);
        const base = data.position.length / 3;
        for (const key in data) data[key].push(...geo.attributes[key].array);
        for (let j = 0; j < (geo.index?.count ?? geo.attributes.position.count); j++) {
          indices.push(base + (geo.index ? geo.index.getX(j) : j));
        }
        group.remove(part);
        geo.dispose();
      }
      const joined = new T.BufferGeometry();
      for (const key in data)
        joined.setAttribute(key, new T.Float32BufferAttribute(data[key], key === 'uv' ? 2 : 3));
      joined.setIndex(indices);
      mesh(group, joined, material);
    }
  }
  combineParts(body);
  wheels.forEach(combineParts);
  const shadow = texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
    g.addColorStop(0, '#06050be8');
    g.addColorStop(0.59, '#070711bd');
    g.addColorStop(1, '#0000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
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
  function lamps(vehicle) {
    const light = new T.SpriteMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    for (const side of [-1, 1]) {
      const lamp = new T.Sprite(light);
      lamp.position.set(side * 0.857, 0.92, 2.723);
      lamp.scale.set(0.71, 0.97, 1);
      vehicle.add(lamp);
    }
    return light;
  }
  const playerLight = lamps(car),
    foeLight = lamps(opponent);
  function finishPaint(material) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 localPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n localPos=position;',
        );
      shader.fragmentShader =
        'varying vec3 localPos;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
   float h=localPos.y;
   float edge=1.-abs(dot(normal,normalize(vViewPosition)));
   float band=smoothstep(.8,1.25,h);
   float glint=pow(max(0.,1.-abs(h-1.125)*14.),3.);
   outgoingLight*=.49+band*.61;
   outgoingLight+=vec3(.36,.51,.68)*glint*.22+vec3(.9,.55,.3)*pow(edge,3.)*.54;
   #include <opaque_fragment>
  `,
        );
    };
  }
  finishPaint(blue);
  finishPaint(copper);

  function position(p) {
    const { x, s, yaw, heave, pitch, roll, foe, foeSpeed, braking } = p;
    const { road, hill, grade, slope, spawns } = p.track;
    const urban = p.track.urban;
    car.position.set(x, urban ? p.track.height(x, s) : hill(s), -s);
    car.rotation.set(
      urban ? p.track.gradient(x, s, yaw) : grade(s) * cos(yaw),
      -yaw,
      urban ? p.track.gradient(x, s, yaw + PI / 2) : 0,
      'YXZ',
    );
    for (const wheel of wheels) {
      wheel.rotation.set(p.wheelSpin || 0, wheel.position.z < 0 ? -(p.wheelAngle || 0) : 0, 0, 'YXZ');
    }
    function pavement(z) {
      const a = Math.floor(z / 3) * 3;
      return hill(a) + ((hill(a + 3) - hill(a)) * (z - a)) / 3;
    }
    function wheelContact() {
      const cs = cos(yaw),
        sn = sin(yaw),
        rise = grade(s) * cs;
      let nose = 0,
        back = 0,
        left = 0,
        right = 0;
      for (const w of wheels) {
        const wx = w.position.x,
          wz = w.position.z;
        const z = s - wz * cs - wx * sn;
        const distance = urban ? 0 : abs(x + wx * cs - wz * sn - road(z));
        const rough = clamp((distance - 4.62) * 2, 0, 1);
        const ripple = 0.0021 * sin(z * 2.3) + rough * (0.019 * sin(z * 4.5) + 0.009 * sin(z * 12.3));
        const h = urban ? ripple : pavement(z) - hill(s) + wz * rise + ripple;
        w.position.y = 0.404 + h;
        if (wz < 0) nose += h;
        else back += h;
        if (wx < 0) left += h;
        else right += h;
      }
      body.position.y = (nose + back) * 0.25 + heave;
      body.rotation.x = pitch + (nose - back) / 6.22;
      body.rotation.z = roll + (right - left) / 3.616;
    }

    wheelContact();
    playerLight.opacity = braking ? 0.99 : 0.42;
    foeLight.opacity = foeSpeed > 25 ? 0.77 : 0.33;
    led.color.set(braking ? 0xffb197 : 0xff2415);

    opponent.visible = p.racing && abs(foe - s) < 280;
    if (opponent.visible) {
      opponent.position.set(road(foe) + spawns.rival.offset, hill(foe) + 0.018, -foe);
      opponent.rotation.set(grade(foe) * cos(Math.atan(slope(foe))), -Math.atan(slope(foe)), 0, 'YXZ');
      rear.color.set(
        foeSpeed > 27 && abs(slope(foe + 58) - slope(foe + 8)) > 0.27 ? 0xffaa85 : 0xe6150a,
      );
      for (const child of opponent.children)
        if (child.isGroup && child.position.y > 0.3) child.rotation.x = -foe / 0.403;
    }
  }
  return {
    blue,
    led,
    wheels,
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
