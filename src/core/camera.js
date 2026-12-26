import { clamp, $ } from './state.js';
export function updateCamera(cam, p, dt) {
  const {
    look,
    options: { view },
    track: { hill, grade },
    s,
    yaw,
    x,
    roll,
    pitch,
    heave,
    angle,
  } = p;
  const { sin, cos, min, abs, PI } = Math,
    speed = abs(p.v) * 3.6;
  const altitude = p.track.urban ? p.track.height(x, s) : (p.track.elevation ? p.track.elevation(x, s) : hill(s));
  const damping = 1 - Math.exp(-dt * 11);
  look.pan += (look.tx - look.pan) * damping;
  look.tilt += (look.ty - look.tilt) * damping;
  if (p.inspect) {
    const { az, el } = p.inspect,
      theta = az - yaw;
    const clearance = min(
      1.38 / (abs(sin(az)) + 0.0001),
      (cos(az) > 0 ? 3.46 : 2.57) / (abs(cos(az)) + 0.0001),
    );
    const radius = Math.max(p.inspect.radius, clearance);

    const focusX = x - 0.45 * sin(yaw),
      focusZ = -s - 0.45 * cos(yaw);
    cam.position.set(
      focusX + sin(theta) * radius * cos(el),
      altitude + Math.max(0.37, 1.34 + radius * sin(el)),
      focusZ + cos(theta) * radius * cos(el),
    );
    cam.lookAt(focusX, altitude + 1.34, focusZ);
    const lens = 43 + 6 * clamp(4 - radius, 0, 1);
    if (cam.fov !== lens) {
      cam.fov = lens;
      cam.updateProjectionMatrix();
    }
    $('sky').style.backgroundPosition =
      clamp(50 - theta * 26, 0, 100) + '% ' + min(0, 100 * Math.tan(el) * -0.9 - 9) + 'vh';
    return;
  }
  const a = view === 3 ? yaw + look.pan : view === 2 ? yaw : angle + look.pan;
  const fov = view === 3 ? 66 + min(4, speed * 0.02) : 54 + min(11, speed * 0.054);
  if (abs(cam.fov - fov) > 0.12) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  const dist = [7.65, 10.6, -1.975, -0.44][view],
    height = [3.04, 4.72, 1.56, 1.54 + heave * 0.7][view];
  const facing = view === 3 ? yaw : a,
    rise = p.track.urban ? p.track.gradient(x, s, facing) : (p.track.gradeAt ? p.track.gradeAt(x, s, facing) : grade(s) * cos(facing));
  const shake = (p.hit * 0.042 + min(0.003, abs(p.slip) * 0.008)) * sin(81 * p.time);
  cam.position.set(x - sin(facing) * dist, height + altitude - dist * rise, -s + cos(facing) * dist);
  if (view === 3) {
    cam.position.x -= 0.37 * cos(yaw);
    cam.position.z -= 0.37 * sin(yaw);
  }
  const elevation =
    (view === 3 ? -0.109 + pitch * 0.54 + look.tilt : view === 2 ? -0.055 : -0.164) +
    rise * 0.89 +
    shake;
  cam.rotation.set(elevation, -a, view === 3 ? roll * 0.32 : roll * 0.04, 'YXZ');
  const horizon = 0.5 + Math.tan(elevation) / 2 / Math.tan((cam.fov * PI) / 360);
  $('sky').style.backgroundPosition =
    clamp(50 + atanView(a) * 39, 0, 100) + '% ' + min(0, 100 * horizon - 57.4) + 'vh';
}
function atanView(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
