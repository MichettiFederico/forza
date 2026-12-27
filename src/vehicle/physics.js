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
// Match road speed to the new ratio set without resetting the vehicle or GPS.
export function setTransmission(p, useManual) {
  if (p.options.manual === useManual) return;
  p.options.manual = useManual;
  const limits = useManual ? manual : automatic;
  const kmh = Math.max(0, p.v * 3.6);
  let gear = 1;
  while (gear < limits.length - 1 && kmh > limits[gear] - 5) gear++;
  p.previousGear = p.gearNow = gear;
  p.shift = 0;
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
  p.gearHighlight = 0.85;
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
  p.steer += (turn - p.steer) * (1 - exp(-dt * (pad?.active && !keyboard ? 22 : turn ? 5.8 : 9)));
  const delta = (p.steer * 0.54) / (1 + 0.009 * speed * speed);
  // Axle loads and a combined longitudinal/lateral friction budget.
  const front = clamp(0.55 - (p.accel * 0.68) / (9.81 * 3.11), 0.32, 0.79);
  const contact = (z) =>
    t.urban
      ? t.contact(p.x + sin(p.yaw) * z, p.s + cos(p.yaw) * z)
      : t.surface(p.x + sin(p.yaw) * z - road(p.s + cos(p.yaw) * z));
  const f = contact(1.4),
    r = contact(-1.71);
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
  const request =
    up && kmh < limits[gear] + 4
      ? throttle * torque * min(5.9 / Math.sqrt(gear), 108 / max(1, speed)) + (p.boosting ? 3 : 0)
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
  p.accel = slowing
    ? -sign(last) * (gripF + gripR) * (o.abs ? 0.94 : 0.73) * (down ? brake : throttle)
    : hand
      ? -sign(last) * gripR
      : drive;
  const drag = p.ground.resistencia + 0.00075 * speed * speed;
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
  const ar = -atan2(p.lateral - 1.71 * p.angular, max(speed, 3));
  const fy = tire(af, f.pico) * gripF * reserveF * (slowing && !o.abs ? 0.12 : 1);
  const ry = (tire(ar, r.pico) * gripR * reserveR * (hand ? 0.24 : 1)) / (1 + p.spin * 0.31);
  p.slip = ar;
  const low = clamp((speed - 3) / 5, 0, 1);
  const yawAccel = (fy * 1.4 - ry * 1.71) / 2.55;
  p.angular +=
    dt *
    (low * (yawAccel - p.angular * (o.stm && !hand ? 1.55 : 0.28)) +
      (1 - low) * ((p.v * Math.tan(delta)) / 3.11 - p.angular) * 14);
  p.angular = clamp(p.angular, -1.65, 1.65);
  p.lateral += dt * (low * (fy + ry - p.angular * p.v) - (1 - low) * p.lateral * 12);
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
  p.wheelSpin = (p.wheelSpin || 0) - (p.v * dt) / 0.403;
  p.rpm = rpm;
  p.top = max(p.top, kmh);
}
