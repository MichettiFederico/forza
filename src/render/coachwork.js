// Shared front and rear trim, baked into the body by truck.combineParts.
export function coachwork({ mesh, texture, plane, body, box, chrome, black, flat, blue, led, rail }) {
  const T = THREE,
    white = flat(0xe2f5ff),
    ruby = flat(0x7b0814);
  const plate = texture(768, 216, (c) => {
    c.fillStyle = '#09121d';
    c.fillRect(0, 0, 768, 216);
    c.fillStyle = '#f5f4ed';
    c.fillRect(9, 9, 750, 198);
    c.fillStyle = '#194985';
    c.fillRect(9, 9, 750, 41);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = 'bold 25px Arial';
    c.fillText('REPÚBLICA ARGENTINA', 384, 40);
    c.fillStyle = '#16181d';
    c.font = 'bold 154px Arial';
    c.fillText('AF 040 AR', 384, 184, 698);
  });
  const sign = new T.MeshBasicMaterial({ map: plate });
  box(0, 0.565, -2.588, 1.89, 0.29, 0.22, blue, 0.065);
  box(0, 0.56, -2.69, 1.18, 0.23, 0.067, black, 0.031);
  box(0, 0.392, -2.61, 1.5, 0.078, 0.2, chrome, 0.035);
  for (let i = -9; i <= 9; i++) {
    box(i * 0.057, 0.91, -2.651, 0.016, 0.382, 0.015, black);
    box(i * 0.058, 0.55, -2.725, 0.012, 0.2, 0.012, chrome);
  }
  for (const side of [-1, 1]) {
    const front = side < 0;
    const plateMesh = mesh(body, plane, sign, 0, front ? 0.613 : 0.478, front ? -2.738 : 2.718);
    plateMesh.scale.set(0.51, 0.137, 1);
    if (front) plateMesh.rotation.y = Math.PI;
    const part = (x, y, z, ...args) => box(x * side, y, z, ...args);
    part(0.753, 1, -2.63, 0.395, 0.212, 0.117, black, 0.045);
    for (const x of [0.677, 0.837]) {
      for (const [r, z, m] of [
        [0.071, -2.695, chrome],
        [0.058, -2.702, black],
        [0.038, -2.71, white],
      ])
        mesh(body, new T.CylinderGeometry(r, r, 0.012, 24), m, x * side, 1, z).rotation.x = Math.PI / 2;
    }
    part(0.75, 0.911, -2.703, 0.343, 0.015, 0.015, white);
    part(0.921, 0.976, -2.703, 0.016, 0.143, 0.017, white);
    part(0.758, 1.11, -2.662, 0.394, 0.017, 0.061, chrome);
    part(0.769, 0.58, -2.676, 0.312, 0.159, 0.076, black, 0.032);
    part(0.769, 0.598, -2.718, 0.2, 0.032, 0.012, white);
    part(0.842, 0.902, 2.585, 0.219, 0.483, 0.16, black, 0.047);
    part(0.842, 0.907, 2.653, 0.201, 0.454, 0.043, ruby, 0.02);
    for (const y of [0.72, 0.93, 1.047]) {
      part(0.844, y, 2.684, 0.165, 0.026, 0.019, led, 0.009);
      part(0.919, y + 0.039, 2.683, 0.018, 0.09, 0.015, led);
      for (let j = 0; j < 7; j++) part(0.771 + j * 0.019, y + 0.035, 2.679, 0.011, 0.012, 0.008, led);
    }
    part(0.845, 0.843, 2.677, 0.16, 0.047, 0.019, chrome);
    part(0.75, 0.87, 2.635, 0.012, 0.49, 0.013, black);
    part(0.465, 0.59, 2.694, 0.18, 0.013, 0.015, white);
    part(0.97, 1.027, -1.21, 0.019, 0.082, 0.245, black, 0.009);
    for (let j = 0; j < 3; j++) part(0.984, 1.004 + j * 0.022, -1.21, 0.01, 0.01, 0.183, chrome);
    part(0.97, 0.6, -0.07, 0.019, 0.054, 2.003, black, 0.009);
    part(0.983, 0.606, -0.07, 0.01, 0.014, 1.94, chrome);
    part(1.03, 1.324, -1.316, 0.174, 0.012, 0.01, white);
    for (const z of [-1.64, 1.47]) {
      mesh(
        body,
        new T.TorusGeometry(0.514, 0.026, 8, 36, Math.PI),
        blue,
        side * 0.973,
        0.415,
        z,
      ).rotation.y = Math.PI / 2;
    }
    rail([side * 0.97, 1.156, 0.832], [side * 0.97, 1.156, 2.49], 0.011, chrome);
  }

  // Argentine Amarok V6 MY25 facelift: sculpted hood, wide chrome grille,
  // VW medallion, slim LED signatures and the deep lower intake.
  const dark = new T.MeshStandardMaterial({ color: 0x111820, roughness: 0.34, metalness: 0.18 });
  const satin = new T.MeshStandardMaterial({ color: 0x8e9aa2, roughness: 0.28, metalness: 0.72 });
  const lens = new T.MeshPhysicalMaterial({ color: 0xdcecff, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.94, clearcoat: 1 });
  const redLens = new T.MeshStandardMaterial({ color: 0x8f1019, roughness: 0.24, metalness: 0.12 });
  // Raised bonnet shoulders and front fascia details.
  for (const side of [-1, 1]) {
    const ridge = box(side * 0.48, 1.405, 1.94, 0.055, 0.025, 1.17, blue, 0.018);
    ridge.rotation.x = -0.035;
    box(side * 0.72, 1.395, 2.04, 0.025, 0.018, 0.93, blue, 0.008);
    // MY25 slim headlamps, with separate DRL brow and projector.
    box(side * 0.665, 1.112, 2.666, 0.53, 0.19, 0.075, dark, 0.055);
    box(side * 0.665, 1.157, 2.708, 0.47, 0.042, 0.018, lens, 0.018);
    box(side * 0.665, 1.091, 2.711, 0.17, 0.092, 0.018, satin, 0.025);
    box(side * 0.665, 1.091, 2.723, 0.105, 0.062, 0.012, dark, 0.02);
    // Vertical corner light signature and fog/turn lamp pocket.
    box(side * 0.83, 0.79, 2.672, 0.16, 0.31, 0.055, dark, 0.04);
    box(side * 0.83, 0.805, 2.706, 0.075, 0.225, 0.014, lens, 0.025);
    box(side * 0.83, 0.59, 2.691, 0.24, 0.12, 0.055, dark, 0.025);
    box(side * 0.83, 0.59, 2.724, 0.11, 0.055, 0.012, satin, 0.02);
    // Door shut lines, body-colour handles and mirror housings.
    for (const z of [-0.91, 0.39]) {
      box(side * 0.974, 1.01, z, 0.012, 0.31, 0.009, dark, 0.004);
      box(side * 0.982, 1.29, z + 0.18, 0.11, 0.035, 0.045, blue, 0.014);
      box(side * 0.991, 1.30, z + 0.18, 0.052, 0.009, 0.012, satin, 0.004);
    }
    const mirror = box(side * 1.035, 1.48, 0.68, 0.22, 0.13, 0.32, black, 0.055);
    mirror.rotation.y = side * 0.08;
    box(side * 1.046, 1.49, 0.84, 0.018, 0.072, 0.19, satin, 0.012);
    // Wheel-arch moulding: stronger, body-colour MY25 overfender lip.
    for (const z of [-1.64, 1.47]) {
      const flare = mesh(body, new T.TorusGeometry(0.49, 0.036, 8, 48, Math.PI), black, side * 0.976, 0.414, z);
      flare.rotation.y = Math.PI / 2;
    }
    // Chrome side step and its dark anti-slip upper surface.
    box(side * 0.99, 0.345, -0.08, 0.12, 0.085, 2.32, satin, 0.035);
    box(side * 0.99, 0.391, -0.08, 0.105, 0.014, 2.18, dark, 0.008);
  }
  // Wide grille with three horizontal chrome bars and the central VW roundel.
  box(0, 1.115, 2.681, 0.78, 0.31, 0.045, dark, 0.055);
  for (const y of [1.035, 1.105, 1.175]) {
    box(0, y, 2.711, 0.73, 0.025, 0.014, satin, 0.009);
  }
  const vwRing = mesh(body, new T.TorusGeometry(0.105, 0.018, 8, 32), satin, 0, 1.115, 2.735);
  vwRing.rotation.x = Math.PI / 2;
  const vwDisc = mesh(body, new T.CircleGeometry(0.094, 32), dark, 0, 1.115, 2.733);
  // VW monogram, simplified as raised strokes on the badge.
  box(0, 1.13, 2.744, 0.014, 0.09, 0.012, satin, 0.004);
  box(0, 1.105, 2.744, 0.115, 0.012, 0.012, satin, 0.004);
  box(-0.035, 1.094, 2.744, 0.012, 0.035, 0.012, satin, 0.004);
  box(0.035, 1.094, 2.744, 0.012, 0.035, 0.012, satin, 0.004);
  // Lower air intake and skid-plate finish.
  box(0, 0.73, 2.688, 1.23, 0.22, 0.065, dark, 0.055);
  for (let x = -5; x <= 5; x++) box(x * 0.095, 0.73, 2.727, 0.018, 0.16, 0.012, satin, 0.006);
  box(0, 0.48, 2.686, 1.58, 0.075, 0.13, satin, 0.035);
  // Rear tailgate lettering and revised LED signature.
  for (let i = -3; i <= 3; i++) box(i * 0.145, 0.89, -2.704, 0.075, 0.018, 0.014, satin, 0.006);
  for (const side of [-1, 1]) {
    box(side * 0.842, 0.91, -2.706, 0.055, 0.31, 0.018, redLens, 0.018);
    box(side * 0.842, 0.91, -2.719, 0.018, 0.23, 0.009, led, 0.006);
  }

}
