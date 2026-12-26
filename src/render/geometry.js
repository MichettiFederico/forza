const T = THREE;
export function geometry(mesh, cube, body) {
  function box(x, y, z, w, h, d, m, r = 0, parent = body) {
    let g = cube;
    if (r) {
      // Round only the edge bands. Uniform subdivisions leave flat, chamfered corners.
      r = Math.min(r, w * 0.499, h * 0.499, d * 0.499);
      const n = 5;
      g = new T.BoxGeometry(2, 2, 2, n, n, n);
      const pos = g.attributes.position,
        normal = g.attributes.normal;
      const half = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
        point = new T.Vector3(),
        direction = new T.Vector3();
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i);
        direction.copy(point);
        for (const axis of ['x', 'y', 'z']) {
          direction[axis] =
            Math.sign(point[axis]) * Math.max(0, (Math.abs(point[axis]) * n - 1) / (n - 1));
          point[axis] = Math.sign(point[axis]) * half[axis];
        }
        direction.normalize();
        point.addScaledVector(direction, r);
        pos.setXYZ(i, point.x, point.y, point.z);
        normal.setXYZ(i, direction.x, direction.y, direction.z);
      }
    }
    let o = mesh(parent, g, m, x, y, z);
    if (!r) o.scale.set(w, h, d);
    return o;
  }
  // Combine static parts in local space. Wheels and suspension still move separately.
  function combineParts(group) {
    const sets = new Map();
    for (const part of group.children) {
      if (!part.isMesh || part.material.transparent) continue;
      if (!sets.has(part.material)) sets.set(part.material, []);
      sets.get(part.material).push(part);
    }
    for (const [material, parts] of sets) {
      if (parts.length < 2) continue;
      const data = { position: [], normal: [], uv: [] },
        indices = [];
      for (const part of parts) {
        part.updateMatrix();
        const geo = part.geometry.clone().applyMatrix4(part.matrix);
        const base = data.position.length / 3;
        for (const key in data) data[key].push(...geo.attributes[key].array);
        for (let j = 0; j < (geo.index?.count ?? geo.attributes.position.count); j++) {
          indices.push(base + (geo.index ? geo.index.getX(j) : j));
        }
        group.remove(part);
        geo.dispose();
      }
      const joined = new T.BufferGeometry();
      for (const key in data)
        joined.setAttribute(key, new T.Float32BufferAttribute(data[key], key === 'uv' ? 2 : 3));
      joined.setIndex(indices);
      mesh(group, joined, material);
    }
  }
  return { box, combineParts };
}
