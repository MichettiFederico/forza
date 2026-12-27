// Bake compact hatchbacks and sedans into one indexed mesh per loaded sector.
const palette = [0xbcc2c5, 0xd9d6c9, 0x38475b, 0x902e2b, 0x414447, 0x7d8689, 0x242831];
export function parkedMesh(cars, height, material) {
  const positions = [], colors = [], indices = [];
  const tint = new THREE.Color();
  for (const { x, s, dx, ds, hatch, paint } of cars) {
    const base = height(x, s);
    const slope = (height(x + dx * 2, s + ds * 2) - height(x - dx * 2, s - ds * 2)) / 4;
    const bank = (height(x + ds, s - dx) - height(x - ds, s + dx)) / 2;
    const body = palette[paint], length = hatch ? 2 : 2.18;
    function face(color, light, ...points) {
      const n = positions.length / 3;
      tint.set(color).multiplyScalar(light);
      for (const [u, v, h] of points) {
        positions.push(x + dx * u + ds * v, base + slope * u + bank * v + h, -s - ds * u + dx * v);
        colors.push(tint.r, tint.g, tint.b);
      }
      for (let i = 2; i < points.length; i++) indices.push(n, n + i - 1, n + i);
    }
    // Each ring is a longitudinal station with tapered shoulders and roof.
    const ring = (u, w, h) => [[u,-w,.2],[u,-w,h-.13],[u,-w+.10,h],
      [u,w-.10,h],[u,w,h-.13],[u,w,.2]];
    const rings = [ring(-length,.78,.87),ring(-length+.24,.88,.98),
      ring(1.24,.89,.88),ring(length-.16,.85,.79),ring(length,.75,.67)];
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i-1], b = rings[i];
      for (let j = 0; j < 5; j++)
        face(body, [.65,.89,1,.77,.51][j], a[j], a[j+1], b[j+1], b[j]);
    }
    const back = hatch ? -1.76 : -1.42, top = hatch ? -1.48 : -.85, roof = hatch ? 1.52 : 1.42;
    const glass = 0x334355;
    for (const side of [-1,1]) {
      const panel = (a,b,low,high,color) => face(color,1,[a,side*.894,low],[b,side*.894,low],
        [b,side*.894,high],[a,side*.894,high]);
      face(body,.72,[back,side*.78,.89],[top,side*.65,roof],[.43,side*.65,roof],[1.23,side*.78,.84]);
      for (const [a,b,c,d] of [[back+.15,-.38,-.38,top+.09],[-.30,1.06,.37,-.30]])
        face(glass,side > 0 ? .72 : .95,[a,side*.79,.97],[b,side*.79,.95],
          [c,side*.682,roof-.06],[d,side*.682,roof-.06]);
      panel(-1.76,1.7,.27,.32,0x222328);
      panel(-.35,-.332,.33,.82,0x292b30);
      for (const u of [-1.18,-.21]) panel(u,u+.16,.74,.775,0xb2afa6);
      for (const u of [-1.31,1.29]) {
        for (const [r,col,z] of [[.345,0x141519,.90],[.217,0xa2a4a4,.91],[.158,0x46484b,.92],[.062,0xb4b5b5,.93]]) {
          const disc = [];
          for (let i = 0; i < 12; i++) disc.push([u + r*Math.cos(i*Math.PI/6), side*z,.34+r*Math.sin(i*Math.PI/6)]);
          face(col,.87,...disc);
        }
      }
      const end = side * length;
      face(body,.45,...(side > 0 ? rings.at(-1) : rings[0]));
      const strip = (v,w,h,t,col) => face(col,1,...[[v-w,h],[v+w,h],[v+w,h+t],[v-w,h+t]]
        .map(([y,z]) => [end+side*.012,y,z]));
      strip(0,.69,.26,.105,0x17191d);
      strip(0,.23,.38,.11,0xd0cfc3);
      strip(0,.68,.535,.024,0x393c3e);
      strip(0,.07,.615,.055,0x9b9d9e);
      if (side < 0) {
        strip(0,.69,.805,.041,0x242832);
        strip(0,.61,.76,.025,0x858785);
      }
      for (const k of [-1,1]) strip(k*.57,.168,side > 0 ? .5 : .59,.134,side > 0 ? 0xbcc5c4 : 0x9c1314);
    }
    // Rear glass, brake light, defroster and roof lip.
    const rearBand = (t, span, size, color) => {
      const at = (f, v) => [back + (top-back)*f - .012, v, .96 + (roof-.96)*f];
      face(color,1,at(t,-span),at(t,span),at(t+size,span),at(t+size,-span));
    };
    for (let j = 1; j < 6; j++) rearBand(.12*j,.63,.014,0x52606c);
    rearBand(.015,.68,.046,0x15171a);
    rearBand(.92,.22,.056,0x8f1713);
    rearBand(.98,.68,.065,body);
    face(body,1.04,[top,-.65,roof],[top,.65,roof],[.43,.65,roof],[.43,-.65,roof]);
    for (const [a,b,h] of [[back,top,.96],[1.23,.43,.88]])
      face(glass,.73,[a,-.78,h],[a,.78,h],[b,.65,roof],[b,-.65,roof]);
    face(0x17171b,1,[-length,-.77,.16],[-length,.77,.16],[length,.77,.16],[length,-.77,.16]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry, material);
}
