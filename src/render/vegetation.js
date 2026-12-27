import { alpineAtlas } from '../../assets/textures.js';
const T = THREE,
  { min } = Math;
export function vegetation({ texture, track, scene, hill, rand, mesh, filter }) {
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
    // Keep the atlas closer to natural foliage instead of a saturated green cast.
    if (track.scenery) foliage.color.set(0xe1efcf);
    foliage.map = map;
    filter();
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
      // Root contact shade and restrained per-plant colour variation.
      const hue = Math.sin(x * .173 + z * .291);
      for (let n of [0.52, 0.58, 0.98, 0.91])
        tints.push(lum * n * (1 + .055 * hue), lum * n, lum * n * (1 - .065 * hue));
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
  return { foliage, grove };
}
