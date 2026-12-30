import { tireRadius, wheelbase, halfTrack, axles } from './dimensions.js';
import { spawnTraffic, moveTraffic } from './traffic.js';
import { clamp } from '../core/state.js';
import { advanceAI } from './rival.js';
import { axleGrip, lateralReserve, springStep, wheelSuspensionStep, dieselTorque, engineRpm, manualCoupling, engineBraking, roadProfile } from './realism.js';
const { abs, min, max, sin, cos, atan, atan2, sign, exp } = Math;
const manual = [0, 35, 65, 100, 138, 175, 215];
const automatic = [0, 32, 56, 82, 108, 135, 160, 185, 215];
export function recover(p, penalty = false) {
  if (p.track.urban && penalty) {
    p.track.place(p, p.x, p.s, true);
    return;
  }
  const { road, slope, spawns } = p.track;
  if (penalty && !p.racing && p.s >= p.track.end - 1) p.s = p.track.end - 30;
  if (penalty && p.started && p.racing)
    for (let i = 0; i < 240; i++) {
      p.time += 1 / 120;
      advanceAI(p, 1 / 120, false);
    }
  Object.assign(p, {
    x: road(p.s) + spawns.jugador.offset,
    v: 0,
    yaw: atan(slope(p.s)),
    angle: atan(slope(p.s)),
    angular: 0,
    steer: 0,
    reverseDelay: 0,
    lateral: 0,
    roll: 0,
    pitch: 0,
    rollRate: 0,
    pitchRate: 0,
    heave: 0,
    bounce: 0,
    wheelTravel: [0, 0, 0, 0],
    wheelVelocity: [0, 0, 0, 0],
    braking: false,
    brakePressure: 0,
    gearNow: 1,
    previousGear: 1,
    wheelSpin: 0,
    wheelAngle: 0,
    shift: 0,
    accel: 0,
    hit: 0,
    slip: 0,
    spin: 0,
    rpm: 820,
    engineLoad: 0,
    boosting: false,
    ground: p.track.surface(spawns.jugador.offset),
  });
}
export function reset(p) {
  const { spawns } = p.track;
  Object.assign(p, {
    s: spawns.jugador.s,
    trafficTime: 0,
    traffic: spawnTraffic(p.track, p.racing),
    foe: spawns.rival.s,
    foeSpeed: 0,
    foeFinish: 0,
    started: false,
    done: false,
    paused: false,
    time: 0,
    collisions: 0,
    top: 0,
    boost: 1,
    splits: [],
    notice: '',
    until: 0,
    keys: {},
  });
  recover(p);
  if (p.track.urban) p.track.place(p, ...(p.travelPoint || p.track.places[0].slice(1)));
}
export function shiftGear(p, dir) {
  const limits = p.options.manual ? manual : automatic;
  if (
    !dir ||
    p.shift ||
    p.gearNow + dir < 1 ||
    p.gearNow + dir >= limits.length ||
    (dir < 0 && p.v * 3.6 > limits[p.gearNow + dir] + 6)
  )
    return;
  p.previousGear = p.gearNow;
  p.gearNow += dir;
  p.gearHighlight = 1.15;
  p.shift = p.options.manual ? 0.24 : 0.16;
}
function tire(alpha, peak) {
  const a = alpha / peak;
  return Math.tanh(1.85 * a) * (0.78 + 0.22 / (1 + Math.max(0, abs(a) - 1) ** 2));
}
export function step(p, dt) {
  const { keys: k, options: o, track: t } = p,
    { road, grade, slope, end, checkpoints: cp } = t;
  const pad = p.pad;
  const limits = o.manual ? manual : automatic;
  p.gearNow = min(p.gearNow, limits.length - 1);
  const brake = k.KeyS || k.ArrowDown ? 1 : (pad?.brake ?? 0);
  const throttle = brake > 0 ? 0 : k.KeyW || k.ArrowUp ? 1 : (pad?.gas ?? 0);
  const up = throttle > 0,
    down = brake > 0,
    hand = !!(k.Space || pad?.hand);
  p.shift = max(0, p.shift - dt);
  p.gearHighlight = max(0, (p.gearHighlight || 0) - dt);
  if (up || down) p.started = true;
  if (!p.done) (t.urban ? t.drive : moveTraffic)(p, dt);
  if (!p.started || p.done) return;
  p.time += dt;
  p.hit = max(0, p.hit - dt);
  if (p.racing) advanceAI(p, dt);
  const speed = abs(p.v),
    kmh = speed * 3.6,
    last = p.v;

  if (!o.manual) shiftGear(p, kmh > limits[p.gearNow] ? 1 : kmh < limits[p.gearNow - 1] - 7 ? -1 : 0);
  const keyboard = +!!(k.KeyD || k.ArrowRight) - !!(k.KeyA || k.ArrowLeft);
  const turn = keyboard || pad?.turn || 0;
  // Rate-limit rapid reversals. Leave fine stick adjustments responsive.
  const analogue = pad?.active && !keyboard;
  const rate = analogue ? 18 : turn ? 5.8 : 9;
  const travel = dt * (analogue ? 5 : turn ? 2.65 : 3.8);
  p.steer += clamp((turn - p.steer) * (1 - exp(-dt * rate)), -travel, travel);
  const delta = (p.steer * 0.54) / (1 + 0.009 * speed * speed);
  // Axle loads and a combined longitudinal/lateral friction budget.
  const front = clamp(0.55 - (p.accel * 0.68) / (9.81 * wheelbase), 0.32, 0.79);
  const sn=sin(p.yaw), cs=cos(p.yaw);
  function contact(z) {

    const x=p.x+sn*z, s=p.s+cs*z;
    const left=t.urban ? t.contact(x-cs*halfTrack,s+sn*halfTrack)
      : t.surface(x-cs*halfTrack-road(s+sn*halfTrack));
    const right=t.urban ? t.contact(x+cs*halfTrack,s-sn*halfTrack)
      : t.surface(x+cs*halfTrack-road(s-sn*halfTrack));
    if(left===right) return left;
    return {
      agarre:(left.agarre+right.agarre)*.5,
      pico:(left.pico+right.pico)*.5,
      resistencia:(left.resistencia+right.resistencia)*.5,
      split:(right.agarre-left.agarre)*.5,
    };
  }
  const f=contact(-axles[0]), r=contact(-axles[1]);
  p.ground = t.urban ? t.contact(p.x, p.s) : t.surface(p.x - road(p.s));
  const gripF = axleGrip(front, f.agarre),
    gripR = axleGrip(1 - front, r.agarre);
  // Hold LT after stopping to select reverse.
  const backing = !!(k.KeyS || k.ArrowDown || pad?.brake > 0.15);
  const slowing = !!((down && (p.v > 0 || !backing)) || (up && p.v < 0));
  p.braking = hand || slowing;
  p.reverseDelay = backing && !up && p.v <= 0 ? p.reverseDelay + dt : 0;
  const reverse = backing && (p.v < 0 || p.reverseDelay > 0.38);
  p.boosting = !!((k.ShiftLeft || k.ShiftRight) && up && p.v > 1 && p.boost > 0 && !hand);
  p.boost = clamp(p.boost + (p.boosting ? -0.24 : k.ShiftLeft || k.ShiftRight ? 0 : 0.046) * dt, 0, 1);
  const gear = p.gearNow;
  const rpm = engineRpm(kmh, limits[gear], p.spin, p.shift);
  const torque = dieselTorque(rpm);
  p.engineLoad += ((up ? throttle : 0) - p.engineLoad) * (1 - exp(-dt * (up ? 5.5 : 3.2)));
  // Diesel torque builds with engine load. Lift-off always cuts the demand.
  const fuel = min(throttle, .24 * throttle + .76 * p.engineLoad);
  const request =
    up && kmh < limits[gear] + 4
      ? fuel * torque * min(5.9 / Math.sqrt(gear), 108 / max(1, speed)) + (p.boosting ? 3 : 0)
      : reverse
        ? -3.4 * torque * brake
        : 0;
  const available = gripR + (o.drive === 'AWD' ? gripF : 0);
  const coupling = o.manual ? manualCoupling(p.shift) : p.shift ? 0.25 : 1;
  const overrun = o.manual && last > 0 && !hand && !slowing ? engineBraking(rpm, gear, throttle) : 0;
  const transmitted = (request - overrun) * coupling;
  p.spin = max(0, transmitted - available) * (o.tcs ? 0.07 : 1);
  const drive =
    clamp(transmitted, -available, available) /
    (1 + 0.105 * p.spin);
  // Hydraulic pressure builds over several physics ticks even with a key.
  // Clear at standstill so selecting reverse never inherits braking force.
  const demand = down ? brake : throttle;
  p.brakePressure = slowing
    ? demand + ((p.brakePressure || 0) - demand) * exp(-dt * 19) : 0;
  p.accel = slowing
    ? -sign(last) * (gripF + gripR) * (o.abs ? 0.94 : 0.73) * p.brakePressure
    : hand
      ? -sign(last) * gripR
      : drive;
  const drag = front*f.resistencia+(1-front)*r.resistencia + 0.00075 * speed * speed;
  p.v +=
    (p.accel -
      (speed > 0.55
        ? 9.81 * sin(t.urban ? t.gradient(p.x, p.s, p.yaw) : (t.gradeAt ? t.gradeAt(p.x, p.s, p.yaw) : grade(p.s) * cos(p.yaw)))
        : 0)) *
    dt;
  p.v = sign(p.v) * max(0, abs(p.v) - dt * drag);
  if ((slowing || hand) && p.v * last <= 0) p.v = 0;
  p.v = clamp(p.v, -11, 61);
  // Allocate longitudinal tyre force to the axles that actually receive it.
  // AWD shares drive torque by axle load; RWD and the handbrake act at the rear.
  const frontLongitudinal = hand && !slowing
      ? 0
      : slowing || o.drive === 'AWD'
        ? p.accel * front
        : 0,
    rearLongitudinal = p.accel - frontLongitudinal,
    reserveF = lateralReserve(frontLongitudinal, gripF),
    reserveR = lateralReserve(rearLongitudinal, gripR);
  const af = delta * sign(last) - atan2(p.lateral + 1.4 * p.angular, max(speed, 3));
  const ar = -atan2(p.lateral - (wheelbase - 1.4) * p.angular, max(speed, 3));
  const fy = tire(af, f.pico) * gripF * reserveF * (slowing && !o.abs ? 0.12 : 1);
  const ry = (tire(ar, r.pico) * gripR * reserveR * (hand ? 0.24 : 1)) / (1 + p.spin * 0.31);
  p.slip = ar;
  // Reverse stays kinematic. Blend into tyre dynamics smoothly in forward gears.
  const blend = clamp((p.v - 3) / 5, 0, 1);
  const low = blend * blend * (3 - 2 * blend);
  const yawLimit = (gripF + gripR) / max(speed, 1);
  const rollingYaw = clamp(p.v * Math.tan(delta) / wheelbase, -yawLimit, yawLimit);
  // Braking harder on the high-grip side yaws the pickup towards it.
  const splitBrake=slowing ? -p.accel*halfTrack*
    (front*(f.split||0)+(1-front)*(r.split||0))/(front*f.agarre+(1-front)*r.agarre) : 0;
  const yawAccel = (fy * 1.4 - ry * (wheelbase - 1.4) + splitBrake) / 2.55;
  p.angular +=
    dt *
    (low * (yawAccel - p.angular * (o.stm && !hand ? 1.55 : 0.28)) +
      (1 - low) * (rollingYaw - p.angular) * 14);
  p.angular = clamp(p.angular, -1.65, 1.65);
  // Zero lateral velocity at the rear contact line during parking manoeuvres.
  const rollingLateral = axles[1] * p.angular;
  p.lateral += dt * (low * (fy + ry - p.angular * p.v) +
    (1 - low) * (rollingLateral - p.lateral) * 32);
  p.lateral = clamp(p.lateral, -speed * 0.6, speed * 0.6);
  p.v *= exp(-abs(p.lateral * p.angular) * dt * 0.034);
  p.yaw += p.angular * dt;
  p.x += (sin(p.yaw) * p.v + cos(p.yaw) * p.lateral) * dt;
  p.s += (cos(p.yaw) * p.v - sin(p.yaw) * p.lateral) * dt;
  const next = cp[p.splits.length];
  if (p.racing && p.s >= next) {
    if (abs(p.x - road(next)) <= t.superficies[0].hasta) {
      p.splits.push(p.time);
      p.notice = 'CONTROL ' + p.splits.length + ' / ' + cp.length;
      p.until = p.time + 1.5;
      p.done = p.splits.length === cp.length;
    } else {
      p.s = next - 16;
      recover(p, true);
      p.notice = 'CONTROL OMITIDO   +2 s';
      p.until = p.time + 2;
    }
  }
  if (t.urban) t.constrain(p);
  else if (p.racing && (p.s < 0 || p.s > end || abs(p.x - road(p.s)) > t.limit - 1)) {
    p.s = clamp(p.s, 0, end);
    p.x = road(p.s) + clamp(p.x - road(p.s), 1 - t.limit, t.limit - 1);
    if (!p.done) {
      p.v = p.lateral = 0;
      p.notice = 'FUERA DEL RECORRIDO · R PARA VOLVER';
      p.until = p.time + 1;
    }
  } else if (t.openWorld && !p.racing) {
    // Free drive has no invisible map rectangle. Only the visible cliff and
    // the real guardrail at the lakeside stop the truck.
    const offset = p.x - road(p.s),
      edges = t.collisionEdges || { left: -87.9, right: 8.38 },
      side = offset < edges.left ? -1 : offset > edges.right ? 1 : 0;
    if (side) {
      const edge = side < 0 ? edges.left : edges.right,
        roadAngle = atan(slope(p.s)),
        outward = side * (p.v * sin(p.yaw - roadAngle) + p.lateral);
      p.x = road(p.s) + edge;
      if (outward > 0.03) {
        if (p.hit <= 0) {
          p.collisions++;
          p.hit = 0.4;
          p.notice = side > 0 ? 'CHOQUE CON EL GUARDARRÍL' : 'CHOQUE CON EL TALUD';
          p.until = p.time + 1.5;
        }
        // Reflect the heading and bleed speed like a low-speed impact.
        p.yaw = 2 * roadAngle - p.yaw;
        p.angular *= -0.25;
        p.lateral *= -0.3;
        p.v *= 0.42;
      }
    }
  }
  // Sample terrain under each wheel; each damper reacts to its own contact height.
  const profile = t.elevation || t.height ? roadProfile(t, p.x, p.s, p.yaw) : null;
  const wheelOffsets = profile?.offsets ?? [0, 0, 0, 0];
  // Budget part of the kinetic energy for climbing a raised lip. The
  // damper dissipates the drop, and a slow crawl can still make progress.
  if(t.urban && p.terrainOffsets) {
    let rise=0;
    for(let i=0;i<4;i++) {
      const lift=max(0,wheelOffsets[i]-.035)-max(0,p.terrainOffsets[i]-.035);
      rise+=max(0,lift)*(i<2?front:1-front)*.5;
    }
    p.v-=sign(p.v)*min(abs(p.v)*.35,dt*9,9.81*rise/max(1.5,abs(p.v)));
  }
  p.terrainOffsets=wheelOffsets;
  const suspension = wheelSuspensionStep(p.wheelTravel || [0, 0, 0, 0],
    p.wheelVelocity || [0, 0, 0, 0], wheelOffsets, dt);
  p.wheelTravel = suspension.travel;
  p.wheelVelocity = suspension.velocity;
  const rollTarget = clamp(p.angular * p.v * 0.006 + suspension.roll * 0.32, -0.085, 0.085);
  [p.roll, p.rollRate] = springStep(p.roll, p.rollRate, rollTarget, dt, 82, 13, 0.085);
  const pitchTarget = clamp(((p.v - last) / dt) * 0.005 + suspension.pitch * 0.22, -0.067, 0.038);
  [p.pitch, p.pitchRate] = springStep(p.pitch, p.pitchRate, pitchTarget, dt, 90, 13, 0.067);
  const curvature = profile?.curvature ?? (grade(p.s + 1.6) - grade(p.s - 1.6)) / 3.2;
  const vertical = clamp(curvature * p.v * p.v, -6, 6);
  [p.heave, p.bounce] = springStep(p.heave, p.bounce, -vertical / 128 - suspension.heave * 0.28, dt, 128, 14, 0.06);
  p.angle += (p.yaw - p.angle) * (1 - exp(-7 * dt));
  p.wheelAngle = delta;
  p.wheelSpin = (p.wheelSpin || 0) - (p.v * dt) / tireRadius;
  p.rpm = rpm;
  p.top = max(p.top, kmh);
}
