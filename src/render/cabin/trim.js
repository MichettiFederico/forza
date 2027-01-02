// Close-up controls. Labels are painted once, not rebuilt in the animation loop.
export function trim({
  block,
  ring,
  bar,
  texture,
  display,
  mesh,
  metal,
  graphite,
  piano,
  plastic,
  leather,
  rubberized,
  thread,
  ice,
  inset,
  flat,
  fixed,
  stick,
  rim,
  paddles,
  selector,
}) {
  const T = THREE,
    cognac = new T.MeshPhongMaterial({ color: 0x292c2f, shininess: 16 }),
    silver = flat(0xc1d1da);
  function label(text, x, y, z, w, h, parent = fixed) {
    const atlas = texture(256, 64, (c) => {
      c.fillStyle = '#17191b';
      c.fillRect(0, 0, 256, 64);
      c.fillStyle = '#e2e3df';
      c.font = 'bold 44px Arial';
      c.textAlign = 'center';
      c.fillText(text, 128, 48, 244);
    });
    display(atlas, x, y, z, w, h, parent);
  }
  // The leather insert wraps around the passenger side to the door.
  block(529, -172, -466, 199, 75, 58, cognac, 15);
  block(522, -161, -434, 188, 6, 12, metal, 2);
  block(522, -167, -428, 186, 1, 2, ice);
  label('A M A R O K', 505, -184, -435, 83, 11);
  for (let x = 435; x < 611; x += 5) block(x, -199, -436, 3.4, 0.7, 1.2, thread);
  block(515, -248, -468, 207, 78, 64, leather, 14);
  block(515, -222, -435, 106, 10, 14, graphite, 4);
  block(515, -221, -427, 83, 3, 2, metal);
  // Satin surrounds and knurled climate knobs.
  block(291, -257, -452, 180, 65, 54, plastic, 13);
  block(291, -245, -420, 173, 45, 16, piano, 7);
  for (let i = 0; i < 3; i++) {
    const x = 237 + i * 54;
    ring(17, 2, metal, x, -246, -407);
    ring(14.5, 2, graphite, x, -246, -404);
    mesh(fixed, new T.CircleGeometry(14, 44), inset, x, -246, -404);
    for (let j = 0; j < 38; j++) {
      const a = (j * Math.PI) / 19;
      block(x + 16 * Math.sin(a), -246 + 16 * Math.cos(a), -404, 1, 2, 2, graphite).rotation.z = -a;
    }
    label(['21.0°', 'AUTO', '20.5°'][i], x, -246, -402, 21, 7);
    block(x, -233, -401, 1.5, 3, 1, ice);
  }
  for (const sign of [-1, 1]) {
    const x = 291 + sign * 26;
    block(x, -245, -407, 13, 21, 13, graphite, 3);
    block(x, -246, -400, 8, 1, 1, ice);
  }
  block(291, -293, -421, 176, 32, 42, rubberized, 8);
  label('A/C     SYNC     MAX      REAR', 291, -287, -399, 145, 8);
  block(291, -301, -402, 142, 1, 12, metal);
  block(291, -365, -350, 179, 97, 205, plastic, 16);
  block(291, -326, -340, 119, 22, 144, graphite, 8);
  block(291, -313, -340, 108, 7, 132, rubberized, 3);
  stick.position.set(291, -307, -332);
  const bellows = mesh(stick, new T.CylinderGeometry(10, 43, 40, 16, 5), leather, 0, 18, 0);
  bellows.scale.z = 1.28;
  mesh(stick, new T.CylinderGeometry(8, 11, 29, 24), metal, 0, 45, 0);
  mesh(stick, new T.SphereGeometry(23, 32, 20), leather, 0, 71, 0).scale.y = 1.08;
  ring(16, 1.8, metal, 0, 80, 14, stick).rotation.x = -0.49;
  const cap = mesh(stick, new T.CircleGeometry(16, 36), piano, 0, 80, 15);
  cap.rotation.x = -0.49;
  label('1   3   5', 0, 84, 22, 22, 6, stick);
  label('2   4   6', 0, 76, 24, 22, 6, stick);
  block(0, 80, 24, 21, 1, 1, metal, 0, stick);
  for (const x of [-10, 0, 10]) block(x, 80, 24, 1, 5, 1, metal, 0, stick);
  // The automatic selector has its own grip and no manual shift pattern.
  selector.position.copy(stick.position);
  const boot = mesh(selector, new T.CylinderGeometry(13, 36, 45, 24), leather, 0, 19, 0);
  boot.scale.z = 1.35;
  block(0, 53, 0, 28, 41, 32, leather, 9, selector);
  block(0, 75, 0, 38, 49, 47, leather, 16, selector);
  block(0, 75, 0, 11, 51, 49, metal, 5, selector);
  block(0, 49, 0, 31, 5, 36, metal, 2, selector);
  block(-19, 73, 0, 4, 21, 25, graphite, 2, selector);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const point = t => [side * 3, 2 + t * 38, 46 - t * 27];
      bar(point(i / 10), point((i + .62) / 10), .42, thread, selector);
    }
  }
  // Stalks, paddle shifters and wheel controls.
  for (const side of [-1, 1]) {
    block(side * 68, 19, -15, 12, 46, 6, graphite, 3, paddles).rotation.z = side * 0.25;
    block(side * 68, 32, -11, 6, 1, 1, silver, 0, paddles);
    if (side === 1) block(68, 32, -11, 1, 6, 1, silver, 0, paddles);
    label(side < 0 ? 'SET    +    RES' : '<    OK    >', side * 57, 4, 12.25, 29, 6, rim);
    block(side * 96, -166, -359, 38, 15, 19, plastic, 7).rotation.z = side * 0.18;
  }
  label('AIRBAG', 0, -24, 20.2, 19, 4, rim);
  for (let i = 0; i < 92; i++) {
    const a = (i * Math.PI) / 46;
    bar(
      [94 * Math.cos(a), 94 * Math.sin(a), 9.2],
      [94 * Math.cos(a + 0.035), 94 * Math.sin(a + 0.035), 9.2],
      0.44,
      cognac,
      rim,
    );
  }
  // Headliner and lined door panels.
  block(272, 162, 226, 1176, 38, 1300, leather, 15);
  for (const side of [-1, 1]) {
    const x = side < 0 ? -325 : 812;
    block(x, -267, -68, 51, 337, 839, plastic, 22);
    block(x - side * 25, -191, -88, 27, 83, 600, cognac, 12);
    block(x - side * 31, -147, -89, 17, 6, 614, metal, 2);
    block(x - side * 35, -151, -89, 11, 1.4, 613, ice);
    block(x - side * 47, -225, -51, 69, 36, 327, leather, 14);
    block(x - side * 44, -175, -255, 11, 29, 101, piano, 5);
    bar([x - side * 51, -184, -286], [x - side * 61, -166, -225], 4, metal);
    block(x, -14, 87, 44, 325, 65, plastic, 15);
    block(x, 126, -18, 78, 57, 818, leather, 14);
    block(x, -209, -427, 52, 151, 94, leather, 23);
    block(x, -235, 523, 45, 316, 708, plastic, 17);
    block(x - side * 21, -153, 464, 21, 82, 580, cognac, 10);
    block(x - side * 29, -106, 460, 14, 5, 611, metal, 2);
    block(x, 26, 771, 72, 308, 130, plastic, 27);
    block(x - side * 13, -111, -40, 41, 12, 754, leather, 5);
    block(x - side * 19, -25, 87, 9, 260, 33, leather, 4);
    for (let j = 0; j < 4; j++) block(x - side * 54, -204, -166 + j * 26, 26, 6, 19, graphite, 2);
    // Factory window-control pod: four recessed rocker switches and a separate lock key.
    const switchX = x - side * 57;
    block(switchX, -181, -96, 46, 9, 124, graphite, 5);
    block(switchX, -176, -96, 40, 2, 116, piano, 3);
    for (let j = 0; j < 4; j++) {
      const z = -136 + j * 25;
      block(switchX, -171, z, 23, 5, 18, plastic, 3);
      block(switchX, -167.8, z, 15, 1.1, 10, metal, 1);
      block(switchX, -166.9, z, 4, 0.7, 5, ice, 0.4);
    }
    block(switchX + side * 14, -171, -42, 13, 5, 17, graphite, 3);
    block(switchX + side * 14, -167.8, -42, 7, 1, 9, metal, 1);
    // Fine satin trim around the control pod, matching the restrained OEM cabin finish.
    block(switchX, -174, -157, 42, 1.2, 3, metal, 0.5);
  }
  block(292, -366, -225, 181, 94, 304, leather, 19);
  block(292, -321, -213, 164, 17, 132, graphite, 6);
  for (const k of [252, 330]) {
    ring(31, 3, metal, k, -310, -223).rotation.x = -Math.PI / 2;
    mesh(fixed, new T.CylinderGeometry(30, 26, 12, 40), inset, k, -315, -223);
  }
  // Two recessed cup holders and a satin-edged centre tunnel.
  block(291, -351, -267, 190, 15, 111, graphite, 10);
  block(291, -343, -267, 181, 3, 100, plastic, 5);
  block(291, -342, -214, 178, 2, 3, metal, 1);
  for (const x of [244, 338]) {
    mesh(fixed, new T.CylinderGeometry(20, 18, 13, 40, 1, true), graphite, x, -333, -268);
    const cupBase = mesh(fixed, new T.CircleGeometry(17, 36), piano, x, -339.35, -268);
    cupBase.rotation.x = -Math.PI / 2;
    const lip = ring(19, 1.8, metal, x, -326.3, -268);
    lip.rotation.x = Math.PI / 2;
    ring(13, 0.9, graphite, x, -326.5, -268).rotation.x = Math.PI / 2;
  }
  // Small USB / 12 V panel at the forward edge of the console.
  block(291, -337, -322, 62, 13, 7, piano, 3);
  block(279, -336, -317.5, 13, 5, 1.5, metal, 1);
  block(303, -336, -317.5, 13, 5, 1.5, metal, 1);
  block(291, -328, -317.5, 34, 1.5, 1, ice);

  block(788, -113, -301, 113, 18, 304, leather, 8);
  bar([829, -128, -435], [715, 177, -291], 28, leather);

  // Roof console, sun visors and grab handles: restrained factory-finish details.
  block(291, 146, -407, 118, 17, 55, graphite, 8);
  block(291, 138, -404, 105, 7, 45, plastic, 5);
  block(291, 134, -400, 37, 2, 24, piano, 3);
  block(291, 132, -397, 28, 1.2, 16, ice, 2);
  for (const side of [-1, 1]) {
    const x = 291 + side * 39;
    ring(7, 1.1, metal, x, 135, -398, fixed, 28);
    mesh(fixed, new T.CircleGeometry(5, 24), ice, x, 135, -396);
    block(x, 128, -400, 13, 2, 10, rubberized, 3);
  }
  label('LIGHT', 291, 128, -394, 18, 4);
  // Hinged visors sit close to the headliner and do not obstruct the windscreen.
  for (const side of [-1, 1]) {
    const x = 291 + side * 154;
    block(x, 145, -351, 126, 9, 72, leather, 8);
    block(x, 139, -351, 112, 1.5, 62, plastic, 5);
    bar([x - side * 49, 151, -385], [x + side * 49, 151, -385], 3.2, metal);
    // Folded roof grab handles, with satin end caps.
    const hx = side < 0 ? -280 : 862;
    bar([hx, 144, -332], [hx, 144, -271], 4.2, graphite);
    bar([hx - 14, 144, -332], [hx + 14, 144, -332], 3.2, metal);
    bar([hx - 14, 144, -271], [hx + 14, 144, -271], 3.2, metal);
    for (const z of [-332, -271]) {
      block(hx, 144, z, 11, 7, 8, plastic, 2);
    }
  }
  // Door speaker grilles: shallow OEM perforated inserts, not oversized aftermarket pods.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -325 : 812;
    const face = x - side * 27;
    ring(34, 2.1, graphite, face, -305, -115, fixed, 48).rotation.y = side * Math.PI / 2;
    ring(29, 1.1, metal, face - side * 0.5, -305, -115, fixed, 48).rotation.y = side * Math.PI / 2;
    const speakerFace = mesh(fixed, new T.CircleGeometry(27, 40), rubberized, face - side, -305, -115);
    speakerFace.rotation.y = side * Math.PI / 2;
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        if (i * i + j * j < 16) {
          const dot = mesh(fixed, new T.CircleGeometry(0.85, 8), graphite,
            face - side * 2, -305 + i * 6, -115 + j * 6);
          dot.rotation.y = side * Math.PI / 2;
        }
      }
    }
  }

  // OEM door controls: recessed switch pod, satin pull and small lock indicator.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -325 : 812;
    const face = x - side * 27;
    const surface = face - side * 3;
    block(surface, -181, -205, 7, 12, 88, graphite, 3);
    block(surface - side * 4, -177, -205, 2, 7, 79, piano, 2);
    const count = side < 0 ? 4 : 1;
    for (let i = 0; i < count; i++) {
      const z = -234 + i * 19;
      block(surface - side * 5.5, -174, z, 2.2, 2.8, 13, rubberized, 1);
      block(surface - side * 6.8, -172.2, z, 1, 0.8, 8, metal, 0.4);
    }
    block(surface - side * 5.5, -187, -150, 2.5, 5, 15, graphite, 1.5);
    block(surface - side * 7, -185, -150, 1, 1.1, 6, flat(0xb84a42), 0.5);
    // Recessed inner release handle.
    block(surface - side * 4, -132, -275, 7, 28, 69, piano, 5);
    block(surface - side * 8, -130, -275, 2, 17, 52, metal, 4);
    block(surface - side * 9.5, -130, -275, 1.1, 12, 43, graphite, 3);
    // Small lock pin at the beltline.
    bar([x - side * 38, 91, -322], [x - side * 38, 108, -322], 2.1, graphite);
    mesh(fixed, new T.SphereGeometry(3.2, 12, 8), flat(0xb52f32), x - side * 38, 109, -322);
  }

}
