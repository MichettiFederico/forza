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
}
