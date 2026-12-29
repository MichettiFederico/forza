import { createCabin } from './cabin/cockpit.js';
import { clamp, $ } from '../core/state.js';
const T = THREE,
  { min, max, cos, sin, abs, PI } = Math;
export function effects(w, vehicleModel, renderer, p) {
  const { scene, cam, texture, plane } = w;
  const { car, opponent } = vehicleModel;
  const { road, hill } = p.track;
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
  let cabinFailed = false;
  function interior(speed, rpm) {
    const {
      options: { view },
      v,
      foeSpeed,
    } = p;
    const inside = view === 3 && !p.inspect;
    cockpit.hidden = !inside;
    car.visible = !inside;
    vehicleModel.capture(renderer,p);
    document.body.classList.toggle('driving', inside);
    playerSpray(car, v, false);
    rivalSpray(opponent, foeSpeed, true);
    if (inside || p.inspect || view === 0 || renderCabin) {
      if (!cabinFailed) {
        try {
          if (!renderCabin) renderCabin = createCabin(w, vehicleModel, renderer, p, glassLayer, wipe);
          renderCabin(speed, rpm);
          return;
        } catch (error) {
          // A cockpit-only failure must never stop the main animation loop or
          // leave the player looking at an empty canvas. Fall back to the
          // complete exterior scene and expose the actual error for diagnosis.
          cabinFailed = true;
          renderCabin = null;
          // Recover to the exterior view if cockpit rendering fails. The
          // interior camera would otherwise remain inside the truck shell.
          p.options.view = 0;
          document.body.classList.remove('driving');
          console.error('Error al renderizar la cabina:', error);
          $('camNotice').textContent = 'Vista interior no disponible: ' + (error?.message || error);
          $('camNotice').hidden = false;
        }
      }
      cockpit.hidden = true;
      car.visible = true;
      document.body.classList.remove('driving');
      renderer.render(scene, cam);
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

  const sparks = new T.BufferGeometry(),
    trail = new Float32Array(24 * 6);
  sparks.setAttribute('position', new T.BufferAttribute(trail, 3));
  const lines = new T.LineSegments(sparks, new T.LineBasicMaterial({ color: 0xffb442 }));
  lines.frustumCulled = false;
  scene.add(lines);
  return () => {
    const impact=p.track.urban ? p.vehicleImpact : null;
    const age=impact ? p.time-impact.time : Infinity;
    lines.visible = p.hit>0 && (!p.track.urban || (age>=0 && age<.19 && impact.speed>6));
    if (lines.visible) {
      const t = impact ? age : Math.max(0,.35-p.hit);
      const x=impact ? impact.x : p.x-Math.sign(p.x-road(p.foe)-p.track.spawns.rival.offset);
      const s=impact ? impact.s : p.s;
      const y=impact ? p.track.height(x,s) : hill(s);
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 2; j++) {
          const d = t + j * 0.018;
          trail.set(
            [
              x + d * (sin(i)*3+(impact?.nx||0)*2),
              y + 0.44 + d * (i % 5) - 7 * d * d,
              -s + d * (impact ? cos(i)*3-impact.ns*2 : (i % 8)+1),
            ],
            6 * i + j * 3,
          );
        }
      sparks.attributes.position.needsUpdate = true;
    }
    interior(abs(p.v) * 3.6, p.rpm);
  };
}
