import { plazaGround } from './centro.js';
import { wear } from '../maps/wear.js';
import { roadProfile, shoulderInset } from '../maps/roadProfile.js';
const T = THREE;
// Reuse a single chamfered profile for every kerb segment. Dimensions are
// normalised to the existing .25 x .38 m section. The base sits below grade.
export function kerbProfile(grit,light) {
  const section=new T.Shape();
  section.moveTo(-.5,-.5);
  section.lineTo(.5,-.5);
  section.lineTo(.5,.39);
  section.lineTo(.44,.47);
  section.lineTo(.34,.5);
  section.lineTo(-.34,.5);
  section.lineTo(-.44,.47);
  section.lineTo(-.5,.39);
  section.closePath();
  const geometry=new T.ExtrudeGeometry(section,{depth:1,bevelEnabled:false,steps:1});
  geometry.translate(0,0,-.5).rotateY(Math.PI/2);
  const material=new T.MeshLambertMaterial();
  material.onBeforeCompile=sh=>{
    sh.uniforms.chips={value:grit};
    sh.uniforms.sunMask={value:light.mask};
    sh.uniforms.origin={value:light.center};
    const header='varying vec3 concrete,kerbWorld;\n';
    sh.vertexShader=header+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      concrete=position;
      kerbWorld=(instanceMatrix*vec4(position,1.)).xyz;`);
    sh.fragmentShader=header+'uniform sampler2D chips,sunMask; uniform vec2 origin;\n'+
      sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=kerbWorld.xz+vec2(.72,.47)*kerbWorld.y;
      float fleck=texture2D(chips,p*.44).r;
      float grime=texture2D(chips,p*.12).g;
      float foot=smoothstep(.06,.48,concrete.y+.3*(grime-.41));
      float joint=smoothstep(.46,.501,abs(concrete.x));
      vec2 d=kerbWorld.xz*vec2(1.,-1.)-origin;
      float shadow=texture2D(sunMask,d/96.+.5).r*(1.-smoothstep(30.,43.,length(d)));
      diffuseColor.rgb*=mix(vec3(.28,.25,.23),vec3(1.),foot);
      diffuseColor.rgb*=clamp(.89+2.9*(fleck-.4)+1.85*(grime-.4),.32,1.55)*(1.-.42*joint);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.48,.59),shadow);`);
  };
  return {geometry,material};
}

export function pavement({
  texture,
  x0,
  y0,
  y1,
  size,
  areas,
  list,
  shade, parked=[], foundations=[],
  light,
  rand,
  roadDetail, closeup,
  grassDetail,
}) {
  // Orthographic ground atlas. Draw all outer edges before filling intersections.
  const g = texture(1024, 1024, (c) => {
    c.setTransform(4, 0, 0, -4, -x0 * 4, y1 * 4);
    c.fillStyle = '#85874f';
    c.fillRect(x0, y0, size, size);
    for (const { p } of areas) {
      c.beginPath();
      for (let j = 1; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
      const bank=p[0]===1&&p.includes(739)&&p.includes(-1670);
      if(bank) {
        c.closePath();
        c.lineJoin='round';
        for(const [width,color] of [[14,'#75654755'],[8,'#836a50bc'],[4,'#665544']]){
          c.lineWidth=width;
          c.strokeStyle=color;
          c.stroke();
        }
      }
      c.fillStyle = bank?'#5b5147':p[0]===1?'#427b89':'#698548';
      c.fill();
    }
    if(x0<170 && x0+size>-144 && y0<75 && y1>-230) plazaGround(c);
    function stroke(e, extra, col, offset = 0) {
      c.beginPath();
      c.moveTo(e.a.x + e.ds * offset, e.a.s - e.dx * offset);
      c.lineTo(e.b.x + e.ds * offset, e.b.s - e.dx * offset);
      c.strokeStyle = col;
      c.lineWidth = extra;
      c.stroke();
    }
    const roads = list.map(e => ({ e, ...roadProfile(e) }));
    c.lineCap = 'round';
    for (const { e, urban, route } of roads) {
      stroke(e, e.width * 2 + (e.paseo ? 8.8 : urban ? 6.5 : 5), urban ? '#b7ad9f' : route ? '#9f8c70' : '#a39768');
    }
    // Lay concrete and gutters before filling pavement so side streets stay open.
    for (const { e, urban, route } of roads) {
      if (urban) {
        c.lineCap = 'butt';
        if(e.paseo){
          // Light concrete modules, contrasting bands and curbside service strip.
          for(const side of [-1,1]){
            const line=(d,w,col)=>stroke(e,w,col,side*(e.width+d));
            line(2.29,4.18,'#cfc4b0');
            line(.94,1.12,'#998577');
            line(1.59,.17,'#665f57');
            line(3.94,.21,'#736859');
            c.setLineDash([.09,.71]);
            line(2.29,4.1,'#473d3680');
            c.setLineDash([.22,4.58]);
            line(2.29,4.1,'#766962');
            c.setLineDash([]);
          }
        } else {
          c.setLineDash([0.13, 1.37]);
          for (const side of [-1, 1]) stroke(e, 2.86, '#5a5148aa', side * (e.width + 1.8));
          c.setLineDash([]);
          for (const side of [-1, 1]) stroke(e, 0.12, '#61564799', side * (e.width + 1.8));
        }
        c.lineCap = 'round';
        stroke(e, e.width * 2 + 0.88, '#d4c4ad');
        stroke(e, e.width * 2 + 0.48, '#39373a');
      } else if (route) {
        stroke(e, e.width * 2 + 1.8, '#786c5d');
      }
    }
    for (const { e, dirt } of roads) stroke(e, e.width * 2, dirt ? '#ae815b' : '#605e5d');
    for (const { e, start, end, urban, dirt, route, axis, crossingA, crossingB } of roads) {
      const w = e.width, finish = e.len - end;
      if (finish <= start) continue;
      // Local coordinates are metres along the way and to its right. Seed by
      // endpoints, never by tile or load order, even for 600 m highway segments.
      const { patches, cover } = wear(e);
      c.save();
      c.transform(e.dx, e.ds, e.ds, -e.dx, e.a.x, e.a.s);
      c.lineCap = 'butt';
      const band = (y, width, color, a = start, b = finish) => {
        if (b <= a) return;
        c.fillStyle = color;
        c.fillRect(a, y - width / 2, b - a, width);
      };
      for (const side of [-1, 1]) {
        if (urban) {
          band(side * (w - 0.35), 0.7, '#a3988366');
          band(side * (w - 0.09), 0.24, '#161517dc');
          band(side * (w - 0.68), 0.13, '#242025ad');
        }
        if (route) band(side * (w - shoulderInset / 2), shoulderInset, '#312f2e69');
        // Two broad wheel paths with a softer edge, including unsealed tracks.
        for (const offset of [-0.8, 0.8]) {
          const y = side * (1.83 + offset);
          band(y, 1.06, dirt ? '#ffe0a126' : '#19181b0d');
          band(y, 0.54, dirt ? '#eed09c48' : '#17161910');
        }
      }
      if (dirt) {
        band(0, 0.8, '#78663760');
        c.restore();
        continue;
      }
      for (const { x, y, length, width, depth } of patches)
        band(y, width, depth > 0 ? '#39393b99' : '#645f5899', x, x + length);
      if (urban && finish - start > 22) {
        for (const side of [-1, 1]) {
          const y = side * (w - 0.37), x = side < 0 ? start + 5 : finish - 6;
          band(y, 0.57, '#242328', x, x + 1);
          for (let k = 1; k < 5; k++) band(y, 0.45, '#888580', x + k * 0.2, x + k * 0.2 + 0.08);
        }
      }
      if (cover !== null) {
        const x = cover;
        for (const [r, color] of [[0.48, '#77736d'], [0.39, '#222124'], [0.29, '#464344']]) {
          c.beginPath();
          c.arc(x, -0.42, r, 0, 7);
          c.fillStyle = color;
          c.fill();
        }
      }
      const white = '#e8e4d7e0';
      const a = start + (crossingA ? 4.4 : 0), b = finish - (crossingB ? 4.4 : 0);
      if (route) for (const side of [-1, 1]) band(side * (w - shoulderInset), 0.26, white);
      if (axis === 'yellow') {
        for (const side of [-1, 1]) band(side * 0.25, 0.21, '#ffc34cef', a, b);
      } else if (axis === 'white') {
        for (let x = a; x < b; x += 8) band(0, 0.23, white, x, Math.min(x + 3.5, b));
      }
      for (const dir of [1, -1]) {
        if (!(dir > 0 ? crossingA : crossingB)) continue;
        const x = dir > 0 ? start : finish - 2.8;
        for (let j = -Math.floor((w - 1) / 1.08); j <= (w - 1) / 1.08; j++)
          band(j * 1.08, 0.54, white, x, x + 2.8);
        if (dir === 1 && (e.type & 4)) continue;
        const stop = dir > 0 ? start + 3.65 : finish - 4.05;
        band(e.type & 4 ? 0 : -dir * w / 2, (e.type & 4 ? 2 * w : w) - 0.8, white, stop, stop + 0.4);
      }
      c.restore();
    }
    // A short falloff across the joint between masonry and the ground.
    for(const {cx,cs,dx,ds,len} of foundations) {
      c.save();
      c.transform(dx,ds,ds,-dx,cx,cs);
      for(const [pad,ink] of [[.94,'#1a130f15'],[.57,'#17151425'],[.28,'#15121159']]) {
        c.fillStyle=ink;
        c.fillRect(-len/2-pad,-5-pad,len+2*pad,10+2*pad);
      }
      c.restore();
    }
    // Ground the cars with a contact core and a broad, softer penumbra.
    for(const {x,s,dx,ds,hatch} of parked) {
      c.save();
      c.transform(dx,ds,ds,-dx,x,s);
      for(const [pad,alpha] of [[.46,.11],[.24,.2],[.095,.26],[0,.58]]) {
        const len=(hatch?1.92:2.1)+pad;
        c.fillStyle='rgba(12,15,18,'+alpha+')';
        c.fillRect(-len,-.884-pad,len*2,1.768+2*pad);
      }
      // Four tyre contact shadows sit at the same axle centres as shell().
      for(const axle of [-1.29,1.29]) for(const side of [-1,1]) {
        const y=side*.815;
        const contact=c.createRadialGradient(axle,y,0,axle,y,.54);
        contact.addColorStop(0,'#09090bf5');
        contact.addColorStop(.48,'#101014c3');
        contact.addColorStop(1,'#10101400');
        c.fillStyle=contact;
        c.fillRect(axle-.55,y-.55,1.1,1.1);
      }
      c.restore();
    }
    for (const [x, s, r] of shade) {
      const grad = c.createRadialGradient(x, s, 0, x, s, r);
      grad.addColorStop(0, '#15161b94');
      grad.addColorStop(1, '#13122000');
      c.fillStyle = grad;
      c.fillRect(x - r, s - r, r * 2, r * 2);
    }
  });
  g.anisotropy = 4;
  const roadMat = new T.MeshBasicMaterial({ map: g });
  roadMat.onBeforeCompile = (sh) => {
    sh.uniforms.sunMap={value:light.mask};
    sh.uniforms.sunCenter={value:light.center};
    sh.uniforms.grit = { value: closeup.grit };
    sh.uniforms.driver = { value: closeup.player };
    sh.uniforms.surfaceMap = { value: closeup.surface };
    sh.uniforms.nearMap = { value: closeup.map };
    sh.uniforms.nearCenter = { value: closeup.center };
    sh.uniforms.detail = { value: roadDetail };
    sh.uniforms.grassDetail = { value: grassDetail };
    sh.vertexShader = 'varying vec3 toEye;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n toEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;',
    );
    sh.fragmentShader =
      'varying vec3 toEye; uniform sampler2D detail,grassDetail,nearMap,surfaceMap,grit,sunMap; uniform vec2 nearCenter,driver,sunCenter;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    vec2 world=(cameraPosition.xz-toEye.xz)*vec2(1.,-1.);
    vec2 local=(world-nearCenter)/64.+.5;
    float nearWeight=1.-smoothstep(15.,23.,length(world-driver));
    vec4 relief=texture2D(nearMap,local);
    // Sharpen the pigment boundary once the stripe spans multiple pixels.
    // Distant marks keep the filtered mip level to avoid shimmering in motion.
    float nearPaint=smoothstep(.16,.53,max(relief.r,relief.g));
    float focus=nearPaint*(1.-smoothstep(7.,18.,length(toEye)));
    vec3 pigment=relief.rgb+focus*(relief.rgb-vec3(.34,.30,.24))*.31;
    diffuseColor.rgb=mix(diffuseColor.rgb,max(vec3(0.),pigment),relief.a*nearWeight);
    vec2 uvRoad=vMapUv*30.;
    vec3 grain=texture2D(detail,uvRoad).rgb;
    float g=smoothstep(.02,.10,diffuseColor.g-max(diffuseColor.b,diffuseColor.r*.82));
    float stone=texture2D(detail,vec2(vMapUv.y,-vMapUv.x)*7.).r;
    float asphalt=1.-smoothstep(.006,.045,abs(diffuseColor.r-diffuseColor.b));
    // Vary the grain in metres across sector boundaries. Two oblique
    // projections break up repeated cracks, with no random changes per frame.
    vec2 metres=world*vec2(.16666667,.11111111);
    vec3 rock=texture2D(grit,metres).rgb;
    vec3 worn=texture2D(grit,mat2(.54,.72,-.72,.54)*metres*.57).rgb;
    float fine=dot(rock,vec3(.25,.6,.15));
    float aggregate=fine*.68+worn.g*.32;
    // Separate wear, paint, shoulder dust and the fresh mix in a repair.
    // The photo is linear data, centred near .406. Sample a finer rotated
    // octave for the chips that only resolve within the first few metres.
    vec4 road=texture2D(surfaceMap,local);
    float layer=road.a*nearWeight;
    float marking=smoothstep(.24,.55,max(diffuseColor.r,diffuseColor.g));
    float lane=layer*(1.-marking);
    float polish=road.r*lane;
    float dust=road.g*lane;
    float repair=road.b*lane;
    float material=mix(asphalt*(1.-g),1.-marking,layer);
    vec2 chipUV=mat2(1.83,-1.31,1.31,1.83)*metres;
    float chips=texture2D(grit,chipUV).g;
    float pores=clamp((chips-.405)*4.8+(fine-.405)*1.9,-.65,.84);
    float weather=clamp(.5+(worn.g-.406)*3.6+(stone-.30)*1.35,0.,1.);
    polish*=.56+.64*weather;
    vec3 natural=texture2D(grassDetail,vMapUv*18.).rgb;
    // A few metres of variation in dry grass and compacted verge soil.
    float verge=texture2D(grassDetail,world*.025).r;
    float grass=smoothstep(.018,.08,diffuseColor.g-diffuseColor.b);
    diffuseColor.rgb*=mix(vec3(1.),clamp(vec3(.53,.42,.35)+
      vec3(1.31,1.52,1.74)*verge,.54,1.35),grass);
    vec3 base=mix(clamp(.26+(grain*.85+stone*.36-.095)*1.55,.53,1.43),
                  clamp(.16+natural*1.89,.38,1.55),g);
    vec3 mineral=clamp(vec3(1.)+(rock-.406)*2.82+(worn-.406)*1.28+
                       (stone-.30)*1.35+pores*.74*nearWeight,.26,2.1);
    diffuseColor.rgb*=mix(base,mineral,material);
    // Oxidised pavement is lighter than compacted binder. Modulate the
    // shoulders with pale stone dust instead of a uniform coloured band.
    diffuseColor.rgb*=mix(vec3(1.),vec3(.83,.87,.93)*(.87+.24*weather),lane);
    diffuseColor.rgb*=1.-.25*polish-.13*repair;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.253,.199,.139)*(.72+weather*.51+pores*.29),dust*.66);
    float fleck=smoothstep(.09,.41,-pores+.36*(weather-.5));
    diffuseColor.rgb*=1.-marking*layer*(.09+.57*fleck);
    // Distinguish turf from beige paths and neutral road markings. The same
    // projections continue across tiles, with sun-bleached patches on dry soil.
    float turf=smoothstep(.021,.075,diffuseColor.g-diffuseColor.b)*
               smoothstep(-.028,.015,diffuseColor.g-diffuseColor.r);
    float dry=smoothstep(.32,.47,verge*.72+natural.r*.28);
    float blades=texture2D(grassDetail,mat2(.23,.17,-.17,.23)*world).g;
    float clumps=clamp(1.+(blades-.34)*2.25+(natural.g-.34)*1.1,.48,1.52);
    vec3 turfColor=mix(vec3(.49,.76,.64),vec3(1.18,.96,.79),dry);
    diffuseColor.rgb*=mix(vec3(1.),turfColor*clumps,turf);
    float grazing=pow(1.-clamp(abs(normalize(toEye).y),0.,1.),4.);
    float sheen=clamp(.67+stone+(.405-aggregate)*2.6,.12,1.32);
    // Dry aggregate reflects a broad sky lobe and a warmer solar highlight.
    // Derive the grade from the terrain itself, even on sloping streets.
    vec3 normalRoad=normalize(cross(dFdx(toEye),dFdy(toEye)));
    normalRoad*=sign(normalRoad.y);
    // Expose sun-facing inclines and cool the reverse slope. Flat streets
    // retain their reference brightness under the same directional light.
    float slopeLight=dot(normalRoad,vec3(.6092077,.5076731,-.6092077))-.5076731;
    diffuseColor.rgb*=1.+clamp(slopeLight,-.36,.32)*mix(.22,1.07,turf);
    // Derive a world-space relief gradient from the photo in metres.
    // The cotangent frame cancels camera rotation and perspective scaling.
    vec3 px=-dFdx(toEye), py=-dFdy(toEye);
    vec3 cx=cross(py,normalRoad), cy=cross(normalRoad,px);
    float determinant=dot(px,cx);
    float heightField=(.0042*aggregate+.0027*chips-.0021*road.r+.009*road.b);
    vec3 gradient=(cx*dFdx(heightField)+cy*dFdy(heightField))*
      sign(determinant)/max(.000001,abs(determinant));
    vec3 micro=normalize(normalRoad-clamp(gradient,vec3(-.19),vec3(.19))*lane*(1.-.44*polish));
    vec3 sunVector=vec3(.6092077,.5076731,-.6092077);
    float facet=dot(micro-normalRoad,sunVector);
    diffuseColor.rgb*=1.+1.63*facet;
    vec3 bounce=reflect(-normalize(toEye),micro);
    float solar=clamp(dot(bounce,sunVector),0.,1.);
    float rough=clamp(.74+.13*weather-.33*polish+.12*repair+.24*dust,.35,.98);
    float horizon=pow(1.-clamp(dot(normalize(toEye),micro),0.,1.),4.);
    float sky=mix(grazing,horizon,lane);
    vec3 specular=vec3(.046,.061,.083)*sky*sheen*(.78+.91*polish)+
      vec3(.29,.218,.139)*pow(solar,mix(64.,10.,rough))*(1.-rough);
    specular*=material*(1.-.81*dust)*(1.-.41*repair);
    vec2 delta=world-sunCenter;
    vec2 q=delta/96.+.5;
    vec2 dx=vec2(.00081,.00036);
    vec2 dy=vec2(-dx.y,dx.x);
    float shade=.25*(texture2D(sunMap,q+dx).r+texture2D(sunMap,q-dx).r+
                     texture2D(sunMap,q+dy).r+texture2D(sunMap,q-dy).r);
    shade*=1.-smoothstep(27.,40.,length(world-driver));
    diffuseColor.rgb*=mix(vec3(1.065,1.,.91),vec3(.26,.36,.54),shade);
    diffuseColor.rgb+=specular*(1.-.89*shade);`,
      );
  };
  return { g, roadMat };
}
