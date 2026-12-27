import { clamp } from '../../core/state.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
export function materials({ texture, flat }, env) {
  // Surface grain is sampled in local model coordinates, including rotating parts.
  const grain = texture(256, 256, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let k = 0; k < pixels.data.length; k += 4) {
      const a = Math.random() * 102 + 76;
      pixels.data.set([a, a, a, 255], k);
    }
    c.putImageData(pixels, 0, 0);
  });
  grain.colorSpace = T.NoColorSpace;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  function finish(color, shine, grainDepth = 0, reflectivity = 0) {
    const m = new T.MeshPhongMaterial({
      color,
      shininess: shine,
      specular: shine > 50 ? 0xabaeb9 : 0x343942,
      envMap: reflectivity ? env : null,
      combine: T.MixOperation,
      reflectivity,
    });
    if (grainDepth) {
      m.onBeforeCompile = (s) => {
        s.uniforms.grainMap = { value: grain };
        s.vertexShader =
          'varying vec3 part;\n' +
          s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n part=position;');
        s.fragmentShader =
          'varying vec3 part;uniform sampler2D grainMap;\n' +
          s.fragmentShader
            .replace(
              '#include <color_fragment>',
              `
     #include <color_fragment>
     vec2 leatherUV=(part.xy+part.z*vec2(.33,.57))*.0045;
     vec2 pore=vec2(texture2D(grainMap,leatherUV).r,texture2D(grainMap,leatherUV.yx*1.87+.27).r)-.5;
     diffuseColor.rgb*=1.+.62*pore.x+.29*pore.y;
    `,
            )
            .replace(
              '#include <normal_fragment_maps>',
              `
     #include <normal_fragment_maps>
     normal=normalize(normal+vec3(pore, 0.)*${grainDepth.toFixed(3)});
    `,
            );
      };
      m.customProgramCacheKey = () => String(grainDepth);
    }
    return m;
  }
  const leather = finish(0x27292c, 32, 0.25),
    dash = finish(0x363a40, 15, 0.26);
  const rubberized = finish(0x17191b, 12, 0.09),
    plastic = finish(0x24272a, 24);
  const metal = finish(0xa3a8ae, 88, 0, 0.3),
    graphite = finish(0x45494c, 42, 0, 0.05);
  const piano = finish(0x06090c, 70, 0, 0.035),
    inset = flat(0x050609),
    thread = finish(0x85898c, 12),
    ice = flat(0xd5c39a);
  return { leather, dash, rubberized, plastic, metal, graphite, piano, inset, thread, ice };
}
