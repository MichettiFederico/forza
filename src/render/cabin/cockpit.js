import { panoramicCabin } from './panorama.js';
import { clamp } from '../../core/state.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
import { materials } from './materials.js';
import { wheel } from './wheel.js';
import { trim } from './trim.js';
import { displays } from './displays.js';
export function createCabin(w, model, renderer, p, glassLayer, wipe) {
  const { scene, cam, mesh, texture, plane, flat, canopy, rand } = w;
  const { env, car, opponent, badge, box, combineParts, body, upholstery } = model;
  const { road, hill, grade, slope } = p.track;
  const wet = !!p.track.bioma.lluvia;

  const world = new T.Scene(),
    eye = new T.PerspectiveCamera(55, 16 / 9, 8, 1300);
  const fixed = new T.Group(),
    rim = new T.Group(),
    column = new T.Group();
  const unit = new T.Group(),
    surround = new T.Group();
  world.add(unit, surround);
  unit.add(fixed, column);
  // The same moving assembly fits inside the physical shell and the precision near pass.
  const seatView = upholstery.clone();
  seatView.scale.setScalar(1 / 0.0015);
  seatView.position.set(0.436 / 0.0015, -1.51 / 0.0015, 0.405 / 0.0015);
  world.add(seatView);

  column.add(rim);
  const fill = new T.HemisphereLight(0xd8e6ff, 0x827676, 1.4);
  const key = new T.DirectionalLight(0xffd39a, 2.2),
    edge = new T.DirectionalLight(0xa4cfff, 0.9);
  edge.position.set(-5, 3, 2);
  world.add(fill, key, edge);
  const { leather, dash, rubberized, plastic, metal, graphite, piano, inset, thread, ice } = materials(
    w,
    env,
  );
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
  block(285, -211, -638, 1110, 214, 325, dash, 37);
  block(275, -186, -505, 1090, 132, 89, leather, 16);
  // Shallow defrost vents and contrast stitching across the top pad.
  for (let x = -252; x < 395; x += 12) block(x, -103.8, -657, 8, 0.95, 15, plastic);
  for (let x = -315; x < 414; x += 5) block(x, -104, -544, 3.6, 0.95, 1.2, thread);
  block(290, -116, -502, 182, 7, 25, rubberized, 3);
  block(-218, -120, -475, 112, 3, 7, metal, 1);
  block(-218, -123, -475, 112, 1, 7, ice);
  block(275, -224, -544, 1090, 154, 188, rubberized, 22);
  block(275, -155, -471, 1090, 17, 26, graphite, 7);
  block(275, -164, -457, 1090, 2, 4, metal);
  block(275, -167, -456, 1090, 1.4, 3, ice);
  const firstPost = fixed.children.length;
  block(264, -234, -596, 1204, 255, 302, leather, 21);
  block(265, -358, -522, 1157, 162, 155, rubberized, 26);
  block(-309, -227, -474, 83, 216, 88, dash, 20).rotation.y = 0.53;
  block(797, -222, -448, 101, 236, 94, dash, 14);
  block(-369, -201, -305, 109, 176, 429, leather, 21);
  block(-333, -145, -291, 26, 10, 369, metal, 4);
  block(-349, -120, -350, 64, 17, 359, rubberized, 8);
  bar([-352, -127, -479], [-274, 191, -305], 31, dash);
  bar([-326, -118, -481], [-249, 192, -307], 5, plastic);
  bar([-320, -111, -484], [-245, 192, -309], 2.2, graphite);
  block(0, 208, -365, 1200, 70, 117, rubberized, 22);
  for (let i = -350; i < 495; i += 6) block(i, -110, -517, 3.9, 0.82, 1.4, thread);

  surround.add(...fixed.children.slice(firstPost));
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
      // Satin inner bevel, graduated scale and the diesel red zone.
      function arc(r, a, b, col, w) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(0, 0, r, a, b);
        c.stroke();
      }
      for (let r = 34; r < 100; r += 4) arc(r, 0, 2 * PI, '#859eba15', 1.3);
      arc(180, 2.44, 6.98, '#418bba', 6);
      arc(178, 2.44, 6.98, '#daeeff', 1.3);
      if (side < 0) arc(173, 5.77, 6.98, '#ed3c25', 14);
      arc(105, 2.44, 6.98, '#547489', 2);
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
          c.font = 'bold 24px Arial';
          c.fillText(side < 0 ? i / 5 : i * 4, 132 * cos(a), 132 * sin(a));
        }
      }
      c.font = 'bold 17px Arial';
      c.fillText(side < 0 ? '×1000 rpm' : 'km/h', 0, 68);
    });
    mesh(fixed, new T.CircleGeometry(43, 64), new T.MeshBasicMaterial({ map: marks }), x, y, -426);
    ring(5.4, 0.85, metal, x, y, -417);
    const pivot = new T.Group();
    pivot.position.set(x, y, -421);
    unit.add(pivot);
    needles.push(pivot);
    block(16, 0, 0, 42, 1.55, 1, flat(0xff4015), 0.4, pivot);
    block(21, 0, 0.62, 31, 0.48, 0.3, flat(0xffd5a0), 0, pivot);
    mesh(fixed, new T.CylinderGeometry(4.2, 4.2, 3, 20), graphite, x, y, -419).rotation.x = PI / 2;
  }
  const lcd = texture(256, 256, () => {}),
    ctx = lcd.image.getContext('2d');
  block(0, -128, -428, 56, 63, 4, plastic, 1.8);
  display(lcd, 0, -128, -425, 52, 59);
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
  // Knurled rotary encoders and the backlit strip under the navigation glass.
  for (const x of [214, 368]) {
    mesh(fixed, new T.CircleGeometry(4.8, 32), piano, x, -190, -434);
    block(x, -186, -433, 1, 2, 1, ice);
    for (let i = 0; i < 20; i++) {
      const a = (PI * i) / 10;
      block(x + 6 * cos(a), -190 + 6 * sin(a), -435, 1.9, 0.55, 1, graphite).rotation.z = a;
    }
  }
  block(291, -222, -434, 161, 12, 12, piano, 4);
  const buttons = texture(768, 56, (c) => {
    c.fillStyle = '#0b1016';
    c.fillRect(0, 0, 768, 56);
    c.font = 'bold 32px Arial';
    c.textAlign = 'center';
    ['RADIO', 'MEDIA', '△', 'NAV', 'MENU'].forEach((label, i) => {
      c.fillStyle = i === 2 ? '#ff583b' : i === 3 ? '#66d5ff' : '#c6ced9';
      c.fillText(label, 77 + 153 * i, 40);
    });
  });
  display(buttons, 291, -222, -427, 147, 10);
  wheel({
    column,
    rim,
    mesh,
    bar,
    block,
    ring,
    leather,
    plastic,
    metal,
    thread,
    rubberized,
    graphite,
    piano,
    flat,
    badge,
  });
  const firstExtra = fixed.children.length;
  const stick = new T.Group();
  unit.add(stick);
  trim({
    stick,
    block,
    ring,
    bar,
    texture,
    display,
    mesh,
    metal,
    graphite,
    piano,
    plastic,
    leather,
    rubberized,
    thread,
    ice,
    inset,
    flat,
    fixed,
    rim,
  });
  surround.add(...fixed.children.slice(firstExtra));
  // A native render target avoids GPU readback and a second canvas upload.
  // Passenger-side fascia beyond the default field of view.
  block(565, -151, -486, 235, 68, 55, leather, 11);
  block(558, -149, -454, 244, 4, 5, metal, 1);
  const firstMirror = fixed.children.length;

  const target = new T.WebGLRenderTarget(352, 100, { depthBuffer: true, generateMipmaps: false });
  const rear = new T.PerspectiveCamera(27, 3.52, 0.15, 146);
  block(250, 100, -415, 162, 49, 19, plastic, 9);
  block(250, 100, -405, 156, 43, 7, graphite, 3);
  block(250, 136, -423, 18, 66, 21, rubberized, 7);
  const mirror = display(target.texture, 250, 100, -401, 151, 39);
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
  surround.add(...fixed.children.slice(firstMirror));
  combineParts(surround);
  combineParts(fixed);
  combineParts(rim);
  let last = -1;
  const updateDisplays = displays({ p, ctx, nc, lcd, nav, needles });
  const wingScene = new T.Scene(),
    wingCam = new T.OrthographicCamera(0, 1000, 563, 0, 0.1, 10);
  wingCam.position.z = 1;
  for (const side of [-1, 1]) {
    const g = new T.PlaneGeometry(42, 104);
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 - side * 0.322 + (0.5 - uv.getX(j)) * 0.128);
    mesh(
      wingScene,
      g,
      new T.MeshBasicMaterial({ map: target.texture, color: 0xb6c7d8 }),
      500 + side * 484,
      563 - (244 * 0.93 + 563 * 0.07),
      0,
    );
  }
  const panorama = panoramicCabin(p, nav.image, glassLayer, wipe);
  function renderMirror() {
    const {
      cap,
      trafficTime: time,
      s,
      x,
      yaw,
      foe,
      options: { quality },
    } = p;
    const live = quality !== 1 && (quality !== 0 || cap > 800);
    mirror.visible = live;
    const ultra = quality === 3;
    const width = ultra ? 1056 : 352;
    if (target.width !== width) {
      target.setSize(width, ultra ? 300 : 100);
      last = -1;
    }
    if ((!live && !p.options.panorama) || (time >= last && time - last < (ultra ? 1 / 30 : 0.1))) return;
    last = time;
    const cs = cos(yaw),
      sn = sin(yaw),
      show = opponent.visible;
    rear.position.set(
      x - sn * 2.8,
      (p.track.urban ? p.track.height(x, s) : hill(s)) + 1.62 + grade(s) * cs * 2.8,
      -s + cs * 2.8,
    );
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
    const inside = p.options.view === 3 && !p.inspect;
    const wide =
      inside &&
      p.options.manual &&
      p.options.panorama &&
      look.id == null &&
      Math.abs(look.pan) + Math.abs(look.tilt) < 0.015 &&
      panorama.ready();
    panorama.show(wide);
    const selected = v < -0.05 ? 0 : p.gearNow;
    // Leave the old gate, cross the neutral rail, then engage the new gear.
    const u = clamp(1 - p.shift / 0.24, 0, 1);
    const gate = (g) => (g === 0 ? -1.6 : Math.floor((g - 1) / 2) - 1);
    const row = (g) => (g % 2 || !g ? -1 : 1);
    const previous = p.previousGear;
    const across = clamp(3 * u - 1, 0, 1);
    stick.rotation.z = p.options.manual
      ? -0.25 * (gate(previous) * (1 - across) + gate(selected) * across)
      : 0;
    stick.rotation.x = p.options.manual
      ? 0.33 * (row(previous) * max(0, 1 - 3 * u) + row(selected) * max(0, 3 * u - 2))
      : 0;
    const close = inside || p.inspect || p.options.view === 0;
    if (unit.parent !== (inside ? world : body)) {
      if (inside) {
        world.add(unit);
        unit.scale.setScalar(1);
        unit.position.set(0, 0, 0);
      } else {
        body.add(unit);
        unit.scale.setScalar(0.0015);
        unit.position.set(-0.436, 1.51, -0.405);
      }
    }
    unit.visible = !!close;
    if (close) {
      updateDisplays(speed, rpm);
      rim.rotation.z = p.pad?.steering ? -steer * Math.PI * 2.5 : (-steer * 2.65) / (1 + 0.003 * v * v);
    }
    if (!inside) {
      renderer.render(scene, cam);
      return;
    }
    if (wide) {
      renderMirror();
      // Move the horizon up without tilting the roadway or stretching the sky.
      cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.166, innerWidth, innerHeight);
      renderer.render(scene, cam);
      cam.clearViewOffset();
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(wingScene, wingCam);
      renderer.autoClear = true;
      panorama.draw(speed, rpm, rim.rotation.z, stick.rotation, wet);
      return;
    }
    renderMirror();
    const aim = clamp(angular * 0.1, -0.057, 0.057);
    eye.position.set(roll * 35 + aim * 39, -14 + heave * 60 + pitch * 26, accel * 0.82);
    eye.rotation.set(-0.103 + pitch * 0.16 + look.tilt, -aim - look.pan, roll * 0.11, 'YXZ');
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
