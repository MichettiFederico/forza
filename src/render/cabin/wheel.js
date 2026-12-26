import { clamp } from '../../core/state.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
export function wheel({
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
}) {
  // Steering column and multifunction wheel, hand grips, double stitching.
  column.position.set(0, -149, -305);
  bar([0, -166, -421], [0, -149, -306], 19, plastic);
  column.scale.x = 1.15;
  column.rotation.x = -0.29;
  ring(89, 10.4, leather, 0, 0, 0, rim, 100);
  ring(80.2, 1.15, rubberized, 0, 0, 4.9, rim, 96);
  for (let i = 0; i < 144; i++) {
    const a = (i * 2 * PI) / 144;
    bar(
      [81 * cos(a), 81 * sin(a), 6.65],
      [81 * cos(a + 0.024), 81 * sin(a + 0.024), 6.65],
      0.49,
      thread,
      rim,
    );
  }
  const keyLine = flat(0xe2e0d9);
  for (const side of [-1, 1]) {
    const grip = mesh(rim, new T.SphereGeometry(1, 18, 14), leather, side * 82, 13, 0);
    grip.scale.set(12, 23, 11);
    grip.rotation.z = side * 0.19;
    block(side * 53, 2, 0, 67, 26, 13, plastic, 6, rim).rotation.z = side * 0.09;
    block(side * 54, -9, 7, 55, 3.4, 3, metal, 1.4, rim).rotation.z = side * 0.1;
    block(side * 57, 4, 7.7, 32, 17, 4, graphite, 2, rim);
    for (let i = -1; i <= 1; i++) {
      block(side * 57 + i * 9, 4, 10, 8, 12, 2.8, plastic, 1, rim);
      block(side * 57 + i * 9, 5, 11.6, 2.2, 0.65, 0.4, keyLine, 0, rim);
    }
    block(side * 22, -54, 1, 10, 62, 9, graphite, 4, rim).rotation.z = side * 0.24;
    block(side * 68, 6, -59, 65, 8, 10, plastic, 4, column).rotation.z = side * 0.15;
  }
  // Proper lower spoke with a satin insert, keeping the original three-spoke wheel.
  block(0, -39, -1, 23, 61, 14, plastic, 7, rim);
  block(0, -50, 7, 13, 39, 2.4, metal, 1, rim);
  block(0, -67, 7.4, 8, 7, 2.5, graphite, 1, rim);
  block(0, -56, 8.5, 8, 1.1, 0.8, keyLine, 0, rim);

  // Multifunction controls receive small tactile separators and scroll wheels.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      block(side * 57, -2 + i * 6, 12.1, 33, 0.75, 0.8, keyLine, 0, rim);
    ring(4.2, 1.05, metal, side * 77, -8, 11.5, rim, 32);
    mesh(rim, new T.CircleGeometry(3.1, 24), piano, side * 77, -8, 12.5);
  }

  block(0, 0, 6, 84, 70, 27, plastic, 13, rim);
  ring(17.6, 1.6, metal, 0, 1, 20, rim);
  mesh(rim, new T.CircleGeometry(16.7, 48), new T.MeshBasicMaterial({ map: badge }), 0, 1, 21);
}
