// One upholstered seat mesh shared across the two views. All dimensions in metres.
export function seats({ texture, mesh, box, combineParts, chrome, black }) {
  const T = THREE;
  const grain = texture(512, 512, (c) => {
    c.fillStyle = '#292b2d';
    c.fillRect(0, 0, 512, 512);
    let seed = 71;
    for (let i = 0; i < 80000; i++) {
      seed = (seed * 16807) % 2147483647;
      c.fillStyle = i % 2 ? '#aeb2b526' : '#08090a42';
      c.fillRect(seed % 512, (seed >> 9) % 512, 1.7, 1.2);
    }
    for (let y = 0; y < 512; y += 8)
      for (let x = 0; x < 512; x += 8) {
        c.fillStyle = '#10121478';
        c.fillRect(x, y, 2, 2);
        c.fillStyle = '#c3c5c52b';
        c.fillRect(x, y + 2, 2, 1);
      }
    // Fine perforation on the central leather inserts, not a loud pattern.
    for (let y = 16; y < 512; y += 12)
      for (let x = 16; x < 512; x += 12) {
        c.beginPath();
        c.arc(x + ((y / 12) % 2) * 4, y, 0.85, 0, Math.PI * 2);
        c.fillStyle = '#07080950';
        c.fill();
      }
    for (const side of [-1, 1])
      for (let k = -512; k <= 1024; k += 128) {
        c.beginPath();
        c.moveTo(k, 0);
        c.lineTo(k + side * 512, 512);
        c.strokeStyle = '#11131538';
        c.lineWidth = 7;
        c.setLineDash([]);
        c.stroke();
        c.strokeStyle = '#b9bcbf55';
        c.lineWidth = 1.7;
        c.setLineDash([6, 4]);
        c.stroke();
      }
  });
  const pad = new T.MeshStandardMaterial({
    map: grain,
    roughness: 0.72,
    bumpMap: grain,
    bumpScale: 0.0012,
  });
  const hide = new T.MeshStandardMaterial({ color: 0x292b2e, roughness: 0.72 });
  const piping = new T.MeshLambertMaterial({ color: 0x777b7e });
  const set = new T.Group();
  const add = (x, y, z, w, h, d, m, r = 0) => box(x, y, z, w, h, d, m, r, set);
  function back(x, z, front) {
    const width = front ? 0.52 : 0.46;
    add(x, 1.19, z, width, 0.52, 0.158, black, 0.076).rotation.x = 0.133;
    add(x, 1.18, z - 0.049, width - 0.056, 0.493, 0.135, hide, 0.063).rotation.x = 0.133;
    add(x, 1.187, z - 0.116, width - 0.19, 0.437, 0.036, pad, 0.017).rotation.x = 0.133;
    for (const side of [-1, 1]) {
      add(
        x + side * (width / 2 - 0.065),
        1.165,
        z - 0.106,
        0.098,
        0.427,
        0.139,
        hide,
        0.048,
      ).rotation.x = 0.14;
      add(x + side * (width / 2 - 0.109), 1.183, z - 0.157, 0.004, 0.383, 0.006, piping).rotation.x =
        0.14;
      add(x + side * 0.079, 1.462, z + 0.023, 0.012, 0.096, 0.012, chrome);
    }
    add(x, 1.538, z + 0.027, 0.268, 0.176, 0.144, hide, 0.061).rotation.x = -0.085;
    add(x, 1.538, z - 0.031, 0.225, 0.138, 0.043, hide, 0.02);
    for (let n = -7; n <= 7; n++) {
      for (const sign of [-1, 1]) {
        add(x + sign * 0.097, 1.535 + n * 0.007, z - 0.054, 0.002, 0.004, 0.002, piping);
        add(x + n * 0.012, 1.535 + sign * 0.056, z - 0.053, 0.008, 0.002, 0.002, piping);
      }
    }
    add(x, 1.535, z - 0.054, 0.115, 0.035, 0.004, pad);
    add(x, 0.954, z - 0.285, width, 0.126, 0.534, hide, 0.056);
    add(x, 1.018, z - 0.293, width - 0.15, 0.039, 0.428, pad, 0.018);
  }
  for (const side of [-1, 1]) {
    back(side * 0.436, -0.128, true);
    back(side * 0.489, 0.582, false);
    add(side * 0.436, 0.838, -0.23, 0.055, 0.075, 1.06, chrome, 0.018);
    add(side * 0.436, 0.838, -0.23, 0.021, 0.036, 0.82, black, 0.009);
    add(side * 0.739, 1.233, -0.222, 0.043, 0.498, 0.015, black).rotation.z = side * 0.14;
    add(side * 0.739, 1.425, -0.217, 0.077, 0.043, 0.036, chrome, 0.016);
    add(side * 0.191, 1.034, -0.277, 0.046, 0.08, 0.065, black, 0.016);
    add(side * 0.191, 1.077, -0.277, 0.04, 0.012, 0.043, new T.MeshLambertMaterial({ color: 0x971620 }));
  }
  add(0, 1.189, 0.565, 0.575, 0.494, 0.162, hide, 0.066);
  add(0, 1.472, 0.57, 0.248, 0.119, 0.138, hide, 0.048);
  add(0, 1.014, -0.346, 0.316, 0.251, 0.626, black, 0.052);
  add(0, 1.127, -0.337, 0.303, 0.079, 0.412, hide, 0.036);
  add(0, 0.897, -0.453, 1.72, 0.041, 2.36, black);
  combineParts(set);
  return set;
}
