import { landmarks } from './landmarks.js';
import { nearby, nearest, height } from '../maps/urban.js';
const size = 256;
function contains(poly, x, y) {
  let inside = false;
  for (let i = 1, j = poly.length - 2; i < poly.length; j = i, i += 2)
    if (
      poly[i + 1] > y !== poly[j + 1] > y &&
      x < ((poly[j] - poly[i]) * (y - poly[i + 1])) / (poly[j + 1] - poly[i + 1]) + poly[i]
    )
      inside = !inside;
  return inside;
}
export function district(w, t) {
  const T = THREE,
    { mesh, scene, cam, texture, grove, cube } = w;
  const blocks = new Map();
  const grassDetail = new T.TextureLoader().load(groundSource);
  grassDetail.wrapS = grassDetail.wrapT = T.RepeatWrapping;
  const roadDetail = new T.TextureLoader().load(asphaltSource);
  roadDetail.wrapS = roadDetail.wrapT = T.RepeatWrapping;
  const atlas = new T.TextureLoader().load(new URL('./tandil.webp', import.meta.url).href);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const walls = new T.MeshBasicMaterial({ map: atlas, vertexColors: true, side: T.DoubleSide });
  const solid = new T.MeshLambertMaterial({ color: 0xffffff });
  const panorama = new T.TextureLoader().load(new URL('./lago.webp', import.meta.url).href);
  panorama.wrapS = T.MirroredRepeatWrapping;
  const sky = mesh(
    scene,
    new T.SphereGeometry(390, 48, 32),
    new T.ShaderMaterial({
      uniforms: { image: { value: panorama } },
      side: T.BackSide,
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D image;varying vec3 ray;void main(){vec3 d=normalize(ray);vec3 sky=texture2D(image,vec2(.5+atan(d.x,-d.z)/3.14159,clamp(.159+asin(d.y)*.82,.01,.99))).rgb;gl_FragColor=vec4(mix(vec3(.76,.72,.65),sky,smoothstep(-.14,.005,d.y)),1.);}',
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 8;
  sky.onBeforeRender = (_r, _s, c) => {
    sky.position.copy(c.position);
    sky.updateMatrixWorld(true);
  };
  const animate = landmarks(w, t, panorama);
  const tileAreas = t.areas.map((p) => {
    const x = [],
      s = [];
    for (let i = 1; i < p.length; i += 2) {
      x.push(p[i]);
      s.push(p[i + 1]);
    }
    return {
      p,
      left: Math.min(...x),
      right: Math.max(...x),
      bottom: Math.min(...s),
      top: Math.max(...s),
    };
  });
  function make(X, Y) {
    const group = new T.Group();
    scene.add(group);
    const x0 = X * size,
      y0 = Y * size,
      x1 = x0 + size,
      y1 = y0 + size;
    const inTile = (x, s) => x >= x0 && x < x1 && s >= y0 && s < y1;
    const list = nearby(x0 + 128, y0 + 128, 174);
    const areas = tileAreas.filter(
      (a) => a.left < x1 + 35 && a.right > x0 - 35 && a.bottom < y1 + 35 && a.top > y0 - 35,
    );
    const park = (x, s) =>
      Math.hypot(x + 65, s + 1333) < 130 ||
      areas.some(({ p }) => contains(p, x, s)) ||
      Math.hypot(x - 14, s + 71) < 65;
    const trees = [],
      rocks = [],
      boxes = [],
      faces = [],
      uv = [],
      colors = [],
      marks = [],
      shade = [],
      shadows = [];
    const box = (x, y, s, width, h, d, angle, color) =>
      boxes.push([x, y, -s, width, h, d, angle, color]);
    function facade(x, y, s, dx, ds, width, h, id) {
      const a = (id % 4) * 0.25 + 0.003,
        b = 0.75 - Math.floor(id / 4) * 0.25 + 0.004;
      for (const [i, j] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        faces.push(x + (dx * i * width) / 2, y + j * h, -s - (ds * i * width) / 2);
        uv.push(a + (i + 1) * 0.122, b + j * 0.242);
        const l = (j ? 0.98 : 0.76) * (0.93 + 0.13 * ds);
        colors.push(l, l * 0.96, l * 0.91);
      }
    }
    let seed = (X * 7841 + Y * 3111 + 1000000) >>> 0;
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    function tree(x, s, h) {
      trees.push([x, height(x, s) + 0.5 * h, -s, h, h]);
      shade.push([x, s, h * 0.42]);
      shadows.push([x, s, h]);
    }
    for (const e of list) {
      if (e.len < 5) continue;
      const { dx, ds, a, width } = e,
        angle = Math.atan2(ds, dx);
      const count = Math.max(1, Math.floor(e.len / 14)),
        step = e.len / count;
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * step,
          ax = a.x + dx * u,
          as = a.s + ds * u;
        if (!inTile(ax, as)) continue;
        for (const side of [-1, 1]) {
          const nx = ds * side,
            ns = -dx * side;
          const bx = ax + nx * (width + 3.1),
            bs = as + ns * (width + 3.1);
          const cx = bx + nx * 5,
            cs = bs + ns * 5;
          const center = Math.hypot(cx, cs);
          const local = nearest(cx, cs, list);
          if (local.d < width + 6 || nearest(bx, bs, list).d < width + 2.5) continue;
          if (j % 3 === 0 && side === 1 && !(e.type & 8)) {
            const x = ax + nx * (width + 1),
              s = as + ns * (width + 1),
              y = height(x, s);
            box(x, y + 3.7, s, 0.105, 7.5, 0.105, angle, 0x47505a);
            box(x - nx * 0.6, y + 7.4, s - ns * 0.6, 0.32, 0.15, 1.55, angle, 0xc6c8c1);
          }
          const open =
            Math.hypot(cx + 65, cs + 1333) < 136 ||
            Math.hypot(cx - 37, cs - 1905) < 45 ||
            Math.hypot(cx - 620, cs + 1870) < 260 ||
            park(cx, cs) ||
            park(bx, bs) ||
            Math.hypot(cx - 22, cs + 203) < 30 ||
            Math.hypot(cx - 72, cs + 158) < 19;
          const sparse = center > 3150 || cs < -1560 || (e.type & 3) === 3;
          if (rand() < (open ? 0.79 : 0.4))
            tree(ax + nx * (width + 1.65), as + ns * (width + 1.65), 6 + rand() * 7);
          if (open || rand() < (sparse ? 0.67 : 0.065)) continue;
          const urban = center < 870;
          const row = urban ? (rand() < 0.18 ? 3 : rand() < 0.53 ? 2 : 1) : rand() > 0.77 ? 1 : 0;
          const id = row * 4 + Math.floor(rand() * 4),
            h = [5.1, 5.5, 9.4, 17.2][row] + rand() * 1.6;
          const len = Math.min(21, step - 0.35),
            y = height(bx, bs) - 0.5;
          if (
            [-1, 1].some(
              (k) => nearest(bx + dx * len * k * 0.5, bs + ds * len * k * 0.5, list).d < width + 1,
            )
          )
            continue;
          box(
            cx,
            y + h / 2 - 1.02,
            cs,
            len,
            h + 2,
            9.87,
            angle,
            [0xac957d, 0xbaa186, 0xbaafa0, 0xc9bdb0][row],
          );
          box(cx, y + h, cs, len + 0.3, 0.24, 10.28, angle, 0x786859);
          facade(bx, y, bs, dx * side, ds * side, len, h, id);
          for (const k of [-1, 1])
            facade(cx + dx * k * len * 0.502, y, cs + ds * k * len * 0.502, nx, ns, 10, h, id);
          facade(cx + nx * 5, y, cs + ns * 5, -dx * side, -ds * side, len, h, id);
          shade.push([bx, bs, 7]);
          if (nx + ns > 0) shadows.push([bx, bs, h, (dx * len) / 2, (ds * len) / 2]);
        }
      }
      if (inTile(a.x, a.s) && e.name && a.links.length >= 2 && e.len > 18) {
        const x = a.x + ds * (width + 1.2) - dx * (width + 3.8),
          s = a.s - dx * (width + 1.2) - ds * (width + 3.8);
        const cross = a.links.find((l) => l.e.name && l.e.name !== e.name);
        if (cross && nearest(x, s, list).d > width + 0.2)
          marks.push([x, s, cross.e.name, -Math.atan2(dx, ds)]);
      }
    }
    for (let i = 0; i < 54; i++) {
      const a = i * 2.39996,
        r = 28 + rand() * 46,
        x = 14 + Math.cos(a) * r,
        s = -71 + Math.sin(a) * r;
      if (inTile(x, s) && nearest(x, s, list)?.d > 9) tree(x, s, 8 + rand() * 9);
    }
    for (let i = 0; i < 80; i++) {
      const x = x0 + rand() * size,
        s = y0 + rand() * size;
      if (nearest(x, s, list)?.d < 10) continue;
      if (areas.some(({ p }) => p[0] === 1 && contains(p, x, s))) continue;
      if (park(x, s) || rand() < 0.11) tree(x, s, 7 + rand() * 10);
    }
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
      for (const e of list) stroke(e, e.width * 2 + 0.65, '#ddd0bb');
      for (const e of list) stroke(e, e.width * 2, e.type & 8 ? '#ae815b' : '#535354');
      c.lineCap = 'butt';
      for (const e of list) {
        if (e.type & 8) continue;
        for (const d of [-1, 1]) stroke(e, 0.18, '#dad6c4', d * (e.width - 0.39));
        if (!(e.type & 4)) {
          c.setLineDash([4, 5]);
          stroke(e, 0.19, '#fac455');
          c.setLineDash([]);
        }
        if (e.len > 20 && e.a.links.length > 1) {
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
    const terrain = new T.PlaneGeometry(size, size, 32, 32).rotateX(-Math.PI / 2),
      pos = terrain.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = x0 + 128 + pos.getX(i),
        s = y0 + 128 - pos.getZ(i);
      const lake = areas.some(({ p }) => p[0] === 1 && p.length > 200 && contains(p, x, s));
      pos.setY(i, lake ? -4.6 : height(x, s));
    }
    mesh(group, terrain, roadMat, x0 + 128, 0, -y0 - 128);
    const geom = new T.BufferGeometry();
    for (const [key, data, d] of [
      ['position', faces, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      geom.setAttribute(key, new T.Float32BufferAttribute(data, d));
    if (faces.length) mesh(group, geom, walls);
    if (trees.length) {
      grove(trees, rocks, []);
      group.add(scene.children.at(-1));
    }
    const tmp = new T.Object3D(),
      batch = new T.InstancedMesh(cube, solid, boxes.length);
    boxes.forEach(([x, y, z, a, b, d, angle, col], i) => {
      tmp.position.set(x, y, z);
      tmp.scale.set(a, b, d);
      tmp.rotation.y = angle;
      tmp.updateMatrix();
      batch.setMatrixAt(i, tmp.matrix);
      batch.setColorAt(i, new T.Color(col));
    });
    if (boxes.length) group.add(batch);
    const owned = [g, roadMat, terrain, geom, batch];
    for (const [x, s, label, angle] of marks.slice(0, 9)) {
      const h = height(x, s);
      const sign = texture(384, 74, (c) => {
        c.fillStyle = '#183951';
        c.fillRect(0, 0, 384, 74);
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.font = 'bold 41px Arial';
        c.fillText(label, 192, 51, 363);
      });
      const m = new T.MeshBasicMaterial({ map: sign }),
        plane = new T.PlaneGeometry(3.35, 0.64);
      mesh(group, plane, m, x, h + 3.12, -s).rotation.y = angle;
      mesh(group, cube, solid, x, h + 1.4, -s).scale.set(0.07, 2.8, 0.07);
      owned.push(sign, m, plane);
    }
    return {
      group,
      release() {
        group.removeFromParent();
        for (const o of group.children) if (o.geometry?.attributes.offsetX) o.geometry.dispose();
        for (const o of owned) o.dispose();
      },
    };
  }
  let centerKey = '';
  return {
    update(p) {
      animate(p);
      const x = Math.floor(p.x / size),
        y = Math.floor(p.s / size);
      const needed = new Set();
      if (blocks.has(x + ',' + y) && blocks.size === 9 && centerKey === x + ',' + y) return;
      centerKey = x + ',' + y;
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = y - 1; j <= y + 1; j++) {
          const key = i + ',' + j;
          needed.add(key);
          if (!blocks.has(key)) blocks.set(key, make(i, j));
        }
      for (const [key, b] of blocks)
        if (!needed.has(key)) {
          b.release();
          blocks.delete(key);
        }
    },
    dispose() {
      for (const b of blocks.values()) b.release();
      atlas.dispose();
      grassDetail.dispose();
      roadDetail.dispose();
      walls.dispose();
      solid.dispose();
      panorama.dispose();
    },
  };
}
