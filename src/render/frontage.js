// Bounds measured on tandil.webp, from the top of the image. The shop strip
// is shorter than the others. Keep a small gutter on every side for mipmaps.
const bands = [[.005,.232],[.243,.446],[.455,.721],[.734,.994]];
const shades = [0x805445,0x28554e,0xb99870,0x354766];
const trim = [0xcab59d,0xe1ccaf,0x998979,0xe2dbcf];
const iron = 0x374048;

// Local U goes to the viewer's right. Positive depth points toward the street.
// Geometry goes straight into the tile's wall buffer and nearby detail batch.
export function frontage({faces,uv,colors,box,wallInfo}, x,y,s,dx,ds,width,h,id,street=false) {
  const row = Math.floor(id/4);
  const [top,bottom] = bands[row];
  const angle = Math.atan2(ds,dx);
  const light = Math.max(0,(-ds+dx)*.7071);
  const daylight = .59+.55*light;
  const bays = street && row<2 && width>=11 ? 2 : 1;
  const span = width/bays;
  const seed = Math.abs(Math.round(x*17+s*31));
  for(let bay=0;bay<bays;bay++) {
    const col = (id+bay*(1+seed%3))%4;
    const offset = (bay+.5)*span-width*.5;
    const at = (u,depth) => {
      const along = offset+(u-.5)*span;
      return [x-dx*along-ds*depth,s-ds*along+dx*depth];
    };
    const flank=!street;
    const wall=row<2 ? (seed+col)%2 : row;
    const tint=((seed+17*col)%11-5)*.017;
    function vertex(u,v,z,brightness) {
      const [east,north]=at(u,z);
      faces.push(east,y+h*v,-north);
      if(flank) uv.push((wall%2)*.5+.008+.484*u, .508-.5*Math.floor(wall/2)+.484*v);
      else uv.push(col*.25+.004+.242*u,1-bottom+(bottom-top)*v);
      wallInfo?.push(h*v-.5,flank?1:0,light);
      const l = daylight*brightness*(.72+.27*v);
      colors.push(l*(1+tint+.07*light),l*(.99-.018*light),l*(1.07-.19*light-tint));
    }
    function strip(u0,u1,v0,v1,z0,z1,b0=1,b1=1) {
      vertex(u0,v0,z0,b0);vertex(u1,v0,z0,b0);vertex(u1,v1,z1,b1);
      vertex(u0,v0,z0,b0);vertex(u1,v1,z1,b1);vertex(u0,v1,z1,b1);
    }
    if (!street || span<4) {
      strip(0,1,0,.16,0,0,.43,.89);
      strip(0,1,.16,.96,0,0,.89,1.04);
      strip(0,1,.96,1,0,0,1.04,.57);
      continue;
    }
    function part(u,v,depth,w,t,d,color) {
      const [east,north]=at(u,depth);
      box(east,y+v*h,north,w,t,d,angle,color);
    }
    const stone=trim[(seed+bay)%4];
    // Ground darkening and contact shade immediately below the coping.
    const canopy=row===1;
    const cutoff=canopy ? .55:.91;
    // Recess the actual doors and windows behind their stone surrounds.
    // The building shell starts 65 mm behind this plane.
    if(row===0) {
      const openings=[
        [[.144,.535,.20,.683],[.71,.923,.024,.727]],
        [[.042,.525,.025,.642],[.657,.97,.249,.624]],
        [[.143,.474,.185,.648],[.614,.961,.026,.689]],
        [[.099,.388,.203,.68],[.506,.963,.023,.576]]
      ][col];
      let last=0;
      for(const [lo,hi,base,head] of openings) {
        strip(last,lo,0,.974,0,0,.52,1);
        strip(lo,hi,0,base,0,0,.49,.8);
        strip(lo,hi,head,.974,0,0,1,.95);
        strip(lo,hi,base,head,-.047,-.047,.76,.55);
        strip(lo,hi,base,base,0,-.047,.95,.52);
        strip(lo,hi,head,head,-.047,0,.42,.72);
        for(const edge of [lo,hi]){
          vertex(edge,base,0,.72);vertex(edge,base,-.047,.46);vertex(edge,head,-.047,.46);
          vertex(edge,base,0,.72);vertex(edge,head,-.047,.46);vertex(edge,head,0,.72);
          part(edge,(base+head)/2,.041,.088,(head-base)*h,.122,stone);
        }
        part((lo+hi)/2,head,.078,(hi-lo)*span+.24,.12,.19,stone);
        if(base>.12) part((lo+hi)/2,base,.098,(hi-lo)*span+.16,.085,.22,stone);
        last=hi;
      }
      strip(last,1,0,.974,0,0,.52,1);
    } else {
      strip(0,1,0,.14,0,0,.58,1);
      strip(0,1,.14,cutoff,0,0,1,canopy ? .64:1);
      strip(0,1,cutoff,.974,0,0,canopy ? .64:1,.72);
    }
    strip(0,1,.974,1,0,0,.72,.47);
    part(.5,.99,.12,span,.16,.34,stone);
    for(const edge of [.012,.988])
      part(edge,.521,.045,.13,h*.91,.145,stone);
    if (canopy) {
      const ink=shades[col];
      // Project the actual striped fabric from the image over the entrance.
      strip(.038,.962,.585,.752,1.05,.025,1.14,1.25);
      strip(.038,.962,.55,.585,1.05,1.05,.68,.95);
      part(.5,.57,.51,span*.92,.045,1.04,ink);
      part(.5,.552,1.041,span*.925,.055,.044,ink);
      // Folded side panels keep the awning closed at oblique angles.
      for(const u of [.038,.962]) {
        vertex(u,.55,0,.48);
        vertex(u,.585,1.05,.62);
        vertex(u,.752,.025,.72);
      }
      if(col===2 && span>5) {
        // Café terrace furniture stays under the awning, clear of the kerb.
        for(const u of [.225,.775]) {
          const top=1.26/h;
          part(u,top,.74,.72,.055,.6,0x77452d);
          part(u,.86/h,.74,.07,.79,.07,iron);
          part(u,.544/h,.74,.42,.065,.36,iron);
          for(const k of [-1,1]) {
            const seat=u+k*.58/span;
            part(seat,.95/h,.74,.36,.055,.38,0x785237);
            part(seat+k*.16/span,1.18/h,.74,.044,.46,.38,0x633b28);
            for(const side of [-1,1])
              part(seat,.71/h,.74+side*.14,.26,.44,.033,iron);
          }
        }
      }
      for(const edge of [.05,.95])
        part(edge,.572,.48,.042,.075,.98,iron);
      part(.5,.77,.079,span*.94,.074,.17,stone);
      part(.5,.96,.079,span*.94,.074,.17,stone);
      // Dark mullions at the door jambs, aligned with each storefront.
      const doors=[[.45,.64],[.385,.615],[.41,.60],[.69,.94]][col];
      for(const u of doors) part(u,.316,.053,.054,h*.46,.097,iron);
      part((doors[0]+doors[1])/2,.09,.17,span*(doors[1]-doors[0]),.105,.37,0x847e75);
    } else if(row>=2) {
      const modern=row===3;
      const levels=modern?[.206,.464,.721]:[.453];
      const lo=modern ? .135:[.27,.09,.24,.09][col];
      const hi=modern ? .886:[.96,.92,.96,.93][col];
      const w=(hi-lo)*span,mid=(hi+lo)*.5;
      const reach=modern?1.04:.69;
      for(const v of levels){
        part(mid,v,reach*.48,w+.18,.19,reach+.1,stone);
        part(mid,v+.091/h,reach,w+.19,.063,.086,iron);
        part(mid,v+1.07/h,reach,w,.056,.061,iron);
        // Railings share a single draw call even on long apartment blocks.
        const n=Math.max(3,Math.ceil(w/1.5));
        for(let i=0;i<=n;i++) part(lo+(hi-lo)*i/n,v+.56/h,reach,.038,1,.038,iron);
        for(const u of [lo,hi]) part(u,v+1.07/h,reach/2,.048,.05,reach,iron);
        if((seed+Math.round(v*10))%3===0) {
          const u=lo+.23*(hi-lo);
          part(u,v+.265/h,reach*.67,1.14,.34,.33,0x88533b);
          part(u,v+.48/h,reach*.67,1.18,.23,.37,0x435534);
        }
      }
    } else {
      // Downpipes and steel brackets at the party line.
      const u=(seed+bay)%2 ? .035:.965;
      part(u,.51,.086,.078,h*.92,.085,0x665e54);
      for(const v of [.24,.69]) part(u,v,.095,.116,.042,.115,iron);
      part(.5,.837,.086,span,.097,.19,stone);
    }
  }
}

// Four pitched planes share the wall batch. UVs are measured along the eave
// and up the slope, so clay courses keep their size across different lots.
export function hipRoof({faces,uv,colors,wallInfo},box,x,s,y,dx,ds,len,h,seed) {
  const angle=Math.atan2(ds,dx);
  const a=len*.5+.09, b=5.24, pitch=.31+.045*(seed%5);
  const inset=Math.min(a,b), rise=pitch*inset;
  const palette=[[.48,.155,.069],[.33,.106,.053],[.22,.23,.215],[.39,.205,.124]];
  const tint=palette[seed%palette.length];
  const eave=y+h+.12;
  function point(u,v) { return [x+dx*u-ds*v,s+ds*u+dx*v]; }
  for(const side of [-1,1]) for(const end of [true,false]){
    const along=end?b:a, across=end?a:b;
    const sun=side*(end?dx+ds:dx-ds);
    const direct=Math.max(0,(.508+.609*pitch*sun)/Math.hypot(1,pitch));
    function vertex(u,t) {
      const v=side*(across-t);
      const [east,north]=end?point(v,u):point(u,v);
      faces.push(east,eave+t*pitch,-north);
      wallInfo.push(h-.38+t*pitch,2,direct);
      uv.push(u/3.2,t*Math.hypot(1,pitch)/3.2);
      const l=(.47+direct*1.13)*(t?1:.82);
      colors.push(tint[0]*l,tint[1]*l,tint[2]*l);
    }
    vertex(-along,0);vertex(along,0);vertex(along-inset,inset);
    if(along>inset){
      vertex(-along,0);vertex(along-inset,inset);vertex(inset-along,inset);
    }
  }
  box(x,eave+rise,s,2*(a-inset)+.16,.145,2*(b-inset)+.16,angle,0x69473a);
  if(seed%3!==1){
    const [cx,cs]=point(a*.56,b*.36);
    const top=eave+rise+.69;
    box(cx,(top+eave)/2,cs,.63,top-eave,.51,angle,0x9a624a);
    box(cx,top,cs,.77,.12,.65,angle,0x57453b);
    box(cx,top+.15,cs,.38,.21,.29,angle,0x3c3633);
  }
}

function clayCourses(texture) {
  const map=texture(256,256,c=>{
    for(let row=0;row<10;row++)for(let i=0;i<16;i++){
      const x=i*16,y=row*25.6;
      const grad=c.createLinearGradient(x,y,x+16,y);
      const strength=.89+.11*Math.cos(i*3.5+row*79);
      for(const [t,l] of [[0,119],[.18,207],[.39,255],[.64,211],[.9,161],[1,119]]){
        const k=Math.round(l*strength);
        grad.addColorStop(t,'rgb('+k+','+k+','+k+')');
      }
      c.fillStyle=grad;c.fillRect(x,y,16,26.6);
      c.fillStyle='#26190e77';c.fillRect(x,y,16,2.7);
      c.fillStyle='#fff5dc66';c.fillRect(x,y+23,16,1.6);
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

// A reflected view of the opposite block, projected onto a plane across
// the road. Restrict the effect to the shop band below the fabric awnings.
export function streetWalls(atlas,sideMap,light,texture) {
  const courses=clayCourses(texture);
  const walls=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,side:THREE.DoubleSide});
  walls.addEventListener('dispose',()=>courses.dispose());
  walls.extensions={derivatives:true};
  walls.onBeforeCompile=shader=>{
    shader.uniforms.courses={value:courses};
    shader.uniforms.sideMap={value:sideMap};
    shader.uniforms.streetShade={value:light.mask};
    shader.uniforms.shadowOrigin={value:light.center};
    const header='varying vec3 streetPosition, wallData;\n';
    shader.vertexShader='attribute vec3 wallInfo;\n'+header+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       wallData=wallInfo;
       streetPosition=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader='uniform sampler2D sideMap,streetShade,courses; uniform vec2 shadowOrigin;\n'+header+
      shader.fragmentShader.replace('#include <map_fragment>',`
        if(wallData.y>1.5) diffuseColor.rgb*=texture2D(courses,vMapUv).rgb*1.52;
        else if(wallData.y>.5) diffuseColor*=texture2D(sideMap,vMapUv);
        else {
          #include <map_fragment>
        }`).replace('#include <color_fragment>',
      `#include <color_fragment>
       vec3 dx=dFdx(streetPosition), dy=dFdy(streetPosition);
       vec3 ray=streetPosition-cameraPosition;
       float range=length(ray);
       float bayU=(fract(vMapUv.x*4.)-.016)/.968;
       float bayV=(vMapUv.y-.554)/.203;
       // Trace each wall point down the same sun vector as the street
       // shadow pass. Fade out before reaching the edge of its cached mask.
       vec2 sunPoint=streetPosition.xz*vec2(1.,-1.)-1.2*max(0.,wallData.x)-shadowOrigin;
       float occlusion=texture2D(streetShade,sunPoint/96.+.5).r;
       occlusion*=wallData.z*(1.-smoothstep(30.,45.,max(abs(sunPoint.x),abs(sunPoint.y))));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.43,.59),occlusion);
       if(wallData.y<.5 && bayV>.14 && bayV<.55 && bayU>.06 && bayU<.94 && range<52.) {
         vec3 n=normalize(cross(dx,dy));
         vec3 viewDir=ray/range;
         float facing=abs(dot(n,viewDir));
         vec3 bounce=reflect(viewDir,n);
         vec3 hit=streetPosition+bounce*(13./max(.24,facing));
         float along=dot(hit.xz,vec2(-n.z,n.x));
         vec2 block=vec2(.254+.242*fract(along*.085),.56+.19*clamp((hit.y-streetPosition.y)*.13+.34,0.,1.));
         vec3 street=texture2D(map,block).rgb;
         float rim=min(min(bayU-.06,.94-bayU),min(bayV-.14,.55-bayV));
         float weight=smoothstep(0.,.018,rim)*(1.-smoothstep(25.,52.,range));
         float gloss=.12+.48*pow(1.-min(1.,facing),3.);
         diffuseColor.rgb=mix(diffuseColor.rgb,street*.78+vec3(.016,.023,.031),weight*gloss);
       }
       // Contact shade under the projected slabs. Distances in UV space
       // match the printed floors of the three upper balcony rows.
       if(wallData.y<.5 && vMapUv.y<.545) {
         float level=(vMapUv.y-.006)/.26;
         float drop=.206-level;
         if(level>.206) drop=level<=.464 ? .464-level : .721-level;
         if(vMapUv.y>.27) drop=.453-(vMapUv.y-.279)/.266;
         float edge=smoothstep(.04,.16,bayU)*(1.-smoothstep(.87,.97,bayU));
         if(drop>0.) diffuseColor.rgb*=1.-.48*edge*(1.-smoothstep(.003,.072,drop));
       }`);
  };
  return walls;
}
