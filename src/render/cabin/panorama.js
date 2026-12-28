// Coordinates in a 1000 × 563 design space. Extract the matte and the moving
// parts once, then composite over the live WebGL pass without GPU readback.
import { clamp } from '../../core/state.js';
const source = new Image();
source.src = new URL('./manual.webp', import.meta.url).href;
let plate, occlusion;
function extract() {
  const c = document.createElement('canvas');
  c.width = source.naturalWidth;
  c.height = source.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(source, 0, 0);
  const im = ctx.getImageData(0, 0, c.width, c.height),
    a = im.data;
  for (let i = 0; i < a.length; i += 4) {
    const other = Math.max(a[i], a[i + 2]),
      excess = a[i + 1] - other;
    if (excess > 8 && i < c.width * c.height * 2.28) {
      a[i + 3] = 255 - clamp((excess - 8) * 1.42, 0, 255);
      a[i + 1] = other + 4;
    }
  }
  ctx.putImageData(im, 0, 0);
  // Separate the warm light from the upholstery once. The shadow pass
  // attenuates sunlit surfaces without tinting the road or live instruments.
  occlusion = document.createElement('canvas');
  occlusion.width=c.width;
  occlusion.height=c.height;
  for (let i=0; i<a.length; i+=4) {
    const warm=clamp((a[i]-a[i+2]-6)/85,0,1);
    a[i+3]*=warm*.75;
    a[i]=9;
    a[i+1]=18;
    a[i+2]=29;
  }
  occlusion.getContext('2d').putImageData(im,0,0);
  return c;
}
const spokes = new Path2D(
  'M179 331 L227 329 C242 317 251 311 274 311 C294 311 308 315 321 328 L355 331 Q365 333 367 356 L327 365 L306 396 L296 439 Q293 448 285 448 L260 448 Q252 447 251 439 L241 397 L221 366 L179 356 Z',
);
// Transform the leather and the controls together, preserving the projected
// ellipse. Clip to the inside of the silhouette to avoid pulling in the dash.
const leather=new Path2D();
leather.ellipse(272.5,346,113.4,119.5,0,0,2*Math.PI);
leather.moveTo(366,346);
leather.ellipse(272.5,346,93.5,101,0,0,2*Math.PI,true);
const trimLight=new Path2D('M619 348 L891 335 L891 340 L620 353 Z');
const grip = new Path2D('M500 515 L497 492 Q493 466 514 467 Q537 466 531 494 L527 515 Q514 527 500 515');
export function panoramicCabin(p, nav, drops, wipe, tag) {
  const canvas = document.getElementById('panorama'),
    ctx = canvas.getContext('2d');
  function show(active) {
    const display = active ? 'block' : 'none';
    if (canvas.style.display !== display) canvas.style.display = display;
  }
  function disk(x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The printed scales are static. Only the two needles move each frame.
  function dial(max, step) {
    const face = document.createElement('canvas');
    face.width = face.height = 240;
    const ctx = face.getContext('2d');
    ctx.setTransform(4, 0, 0, 4, 120, 120);
    function disk(x, y, radius, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    }
    const bg = ctx.createRadialGradient(0, 0, 1, 0, 0, 28);
    bg.addColorStop(0, '#24262a');
    bg.addColorStop(0.85, '#08090b');
    bg.addColorStop(1, '#4c5157');
    // Polished chamfer, dark recess and skysill reflected in the lens.
    const bezel = ctx.createLinearGradient(-9, -26, 9, 26);
    for (const [t,color] of [[0,'#464749'],[.18,'#ddd9d0'],[.31,'#969ba3'],
      [.54,'#27292e'],[.77,'#85909c'],[.88,'#eae4d9'],[1,'#383a41']])
      bezel.addColorStop(t,color);
    disk(0, 0, 29.7, '#030509');
    disk(0, 0, 28.9, bezel);
    disk(0, 0, 28, '#121519');
    disk(0, 0, 27.3, bg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 4.3px Arial';
    for (let i = 0; i <= (max / step) * 4; i++) {
      const t = (i * step) / 4 / max,
        major = i % 4 === 0;
      ctx.save();
      ctx.rotate(2.4 + t * 4.62);
      ctx.fillStyle = max === 6 && t > 0.72 ? '#ff463a' : '#f8f6f0';
      ctx.fillRect(major ? 22 : 24, -0.34, major ? 4 : 2, 0.7);
      ctx.restore();
      if (major) {
        ctx.fillStyle = '#fdfbf9';
        ctx.fillText(
          String((i * step) / 4),
          18.5 * Math.cos(2.4 + t * 4.62),
          18.5 * Math.sin(2.4 + t * 4.62),
        );
      }
    }
    ctx.fillStyle = '#b9c4d1';
    ctx.font = '3px Arial';
    ctx.fillText(max === 6 ? '×1000 rpm' : 'km/h', 0, 10);
    const lens=ctx.createLinearGradient(-8,-26,4,8);
    lens.addColorStop(0,'#adc4e05c');
    lens.addColorStop(.55,'#8fa8c426');
    lens.addColorStop(.57,'#8fa8c418');
    lens.addColorStop(1,'#8496aa00');
    disk(0,0,26.7,lens);
    return face;
  }
  const tachometer = dial(6, 1), speedometer = dial(240, 20);
  function gauge(x, max, value, face) {
    ctx.save();
    ctx.translate(x, 300);
    ctx.drawImage(face, -30, -30, 60, 60);
    ctx.rotate(2.4 + clamp(value / max, 0, 1) * 4.62);
    ctx.shadowColor='#ff2d0c';
    ctx.shadowBlur=2;
    ctx.fillStyle = '#ff3a20';
    ctx.beginPath();
    ctx.moveTo(-4, -1);
    ctx.lineTo(25, -0.24);
    ctx.lineTo(25, 0.24);
    ctx.lineTo(-4, 1);
    ctx.fill();
    ctx.fillStyle = '#ffc2a2';
    ctx.fillRect(4, -0.14, 17, 0.27);
    ctx.shadowBlur=0;
    disk(0, 0, 3.2, '#999');
    disk(0, 0, 2.5, '#111');
    ctx.restore();
  }
  // A reflected dashboard edge and the windscreen's upper tint. Bake the
  // reflection once at half resolution; no framebuffer copy on the GPU.
  let reflection;
  function glass() {
    if (!reflection) {
      reflection = document.createElement('canvas');
      reflection.width = 750;
      reflection.height = 189;
      const g = reflection.getContext('2d');
      g.scale(0.75, 0.75);
      const tint = g.createLinearGradient(0, 0, 0, 250);
      tint.addColorStop(0, '#1027348a');
      tint.addColorStop(0.35, '#23485613');
      tint.addColorStop(0.76, '#97b8c004');
      tint.addColorStop(1, '#e0ecf211');
      g.fillStyle = tint;
      g.fillRect(0, 0, 1000, 252);
      g.save();
      g.translate(0, 361);
      g.scale(1, -0.54);
      g.filter = 'blur(1.4px)';
      g.globalAlpha = 0.075;
      g.drawImage(plate, 0, 0, 1000, 563);
      g.restore();
    }
    ctx.drawImage(reflection, 0, 0, 1000, 252);
    // Mirror aperture in the same 1000 × 563 coordinates as wingCam.
    ctx.fillStyle = '#17191d';
    ctx.fillRect(486, 0, 28, 22);
    ctx.fillStyle = '#08090b';
    ctx.fillRect(490, 0, 4, 19);
    const bezel = ctx.createLinearGradient(0, 12, 0, 70);
    bezel.addColorStop(0, '#505256');
    bezel.addColorStop(0.15, '#1a1c20');
    bezel.addColorStop(0.78, '#131417');
    bezel.addColorStop(1, '#060608');
    ctx.fillStyle = bezel;
    ctx.beginPath();
    ctx.roundRect(410, 13, 180, 54, 10);
    ctx.roundRect(416, 19.5, 168, 41, 6);
    ctx.fill('evenodd');
    ctx.fillStyle = '#121416';
    ctx.beginPath();
    ctx.roundRect(489, 64, 22, 6, 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff36';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(416, 19.5, 168, 41, 6);
    ctx.stroke();
    ctx.fillStyle = '#85c08d';
    ctx.fillRect(505, 63, 2, 1);
  }

  function lightCabin(wet) {
    // Fixed world-space sun transformed into the driver's reference frame.
    const side = Math.cos(p.yaw) - Math.sin(p.yaw);
    const front = Math.cos(p.yaw) + Math.sin(p.yaw);
    const x = 500 + side * 335;
    ctx.save();
    // Reflected sky at grazing angles. Keep the exterior and mirrors clear.
    const glare = ctx.createRadialGradient(x, 120, 0, x, 120, 325);
    glare.addColorStop(0, '#ffdcaa18');
    glare.addColorStop(1, '#ffdfaf00');
    ctx.globalAlpha=wet ? .08 : clamp(front,0,1);
    ctx.fillStyle=glare;
    ctx.fillRect(0,0,1000,242);
    ctx.restore();
    // Material response is confined to the dashboard in plate coordinates.
    ctx.save();
    ctx.translate(0,39.41);
    ctx.scale(1,.93);
    const shine=ctx.createLinearGradient(x-155,0,x+155,0);
    for(const [pos,c] of [[0,'#ffffef00'],[.36,'#ffeac932'],[.49,'#fffbea95'],
      [.55,'#fff1cc65'],[1,'#ffd29000']]) shine.addColorStop(pos,c);
    ctx.globalAlpha=wet ? .18 : .58+.22*front;
    ctx.fillStyle=shine;
    ctx.fill(trimLight);
    ctx.beginPath();
    ctx.roundRect(445,266,136,74,5);
    ctx.clip();
    const gx=515+side*43;
    const glass=ctx.createLinearGradient(gx-39,268,gx+38,334);
    glass.addColorStop(0,'#bed5ef00');
    glass.addColorStop(.44,'#bad4e425');
    glass.addColorStop(.47,'#e4eef43a');
    glass.addColorStop(.49,'#9fb0cd10');
    glass.addColorStop(1,'#c2dfff00');
    ctx.globalAlpha=wet ? .52 : .86;
    ctx.fillStyle=glass;
    ctx.fillRect(445,266,136,74);
    ctx.restore();
  }

  function pedal(x, y, w, h, travel) {
    if (travel < 0.01) return;
    ctx.fillStyle = '#09090c';
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(plate, x * plate.width / 1000, y * plate.height / 563,
      w * plate.width / 1000, h * plate.height / 563,
      x + 1.2 * travel, y - 5 * travel, w - 2 * travel, h - 2.5 * travel);
  }
  function drawShell(image) {
    // Extend only the upper pillars into the camera margin. Keep the mirrors,
    // pedals, wheel and instrument cluster registered to the design grid.
    const cut=Math.round(image.height*145/563);
    const y=563*cut/image.height;
    ctx.drawImage(image,0,0,image.width,cut,0,-43,1000,y+43);
    ctx.drawImage(image,0,cut-1,image.width,image.height-cut+1,
      0,y-563/image.height,1000,563-y+563/image.height);
  }
  function draw(speed, rpm, turn, wet, gas, brake, stick, clutch) {
    const width = Math.min(
      p.options.quality === 3 ? 3840 : 1800,
      document.getElementById('screen3').width,
    );
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 0.563);
    }
    ctx.resetTransform();
    ctx.letterSpacing = "0px";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (wet) {
      wipe();
      ctx.drawImage(drops, 0, 0, canvas.width, canvas.height);
    }
    ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 563, 0, 0);
    glass();
    ctx.setTransform(canvas.width / 1000, 0, 0, (canvas.height * 0.93) / 563, 0, canvas.height * 0.07);
    drawShell(plate);
    const shadeAmount=wet ? .97 : .36-.31*Math.cos(p.yaw+.72);
    ctx.save();
    ctx.globalAlpha=shadeAmount;
    drawShell(occlusion);
    ctx.restore();
    const manual = p.options.manual;
    if (manual) {
      pedal(239, 483, 30, 33, clutch);
      pedal(297, 483, 31, 33, brake);
    } else {
      ctx.fillStyle = '#101012';
      ctx.fillRect(233, 476, 100, 48);
      ctx.drawImage(plate, 297 * plate.width / 1000, 483 * plate.height / 563,
        31 * plate.width / 1000, 33 * plate.height / 563,
        274 + brake, 483 - 5 * brake, 54 - 2 * brake, 33 - 2.5 * brake);
    }
    pedal(353, 469, 22, 48, gas);
    // Same raised instrument and glass-front head unit as the 3D interior.
    ctx.save();
    ctx.fillStyle = '#07090c';
    ctx.beginPath();
    ctx.roundRect(444, 266, 138, 75, 5);
    ctx.fill();
    ctx.drawImage(nav, 454, 270, 118, 66);
    ctx.fillStyle = '#b5c7d3';
    ctx.font = 'bold 5px Arial';
    ctx.textAlign = 'center';
    for (const [x, symbols] of [[449, '⌂‹+−'], [577, '›⋮♫◉']])
      for (let i = 0; i < 4; i++) ctx.fillText(symbols[i], x, 281 + i * 15);
    ctx.translate(500, 213);
    ctx.fillStyle = '#121318';
    ctx.beginPath();
    ctx.roundRect(-16, 4, 32, 19, 5);
    ctx.fill();
    const rim = ctx.createLinearGradient(-10, -18, 10, 18);
    rim.addColorStop(0, '#989696');
    rim.addColorStop(.24, '#4a4950');
    rim.addColorStop(.56, '#191a20');
    rim.addColorStop(1, '#07080b');
    disk(0, 0, 18, rim);
    disk(0, 0, 16, '#030407');
    ctx.beginPath();
    ctx.arc(0, 0, 14.7, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(tag, -15, -15, 30, 30);
    ctx.restore();
    // Rebuild the binnacle under the moving spokes, leaving the leather rim.
    const shadow = ctx.createLinearGradient(0, 242, 0, 450);
    shadow.addColorStop(0, '#060607');
    shadow.addColorStop(0.47, '#17191c');
    shadow.addColorStop(1, '#08080b');
    ctx.beginPath();
    ctx.ellipse(273, 346, 95, 103, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadow;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#242529';
    ctx.fillRect(178, 328, 190, 5);
    ctx.fillStyle = '#141519';
    ctx.fillRect(178, 334, 190, 30);
    ctx.fillStyle = '#323338';
    ctx.fillRect(178, 365, 190, 1);
    const column = ctx.createLinearGradient(227, 0, 321, 0);
    column.addColorStop(0, '#08090b');
    column.addColorStop(0.12, '#1a1c20');
    column.addColorStop(0.5, '#121318');
    column.addColorStop(0.88, '#181a1d');
    column.addColorStop(1, '#08090b');
    ctx.fillStyle = column;
    ctx.beginPath();
    ctx.roundRect(227, 333, 94, 106, 20);
    ctx.fill();
    ctx.restore();
    gauge(239, 6, rpm / 1000, tachometer);
    gauge(329, 240, speed, speedometer);
    ctx.fillStyle = '#080b10';
    ctx.fillRect(268, 274, 31, 36);
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px Arial';
    ctx.fillStyle = '#c9ebff';
    const reverse = p.v < -0.05;
    const neutral = manual && p.shift > 0.08;
    if (!reverse && p.previousGear !== p.gearNow && p.gearHighlight > 0)
      ctx.fillStyle = '#dbff48';
    ctx.fillText(reverse ? 'R' : neutral ? 'N' : (manual ? 'M' : 'D') + p.gearNow, 283, 285);
    ctx.fillStyle = '#26333b';
    ctx.fillRect(269, 310, 29, 3);
    ctx.fillStyle = rpm >= 4000 ? '#ff794d' : '#8fd4ef';
    ctx.fillRect(269, 310, 29 * clamp(p.engineLoad, 0, 1), 3);
    ctx.font = 'bold 14px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.round(speed), 283, 300);
    ctx.font = '5px Arial';
    ctx.fillText('km/h', 283, 307);
    ctx.save();
    const lens = ctx.createLinearGradient(260, 273, 266, 309);
    lens.addColorStop(0, '#c8e5ff29');
    lens.addColorStop(0.65, '#b8d1f008');
    lens.addColorStop(1, '#b8d1f000');
    ctx.fillStyle = lens;
    ctx.beginPath();
    ctx.roundRect(213, 273, 142, 44, 19);
    ctx.fill();
    ctx.translate(272.5, 346);
    ctx.scale(1,1.054);
    ctx.rotate(-turn);
    ctx.scale(1,1/1.054);
    ctx.translate(-272.5, -346);
    ctx.save();
    ctx.clip(leather);
    ctx.drawImage(plate,0,0,1000,563);
    ctx.globalAlpha=shadeAmount;
    ctx.drawImage(occlusion,0,0,1000,563);
    ctx.restore();
    ctx.clip(spokes);
    ctx.drawImage(plate, 0, 0, 1000, 563);
    ctx.restore();
    if (manual) {
      // Pivot the knob about the lower end of the bellows.
      ctx.fillStyle = '#101013';
      ctx.fill(grip);
      ctx.save();
      ctx.translate(514, 535);
      ctx.rotate(-stick.z * 0.82);
      ctx.translate(-514, -535 + stick.x * 22);
      ctx.clip(grip);
      ctx.drawImage(plate, 0, 0, 1000, 563);
      const cap=ctx.createRadialGradient(509,472,1,514,481,14);
      cap.addColorStop(0,'#56595c');
      cap.addColorStop(.37,'#29292b');
      cap.addColorStop(.86,'#090a0d');
      cap.addColorStop(.96,'#35373a');
      cap.addColorStop(1,'#bfb6a3');
      disk(514,481,13.7,cap);
      ctx.fillStyle = '#f6f4eb';
      ctx.font = 'bold 6px Arial';
      for (let i = 0; i < 3; i++) {
        const x = 507 + i * 7;
        const active = !neutral && p.v >= -0.05 ? p.gearNow : 0;
        ctx.fillStyle = active === 2 * i + 1 ? '#ff9944' : '#f6f4eb';
        ctx.fillText(String(2 * i + 1), x, 477);
        ctx.fillStyle = active === 2 * i + 2 ? '#ff9944' : '#f6f4eb';
        ctx.fillText(String(2 * i + 2), x, 488);
        ctx.fillStyle = '#f6f4eb';
        ctx.fillRect(x - 0.4, 478, 0.8, 5);
      }
      ctx.fillRect(507, 480, 14, 0.8);
      ctx.restore();
    } else {
      // The automatic lever stays in Drive while the gearbox changes ratios.
      ctx.save();
      ctx.fillStyle = '#101013';
      ctx.fill(grip);
      ctx.translate(0, reverse ? -6 : 2);
      const metal = ctx.createLinearGradient(497, 0, 532, 0);
      for (const [t, color] of [[0,'#292a2b'],[0.12,'#aaaeb1'],[0.24,'#faf7ed'],
        [0.53,'#626469'],[0.86,'#bfc1c3'],[1,'#313138']]) metal.addColorStop(t, color);
      ctx.fillStyle = metal;
      ctx.fillRect(506, 491, 16, 22);
      ctx.beginPath();
      ctx.roundRect(495, 466, 38, 33, 10);
      ctx.fill();
      ctx.fillStyle = '#19191c';
      ctx.beginPath();
      ctx.roundRect(499, 467, 30, 29, 8);
      ctx.fill();
      ctx.fillStyle = '#c4c4c4';
      ctx.font = 'bold 6px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('8 AT', 514, 484);
      ctx.restore();
      ctx.fillStyle = '#131418';
      ctx.fillRect(485, 498, 11, 36);
      ctx.font = 'bold 7px Arial';
      for (const [i, label] of ['P','R','N','D'].entries()) {
        ctx.fillStyle = label === (reverse ? 'R' : 'D') ? '#ff9751' : '#ddd';
        ctx.fillText(label, 490, 506 + i * 8);
      }
    }
    ctx.save();
    ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 563, 0, 0);
    lightCabin(wet);
    ctx.restore();
  }
  return {
    show,
    draw,
    ready() {
      if (
        !source.naturalWidth ||
        !source.complete ||
        innerWidth / innerHeight < 1.29 ||
        innerWidth / innerHeight > 2.35
      )
        return false;
      plate ??= extract();
      return true;
    },
  };
}
