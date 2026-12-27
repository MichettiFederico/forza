import { groundSource, asphaltSource } from '../../assets/textures.js';
const T = THREE,
  { sin, cos, PI } = Math;
export function createSurfaces(texture, rand, bioma) {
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
    return road
      ? new T.MeshStandardMaterial({ map: t, roughness: 0.94, metalness: 0, side: T.DoubleSide })
      : new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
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

  // Dry asphalt: keep grazing highlights subtle until weather drives wetness.
  glints(asphalt, 0.16);
  return { asphalt, grass, dirt };
}
export function loadSurfaces(texture, asphalt, grass, filter) {
  const groundImage = new Image(),
    roadImage = new Image();

  groundImage.onload = () => {
    const p = new T.Texture(groundImage);
    p.colorSpace = T.SRGBColorSpace;
    p.wrapS = p.wrapT = T.RepeatWrapping;
    p.anisotropy = filter() || 2;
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
      // Stable paint wear, independent of load order and browser session.
      let paintSeed = 71237;
      const paintRandom = () => {
        paintSeed = (paintSeed * 16807) % 2147483647;
        return paintSeed / 2147483647;
      };
      for (const x of [38, 974, 498, 516]) {
        c.fillStyle = x === 498 || x === 516 ? '#e5ac42' : '#ece8dd';
        c.globalAlpha = 0.89;
        c.fillRect(x, 0, 10, h);
        c.fillStyle = '#32333a';
        for (let k = 0; k < 1750; k++) {
          c.globalAlpha = 0.1 + paintRandom() * 0.38;
          c.fillRect(x + paintRandom() * 10, paintRandom() * h, paintRandom() * 2.5, paintRandom() * 4);
        }
      }
    });
    detailed.wrapS = detailed.wrapT = T.RepeatWrapping;
    detailed.anisotropy = filter() || 4;
    // Reuse the source texture as a subtle height field: no extra geometry.
    asphalt.map = detailed;
    asphalt.bumpMap = detailed;
    asphalt.bumpScale = 0.012;
    asphalt.needsUpdate = true;
    old.dispose();
  };
  roadImage.src = asphaltSource;
}
