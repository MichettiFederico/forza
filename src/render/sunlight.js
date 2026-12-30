// Local sun projection in east/north metres. One canvas for all loaded tiles.
// Sun direction matches the world light (6,5,-6). Keep the texels fixed to
// world metres across camera changes, including rear-view mirror passes.
export function streetLight(texture) {
  const size=1024, span=96, scale=size/span;
  const mask=texture(size,size,()=>{});
  mask.colorSpace=THREE.NoColorSpace;
  mask.anisotropy=2;
  const c=mask.image.getContext('2d'), center=new THREE.Vector2(Infinity,Infinity);
  const crowns=Array.from({length:5},(_,index)=>{
    let state=413+index;
    const rand=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
    return texture(192,192,ctx=>{
      ctx.fillStyle='rgba(255,255,255,.34)';
      for(let i=0;i<67;i++){
        const t=rand()*6.283,r=Math.sqrt(rand())*68;
        const x=96+r*Math.cos(t),y=96+r*Math.sin(t);
        for(let j=0;j<32;j++){
          ctx.beginPath();
          ctx.arc(x+32*(rand()-.5),y+32*(rand()-.5),1+rand()*5,0,6.284);
          ctx.fill();
        }
      }
    });
  });
  function update(x,s,tiles) {
    const a=Math.round(x/12)*12,b=Math.round(s/12)*12;
    if(center.x===a&&center.y===b)return;
    center.set(a,b);
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='black';
    c.fillRect(0,0,size,size);
    c.setTransform(scale,0,0,-scale,size*.5-a*scale,size*.5+b*scale);
    c.fillStyle='white';
    c.strokeStyle='white';
    for(const {casters} of tiles) for(const [kind,e,n,h,u,v] of casters){
      if(e<a-54||e>a+80||n<b-54||n>b+80)continue;
      const reach=1.2*h;
      if(kind==='wall'){
        // Project just the street-facing edges that cast onto the sidewalk.
        c.beginPath();
        c.moveTo(e-u,n-v);c.lineTo(e+u,n+v);
        c.lineTo(e+u-reach,n+v-reach);c.lineTo(e-u-reach,n-v-reach);
        c.closePath();c.fill();
      } else if(kind==='car'){
        // Project the beltline and smaller roof separately along the sun vector.
        c.save();
        c.translate(e,n);
        c.transform(u,v,v,-u,0,0);
        const length=h>1.5?1.97:2.14;
        for(const [z,back,front,w] of [[.34,-length,length,.84],[.8,-length+.08,length-.18,.81],
          [h,h>1.5?-1.46:-.86,.43,.65]]) {
          const x=-1.2*z*(u+v),y=1.2*z*(u-v);
          c.fillRect(back+x,y-w,front-back,2*w);
        }
        c.restore();
      } else if(kind==='tree'){
        const length=h*.72,width=h*.43;
        c.save();
        c.translate(e,n);c.rotate(-Math.PI*.75);
        // Forked shadows connect the stem to the irregular canopy.
        c.globalAlpha=.67;
        c.strokeStyle='white';
        c.lineWidth=h*.018;
        for(const side of [-1,1]){
          c.beginPath();
          c.moveTo(reach*.39,0);
          c.lineTo(reach*.67,width*.24*side);
          c.lineTo(reach*.93,width*.54*side);
          c.stroke();
        }
        c.fillRect(0,-h*.013,reach*.78,h*.026);
        c.globalAlpha=.94;
        const id=Math.floor(Math.abs(e*53+n*37))%crowns.length;
        c.drawImage(crowns[id].image,reach*1.08-length,-width,2*length,2*width);
        c.restore();
      } else {
        c.lineWidth=.13;
        c.beginPath();c.moveTo(e,n);c.lineTo(e-reach,n-reach);c.stroke();
        c.lineWidth=.27;
        c.beginPath();c.moveTo(e-reach,n-reach);c.lineTo(e-reach+u,n-reach+v);c.stroke();
      }
    }
    mask.needsUpdate=true;
  }
  return {mask,center,update,dispose(){
    mask.dispose();
    for(const t of crowns)t.dispose();
  }};
}
