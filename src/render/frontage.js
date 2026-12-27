// Bounds measured on tandil.webp, from the top of the image. The shop strip
// is shorter than the others. Keep a small gutter on every side for mipmaps.
const bands = [[.005,.232],[.243,.446],[.455,.721],[.734,.994]];
const shades = [0x805445,0x28554e,0xb99870,0x354766];
const trim = [0xcab59d,0xe1ccaf,0x998979,0xe2dbcf];
const iron = 0x374048;

// Local U goes to the viewer's right. Positive depth points toward the street.
// Geometry goes straight into the tile's wall buffer and nearby detail batch.
export function frontage({faces,uv,colors,box}, x,y,s,dx,ds,width,h,id,street=false) {
  const row = Math.floor(id/4);
  const [top,bottom] = bands[row];
  const angle = Math.atan2(ds,dx);
  const light = Math.max(0,(-ds+dx)*.7071);
  const daylight = .68+.33*light;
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
    function vertex(u,v,z,brightness) {
      const [east,north]=at(u,z);
      faces.push(east,y+h*v,-north);
      uv.push(col*.25+.004+.242*u,1-bottom+(bottom-top)*v);
      const l = daylight*brightness*(.72+.27*v);
      colors.push(l,l*(.99-.032*light),l*(1.035-.114*light));
    }
    function strip(u0,u1,v0,v1,z0,z1,b0=1,b1=1) {
      vertex(u0,v0,z0,b0);vertex(u1,v0,z0,b0);vertex(u1,v1,z1,b1);
      vertex(u0,v0,z0,b0);vertex(u1,v1,z1,b1);vertex(u0,v1,z1,b1);
    }
    if (!street || span<4) {
      strip(0,1,0,1,0,0,.79,.91);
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
    strip(0,1,0,.14,0,0,.58,1);
    strip(0,1,.14,cutoff,0,0,1,canopy ? .64:1);
    strip(0,1,cutoff,.974,0,0,canopy ? .64:1,.72);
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
      part(.5,.195,.075,span,.09,.16,stone);
      part(.5,.837,.086,span,.097,.19,stone);
    }
  }
}

// A reflected view of the opposite block, projected onto a plane across
// the road. Restrict the effect to the shop band below the fabric awnings.
export function streetWalls(atlas) {
  const walls=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,side:THREE.DoubleSide});
  walls.extensions={derivatives:true};
  walls.onBeforeCompile=shader=>{
    const header='varying vec3 streetPosition;\n';
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       streetPosition=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       vec3 dx=dFdx(streetPosition), dy=dFdy(streetPosition);
       vec3 ray=streetPosition-cameraPosition;
       float range=length(ray);
       float bayU=(fract(vMapUv.x*4.)-.016)/.968;
       float bayV=(vMapUv.y-.554)/.203;
       if(bayV>.14 && bayV<.55 && bayU>.06 && bayU<.94 && range<52.) {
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
       }`);
  };
  return walls;
}
