// Bake a small, indexed LOD from the existing Amarok, keeping the shared
// paint, lights, tires and glazing separate. One instance batch per finish.
export function convoy(scene, model) {
  const T = THREE,
    { body, blue, led, wheels, shadow } = model;
  const batches = [];
  const paint = [0xeae6dc, 0xb5201c, 0x647e8c, 0x263444, 0xdddace, 0x967348, 0x105561];
  const mats = {
    paint: blue.clone(),
    trim: new T.MeshLambertMaterial({ vertexColors: true }),
    glass: new T.MeshPhongMaterial({ side: T.DoubleSide, color: 0x233849, envMap: blue.envMap, reflectivity: 0.26 }),
    lamps: new T.MeshBasicMaterial({ vertexColors: true }),
    rear: new T.MeshBasicMaterial(),
    tire: new T.MeshLambertMaterial({ vertexColors: true }),
  };
  mats.paint.color.set(0xffffff);
  mats.paint.onBeforeCompile = blue.onBeforeCompile;
  const data = {};
  for (const key in mats) data[key] = { vertices: [], colors: [], indices: [] };
  function bake(o, key) {
    const { vertices, colors, indices } = data[key],
      cache = new Map();
    o.updateMatrix();
    const g = o.geometry,
      pt = new T.Vector3();
    const color = o.material.userData.casing ? new T.Color(0x303035) : o.material.color;
    const paintKey = color.getHex() + ':';
    const precision = key === 'paint' || key === 'glass' ? 36 : 88;
    for (let i = 0; i < g.index.count; i++) {
      pt.fromBufferAttribute(g.attributes.position, g.index.getX(i)).applyMatrix4(o.matrix);
      const cell = paintKey + Math.round(pt.x * precision) + ',' + Math.round(pt.y * precision) + ',' + Math.round(pt.z * precision);
      if (!cache.has(cell)) {
        cache.set(cell, vertices.length / 3);
        vertices.push(pt.x, pt.y, pt.z);
        colors.push(color.r, color.g, color.b);
      }
      indices.push(cache.get(cell));
      if (i % 3 === 2) {
        const n = indices.length;
        if (
          indices[n - 1] === indices[n - 2] ||
          indices[n - 1] === indices[n - 3] ||
          indices[n - 2] === indices[n - 3]
        )
          indices.length -= 3;
      }
    }
  }
  for (const o of body.children) {
    if (!o.isMesh || !o.geometry.index) continue;
    if (o.material.map) {
      // Preserve badge, lettering and plate UVs in shared instanced draws.
      o.updateMatrix();
      add('decal', o.geometry.clone().applyMatrix4(o.matrix), o.material);
      continue;
    }
    const m = o.material;
    bake(
      o,
      m === blue
        ? 'paint'
        : m === led
          ? 'rear'
          : m.transparent
            ? 'glass'
            : m.isMeshBasicMaterial
              ? 'lamps'
              : 'trim',
    );
  }
  for (const o of wheels[0].children) if (o.isMesh && (!o.material.map || o.material.userData.casing) && o.geometry.index) bake(o, 'tire');
  function add(key, g, material) {
    const object = new T.InstancedMesh(g, material, key === 'tire' ? 64 : 16);
    object.count = 0;
    object.frustumCulled = false;
    object.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(object);
    batches.push({ key, object });
  }
  for (const [key, { vertices, colors, indices }] of Object.entries(data)) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(key, geo, mats[key]);
  }
  shadow.updateMatrix();
  add('shadow', shadow.geometry, shadow.material);
  const vehicle = new T.Object3D(),
    wheel = new T.Object3D(),
    matrix = new T.Matrix4(),
    tint = new T.Color();
  // Removing a car must not repaint the following vehicles.
  const finishes = new WeakMap();
  // Two close vehicles share the full player meshes, including the cabin.
  // Clone before the player's suspension or camera can change their pose.
  const near = Array.from({length:2}, () => {
    const root = new T.Group(), finish = blue.clone(), stop = led.clone();
    finish.onBeforeCompile = blue.onBeforeCompile;
    const tires = wheels.map(o => o.clone());
    root.add(body.clone(), ...tires, shadow.clone());
    root.traverse(o => {
      if (o.material === blue) o.material = finish;
      if (o.material === led) o.material = stop;
    });
    root.visible = false;
    scene.add(root);
    return {root, finish, stop, tires};
  });
  let nextFinish = 0;
  return (p) => {
    const { road, hill, slope, grade } = p.track;
    const range = [230, 150, 260, 350][p.options.quality];
    near.forEach(({root}) => root.visible = false);
    let first, second, d1 = [144,0,400,676][p.options.quality], d2 = d1;
    for (const c of p.traffic) {
      const dx = (p.track.urban ? c.x : road(c.s)+c.offset) - p.x;
      const dist = dx*dx + (c.s-p.s)**2;
      if (dist < d1) {
        second = first; d2 = d1; first = c; d1 = dist;
      } else if (dist < d2) {
        second = c; d2 = dist;
      }
    }
    let count = 0;
    for (let i = 0; i < p.traffic.length && count < 16; i++) {
      const c = p.traffic[i],
        z = c.s;
      if (Math.abs(z - p.s) > range) continue;
      if (p.track.urban) {
        if (Math.abs(c.x - p.x) > range) continue;
        vehicle.position.set(c.x, p.track.height(c.x, z) + 0.015, -z);
        vehicle.rotation.set(
          p.track.gradient(c.x, z, c.yaw),
          -c.yaw,
          p.track.gradient(c.x, z, c.yaw + Math.PI / 2),
          'YXZ',
        );
      } else {
        vehicle.position.set(road(z) + c.offset, hill(z) + 0.015, -z);
        vehicle.rotation.set(
          grade(z) * c.dir,
          -Math.atan(slope(z)) + (c.dir < 0 ? Math.PI : 0),
          0,
          'YXZ',
        );
      }
      if (!finishes.has(c)) finishes.set(c, paint[nextFinish++ % paint.length]);
      if (c === first || c === second) {
        const {root,finish,stop,tires} = near[c === first ? 0 : 1];
        root.visible = true;
        root.position.copy(vehicle.position);
        root.quaternion.copy(vehicle.quaternion);
        finish.color.set(finishes.get(c));
        stop.color.set(c.braking ? 0xff6740 : 0xd20c16);
        tires.forEach(o => o.rotation.x = c.angle);
        continue;
      }
      vehicle.updateMatrix();
      for (const { object, key } of batches) {
        if (key === 'tire') {
          near[0].tires.forEach((source, j) => {
            wheel.position.copy(source.position);
            wheel.rotation.set(c.angle, source.position.x > 0 ? Math.PI : 0, 0, 'XYZ');
            wheel.updateMatrix();
            object.setMatrixAt(4 * count + j, matrix.multiplyMatrices(vehicle.matrix, wheel.matrix));
          });
        } else {
          object.setMatrixAt(
            count,
            key === 'shadow' ? matrix.multiplyMatrices(vehicle.matrix, shadow.matrix) : vehicle.matrix,
          );
          if (key === 'paint') object.setColorAt(count, tint.set(finishes.get(c)));
          if (key === 'rear') object.setColorAt(count, tint.set(c.braking ? 0xffad82 : 0xe32018));
        }
      }
      count++;
    }
    for (const { object, key } of batches) {
      object.count = count * (key === 'tire' ? 4 : 1);
      object.instanceMatrix.needsUpdate = true;
      if (object.instanceColor) object.instanceColor.needsUpdate = true;
    }
  };
}
