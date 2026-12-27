import { nearby } from '../maps/network.js';
import { wear } from '../maps/wear.js';
import { roadProfile, shoulderInset } from '../maps/roadProfile.js';

// One transparent overlay shared by all terrain tiles. Repaint on a 16 m grid,
// never per frame. The fully visible 20 m radius fits inside every grid cell.
export function roadCloseup(texture) {
  // Small, tileable aggregate texture, generated once. Mipmaps remove distant shimmer.
  const grit = texture(256, 256, c => {
    const pixels = c.createImageData(256, 256);
    let seed = 7331;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      pixels.data[i] = seed >>> 24;
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
  grit.wrapS = grit.wrapT = THREE.RepeatWrapping;
  grit.colorSpace = THREE.NoColorSpace;
  grit.anisotropy = 4;
  const player = new THREE.Vector2();
  const map = texture(1024, 1024, () => {});
  map.anisotropy = 4;
  const center = new THREE.Vector2(Infinity, Infinity);
  const c = map.image.getContext('2d');
  return {
    map, center, player, grit,
    update(p) {
      player.set(p.x, p.s);
      const x = Math.round(p.x / 16) * 16, s = Math.round(p.s / 16) * 16;
      if (center.x === x && center.y === s) return;
      center.set(x, s);
      c.setTransform(16, 0, 0, -16, 512 - 16 * x, 512 + 16 * s);
      c.clearRect(x - 32, s - 32, 64, 64);
      for (const e of nearby(x, s, 42)) {
        if (Math.abs((x - e.a.x) * e.ds - (s - e.a.s) * e.dx) > 53) continue;
        const along = (x - e.a.x) * e.dx + (s - e.a.s) * e.ds;
        if (along < -48 || along > e.len + 48) continue;
        draw(c, e);
      }
      map.needsUpdate = true;
    },
  };
}

function draw(c, e) {
  const { urban, route, start, end, dirt, axis } = roadProfile(e);
  const { from, to, seed, patches, cover } = wear(e);
  if (to <= from || dirt) return;
  let state = seed;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.save();
  c.transform(e.dx, e.ds, e.ds, -e.dx, e.a.x, e.a.s);
  const rect = (x, y, l, w, color) => {
    c.fillStyle = color;
    c.fillRect(x, y - w / 2, l, w);
  };
  const finish = e.len - end;
  for (const side of [-1, 1]) {
    if (route) rect(start, side * (e.width - shoulderInset), finish - start, .15, '#eee7d6af');
    if (axis === 'yellow') rect(from, side * .25, to - from, .14, '#ffc34cb5');
    if (!urban) continue;
    const y = side * (e.width - .36);
    rect(start, y, finish - start, .58, '#aea79951');
    rect(start, y - side * .31, finish - start, .055, '#141416df');
    rect(start, y + side * .22, finish - start, .14, '#171719ab');
    for (let u = from; u < to; u += 3.6) rect(u, y, .055, .6, '#181719b5');
    // Concrete sidewalk joints and a subtle curb highlight, away from crossings.
    const walk = side * (e.width + 1.55);
    // Stable slab colours and saw cuts. Do not consume the road wear RNG.
    for (let u=from, i=0; u<to; u+=1.5, i++) {
      const tone=Math.sin(seed*.001+i*39.7+side*14.1);
      const len=Math.min(to-u,1.5);
      rect(u,walk,len,2.52,tone>.4?'#eedcc123':tone<-.5?'#49393120':'#81746b12');
      rect(u,walk,.052,2.52,'#41383372');
      rect(u+.052,walk,.044,2.52,'#faeacc48');
      for(let j=1;j<3;j++) rect(u+.5*j,walk,.024,2.52,'#53473c40');
    }
    for(let j=1;j<5;j++) rect(from,walk+side*(j*.5-1.25),to-from,.032,'#544a424f');
    rect(from,side*(e.width+2.71),to-from,.28,'#35292039');
    rect(from, side * (e.width + .12), to - from, .065, '#e0d5be88');
    if (finish - start > 22) {
      const u = side < 0 ? start + 5 : finish - 6;
      rect(u, y, 1, .56, '#1a1919');
      for (let j = 1; j <= 8; j++) rect(u + .11 * j, y, .055, .48, '#88847c');
    }
  }
  // Sporadic dark sealant along the longitudinal paving joint.
  if (!axis) {
    const offset = (seed % 7 - 3) * .18;
    for (let u = from; u < to; u += 1.6) {
      const y = offset + .035 * Math.sin(.71 * u);
      rect(u, y, Math.min(1.62, to - u), .07, '#1c1a1980');
    }
  }
  for (const p of patches) {
    const { x, y, length, width } = p;
    rect(x - .06, y, length + .12, width + .12, '#131215ae');
    rect(x, y, length, width, p.depth > 0 ? '#39393bda' : '#645f58cb');
    rect(x, y, .055, width, '#98948882');
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1;
      rect(x + rand() * length, y + side * width / 2, .06 + rand() * .16, .04 + rand() * .17, '#15141680');
    }
    rect(x + length, y, .06, width, '#151417df');
  }
  // Fractures with irregular branches and fine tar repairs, all in road coordinates.
  for (let u = from + 1; u < to - 3; u += 4 + rand() * 9) {
    let x = u, y = (rand() - .5) * (e.width * 2 - 3);
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < 16; i++) {
      x += rand() * .19;
      y += (rand() - .5) * .28;
      c.lineTo(x, y);
      if (i === 7) {
        c.lineTo(x + .13, y + .22);
        c.lineTo(x + .38, y + .31);
        c.moveTo(x, y);
      }
    }
    c.strokeStyle = '#1b1918bc';
    c.lineWidth = .028 + rand() * .046;
    c.stroke();
  }
  if (cover !== null) {
    c.translate(cover, -.42);
    for (const [r, col] of [[.48,'#86817a'],[.4,'#181719'],[.32,'#575454'],[.27,'#323034']]) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
    }
    c.rotate(.65);
    for (let j = -2; j <= 2; j++) rect(-.17, j * .088, .34, .04, '#78736b');
  }
  c.restore();
}
