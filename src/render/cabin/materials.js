import { clamp } from '../../core/state.js';
const T = THREE,
  { sin, cos, abs, min, max, PI } = Math;
export function materials({ texture, flat }, env) {
  // Surface grain is sampled in local model coordinates, including rotating parts.
  const grain = texture(256, 256, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let k = 0; k < pixels.data.length; k += 4) {
      const a = Math.random() * 125 + 110;
      pixels.data.set([a, a, a, 255], k);
    }
    c.putImageData(pixels, 0, 0);
  });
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
     float pore=texture2D(grainMap,(part.xy+part.z*vec2(.33,.57))*.005).r;
     diffuseColor.rgb*=.74+.67*pore;
    `,
            )
            .replace(
              '#include <normal_fragment_maps>',
              `
     #include <normal_fragment_maps>
     normal=normalize(normal+vec3(pore-.5, .25-pore, 0.)*${grainDepth.toFixed(3)});
    `,
            );
      };
      m.customProgramCacheKey = () => String(grainDepth);
    }
    return m;
  }
  const leather = finish(0x25282b, 22, 0.13),
    dash = finish(0x303337, 12, 0.17);
  const rubberized = finish(0x17191b, 12, 0.09),
    plastic = finish(0x24272a, 24);
  const metal = finish(0x9da2a5, 72, 0, 0.18),
    graphite = finish(0x45494c, 42, 0, 0.05);
  const piano = finish(0x06090c, 70, 0, 0.035),
    inset = flat(0x050609),
    thread = finish(0x85898c, 12),
    ice = flat(0xd5c39a);
  return { leather, dash, rubberized, plastic, metal, graphite, piano, inset, thread, ice };
}
