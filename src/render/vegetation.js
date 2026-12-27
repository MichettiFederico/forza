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
      // Opaque neutral texel for vertex-coloured wood, outside plant outlines.
      c.fillStyle='#fff';
      c.fillRect(0,0,atlas.width*.002,atlas.height*.004);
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
  const wind={value:0};
  function setWindTime(seconds) { wind.value=Number.isFinite(seconds)?seconds:0; }
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.windTime=wind;
    shader.vertexShader =
      'attribute float offsetX, sway; uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 center=position.xz-vec2(offsetX,0.);
      vec2 dir=cameraPosition.xz-center;
      transformed.xz=center+offsetX*vec2(dir.y,-dir.x)/max(.01,length(dir));
      float phase=dot(center,vec2(.32,.16));
      float gust=.69*sin(phase+windTime*1.42)+.31*sin(phase*.73+windTime*2.21);
      transformed.xz+=vec2(1.,.43)*sway*gust;
    `,
      );
  };
  function grove(trees, rocks, tufts) {
    const offsets = [],sway=[];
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
      const amplitude=slot===4||slot===5?0:h*.007;
      sway.push(0,0,amplitude,amplitude);
      offsets.push(-w / 2, w / 2, w / 2, -w / 2);
      vertices.push(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z);
      uv.push(l, b, r, b, r, t, l, t);
      ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
      // Root contact shade and restrained per-plant colour variation.
      const hue = Math.sin(x * .173 + z * .291);
      for (let n of [0.52, 0.58, 0.98, 0.91])
        tints.push(lum * n * (1 + .055 * hue), lum * n, lum * n * (1 - .065 * hue));
    }
    // Broadleaf street tree. Tapered stems and three forks share the atlas
    // material. The crown clusters have fixed world axes so passing close to
    // a tree produces parallax instead of rotating the trunk toward the car.
    function deciduous(x,ground,z,h,phase) {
      const T=THREE;
      const root=new T.Vector3(x,ground-.16,z);
      const fork=root.clone().add(new T.Vector3(.08*Math.cos(phase),h*.304,.1*Math.sin(phase)));
      function stem(a,b,r0,r1,sides) {
        const base=vertices.length/3;
        const axis=b.clone().sub(a).normalize();
        const u=new T.Vector3(0,0,1).cross(axis).normalize();
        const v=axis.clone().cross(u);
        for(let i=0;i<sides;i++) {
          const phi=i*2*Math.PI/sides+phase;
          const radial=u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(v,Math.sin(phi));
          const shade=.42+.44*Math.max(0,radial.x-radial.z);
          for(const t of [0,1]){
            const p=(t?b:a).clone().addScaledVector(radial,t?r1:r0);
            vertices.push(p.x,p.y,p.z);
            uv.push(.0009,.998);
            offsets.push(0);
            sway.push(0);
            tints.push(.19*shade,.123*shade,.076*shade);
          }
          const j=base+2*i,k=base+2*((i+1)%sides);
          ids.push(j,k,k+1,j,k+1,j+1);
        }
      }
      stem(root,fork,.024*h,.014*h,6);
      for(let j=0;j<3;j++) {
        const angle=phase+j*2.094395;
        const end=fork.clone().add(new T.Vector3(.147*h*Math.cos(angle),.244*h,.147*h*Math.sin(angle)));
        stem(fork,end,.012*h,.005*h,4);
      }
      for(let i=0;i<7;i++) {
        const a=phase+2.39996*i,high=i>=4;
        const radius=h*(high ? .098:.187);
        const cx=x+Math.cos(a)*radius,cz=z+Math.sin(a)*radius;
        const y=ground+h*((high ? .532:.347)+.037*Math.cos(2*a));
        const top=y+h*(.43+.028*Math.sin(a));
        const width=h*(.239+.03*Math.sin(3*a));
        const dx=width*Math.cos(a+.98),dz=width*Math.sin(a+.98);
        const k=vertices.length/3;
        vertices.push(cx-dx,y,cz-dz,cx+dx,y,cz+dz,cx+dx,top,cz+dz,cx-dx,top,cz-dz);
        offsets.push(0,0,0,0);
        sway.push(.012,.012,h*.007,h*.007);
        uv.push(.754,.009,.996,.009,.996,.487,.754,.487);
        ids.push(k,k+1,k+2,k,k+2,k+3);
        const sun=.74+.28*Math.cos(a+.785);
        for(const light of [.43,.51,1.07,.94]) {
          const c=sun*light;
          tints.push(c*(.62+.13*Math.sin(phase)),c*.91,c*.82);
        }
      }
    }
    for(const [x,y,z,w,h] of trees) {
      const phase=Math.sin(x*.937+z*1.171)*347.1;
      if(track.urban && Math.cos(phase)<.49)
        deciduous(x,y-h*.5,z,h,phase);
      else {
        const slot=Math.floor(Math.abs(phase*19)%4);
        add(x,y-h*.51,z,h*.94,h,slot,.88+.16*Math.sin(phase));
      }
    }
    for (const [x, y, z, r] of rocks) add(x, 0 - 0.29, z, r * 2.7, r * 2.2, rand() < 0.5 ? 4 : 5, 0.63);
    for (const [x, y, z, w, h] of tufts)
      add(x, y - 0.58 * h, z, w * 0.78, h * 1.18, (track.urban ? Math.sin(x*35+z*3)<.51 : rand()<.72) ? 6 : 7, .73);
    const g = new T.BufferGeometry();
    g.setIndex(ids);
    for (const [key, arr, size] of [
      ['position', vertices, 3],
      ['uv', uv, 2],
      ['offsetX', offsets, 1],
      ['sway', sway, 1],
      ['color', tints, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, size));
    foliage.vertexColors = true;
    mesh(scene, g, foliage);
  }
  return { foliage, grove, setWindTime };
}
