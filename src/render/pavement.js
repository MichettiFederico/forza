const T = THREE;
export function pavement({
  texture,
  x0,
  y0,
  y1,
  size,
  areas,
  list,
  shade,
  shadows,
  rand,
  roadDetail,
  grassDetail,
}) {
  // Orthographic ground atlas. Draw all outer edges before filling intersections.
  const g = texture(1024, 1024, (c) => {
    c.setTransform(4, 0, 0, -4, -x0 * 4, y1 * 4);
    c.fillStyle = '#85874f';
    c.fillRect(x0, y0, size, size);
    for (const { p } of areas) {
      c.beginPath();
      for (let j = 1; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
      c.fillStyle = p[0] === 1 ? '#427b89' : '#698548';
      c.fill();
    }
    c.save();
    c.translate(14, -71);
    c.rotate(0.448);
    c.fillStyle = '#728649';
    c.fillRect(-75, -75, 150, 150);
    c.strokeStyle = '#dcc7ab';
    c.lineWidth = 3.5;
    for (let j = 0; j < 4; j++) {
      c.beginPath();
      c.moveTo(-72, 0);
      c.lineTo(72, 0);
      c.stroke();
      c.rotate(Math.PI / 4);
    }
    for (const r of [14, 38, 65]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.stroke();
    }
    c.restore();
    function stroke(e, extra, col, offset = 0) {
      c.beginPath();
      c.moveTo(e.a.x + e.ds * offset, e.a.s - e.dx * offset);
      c.lineTo(e.b.x + e.ds * offset, e.b.s - e.dx * offset);
      c.strokeStyle = col;
      c.lineWidth = extra;
      c.stroke();
    }
    c.lineCap = 'round';
    for (const e of list) stroke(e, e.width * 2 + 6.5, e.type & 8 ? '#a28d65' : '#b7aa97');
    // Bake concrete joints and gutter shadows before filling the streets so
    // intersections stay open. Distances are in metres, including dash spacing.
    c.lineCap = 'butt';
    c.setLineDash([0.13, 1.87]);
    for (const e of list) {
      if (e.type & 8) continue;
      for (const side of [-1, 1]) stroke(e, 2.82, '#70635288', side * (e.width + 1.8));
    }
    c.setLineDash([]);
    c.lineCap = 'round';
    for (const e of list) {
      if (e.type & 8) continue;
      stroke(e, e.width * 2 + 0.88, '#d4c4ad');
      stroke(e, e.width * 2 + 0.48, '#39373a');
    }
    for (const e of list) stroke(e, e.width * 2, e.type & 8 ? '#ae815b' : '#535354');
    c.lineCap = 'butt';
    for (const e of list) {
      if (e.type & 8) continue;
      for (const d of [-1, 1]) {
        stroke(e, 0.38, '#211e2155', d * (e.width - 0.2));
        if ((e.type & 3) === 2) stroke(e, 0.16, '#dad6c497', d * (e.width - 0.55));
      }
      if (!(e.type & 4)) {
        c.setLineDash([4, 5]);
        stroke(e, 0.19, '#fac455');
        c.setLineDash([]);
      }
      if (e.len > 20 && e.a.links.some(({ e: other }) => other.name !== e.name)) {
        for (let j = -e.width + 1; j < e.width; j += 1.1) {
          const x = e.a.x + e.dx * 8 + e.ds * j,
            s = e.a.s + e.ds * 8 - e.dx * j;
          c.beginPath();
          c.moveTo(x, s);
          c.lineTo(x + e.dx * 2.7, s + e.ds * 2.7);
          c.lineWidth = 0.61;
          c.strokeStyle = '#eee9db';
          c.stroke();
        }
      }
    }
    for (const [x, s, h, dx, ds] of shadows) {
      c.fillStyle = '#0b142044';
      if (dx !== undefined) {
        c.beginPath();
        c.moveTo(x - dx, s - ds);
        c.lineTo(x + dx, s + ds);
        c.lineTo(x + dx - h * 0.69, s + ds - h * 0.52);
        c.lineTo(x - dx - h * 0.69, s - ds - h * 0.52);
        c.fill();
      } else {
        c.beginPath();
        c.moveTo(x, s);
        c.lineTo(x - h * 0.68, s - h * 0.53);
        c.lineWidth = 0.27;
        c.strokeStyle = '#10111850';
        c.stroke();
        for (let i = 0; i < 28; i++) {
          c.fillStyle = '#0d132219';
          c.beginPath();
          c.arc(
            x - h * (0.45 + rand() * 0.45),
            s - h * (0.27 + rand() * 0.46),
            h * (0.035 + 0.12 * rand()),
            0,
            7,
          );
          c.fill();
        }
      }
    }
    for (const [x, s, r] of shade) {
      const grad = c.createRadialGradient(x, s, 0, x, s, r);
      grad.addColorStop(0, '#15161b94');
      grad.addColorStop(1, '#13122000');
      c.fillStyle = grad;
      c.fillRect(x - r, s - r, r * 2, r * 2);
    }
  });
  g.anisotropy = 4;
  const roadMat = new T.MeshBasicMaterial({ map: g });
  roadMat.onBeforeCompile = (sh) => {
    sh.uniforms.detail = { value: roadDetail };
    sh.uniforms.grassDetail = { value: grassDetail };
    sh.fragmentShader =
      'uniform sampler2D detail,grassDetail;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    vec2 uvRoad=vMapUv*30.;
    vec3 grain=texture2D(detail,uvRoad).rgb;
    float g=smoothstep(.02,.09,diffuseColor.g-diffuseColor.b);
    vec3 natural=texture2D(grassDetail,vMapUv*18.).rgb;
    diffuseColor.rgb*=mix(clamp(.26+grain*1.55,.53,1.43),clamp(.16+natural*1.89,.38,1.55),g);`,
      );
  };
  return { g, roadMat };
}
