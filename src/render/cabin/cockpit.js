import { tagDisplay } from './assistance.js';
import { dashboard } from './dashboard.js';
import { panoramicCabin } from './panorama.js';
import { clamp } from '../../core/state.js';
import { dampedFollow } from '../../vehicle/realism.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
import { materials } from './materials.js';
import { wheel } from './wheel.js';
import { trim } from './trim.js';
import { displays } from './displays.js';
export function createCabin(w, model, renderer, p, glassLayer, wipe) {
  const { scene, cam, mesh, texture, plane, flat, canopy, rand } = w;
  const { env, car, opponent, box, combineParts, body, upholstery } = model;
  const { road, hill, grade, slope } = p.track;
  const wet = !!p.track.bioma.lluvia;

  const world = new T.Scene(),
    eye = new T.PerspectiveCamera(59, 16 / 9, 8, 1300);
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
  const tag = tagDisplay(texture);
  const { ctx, nc, lcd, nav, needles } = dashboard({
    tag,
    fixed,
    surround,
    unit,
    block,
    bar,
    ring,
    display,
    texture,
    mesh,
    flat,
    leather,
    dash,
    rubberized,
    plastic,
    metal,
    graphite,
    piano,
    inset,
    thread,
    ice,
  });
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
    texture,
  });
  const firstExtra = fixed.children.length;
  const stick = new T.Group(), selector = new T.Group();
  unit.add(stick, selector);
  const paddles = new T.Group();
  rim.add(paddles);
  trim({
    selector,
    paddles,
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
  const pedalAssembly = new T.Group();
  unit.add(pedalAssembly);
  const makePedal = (x, width, material) => {
    const hinge = new T.Group();
    hinge.position.set(x, -246, -306);
    pedalAssembly.add(hinge);
    block(0, -18, 0, width, 43, 10, graphite, 3, hinge);
    block(0, -17, 6, width - 5, 34, 3, material, 2, hinge);
    for (let i = -2; i <= 2; i++)
      block(i * (width - 10) / 5, -17, 8, 1.5, 27, 1.2, rubberized, 0.5, hinge);
    return hinge;
  };
  const brakePedal = makePedal(-72, 37, metal);
  const acceleratorPedal = makePedal(-23, 25, metal);
  const clutchPedal = makePedal(-121, 35, metal);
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
  combineParts(selector);
  let last = -1;
  let previousCabinTime = p.time || 0;
  let pedalGasVisual = 0;
  let pedalBrakeVisual = 0;
  let steeringVibration = 0;

  const updateDisplays = displays({ p, ctx, nc, lcd, nav, needles });
  const wingScene = new T.Scene(),
    wingCam = new T.OrthographicCamera(0, 1000, 563, 0, 0.1, 10);
  wingCam.position.z = 1;
  for (const side of [-1, 1]) {
    const g = new T.PlaneGeometry(37, 82);
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, 0.5 - side * 0.322 + (0.5 - uv.getX(j)) * 0.128);
    mesh(
      wingScene,
      g,
      new T.MeshBasicMaterial({ map: target.texture, color: 0xb6c7d8 }),
      500 + side * 485,
      563 - (244 * 0.93 + 563 * 0.07),
      0,
    );
  }
  // Sample the middle of the same rear pass as the door mirrors.
  const rearGlass = new T.PlaneGeometry(170, 43);
  const mirrorUv = rearGlass.attributes.uv;
  for (let i = 0; i < mirrorUv.count; i++) {
    mirrorUv.setXY(i, 0.5 + (0.5 - mirrorUv.getX(i)) * 0.68,
      0.5 + (mirrorUv.getY(i) - 0.5) * 0.61);
  }
  mesh(wingScene, rearGlass, new T.MeshBasicMaterial({ map: target.texture, color: 0xd2dfe6 }),
    500, 563 - 40, 0);
  const panorama = panoramicCabin(p, nav.image, glassLayer, wipe, tag.face.image);
  let lastStreetX = Infinity, lastStreetS = Infinity;
  function renderMirror() {
    const {
      cap,
      trafficTime: time,
      s,
      x,
      yaw,
      foe,
      roll = 0,
      pitch = 0,
      heave = 0,
      lateral = 0,
      angular = 0,
      options: { quality },
    } = p;
    const live = quality !== 1 && (quality !== 0 || cap > 800);
    const ultra = quality === 3;
    const width = ultra ? 1056 : 352;
    if (target.width !== width) {
      target.setSize(width, ultra ? 300 : 100);
      last = -1;
    }

    if (last > 0 && time >= last && time - last < (ultra ? 1 / 30 : live ? 0.1 : 0.2) &&
        Math.abs(x - lastStreetX) + Math.abs(s - lastStreetS) < 5) return;
    lastStreetX = x;
    lastStreetS = s;
    last = time;
    const cs = cos(yaw),
      sn = sin(yaw),
      show = opponent.visible;
    const rearX = x - sn * 2.8, rearS = s - cs * 2.8;
    const slopeBehind = p.track.urban
      ? p.track.gradient(rearX, rearS, yaw)
      : grade(s) * cs;
    rear.position.set(
      rearX + clamp(lateral, -3, 3) * 0.018,
      (p.track.urban ? p.track.height(rearX, rearS) : hill(rearS)) + 1.62 + heave * 0.18,
      -rearS,
    );
    // The rear-view mirror follows chassis pitch and roll instead of staying level.
    rear.rotation.set(-0.095 - slopeBehind + pitch * 0.12, PI - yaw - angular * 0.012, roll * 0.08, 'YXZ');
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
    const frameDelta = clamp((p.time || 0) - previousCabinTime, 0, 0.05);
    previousCabinTime = p.time || previousCabinTime;
    const response = 1 - Math.exp(-frameDelta * 18);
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
      tag.update(p);
      const pedalBrake = p.keys.KeyS || p.keys.ArrowDown ? 1 : (p.pad?.brake ?? 0);
      const pedalGas = pedalBrake > 0 ? 0 : p.keys.KeyW || p.keys.ArrowUp ? 1 : (p.pad?.gas ?? 0);
      pedalGasVisual += (pedalGas - pedalGasVisual) * response;
      pedalBrakeVisual += (pedalBrake - pedalBrakeVisual) * response;
      stick.visible = p.options.manual;
      selector.visible = paddles.visible = !p.options.manual;
      selector.rotation.x = v < -0.05 ? -0.16 : 0.075;
      clutchPedal.visible = p.options.manual;
      clutchPedal.rotation.x = 0.36 * Math.min(1, u * 6, (1 - u) * 3);
      acceleratorPedal.rotation.x = -0.16 * pedalGasVisual;
      brakePedal.rotation.x = 0.19 * pedalBrakeVisual;
      const engineVibration = (0.22 + (rpm / 4600) * 0.78) * (0.35 + (p.engineLoad ?? 0) * 0.9);
      const vibration = Math.sin(p.time * (rpm / 60) * Math.PI * 2) * engineVibration;
      const roadVibration = clamp((Math.abs(p.lateral || 0) * 0.012 + Math.abs(p.accel || 0) * 0.004), 0, 0.055);
      const steeringTarget = vibration * 0.00042 + Math.sin(p.time * 37) * roadVibration * 0.001;
      steeringVibration = dampedFollow(steeringVibration, steeringTarget, frameDelta, 24);
      rim.rotation.z = p.pad?.steering ? -steer * Math.PI * 2.5 : (-steer * 2.65) / (1 + 0.003 * v * v);
      rim.rotation.x = steeringVibration;
      rim.rotation.y = vibration * 0.00024 + (p.lateral || 0) * 0.0008;
      // The seat stays OEM-shaped; only its mounts react subtly to body motion.
      seatView.position.x = 0.436 / 0.0015 - clamp(p.lateral || 0, -2, 2) * 0.012;
      seatView.position.y = -1.51 / 0.0015 + heave * 0.22 + pitch * 0.11;
      seatView.position.z = 0.405 / 0.0015 - accel * 0.018;
      seatView.rotation.x = clamp(pitch * 0.12, -0.035, 0.035);
      seatView.rotation.y = clamp((p.angular || 0) * 0.018, -0.025, 0.025);
      seatView.rotation.z = roll * 0.16;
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
      panorama.draw(speed, rpm, rim.rotation.z, stick.rotation, wet, pedalGasVisual, pedalBrakeVisual, clutchPedal.rotation.x / 0.36);
      return;
    }
    renderMirror();
    const aim = clamp(angular * 0.1, -0.057, 0.057);
    const cabinVibration = Math.sin(p.time * (rpm / 60) * Math.PI * 2) *
      (0.12 + (p.engineLoad ?? 0) * 0.34);
    eye.position.set(
      roll * 35 + aim * 39 + cabinVibration,
      -14 + heave * 60 + pitch * 26 + cabinVibration * 0.55,
      accel * 0.82,
    );
    eye.rotation.set(
      -0.144 + pitch * 0.16 + look.tilt + cabinVibration * 0.0008,
      -aim - look.pan,
      roll * 0.11 + cabinVibration * 0.0005,
      'YXZ',
    );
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
