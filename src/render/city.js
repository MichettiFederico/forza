import { facades } from './facades.js';
const { sin, cos, atan } = Math;

// Panoramic, overlapping low granite ridges under a late afternoon sky.
function hills(texture, rand) {
  const sky = texture(2048, 768, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [p, color] of [
      [0, '#165483'],
      [0.32, '#639dc1'],
      [0.54, '#ffc493'],
      [0.73, '#fdefc5'],
      [1, '#977565'],
    ])
      g.addColorStop(p, color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const sun = c.createRadialGradient(1180, 451, 7, 1180, 451, 360);
    sun.addColorStop(0, '#fffde2');
    sun.addColorStop(0.14, '#ffcf89b4');
    sun.addColorStop(1, '#ffa55700');
    c.fillStyle = sun;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      c.fillStyle = '#ffe4bf11';
      c.beginPath();
      c.ellipse(rand() * w, 150 + rand() * 320, rand() * 152, rand() * 7, -0.065, 0, 7);
      c.fill();
    }
    for (let j = 0; j < 4; j++) {
      for (let x = 0; x < w; x++) {
        const y =
          476 +
          53 * j +
          sin(x * 0.009 + j * 2) * 38 +
          sin(x * 0.019 + j) * 12 +
          sin(x * 0.065) * 3 +
          rand() * 3;
        c.fillStyle = ['#b18378', '#946e6c', '#635962', '#474e55'][j];
        c.fillRect(x, y, 1, h - y);
        for (let i = 0; i < 13; i++) {
          c.fillStyle = rand() > 0.5 ? '#e2b17a2e' : '#1e2d3422';
          c.fillRect(x, y + rand() * 54, 3, 2);
        }
      }
    }
  });
  document.getElementById('sky').style.backgroundImage =
    'url(' + sky.image.toDataURL('image/jpeg', 0.94) + ')';
  sky.dispose();
}
export function cityBlocks({ track, texture, strip, grass, cube, batch, grove, scene, mesh, rand }) {
  const T = THREE,
    { road, hill, slope } = track;
  hills(texture, rand);
  const lane = track.superficies[0].hasta;
  const atlas = new T.MeshBasicMaterial({
    map: facades(texture, rand),
    side: T.DoubleSide,
    vertexColors: true,
  });
  const masonry = new T.MeshLambertMaterial({ color: 0xffffff });
  const unlit = new T.MeshBasicMaterial({ color: 0xffffff });
  const sidewalk = new T.MeshBasicMaterial({ color: 0xbfb1a1, side: T.DoubleSide });
  const shadow = new T.MeshBasicMaterial({
    color: 0x281e28,
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  const ellipse = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const cone = new T.ConeGeometry(1, 1, 8);
  const clock = texture(256, 256, (c) => {
    c.fillStyle = '#fcdfad';
    c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    c.fillStyle = '#392824';
    for (let i = 0; i < 12; i++) {
      c.fillRect(-5, -116, 10, 18);
      c.rotate(Math.PI / 6);
    }
    c.fillRect(-5, -84, 10, 89);
    c.rotate(2.37);
    c.fillRect(-4, -74, 8, 80);
  });
  const clockFace = new T.MeshBasicMaterial({ map: clock });
  const labels = [
    'TANDIL',
    'PLAZA DEL CENTRO',
    'AV. ESPAÑA',
    'LAS SIERRAS',
    'PARQUE INDEPENDENCIA',
    'PASEO DEL LAGO',
  ];
  const plaques = labels.map(
    (name) =>
      new T.MeshBasicMaterial({
        map: texture(512, 128, (c) => {
          c.fillStyle = '#094e48';
          c.fillRect(0, 0, 512, 128);
          c.strokeStyle = '#ffffeb';
          c.lineWidth = 5;
          c.strokeRect(8, 8, 496, 112);
          c.fillStyle = '#ffffff';
          c.font = 'bold 53px Arial';
          c.textAlign = 'center';
          c.fillText(name, 256, 84, 462);
        }),
      }),
  );
  const signPlane = new T.PlaneGeometry(4.4, 1.1);
  return (a, b) => {
    const v = [],
      uv = [],
      colors = [],
      idx = [],
      blocks = [],
      bright = [],
      trees = [],
      shadows = [],
      spires = [];
    function box(x, y, z, w, h, d, color, list = blocks, rot = atan(slope(z))) {
      list.push([road(z) + x, y, -z, w, h, d, -rot, color]);
    }
    function shop(side, z, width, height, slot) {
      const x = side * 13.4,
        z0 = z - width / 2,
        z1 = z + width / 2;
      const k = v.length / 3,
        l = ((slot % 4) + 0.003) / 4,
        r = l + 0.248,
        bottom = slot < 4 ? 0.502 : 0.002,
        top = bottom + 0.496;
      for (const [s, y, light] of [
        [z0, -0.1, 0.58],
        [z1, -0.1, 0.61],
        [z1, height, 1],
        [z0, height, 1],
      ]) {
        v.push(road(s) + x, hill(s) + y, -s);
        const shade = light * (side === 1 ? 0.78 : 1);
        colors.push(shade, shade * 0.97, shade * 0.94);
      }
      if (side < 0) uv.push(l, bottom, r, bottom, r, top, l, top);
      else uv.push(r, bottom, l, bottom, l, top, r, top);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      box(
        side * 19.72,
        height / 2 - 0.31,
        z,
        12,
        height + 0.47,
        width - 0.1,
        [0xb38a70, 0x987064, 0xc3af95, 0xceae8d][slot % 4],
      );
      box(side * 13.63, height, z, 1, 0.32, width, 0xf5d2ac);
      box(side * 12.92, height * 0.31, z, 1.53, 0.16, width - 0.2, slot % 2 ? 0x633637 : 0x304344);
      if (slot % 3 === 0) box(side * 19, height + 0.68, z, 3.2, 1.4, 3.2, 0x655e58);
    }
    for (const side of [-1, 1]) {
      const left = side === -1;
      strip(a, b, left ? -13.7 : lane, left ? -lane : 13.7, 0.072, 0.072, sidewalk, 1);
      strip(a, b, left ? -170 : 13.7, left ? -13.7 : 170, 0, 0, grass, 16);
      const park = (a === 0 && left) || (a >= 1500 && a < 2100 && left) || (a >= 2700 && !left);
      for (let j = 0; j < 10; j++) {
        const z = a + 7.5 + j * 15;
        if (!park && j === 6) {
          box(side * 30, -0.026, z, 44, 0.24, 11, 0x434345, blocks, 0);
          box(side * 44, 4.5, z, 14, 10, 24, 0xb69880);
          for (let line = 0; line < 7; line++)
            box(side * 9.54, 0.117, z - 4 + line * 1.3, 2.7, 0.02, 0.57, 0xf9f5e6, bright);
          continue;
        }
        if (!park) shop(side, z, 14.96, 7 + Math.floor(rand() * 4) * 2.14, Math.floor(rand() * 8));
        else {
          const h = 7 + rand() * 7;
          trees.push([road(z) + side * (15 + rand() * 19), h / 2, -z, h, h]);
          box(side * 13, 0.28, z, 1, 0.52, 14.9, 0x938574);
          box(side * 11.45, 0.55, z, 1, 0.18, 3.1, 0x885b3e);
          for (let r of [-1, 1]) box(side * 11.45, 0.28, z + r, 0.88, 0.55, 0.18, 0x272935);
        }
        box(side * (lane + 0.15), 0.06, z, 0.3, 0.18, 15.3, 0xd1c5b5);
        if (j % 2 === 0) {
          const h = 6.1 + rand() * 3.2;
          trees.push([road(z) + side * 9.54, h / 2 + 0.06, -z, h, h]);
          shadows.push([road(z) + side * 8.8, 0.105, -z, 2.8, 1, 3.7, 0]);
        } else {
          box(side * 8.23, 3.52, z, 0.122, 7, 0.122, 0x272d32);
          box(side * 8.23, 0.51, z, 0.25, 1, 0.25, 0x1b2021);
          box(side * 7.33, 7, z, 1.96, 0.109, 0.126, 0x282b2d);
          box(side * 6.32, 6.96, z, 1.08, 0.15, 0.38, 0x373b3b);
          box(side * 6.32, 6.87, z, 0.98, 0.06, 0.36, 0xffe0a7, bright);
        }
      }
      for (let z = a + 3; z < b; z += 9)
        box(side * lane * 0.5, 0.038, z, 0.103, 0.021, 3.7, 0xf7f5da, bright);
    }
    if (a === 0 || a === 1650) {
      const z = a + 56;
      // Portico, stone plinth, belfry, louvres and the clock over the square.
      box(-26, 5, z, 17, 10, 23, 0xe3c49b);
      box(-26, 10, z, 17.6, 0.65, 23.5, 0xffe3bf);
      box(-26, 9.25, z, 17.2, 0.31, 23.4, 0x8d6244);
      box(-26, 1, z, 17.1, 2, 23.4, 0xbca08a);
      for (let k = 0; k < 4; k++) box(-26, 0.15 + k * 0.26, z - 13.5 + k * 0.54, 10, 0.3, 1.2, 0xc9b4a1);
      for (let k = -2; k <= 2; k++) {
        const dx = -26 + k * 3.04;
        box(dx, 4.85, z - 11.54, 2.6, 6.9, 0.32, 0xffe6b4);
        box(dx, 4.72, z - 11.73, 2.16, 6.6, 0.24, 0x47302b);
        box(dx, 4.3, z - 11.93, 0.081, 6, 0.17, 0xb08a60);
        box(dx, 6.4, z - 11.9, 2.2, 0.15, 0.19, 0xb08a60);
        box(dx + 1.34, 5, z - 12, 0.44, 8, 0.6, 0xffebc6);
      }
      for (let side of [-1, 1]) {
        box(-21 + side * 2.95, 17, z - 3.28, 0.46, 14, 0.36, 0xfce3b9);
        box(-21 + side * 1.14, 13.1, z - 3.28, 1.21, 4.5, 0.33, 0x392626);
        for (let k = 0; k < 9; k++)
          box(-21 + side * 1.14, 11.35 + k * 0.46, z - 3.48, 1.28, 0.11, 0.18, 0x90684d);
      }
      // Flag beside the square.
      box(-14.3, 5, z - 21, 0.086, 10, 0.086, 0xacb1bc);
      for (let i = -1; i <= 1; i++)
        box(-15.58, 9.1 + i * 0.49, z - 21, 2.56, 0.49, 0.06, i === 0 ? 0xfffbe8 : 0x76bcf0, bright);
      box(-15.58, 9.1, z - 21.05, 0.29, 0.29, 0.08, 0xf6b531, bright);
      for (const offset of [-30, -22, 23, 33]) {
        box(-18.4, 0.51, z + offset, 8, 1.1, 1.16, 0x446427);
        box(-19, 0.19, z + offset, 9, 0.35, 1.43, 0xc9b5a2);
      }
      box(-21, 12, z, 6.5, 24, 6.5, 0xffddaf);
      for (let h of [10, 16, 22, 24]) box(-21, h, z, 7.22, 0.51, 7.22, 0xfdf2d7);
      spires.push([road(z) - 21, 28, -z, 5, 8, 5, 0, 0x457267]);
      box(-21, 32.3, z, 0.22, 3.4, 0.22, 0x544435);
      box(-21, 33, z, 1.56, 0.21, 0.2, 0x544435);
      mesh(scene, new T.CircleGeometry(2, 30), clockFace, road(z) - 21, 19 + hill(z), -z + 3.85);
      for (let j = 0; j < 8; j++) box(-17, 4.4, z + j * 2.8 - 10, 0.67, 9, 0.55, 0xffe8c7);
    }
    const z = a + 26;
    mesh(
      scene,
      signPlane,
      plaques[Math.min(5, Math.max(0, Math.floor(a / 600)))],
      road(z) + 8.82,
      hill(z) + 3.31,
      -z,
    );
    box(9.62, 1.6, z + 0.13, 0.12, 3.2, 0.12, 0x434641);
    for (let j = -7; j <= 7; j++) box(j * 0.92, 0.04, a + 46, 0.54, 0.017, 2.9, 0xe9e4d5, bright);
    if (v.length) {
      const geometry = new T.BufferGeometry();
      geometry.setIndex(idx);
      for (const [key, data, size] of [
        ['position', v, 3],
        ['color', colors, 3],
        ['uv', uv, 2],
      ])
        geometry.setAttribute(key, new T.Float32BufferAttribute(data, size));
      mesh(scene, geometry, atlas);
    }
    batch(cube, masonry, blocks);
    batch(cube, unlit, bright);
    batch(ellipse, shadow, shadows);
    if (spires.length) batch(cone, masonry, spires);
    grove(trees, [], []);
  };
}
