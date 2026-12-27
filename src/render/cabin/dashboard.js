const T = THREE,
  { sin, cos, PI } = Math;
export function dashboard({
  fixed,
  surround,
  unit,
  block,
  bar,
  ring,
  display,
  texture,
  mesh,
  flat,
  leather,
  dash,
  rubberized,
  plastic,
  metal,
  graphite,
  piano,
  inset,
  thread,
  ice,
}) {
  // Windshield surround, door card and padded dashboard.
  block(285, -211, -638, 1110, 214, 325, dash, 37);
  block(275, -186, -505, 1090, 132, 89, leather, 16);
  // Shallow defrost vents and contrast stitching across the top pad.
  for (let x = -252; x < 395; x += 12) block(x, -103.8, -657, 8, 0.95, 15, plastic);
  for (let x = -315; x < 414; x += 5) block(x, -104, -544, 3.6, 0.95, 1.2, thread);
  block(290, -116, -502, 182, 7, 25, rubberized, 3);
  block(-218, -120, -475, 112, 3, 7, metal, 1);
  block(-218, -123, -475, 112, 1, 7, ice);
  block(275, -224, -544, 1090, 154, 188, rubberized, 22);
  block(275, -155, -471, 1090, 17, 26, graphite, 7);
  block(275, -164, -457, 1090, 2, 4, metal);
  block(275, -167, -456, 1090, 1.4, 3, ice);
  const firstPost = fixed.children.length;
  block(264, -234, -596, 1204, 255, 302, leather, 21);
  block(265, -358, -522, 1157, 162, 155, rubberized, 26);
  block(-309, -227, -474, 83, 216, 88, dash, 20).rotation.y = 0.53;
  block(797, -222, -448, 101, 236, 94, dash, 14);
  block(-369, -201, -305, 109, 176, 429, leather, 21);
  block(-333, -145, -291, 26, 10, 369, metal, 4);
  block(-349, -120, -350, 64, 17, 359, rubberized, 8);
  bar([-352, -127, -479], [-274, 191, -305], 31, dash);
  bar([-326, -118, -481], [-249, 192, -307], 5, plastic);
  bar([-320, -111, -484], [-245, 192, -309], 2.2, graphite);
  block(0, 208, -365, 1200, 70, 117, rubberized, 22);
  for (let i = -350; i < 495; i += 6) block(i, -110, -517, 3.9, 0.82, 1.4, thread);

  surround.add(...fixed.children.slice(firstPost));
  // Instrument binnacle, deep-set hood with polished edges.
  block(0, -148, -489, 285, 132, 98, leather, 32);
  block(0, -148, -454, 274, 119, 35, graphite, 16);
  block(0, -148, -447, 267, 113, 36, inset, 17);
  block(0, -97, -450, 241, 8, 48, plastic, 4);
  for (let i = -108; i < 112; i += 5) block(i, -91, -440, 3, 0.76, 1.25, thread);
  const needles = [];
  for (const side of [-1, 1]) {
    const x = side * 70,
      y = -136;
    ring(47, 3.5, plastic, x, y, -428);
    ring(44.1, 1.25, metal, x, y, -424);
    ring(41.6, 0.6, ice, x, y, -424);
    const marks = texture(384, 384, (c) => {
      const g = c.createRadialGradient(192, 192, 5, 192, 192, 191);
      g.addColorStop(0, '#303438');
      g.addColorStop(0.7, '#090a0b');
      g.addColorStop(1, '#45494c');
      c.fillStyle = g;
      c.fillRect(0, 0, 384, 384);
      const reflection = c.createLinearGradient(100, 0, 178, 335);
      reflection.addColorStop(0, '#a7d6ff28');
      reflection.addColorStop(.48, '#b3dfff08');
      reflection.addColorStop(.5, '#0b142000');
      c.fillStyle = reflection;
      c.fillRect(0, 0, 384, 384);
      c.translate(192, 192);
      c.fillStyle = '#e8e8e3';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      // Satin inner bevel, graduated scale and the diesel red zone.
      function arc(r, a, b, col, w) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(0, 0, r, a, b);
        c.stroke();
      }
      for (let r = 34; r < 100; r += 4) arc(r, 0, 2 * PI, '#859eba15', 1.3);
      arc(180, 2.44, 6.98, '#c7c9c8', 5);
      arc(178, 2.44, 6.98, '#f1f0e9', 1.3);
      if (side < 0) arc(173, 5.77, 6.98, '#ed3c25', 14);
      arc(105, 2.44, 6.98, '#547489', 2);
      const n = side < 0 ? 6 : 12;
      for (let i = 0; i <= n * 5; i++) {
        const a = 2.44 + (4.54 * i) / (n * 5),
          big = i % 5 === 0;
        c.strokeStyle = side < 0 && i > 21 ? '#d94a3f' : '#e8e8e3';
        c.lineWidth = big ? 5 : 2;
        c.beginPath();
        c.moveTo(174 * cos(a), 174 * sin(a));
        c.lineTo((big ? 151 : 162) * cos(a), (big ? 151 : 162) * sin(a));
        c.stroke();
        if (big) {
          c.font = 'bold 23px Arial';
          c.fillText(side < 0 ? i / 5 : i * 4, 124 * cos(a), 124 * sin(a));
        }
      }
      c.font = 'bold 17px Arial';
      c.fillText(side < 0 ? '×1000 rpm' : 'km/h', 0, 68);
    });
    mesh(fixed, new T.CircleGeometry(43, 64), new T.MeshBasicMaterial({ map: marks }), x, y, -426);
    ring(5.4, 0.85, metal, x, y, -417);
    const pivot = new T.Group();
    pivot.position.set(x, y, -421);
    unit.add(pivot);
    needles.push(pivot);
    block(16, 0, 0, 42, 1.55, 1, flat(0xff4015), 0.4, pivot);
    block(21, 0, 0.62, 31, 0.48, 0.3, flat(0xffd5a0), 0, pivot);
    mesh(fixed, new T.CylinderGeometry(4.2, 4.2, 3, 20), graphite, x, y, -419).rotation.x = PI / 2;
  }
  const lcd = texture(256, 256, () => {}),
    ctx = lcd.image.getContext('2d');
  block(0, -128, -428, 56, 63, 4, plastic, 1.8);
  display(lcd, 0, -128, -425, 52, 59);
  function vent(x, y, w, h) {
    block(x, y, -475, w, h, 60, graphite, 12);
    block(x, y, -451, w - 6, h - 7, 16, metal, 7);
    block(x, y, -447, w - 10, h - 11, 13, inset, 6);
    for (let i = -3; i <= 3; i++)
      block(x, y + (i * (h - 23)) / 7, -439, w - 15, 3.5, 8, plastic, 1.6).rotation.x = 0.08;
    block(x, y, -434, w * 0.4, 6, 8, graphite, 2);
    block(x, y + 0.5, -430, w * 0.33, 1.5, 1, metal);
  }
  vent(-212, -160, 93, 78);
  vent(177, -164, 51, 98);
  vent(406, -164, 51, 98);

  // Slim factory-style upper centre air outlet with satin surround.
  block(291, -105, -477, 169, 31, 45, graphite, 8);
  block(291, -105, -452, 159, 22, 12, piano, 4);
  block(291, -105, -445, 154, 2, 3, metal, 1);
  for (let i = -5; i <= 5; i++)
    block(291 + i * 12, -105, -439, 2.2, 17, 4, plastic, 1).rotation.z = -i * 0.012;

  // Discreet hazard switch, correctly integrated into the fascia.
  block(291, -128, -466, 36, 23, 15, piano, 5);
  const hazard = texture(96, 72, (c) => {
    c.fillStyle = '#111518';
    c.fillRect(0, 0, 96, 72);
    c.strokeStyle = '#d84a3f';
    c.lineWidth = 7;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(48, 10);
    c.lineTo(82, 59);
    c.lineTo(14, 59);
    c.closePath();
    c.stroke();
    c.fillStyle = '#e6ddd0';
    c.font = 'bold 23px Arial';
    c.textAlign = 'center';
    c.fillText('!', 48, 52);
  });
  display(hazard, 291, -128, -457, 17, 13);

  // Glovebox seam and a narrow satin pull, matching the Highline trim.
  block(552, -247, -437, 310, 2, 3, graphite, 1);
  block(574, -237, -434, 78, 5, 8, metal, 2);
  block(574, -235, -429, 57, 1.4, 1.8, ice);
  block(291, -173, -477, 177, 112, 55, piano, 15);
  block(291, -173, -449, 170, 103, 6, graphite, 3);
  block(291, -173, -445, 166, 100, 5, inset, 2);
  const nav = texture(512, 300, () => {}),
    nc = nav.image.getContext('2d');
  display(nav, 291, -171, -441, 144, 86);
  const lens = texture(256, 150, (c) => {
    const glow = c.createLinearGradient(0, 0, 77, 177);
    glow.addColorStop(0, '#b4daf744');
    glow.addColorStop(0.57, '#c9e4fa19');
    glow.addColorStop(0.59, '#08131d08');
    glow.addColorStop(1, '#09111d3d');
    c.fillStyle = glow;
    c.fillRect(0, 0, 256, 150);
  });
  const cover = display(lens, 291, -171, -440, 144, 86);
  cover.material.transparent = true;
  cover.material.depthWrite = false;
  for (const x of [214, 368]) {
    ring(6, 1.5, metal, x, -190, -437);
    ring(5, 1, plastic, x, -190, -436);
  }
  // Knurled rotary encoders and the backlit strip under the navigation glass.
  for (const x of [214, 368]) {
    mesh(fixed, new T.CircleGeometry(4.8, 32), piano, x, -190, -434);
    block(x, -186, -433, 1, 2, 1, ice);
    for (let i = 0; i < 20; i++) {
      const a = (PI * i) / 10;
      block(x + 6 * cos(a), -190 + 6 * sin(a), -435, 1.9, 0.55, 1, graphite).rotation.z = a;
    }
  }
  block(291, -222, -434, 161, 12, 12, piano, 4);
  const buttons = texture(768, 56, (c) => {
    c.fillStyle = '#0b1016';
    c.fillRect(0, 0, 768, 56);
    c.font = 'bold 32px Arial';
    c.textAlign = 'center';
    ['RADIO', 'MEDIA', '△', 'NAV', 'MENU'].forEach((label, i) => {
      c.fillStyle = i === 2 ? '#ff583b' : i === 3 ? '#66d5ff' : '#c6ced9';
      c.fillText(label, 77 + 153 * i, 40);
    });
  });
  display(buttons, 291, -222, -427, 147, 10);
  return { ctx, nc, lcd, nav, needles };
}
