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
  texture,
}) {
  // Steering column and multifunction wheel, hand grips, double stitching.
  column.position.set(0, -147, -295);
  bar([0, -166, -421], [0, -149, -306], 19, plastic);
  column.scale.set(1.21, 1.085, 1);
  column.rotation.x = -0.22;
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
  // Stitch return along the inner leather seam, following the rim as it turns.
  for (let i = 0; i < 128; i++) {
    const a = i * PI / 64;
    bar([81.5 * cos(a), 81.5 * sin(a), 7.6],
      [83.1 * cos(a + 0.022), 83.1 * sin(a + 0.022), 8.8], 0.28, thread, rim);
  }

  for (const side of [-1, 1]) {
    const grip = mesh(rim, new T.SphereGeometry(1, 18, 14), leather, side * 82, 13, 0);
    grip.scale.set(12, 23, 11);
    grip.rotation.z = side * 0.19;
    block(side * 53, 2, 0, 67, 26, 13, plastic, 6, rim).rotation.z = side * 0.09;
    block(side * 54, -9, 7, 55, 3.4, 3, metal, 1.4, rim).rotation.z = side * 0.1;
    block(side * 57, 4, 7.7, 32, 17, 4, graphite, 2, rim);
    for (let i = -1; i <= 1; i++) {
      block(side * 57 + i * 9, 4, 10, 8, 12, 2.8, plastic, 1, rim);
      block(side * 57 + i * 9, 9, 11.6, 4, 0.38, 0.4, graphite, 0, rim);
    }
    // Open lower spoke with twin polished edges converging towards the rim.
    block(side * 19, -55, 1, 9, 57, 10, piano, 3, rim).rotation.z = side * 0.18;
    bar([side * 20, -32, 7], [side * 11, -76, 7], 1.15, metal, rim);
    bar([side * 28, -28, 5], [side * 17, -78, 5], 0.7, graphite, rim);
    block(side * 68, 6, -59, 65, 8, 10, plastic, 4, column).rotation.z = side * 0.15;
  }
  block(0, -77, 3, 33, 7, 9, piano, 3, rim);
  bar([-11, -76, 7], [11, -76, 7], 1.12, metal, rim);
  block(0, -37, 3, 37, 6, 11, graphite, 2, rim);

  // Multifunction controls receive small tactile separators and scroll wheels.
  for (const side of [-1, 1]) {
    for (const offset of [-4.5, 4.5])
      block(side * 57 + offset, 4, 11.5, 0.55, 11, 0.6, rubberized, 0, rim);
    ring(3.4, 0.57, graphite, side * 75, -6, 9.5, rim, 32);
    mesh(rim, new T.CircleGeometry(3.1, 24), piano, side * 75, -6, 10);
  }

  // Tapered airbag cover, recessed seam and a small chamfer around the badge.
  const pad = new T.Shape();
  pad.moveTo(0, 31);
  pad.bezierCurveTo(29, 31, 42, 20, 41, 8);
  pad.bezierCurveTo(40, -6, 25, -32, 15, -35);
  pad.quadraticCurveTo(0, -38, -15, -35);
  pad.bezierCurveTo(-25, -32, -40, -6, -41, 8);
  pad.bezierCurveTo(-42, 20, -29, 31, 0, 31);
  const cover = new T.ExtrudeGeometry(pad, {
    depth: 12, bevelThickness: 4, bevelSize: 3, bevelSegments: 5, curveSegments: 12,
  });
  mesh(rim, cover, leather, 0, 0, 4).scale.set(0.90, 0.90, 1);
  const seam = mesh(rim, cover, piano, 0, 0, 0);
  seam.scale.set(0.93, 0.93, 0.84);
  // Enamel insert, with the two letters separated at the centre.
  const badge = texture(256, 256, (c) => {
    const base = c.createRadialGradient(74, 39, 12, 146, 155, 188);
    base.addColorStop(0, '#393e43');
    base.addColorStop(.6, '#0d1013');
    base.addColorStop(1, '#1a1c1f');
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    const satin = c.createLinearGradient(36, 14, 171, 248);
    for (const [stop, color] of [[0,'#b3bcc2'],[.26,'#faf9f6'],[.52,'#a3a6aa'],[.84,'#f4f2ec'],[1,'#93989d']])
      satin.addColorStop(stop, color);
    c.strokeStyle = satin;
    c.lineWidth = 13;
    c.beginPath();
    c.arc(128, 128, 115, 0, PI * 2);
    c.stroke();
    c.clip();
    c.lineJoin = 'bevel';
    c.lineWidth = 19;
    c.stroke(new Path2D('M74 20 L124 115 L132 115 L182 20 M20 78 L81 221 L124 138 L132 138 L175 221 L236 78'));
  });
  ring(19.6, 0.8, graphite, 0, 1, 20, rim);
  ring(17.6, 1.6, metal, 0, 1, 20, rim);
  mesh(rim, new T.CircleGeometry(16.7, 48), new T.MeshBasicMaterial({ map: badge }), 0, 1, 21);
}
