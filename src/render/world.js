import { vegetation } from './vegetation.js';
import { createSurfaces, loadSurfaces } from './surfaces.js';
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
  // Overcast maps have softer, cooler ambient light and less direct sun.
  const overcast = Boolean(bioma.lluvia);
  const sunlight = overcast ? 0.85 : 2.2;
  scene.add(new T.HemisphereLight(overcast ? 0xdce8f4 : 0xfff8ed, 0x9e9688, overcast ? 1.65 : 1.35));
  const sun = new T.DirectionalLight(overcast ? 0xe3eaf2 : bioma.sol, sunlight);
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
  const { asphalt, grass, dirt } = createSurfaces(texture, rand, bioma);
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
  const { foliage, grove, setWindTime } = vegetation({
    texture,
    track,
    scene,
    hill,
    rand,
    mesh,
    filter: () => setFiltering(maxFilter),
  });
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
  loadSurfaces(texture, asphalt, grass, () => maxFilter);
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
      setWindTime,
      foliage,
      grass,
      asphalt,
    };
    return { ...helpers, urban:true, ...district(helpers, track) };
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
  const sectors = new Map();
  function buildSector(a) {
    if (sectors.has(a)) return;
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
    sectors.set(a, group);
  }
  function syncSectors(s) {
    // Keep a rolling window around the truck. Dique roads and scenery can
    // continue past the original finish line in either direction.
    const first = Math.floor(s / 150) * 150 - 450,
      last = first + 1200;
    for (let a = first; a <= last; a += 150) buildSector(a);
    for (const [a, group] of sectors) {
      if (a >= first && a <= last) continue;
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh && object.geometry !== cube && object.geometry !== plane)
          object.geometry.dispose();
      });
      sectors.delete(a);
    }
  }
  if (track.openWorld) syncSectors(0);
  else for (let a = -450; a < end + 450; a += 150) buildSector(a);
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
    if (track.openWorld) syncSectors(s);
    gates.visible = p.racing;
    for (const [a, group] of sectors) group.visible = a < s + 410 && a + 150 > s - 410;
    sun.intensity = sunlight * (overcast ? 0.85 + 0.15 * canopy(s) : canopy(s));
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
    urban: Boolean(track.urban),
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
