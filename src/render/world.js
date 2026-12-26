import { district } from './district.js';
import { clamp, $ } from '../core/state.js';
const T = THREE,
  { min, max, cos, sin, abs, PI } = Math;
export function createWorld(track) {
  const { road, hill, grade, slope, bioma, end, limit, superficies: surfaces } = track;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(54, 1, 0.12, 410);
  let seed = bioma.semilla;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  scene.fog = new T.FogExp2(bioma.niebla, bioma.densidad);
  if (bioma.cielo) $('sky').style.backgroundImage = 'url(' + bioma.cielo + ')';
  scene.add(new T.HemisphereLight(0xfff8ed, 0xaf9286, 1.45));
  const sun = new T.DirectionalLight(bioma.sol, 2.2);
  sun.position.set(6, 5, -6);
  scene.add(sun);
  const flat = (color) => new T.MeshBasicMaterial({ color }),
    mat = (color) => new T.MeshLambertMaterial({ color });
  function mesh(parent, g, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function texture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function surface(road) {
    const t = texture(512, 512, (c, w, h) => {
      let im = c.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const x = i % w,
          y = i >> 9,
          n = rand() + rand() - 1;
        const wear = cos((x * PI) / 128) * 6 + sin((x * PI) / 16) * 1.5;
        let v = road
          ? 64 + n * 41 + wear + cos(x * 0.049) * 3 + rand() * 6
          : 95 + n * 77 + 15 * sin(x * 0.061) * cos(y * 0.061);
        im.data.set(road ? [v * 0.95, v + 1, v + 7, 255] : [v * 1.32, v, v * 0.51, 255], 4 * i);
      }
      c.putImageData(im, 0, 0);
      if (road) {
        c.fillStyle = '#eee6d5';
        for (let x of [19, 487]) c.fillRect(x, 0, 6, 512);
        c.fillStyle = '#ffbd39';
        for (let x of [249, 258]) c.fillRect(x, 0, 5, 512);
        for (let i = 0; i < 3500; i++) {
          c.fillStyle = '#15111738';
          c.fillRect(rand() * 512, rand() * 512, rand() * 2, rand() * 7);
        }
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
  }

  const asphalt = surface(true),
    grass = surface(false),
    dirt = surface(false);
  grass.color.set(bioma.pasto);
  dirt.color.set(0xdcb583);
  function glints(material, wetness) {
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 surf;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n surf=position;',
        );
      shader.fragmentShader =
        'varying vec3 surf;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   vec3 eye=normalize(surf-cameraPosition);
   float fres=pow(1.0-clamp(abs(eye.y),0.,1.),5.);
   float sunline=pow(max(0.,dot(eye.xz,normalize(vec2(.57,-1.)))),13.);
   diffuseColor.rgb+=vec3(1.,.59,.27)*fres*(.04+.55*sunline)*${wetness.toFixed(2)}*(.45+diffuseColor.g*5.);
  `,
        );
    };
    material.customProgramCacheKey = () => String(wetness);
  }

  glints(asphalt, 0.56);
  function strip(a, b, l, r, h1, h2, m, repeat = 1) {
    let p = [],
      uv = [],
      idx = [],
      shades = [];
    for (let s = a, i = 0; s <= b; s += 3, i += 2) {
      let x = road(s),
        y = hill(s);
      p.push(x + l, y + h1, -s, x + r, y + h2, -s);
      uv.push(0, s / 12, repeat, s / 12);
      for (const edge of [l, r]) {
        const shade = canopy(s + edge * 0.8);
        shades.push(shade * 0.97, shade, shade * 0.95 + 0.05);
      }
      if (s > a) idx.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    m.vertexColors = true;
    g.computeVertexNormals();
    mesh(scene, g, m);
  }
  const pine = texture(256, 512, (c) => {
    c.fillStyle = '#3d281f';
    c.fillRect(123, 60, 10, 452);
    for (let j = 0; j < 380; j++) {
      let y = rand() * 431 + 5,
        d = rand() > 0.5 ? 1 : -1,
        len = d * (y * 0.25 + 6) * (0.3 + rand() * 0.8);
      c.strokeStyle = ['#172922', '#273924', '#364127', '#101f20', '#51532c'][Math.floor(rand() * 5)];
      c.lineWidth = 2;
      for (let k = 0; k < 45; k++) {
        let f = rand(),
          x = 128 + f * len,
          v = y + abs(len) * f * 0.34;
        c.beginPath();
        c.moveTo(x, v);
        c.lineTo(x + d * (rand() * 11), v - rand() * 16 + rand() * 26);
        c.stroke();
      }
    }
  });

  const plane = new T.PlaneGeometry(),
    cube = new T.BoxGeometry();
  function batch(g, m, list) {
    const o = new T.InstancedMesh(g, m, list.length),
      tmp = new T.Object3D();
    list.forEach(([x, y, z, w, h, d, angle = 0, tint], i) => {
      tmp.position.set(x, y + hill(-z), z);
      tmp.scale.set(w, h, d);
      tmp.rotation.y = angle;
      tmp.updateMatrix();
      o.setMatrixAt(i, tmp.matrix);
      if (tint) o.setColorAt(i, new T.Color(tint));
    });
    scene.add(o);
  }
  const shadowGeo = new T.PlaneGeometry().rotateX(-PI / 2),
    shadowMat = new T.MeshBasicMaterial({
      map: pine,
      color: 0x15122b,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
  // One atlas and one draw call per 150 m sector for roadside plants and cliffs.
  const atlas = new Image(),
    foliage = new T.MeshBasicMaterial({ alphaTest: 0.4, side: T.DoubleSide, visible: false });
  atlas.onload = () => {
    const map = texture(atlas.width, atlas.height, (c, w, h) => {
      c.drawImage(atlas, 0, 0);
      const pixels = c.getImageData(0, 0, w, h),
        d = pixels.data;
      for (let j = 0; j < d.length; j += 4) {
        const spill = min(d[j], d[j + 2]) - d[j + 1];
        if (spill > 33) {
          d[j + 3] = 0;
          d[j] = d[j + 1] = d[j + 2] = 0;
        } else if (spill > 0) {
          d[j + 2] = min(d[j + 2], d[j + 1]);
          d[j] -= spill;
        }
      }
      c.putImageData(pixels, 0, 0);
    });
    if (track.scenery) foliage.color.set(0xc7ffb0);
    foliage.map = map;
    setFiltering(maxFilter);
    foliage.visible = true;
    foliage.needsUpdate = true;
  };
  atlas.src = alpineAtlas;
  // Face each tree toward the observer, including the rear camera and side windows.
  foliage.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float offsetX;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 center=position.xz-vec2(offsetX,0.);
      vec2 dir=cameraPosition.xz-center;
      transformed.xz=center+offsetX*vec2(dir.y,-dir.x)/max(.01,length(dir));
    `,
      );
  };
  function grove(trees, rocks, tufts) {
    const offsets = [];
    const vertices = [],
      uv = [],
      ids = [],
      tints = [];
    function add(x, y, z, w, h, slot, lum) {
      let k = vertices.length / 3,
        l = ((slot % 4) + 0.014) / 4,
        r = l + 0.243,
        b = slot < 4 ? 0.503 : 0.003,
        t = b + 0.494;
      y += hill(-z);
      offsets.push(-w / 2, w / 2, w / 2, -w / 2);
      vertices.push(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z);
      uv.push(l, b, r, b, r, t, l, t);
      ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
      for (let n of [0.43, 0.56, 0.98, 0.86]) tints.push(lum * n, lum * n, lum * n);
    }
    for (const [x, y, z, w, h] of trees)
      add(x, y - h * 0.51, z, h * 0.94, h, Math.floor(rand() * 4), 0.72 + rand() * 0.32);
    for (const [x, y, z, r] of rocks) add(x, 0 - 0.29, z, r * 2.7, r * 2.2, rand() < 0.5 ? 4 : 5, 0.63);
    for (const [x, y, z, w, h] of tufts)
      add(x, y - 0.58 * h, z, w * 0.78, h * 1.18, rand() < 0.72 ? 6 : 7, 0.8);
    const g = new T.BufferGeometry();
    g.setIndex(ids);
    for (const [key, arr, size] of [
      ['position', vertices, 3],
      ['uv', uv, 2],
      ['offsetX', offsets, 1],
      ['color', tints, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, size));
    foliage.vertexColors = true;
    mesh(scene, g, foliage);
  }
  const steel = mat(0x878886),
    white = flat(0xf5efe0),
    red = flat(0xec4413);
  function canopy(z) {
    return (
      1 - 0.53 * clamp((sin(z * 0.136) + sin(z * 0.037) + 0.45 * sin(z * 0.86) - 0.25) * 0.82, 0, 1)
    );
  }
  let maxFilter = 0;
  function setFiltering(level) {
    maxFilter = level;
    for (const m of [asphalt, grass, dirt, foliage]) {
      const map = m.map;
      const value = level || (m === grass ? 2 : m === foliage ? 1 : 4);
      if (map && map.anisotropy !== value) {
        map.anisotropy = value;
        map.needsUpdate = true;
      }
    }
  }
  const groundImage = new Image(),
    roadImage = new Image();

  groundImage.onload = () => {
    const p = new T.Texture(groundImage);
    p.colorSpace = T.SRGBColorSpace;
    p.wrapS = p.wrapT = T.RepeatWrapping;
    p.anisotropy = maxFilter || 2;
    p.needsUpdate = true;
    const old = grass.map;
    grass.map = p;
    old.dispose();
  };
  groundImage.src = groundSource;
  roadImage.onload = () => {
    const old = asphalt.map;
    const detailed = texture(1024, 1024, (c, w, h) => {
      c.drawImage(roadImage, 0, 0, w, h);
      c.globalAlpha = 0.34;
      c.drawImage(old.image, 0, 0, w, h);
      c.globalAlpha = 1;
      const g = c.createLinearGradient(0, 0, w, 0);
      for (let [pos, col] of [
        [0, '#060914ad'],
        [0.1, '#14233523'],
        [0.44, '#17263b06'],
        [0.56, '#17263b06'],
        [0.9, '#14233523'],
        [1, '#060914ad'],
      ])
        g.addColorStop(pos, col);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const x of [38, 974, 498, 516]) {
        c.fillStyle = x === 498 || x === 516 ? '#e5ac42' : '#ece8dd';
        c.globalAlpha = 0.89;
        c.fillRect(x, 0, 10, h);
        c.fillStyle = '#32333a';
        for (let k = 0; k < 1750; k++) {
          c.globalAlpha = 0.1 + Math.random() * 0.38;
          c.fillRect(x + Math.random() * 10, Math.random() * h, Math.random() * 2.5, Math.random() * 4);
        }
      }
    });
    detailed.wrapS = detailed.wrapT = T.RepeatWrapping;
    detailed.anisotropy = maxFilter || 4;
    asphalt.map = detailed;
    old.dispose();
  };
  roadImage.src = asphaltSource;

  if (track.urban) {
    const helpers = {
      scene,
      cam,
      setFiltering,
      flat,
      mat,
      mesh,
      texture,
      plane,
      cube,
      white,
      red,
      rand,
      canopy,
      grove,
      grass,
      asphalt,
    };
    return { ...helpers, ...district(helpers, track) };
  }
  const [lane, shoulder] = surfaces.map((v) => v.hasta);
  const scenery = track.scenery?.({
    cam,
    track,
    texture,
    strip,
    grass,
    cube,
    batch,
    grove,
    scene,
    mesh,
    rand,
  });
  const sectors = [];
  for (let a = -450; a < end + 450; a += 150) {
    const start = scene.children.length,
      b = a + 150;
    strip(a, b, -lane, lane, 0, 0, asphalt);
    if (scenery) scenery(a, b);
    else {
      const trees = [],
        rocks = [],
        tufts = [],
        markers = [],
        reflect = [];
      for (const side of [-1, 1]) {
        function band(l, r, h1, h2, m, n) {
          if (side === 1) strip(a, b, l, r, h1, h2, m, n);
          else strip(a, b, -r, -l, h2, h1, m, n);
        }
        band(lane, shoulder, 0, 0, dirt, 1);
        band(shoulder, limit, 0, 0, grass, 9);
        band(limit, limit + 85, 0, 27, grass, 8);
        for (let z = a; z < b; z += 3) {
          const x = road(z),
            d = limit + rand() * 35,
            h = 8 + rand() * 17;
          trees.push([x + d * side, h / 2 + (d - limit) * 0.29, -z, h, h]);
          if (rand() < 0.48) rocks.push([x + side * (limit + rand() * 9), 0, -z, 3 + rand() * 4]);
          if (z % 30 === 0) {
            markers.push([x + side * (lane + 0.6), 0.38, -z, 0.1, 0.76, 0.12]);
            reflect.push([x + side * (lane + 0.6), 0.6, -z + 0.07, 0.12, 0.12, 0.02]);
          }
          for (let i = 0; i < 6; i++) {
            const dist = shoulder + rand() ** 2 * (limit - shoulder),
              height = 0.2 + rand() * 0.56;
            tufts.push([x + side * dist, height * 0.48, -z - rand() * 3, 1 + rand(), height]);
          }
        }
      }
      grove(trees, rocks, tufts);
      batch(cube, white, markers);
      batch(cube, red, reflect);
    }
    const group = new T.Group();
    group.add(...scene.children.slice(start));
    scene.add(group);
    sectors.push({ a, group });
  }
  const gates = new T.Group();
  scene.add(gates);
  track.checkpoints.forEach((z, i) => {
    const last = z === end;
    const banner = texture(512, 96, (c) => {
      c.fillStyle = last ? '#dcff51' : '#111e2c';
      c.fillRect(0, 0, 512, 96);
      c.fillStyle = last ? '#111e2c' : '#dcff51';
      c.font = 'italic 900 55px Arial';
      c.textAlign = 'center';
      c.fillText(last ? 'META' : 'CONTROL   ' + (i + 1).toString().padStart(2, '0'), 256, 69);
    });
    mesh(
      gates,
      plane,
      new T.MeshBasicMaterial({ map: banner, side: T.DoubleSide }),
      road(z),
      5 + hill(z),
      -z,
    ).scale.set(lane * 2, 1.55, 1);
    for (let side of [-1, 1])
      mesh(gates, cube, flat(0xdbff48), road(z) + lane * side, hill(z) + 2.5, -z).scale.set(
        0.15,
        5,
        0.15,
      );
  });
  const arrow = texture(128, 128, (c) => {
    c.fillStyle = 'white';
    c.beginPath();
    c.moveTo(0, 65);
    c.lineTo(64, 7);
    c.lineTo(128, 65);
    c.lineTo(128, 118);
    c.lineTo(64, 60);
    c.lineTo(0, 118);
    c.fill();
  });
  const route = new T.InstancedMesh(
    shadowGeo,
    new T.MeshBasicMaterial({
      map: arrow,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
      side: T.DoubleSide,
    }),
    18,
  );
  route.frustumCulled = false;
  scene.add(route);
  const sample = new T.Object3D(),
    tint = new T.Color();
  function update(p) {
    scenery?.update?.(p);
    const { s } = p,
      speed = abs(p.v) * 3.6;
    gates.visible = p.racing;
    for (const { group, a } of sectors) group.visible = a < s + 410 && a + 150 > s - 410;
    sun.intensity = 2.2 * canopy(s);
    route.visible = p.options.line && p.racing;
    if (!route.visible) return;
    let count = 0;
    for (let i = 0; i < 18; i++) {
      const z = Math.floor(s / 5) * 5 + 15 + i * 5;
      if (z >= end) break;
      const bend = slope(z + 34) - slope(z - 12);
      if (abs(bend) < 0.095) continue;
      sample.position.set(road(z) + 1.75 + clamp(bend * 1.2, -0.9, 0.9), hill(z) + 0.057, -z);
      sample.rotation.set(grade(z) * cos(Math.atan(slope(z))), -Math.atan(slope(z)), 0, 'YXZ');
      sample.scale.set(0.79, 1, 1.44);
      sample.updateMatrix();
      route.setMatrixAt(count, sample.matrix);
      route.setColorAt(count++, tint.set(speed > 126 - abs(bend) * 130 ? 0xff7236 : 0x68ffdb));
    }
    route.count = count;
    route.instanceMatrix.needsUpdate = true;
    if (route.instanceColor) route.instanceColor.needsUpdate = true;
  }

  return {
    scene,
    cam,
    setFiltering,
    update,
    flat,
    mat,
    mesh,
    texture,
    plane,
    cube,
    white,
    red,
    rand,
    canopy,
  };
}
