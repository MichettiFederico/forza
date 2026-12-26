const T = THREE,
  { PI, sin, cos } = Math;
export function wheelSets({ box, mesh, body, car, black, blue, chrome, rubber, badge }) {
  let wheels = [];
  for (let s of [-1, 1]) {
    box(0.923 * s, 1.225, 1.69, 0.07, 0.08, 1.82, blue, 0.034);
    box(0.84 * s, 1.482, 0.673, 0.156, 0.6, 0.2, blue, 0.07);
    box(1.024 * s, 1.31, -1.23, 0.255, 0.158, 0.166, black, 0.07);
    box(1.025 * s, 1.361, -1.235, 0.254, 0.077, 0.167, blue, 0.038);
    box(0.99 * s, 0.32, -0.08, 0.16, 0.08, 2.26, chrome, 0.04);
    for (let z of [0.55, -0.53]) {
      box(0.971 * s, 1.075, z, 0.041, 0.038, 0.196, chrome, 0.018);
      box(0.966 * s, 0.844, z + 0.22, 0.003, 0.65, 0.008, black);
    }
    for (let z of [-1.64, 1.47]) {
      const wheel = new T.Group();
      wheel.position.set(0.904 * s, 0.403, z);
      car.add(wheel);
      wheels.push(wheel);
      function cyl(radius, len, m, x) {
        mesh(wheel, new T.CylinderGeometry(radius, radius, len, 32), m, s * x).rotation.z = PI / 2;
      }
      cyl(0.403, 0.29, rubber, 0);
      cyl(0.274, 0.021, chrome, 0.15);
      cyl(0.249, 0.022, black, 0.154);
      cyl(0.205, 0.009, chrome, 0.165);
      cyl(0.187, 0.01, rubber, 0.167);
      cyl(0.086, 0.03, chrome, 0.166);
      for (const r of [0.284, 0.355, 0.371])
        mesh(
          wheel,
          new T.TorusGeometry(r, 0.004, 5, 40),
          r < 0.3 ? chrome : rubber,
          s * (r < 0.3 ? 0.153 : 0.14),
        ).rotation.y = PI / 2;
      mesh(
        wheel,
        new T.CircleGeometry(0.049, 24),
        new T.MeshBasicMaterial({ map: badge }),
        0.19 * s,
      ).rotation.y = (s * PI) / 2;
      for (let i = 0; i < 5; i++)
        for (let offset of [-0.06, 0.06])
          box(0.17 * s, 0, 0, 0.02, 0.48, 0.017, chrome, 0, wheel).rotation.x = (i * PI) / 5 + offset;
      for (let n = 0; n < 36; n++) {
        const a = (n * PI) / 18;
        box(0, 0.399 * cos(a), 0.399 * sin(a), 0.277, 0.011, 0.038, rubber, 0, wheel).rotation.x = a;
      }
      for (let n = 0; n < 6; n++) {
        const a = (n * PI) / 3;
        box(0.185 * s, 0.06 * cos(a), 0.06 * sin(a), 0.013, 0.016, 0.016, black, 0, wheel);
      }
      mesh(body, new T.TorusGeometry(0.462, 0.059, 6, 24, PI), black, 0.973 * s, 0.415, z).rotation.y =
        PI / 2;
    }
  }
  return wheels;
}
