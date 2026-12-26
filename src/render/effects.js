import { clamp, $ } from '../core/state.js';
const T = THREE,
  { min, max, cos, sin, abs, PI } = Math;
export function effects(w, vehicleModel, renderer, p) {
  const { scene, cam, mesh, texture, plane, flat, canopy, rand } = w;
  const { env, car, opponent, badge, box, combineParts } = vehicleModel;
  const { road, hill, grade, slope } = p.track;
  const wet = Boolean(p.track.bioma.lluvia);
  const cockpit = $('cab'),
    glassLayer = $('drops'),
    windshield = glassLayer.getContext('2d');
  const beads = Array.from({ length: 390 }, () => ({
    x: 40 + Math.random() * 760,
    y: Math.random() * 332,
    r: 0.45 + Math.random() * 1.5,
    t: Math.random() * 3,
  }));
  function wipe() {
    const { time } = p;
    const c = windshield;
    c.setTransform(1.5, 0, 0, 1.5, 0, 0);
    c.clearRect(0, 0, 800, 450);
    if (!wet) return;
    const phase = (time % 1.85) / 1.85,
      arc = Math.min(1, phase * 1.32);
    const theta = -0.051 - 1.67 * Math.sin(arc * PI) ** 2;
    for (const b of beads) {
      const age = (time + b.t) % 3;
      const y = b.y + age * 2.5;
      if (age > 2.75) continue;
      let cleared = false;
      for (let pivot of [177, 462]) {
        const dx = b.x - pivot,
          dy = y - 327,
          r = Math.hypot(dx, dy);
        if (r > 39 && r < 293) {
          const a = Math.atan2(dy, dx);
          if (a < -0.051 && a > -1.721) {
            const pass = Math.asin(Math.sqrt((-a - 0.051) / 1.67)) / PI;
            for (const f of [pass, 1 - pass]) {
              const since = ((phase - f / 1.32 + 1) % 1) * 1.85;
              if (since < age) cleared = true;
            }
          }
        }
      }
      if (cleared) continue;
      c.beginPath();
      c.arc(b.x, y, b.r, 0, PI * 2);
      c.fillStyle = '#10243352';
      c.fill();
      c.strokeStyle = '#edffff96';
      c.lineWidth = 0.64;
      c.beginPath();
      c.arc(b.x, y, b.r, 0.5, 2.8);
      c.stroke();
    }
    for (let pivot of [177, 462]) {
      c.save();
      c.translate(pivot, 327);
      c.rotate(theta);
      c.fillStyle = '#111720';
      c.fillRect(0, -3.4, 178, 6.8);
      c.fillRect(40, -6, 253, 5);
      c.fillStyle = '#4a5564';
      c.fillRect(3, -2, 169, 1);
      c.restore();
    }
  }

  let renderCabin;
  function interior(speed, rpm) {
    const {
      options: { view },
      v,
      foeSpeed,
    } = p;
    const inside = view === 3;
    cockpit.hidden = !inside;
    car.visible = !inside;
    document.body.classList.toggle('driving', inside);
    playerSpray(car, v, false);
    rivalSpray(opponent, foeSpeed, true);
    if (inside) {
      if (!renderCabin) renderCabin = createCabin();
      renderCabin(speed, rpm);
    } else renderer.render(scene, cam);
  }
  // Two batched plumes, attached to the wake of each rear axle.
  const vapor = texture(96, 96, (c) => {
    const gradient = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    gradient.addColorStop(0, '#ffffffac');
    gradient.addColorStop(0.42, '#ffffff50');
    gradient.addColorStop(1, '#ffffff00');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 96, 96);
  });
  function plume() {
    const mist = new T.InstancedMesh(
      plane,
      new T.MeshBasicMaterial({ map: vapor, transparent: true, depthWrite: false }),
      64,
    );
    mist.frustumCulled = false;
    mist.visible = false;
    scene.add(mist);
    const tmp = new T.Object3D();
    return (vehicle, velocity, rival) => {
      const {
        s,
        x,
        time,
        foe,
        options: { quality },
      } = p;
      const dirt = !rival && p.ground !== p.track.superficies[0];
      mist.visible =
        vehicle.visible &&
        velocity > 4 &&
        (wet || dirt || (!rival && (abs(p.slip) > 0.14 || p.spin > 1))) &&
        (!rival || (foe > s - 5 && foe < s + 80));
      if (!mist.visible) return;
      mist.count = quality === 1 ? 24 : 64;
      const strength = clamp((velocity - 4) / 22, 0, 1);
      mist.material.color.set(dirt ? 0xbfa281 : 0xd3e3f5);
      mist.material.opacity = (quality === 1 ? 0.22 : 0.115) * strength;
      for (let i = 0; i < mist.count; i++) {
        const f = (time * 2.9 + i * 0.618034) % 1,
          side = i % 2 === 0 ? 1 : -1;
        const distance = 2 + f * min(4.2, velocity * 0.16);
        const spread = side * (0.9 + f * (0.6 + 0.8 * sin(i * 3.7)));
        tmp.position
          .set(spread, 0.14 + f * (0.58 + 0.42 * cos(i * 12.19)), distance)
          .applyEuler(vehicle.rotation)
          .add(vehicle.position);
        tmp.quaternion.copy(cam.quaternion);
        const size = 0.37 + f * (1.56 + 0.4 * sin(i * 6.1));
        tmp.scale.set(size, size * 0.76, 1);
        tmp.updateMatrix();
        mist.setMatrixAt(i, tmp.matrix);
      }
      mist.instanceMatrix.needsUpdate = true;
    };
  }
  const playerSpray = plume(),
    rivalSpray = plume();

  // Separate near-field pass: depth precision for switches and seams, independent of the road.
  function createCabin() {
    const world = new T.Scene(),
      eye = new T.PerspectiveCamera(51.64, 16 / 9, 8, 1300);
    const fixed = new T.Group(),
      rim = new T.Group(),
      column = new T.Group();
    world.add(fixed, column);
    column.add(rim);
    const fill = new T.HemisphereLight(0xd8e6ff, 0x827676, 1.4);
    const key = new T.DirectionalLight(0xffd39a, 2.2),
      edge = new T.DirectionalLight(0xa4cfff, 0.9);
    edge.position.set(-5, 3, 2);
    world.add(fill, key, edge);
    // Surface grain is sampled in local model coordinates, including rotating parts.
    const grain = texture(256, 256, (c, w, h) => {
      const pixels = c.createImageData(w, h);
      for (let k = 0; k < pixels.data.length; k += 4) {
        const a = Math.random() * 125 + 110;
        pixels.data.set([a, a, a, 255], k);
      }
      c.putImageData(pixels, 0, 0);
    });
    grain.wrapS = grain.wrapT = T.RepeatWrapping;
    function finish(color, shine, grainDepth = 0, reflectivity = 0) {
      const m = new T.MeshPhongMaterial({
        color,
        shininess: shine,
        specular: shine > 50 ? 0xabaeb9 : 0x343942,
        envMap: reflectivity ? env : null,
        combine: T.MixOperation,
        reflectivity,
      });
      if (grainDepth) {
        m.onBeforeCompile = (s) => {
          s.uniforms.grainMap = { value: grain };
          s.vertexShader =
            'varying vec3 part;\n' +
            s.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\n part=position;',
            );
          s.fragmentShader =
            'varying vec3 part;uniform sampler2D grainMap;\n' +
            s.fragmentShader
              .replace(
                '#include <color_fragment>',
                `
     #include <color_fragment>
     float pore=texture2D(grainMap,(part.xy+part.z*vec2(.33,.57))*.005).r;
     diffuseColor.rgb*=.74+.67*pore;
    `,
              )
              .replace(
                '#include <normal_fragment_maps>',
                `
     #include <normal_fragment_maps>
     normal=normalize(normal+vec3(pore-.5, .25-pore, 0.)*${grainDepth.toFixed(3)});
    `,
              );
        };
        m.customProgramCacheKey = () => String(grainDepth);
      }
      return m;
    }
    const leather = finish(0x242730, 18, 0.16),
      dash = finish(0x292d34, 9, 0.2);
    const rubberized = finish(0x10141a, 10, 0.11),
      plastic = finish(0x161a21, 27);
    const metal = finish(0x9babb5, 88, 0, 0.25),
      graphite = finish(0x3a4048, 60, 0, 0.08);
    const piano = finish(0x06090c, 70, 0, 0.035),
      inset = flat(0x050609),
      thread = finish(0xa8b1b4, 12),
      ice = flat(0x70c5ea);
    const block = (x, y, z, w, h, d, m, r = 0, parent = fixed) => box(x, y, z, w, h, d, m, r, parent);
    function bar(p, q, r, m, parent = fixed) {
      const a = new T.Vector3(...p),
        b = new T.Vector3(...q),
        v = b.clone().sub(a);
      const o = mesh(parent, new T.CylinderGeometry(r, r, v.length(), 8), m);
      o.position.copy(a.add(b).multiplyScalar(0.5));
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
      return o;
    }
    function ring(r, t, m, x, y, z, parent = fixed, segments = 64) {
      return mesh(parent, new T.TorusGeometry(r, t, 10, segments), m, x, y, z);
    }
    function display(tex, x, y, z, w, h, parent = fixed) {
      const o = mesh(parent, plane, new T.MeshBasicMaterial({ map: tex }), x, y, z);
      o.scale.set(w, h, 1);
      return o;
    }
    // Windshield surround, door card and padded dashboard.
    block(106, -211, -638, 1190, 214, 325, dash, 37);
    block(79, -186, -505, 1000, 132, 89, leather, 16);
    // Shallow defrost vents and contrast stitching across the top pad.
    for (let x = -252; x < 395; x += 12) block(x, -103.8, -657, 8, 0.95, 15, plastic);
    for (let x = -315; x < 414; x += 5) block(x, -104, -544, 3.6, 0.95, 1.2, thread);
    block(290, -116, -502, 182, 7, 25, rubberized, 3);
    block(-218, -120, -475, 112, 3, 7, metal, 1);
    block(-218, -123, -475, 112, 1, 7, ice);
    block(50, -224, -544, 1060, 154, 188, rubberized, 22);
    block(75, -155, -471, 1050, 17, 26, graphite, 7);
    block(75, -164, -457, 1060, 2, 4, metal);
    block(80, -167, -456, 1050, 1.4, 3, ice);
    block(-369, -201, -305, 109, 176, 429, leather, 21);
    block(-333, -145, -291, 26, 10, 369, metal, 4);
    block(-349, -120, -350, 64, 17, 359, rubberized, 8);
    bar([-352, -127, -479], [-274, 191, -305], 31, dash);
    bar([-326, -118, -481], [-249, 192, -307], 5, plastic);
    bar([-320, -111, -484], [-245, 192, -309], 2.2, graphite);
    block(0, 208, -365, 1200, 70, 117, rubberized, 22);
    for (let i = -350; i < 495; i += 6) block(i, -110, -517, 3.9, 0.82, 1.4, thread);

    // Instrument binnacle, deep-set hood with polished edges.
    block(0, -148, -489, 285, 132, 98, leather, 32);
    block(0, -148, -454, 274, 119, 35, graphite, 16);
    block(0, -148, -447, 267, 113, 36, inset, 17);
    block(0, -97, -450, 241, 8, 48, plastic, 4);
    for (let i = -108; i < 112; i += 5) block(i, -91, -440, 3, 0.76, 1.25, thread);
    const needles = [];
    for (const side of [-1, 1]) {
      const x = side * 73,
        y = -136;
      ring(47, 3.5, plastic, x, y, -428);
      ring(44.1, 1.25, metal, x, y, -424);
      ring(41.6, 0.6, ice, x, y, -424);
      const marks = texture(384, 384, (c) => {
        const g = c.createRadialGradient(192, 192, 5, 192, 192, 191);
        g.addColorStop(0, '#1e2833');
        g.addColorStop(0.7, '#070d14');
        g.addColorStop(1, '#273746');
        c.fillStyle = g;
        c.fillRect(0, 0, 384, 384);
        c.translate(192, 192);
        c.fillStyle = '#daefff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const n = side < 0 ? 6 : 12;
        for (let i = 0; i <= n * 5; i++) {
          const a = 2.44 + (4.54 * i) / (n * 5),
            big = i % 5 === 0;
          c.strokeStyle = side < 0 && i > 21 ? '#ff5128' : '#e1f4ff';
          c.lineWidth = big ? 5 : 2;
          c.beginPath();
          c.moveTo(174 * cos(a), 174 * sin(a));
          c.lineTo((big ? 151 : 162) * cos(a), (big ? 151 : 162) * sin(a));
          c.stroke();
          if (big) {
            c.font = 'bold 21px Arial';
            c.fillText(side < 0 ? i / 5 : i * 4, 132 * cos(a), 132 * sin(a));
          }
        }
        c.font = '16px Arial';
        c.fillText(side < 0 ? '×1000 rpm' : 'km/h', 0, 68);
      });
      mesh(fixed, new T.CircleGeometry(43, 64), new T.MeshBasicMaterial({ map: marks }), x, y, -426);
      const pivot = new T.Group();
      pivot.position.set(x, y, -421);
      world.add(pivot);
      needles.push(pivot);
      block(16, 0, 0, 42, 1.55, 1, flat(0xff4015), 0.4, pivot);
      block(21, 0, 0.62, 31, 0.48, 0.3, flat(0xffd5a0), 0, pivot);
      mesh(fixed, new T.CylinderGeometry(4.2, 4.2, 3, 20), graphite, x, y, -419).rotation.x = PI / 2;
    }
    const lcd = texture(256, 256, () => {}),
      ctx = lcd.image.getContext('2d');
    block(0, -135, -428, 56, 63, 4, plastic, 1.8);
    display(lcd, 0, -135, -425, 52, 59);
    function vent(x, y, w, h) {
      block(x, y, -475, w, h, 60, graphite, 12);
      block(x, y, -451, w - 6, h - 7, 16, metal, 7);
      block(x, y, -447, w - 10, h - 11, 13, inset, 6);
      for (let i = -3; i <= 3; i++)
        block(x, y + (i * (h - 23)) / 7, -439, w - 15, 3.5, 8, plastic, 1.6).rotation.x = 0.08;
      block(x, y, -434, w * 0.4, 6, 8, graphite, 2);
      block(x, y + 0.5, -430, w * 0.33, 1.5, 1, metal);
    }
    vent(-212, -160, 93, 78);
    vent(177, -164, 51, 98);
    vent(406, -164, 51, 98);
    block(291, -173, -477, 177, 112, 55, piano, 15);
    block(291, -173, -449, 170, 103, 6, graphite, 3);
    block(291, -173, -445, 166, 100, 5, inset, 2);
    const nav = texture(512, 300, () => {}),
      nc = nav.image.getContext('2d');
    display(nav, 291, -171, -441, 144, 86);
    for (const x of [214, 368]) {
      ring(6, 1.5, metal, x, -190, -437);
      ring(5, 1, plastic, x, -190, -436);
    }
    // Steering column and multifunction wheel, hand grips, double stitching.
    column.position.set(0, -151, -305);
    column.scale.x = 1.15;
    column.rotation.x = -0.29;
    ring(89, 10.4, leather, 0, 0, 0, rim, 100);
    ring(80.2, 1.15, rubberized, 0, 0, 4.9, rim, 96);
    for (let i = 0; i < 144; i++) {
      const a = (i * 2 * PI) / 144;
      bar(
        [81 * cos(a), 81 * sin(a), 6.65],
        [81 * cos(a + 0.024), 81 * sin(a + 0.024), 6.65],
        0.49,
        thread,
        rim,
      );
    }
    const keyLine = flat(0xdef8ff);
    for (const side of [-1, 1]) {
      const grip = mesh(rim, new T.SphereGeometry(1, 18, 14), leather, side * 82, 13, 0);
      grip.scale.set(12, 23, 11);
      grip.rotation.z = side * 0.19;
      block(side * 53, 2, 0, 67, 26, 13, plastic, 6, rim).rotation.z = side * 0.09;
      block(side * 54, -9, 7, 55, 3.4, 3, metal, 1.4, rim).rotation.z = side * 0.1;
      block(side * 57, 4, 7.7, 32, 17, 4, piano, 2, rim);
      for (let i = -1; i <= 1; i++) {
        block(side * 57 + i * 9, 4, 10, 8, 12, 2.8, graphite, 1, rim);
        block(side * 57 + i * 9, 5, 11.6, 3, 0.8, 0.4, keyLine, 0, rim);
      }
      block(side * 22, -54, 1, 10, 62, 9, graphite, 4, rim).rotation.z = side * 0.24;
      block(side * 68, 6, -59, 65, 8, 10, plastic, 4, column).rotation.z = side * 0.15;
    }
    block(0, 0, 6, 84, 70, 27, leather, 13, rim);
    ring(17.6, 1.6, metal, 0, 1, 20, rim);
    mesh(rim, new T.CircleGeometry(16.7, 48), new T.MeshBasicMaterial({ map: badge }), 0, 1, 21);
    // A native render target avoids GPU readback and a second canvas upload.
    // Passenger-side fascia beyond the default field of view.
    block(565, -151, -486, 235, 68, 55, leather, 11);
    block(558, -149, -454, 244, 4, 5, metal, 1);
    bar([610, -120, -459], [446, 212, -303], 31, dash);
    bar([580, -120, -459], [418, 212, -303], 7, plastic);
    const target = new T.WebGLRenderTarget(352, 100, { depthBuffer: true, generateMipmaps: false });
    const rear = new T.PerspectiveCamera(27, 3.52, 0.15, 146);
    block(250, 152, -415, 162, 49, 19, plastic, 9);
    block(250, 152, -405, 156, 43, 7, graphite, 3);
    block(250, 187, -423, 18, 47, 21, rubberized, 7);
    const mirror = display(target.texture, 250, 152, -401, 151, 39);
    mirror.rotation.y = PI;
    mirror.material.side = T.DoubleSide;
    mirror.material.color.set(0xb6c7d8);
    const drops = new T.CanvasTexture(glassLayer);
    drops.generateMipmaps = false;
    drops.minFilter = T.LinearFilter;
    const glassPlane = mesh(
      world,
      plane,
      new T.MeshBasicMaterial({ map: drops, transparent: true, depthWrite: false }),
      0,
      0,
      -782,
    );
    glassPlane.scale.set(1350, 760, 1);
    combineParts(fixed);
    combineParts(rim);
    let last = -1,
      displayState = '',
      lastNav = -1,
      prevTrack = null;
    function updateDisplays(speed, rpm) {
      const { s, v, gearNow, foe } = p;
      const gear = v < 0 ? 'R' : speed < 0.5 ? 'N' : (p.options.manual ? 'M' : 'D') + p.gearNow;
      const state = gear + Math.round(speed) + '/' + Math.floor(s / 10);
      if (state !== displayState) {
        displayState = state;
        ctx.fillStyle = '#06101b';
        ctx.fillRect(0, 0, 256, 256);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#83cfff';
        ctx.font = 'bold 40px Arial';
        ctx.fillText(gear, 128, 42);
        ctx.fillStyle = '#f2faff';
        ctx.font = 'bold 98px Arial';
        ctx.fillText(Math.round(speed), 128, 137);
        ctx.font = '26px Arial';
        ctx.fillText('km/h', 128, 169);
        ctx.fillStyle = '#32607f';
        ctx.fillRect(10, 188, 236, 3);
        ctx.fillStyle = '#c1e7fc';
        ctx.font = 'bold 26px Arial';
        ctx.fillText(((p.track.end - s) / 1000).toFixed(2) + ' km', 128, 229);
        lcd.needsUpdate = true;
      }
      needles[0].rotation.z = -2.44 - 4.54 * clamp(rpm / 6000, 0, 1);
      needles[1].rotation.z = -2.44 - 4.54 * clamp(speed / 240, 0, 1);
      if (lastNav < 0 || abs(lastNav - s) > 2) {
        lastNav = s;
        nc.fillStyle = '#142534';
        nc.fillRect(0, 0, 512, 300);
        nc.lineWidth = 2;
        nc.strokeStyle = '#263d4a';
        for (let k = 0; k < 14; k++) {
          nc.beginPath();
          for (let j = 0; j < 512; j += 4)
            nc.lineTo(j, 22 * k + sin(j * 0.018 + k * 0.14) * 13 + 8 * sin(j * 0.045));
          nc.stroke();
        }
        nc.beginPath();
        for (let i = -80; i < 270; i += 2) nc.lineTo(256 + 1.65 * (road(s + i) - p.x), 218 - i);
        nc.lineWidth = 19;
        nc.strokeStyle = '#061521';
        nc.stroke();
        nc.lineWidth = 9;
        nc.strokeStyle = '#38dcff';
        nc.stroke();
        nc.fillStyle = '#f5fcff';
        nc.beginPath();
        nc.moveTo(256, 191);
        nc.lineTo(272, 235);
        nc.lineTo(256, 227);
        nc.lineTo(240, 235);
        nc.fill();
        if (p.racing) {
          nc.fillStyle = '#ff7136';
          nc.beginPath();
          nc.arc(
            256 + 1.65 * (road(foe) + p.track.spawns.rival.offset - p.x),
            218 - foe + s,
            10,
            0,
            PI * 2,
          );
          nc.fill();
        }
        nc.fillStyle = '#07111de8';
        nc.fillRect(0, 0, 512, 57);
        nc.fillStyle = '#d9efff';
        nc.font = 'bold 24px Arial';
        nc.fillText(p.track.nombre.toUpperCase(), 18, 38);
        nc.fillText(((p.track.end - s) / 1000).toFixed(1) + ' km', 396, 38);
        nav.needsUpdate = true;
      }
    }
    function renderMirror() {
      const {
        cap,
        time,
        s,
        x,
        yaw,
        foe,
        options: { quality },
      } = p;
      const live = quality !== 1 && (quality !== 0 || cap > 800);
      mirror.visible = live;
      if (!live || (time >= last && time - last < 0.1)) return;
      last = time;
      const cs = cos(yaw),
        sn = sin(yaw),
        show = opponent.visible;
      rear.position.set(x - sn * 2.8, hill(s) + 1.62 + grade(s) * cs * 2.8, -s + cs * 2.8);
      rear.rotation.set(-0.095 - grade(s) * cs, PI - yaw, 0, 'YXZ');
      opponent.visible = p.racing && foe < s - 2 && foe > s - 146;
      const savedRotation = opponent.rotation.clone(),
        savedPosition = opponent.position.clone();
      if (opponent.visible) {
        opponent.position.set(road(foe) + p.track.spawns.rival.offset, hill(foe), -foe);
        opponent.rotation.set(grade(foe), -Math.atan(slope(foe)), 0, 'YXZ');
      }
      renderer.setRenderTarget(target);
      renderer.setClearColor(wet ? 0x819bab : 0xffca91, 1);
      renderer.render(scene, rear);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0, 0);
      opponent.visible = show;
      opponent.position.copy(savedPosition);
      opponent.rotation.copy(savedRotation);
    }
    return function renderCabin(speed, rpm) {
      const { s, steer, v, angular, roll, heave, pitch, accel, look, yaw } = p;
      if (prevTrack !== wet) {
        lastNav = last = -1;
        prevTrack = wet;
      }
      renderMirror();
      updateDisplays(speed, rpm);
      rim.rotation.z = (-steer * 2.65) / (1 + 0.003 * v * v);
      const aim = clamp(angular * 0.1, -0.057, 0.057);
      eye.position.set(roll * 35 + aim * 39, heave * 60 + pitch * 26, accel * 0.82);
      eye.rotation.set(pitch * 0.16 + look.tilt, -aim - look.pan, roll * 0.11, 'YXZ');
      eye.aspect = cam.aspect;
      eye.updateProjectionMatrix();
      // Keep the instruments centred at narrow display ratios.
      if (cam.aspect < 1.45) eye.projectionMatrix.elements[0] *= max(0.75, cam.aspect / 1.45);
      key.position.set(7 * cos(yaw) + 6 * sin(yaw), 4, -7 * cos(yaw) + 6 * sin(yaw));
      key.color.set(wet ? 0xaad9ff : 0xffc68d);
      key.intensity = wet ? 0.95 : 3.45 * canopy(s) + 0.25;
      fill.intensity = wet ? 1.45 : 1.15 + 0.59 * canopy(s);
      edge.intensity = wet ? 0.65 : 0.93;
      glassPlane.visible = wet;
      if (wet) {
        wipe();
        drops.needsUpdate = true;
      }
      renderer.render(scene, cam);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(world, eye);
      renderer.autoClear = true;
    };
  }
  const sparks = new T.BufferGeometry(),
    trail = new Float32Array(24 * 6);
  sparks.setAttribute('position', new T.BufferAttribute(trail, 3));
  const lines = new T.LineSegments(sparks, new T.LineBasicMaterial({ color: 0xffb442 }));
  lines.frustumCulled = false;
  scene.add(lines);
  return () => {
    lines.visible = p.hit > 0;
    if (lines.visible) {
      const t = 0.35 - p.hit;
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 2; j++) {
          const d = t + j * 0.018;
          trail.set(
            [
              p.x - Math.sign(p.x - road(p.foe) - p.track.spawns.rival.offset) + d * sin(i) * 3,
              hill(p.s) + 0.44 + d * (i % 5) - 7 * d * d,
              -p.s + d * ((i % 8) + 1),
            ],
            6 * i + j * 3,
          );
        }
      sparks.attributes.position.needsUpdate = true;
    }
    interior(abs(p.v) * 3.6, p.rpm);
  };
}
