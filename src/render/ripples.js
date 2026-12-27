// Periodic wind waves baked once. Store signed slopes rather than heights so
// the GPU can average them toward a flat surface at grazing angles.
export function ripples() {
  const T=THREE, size=256, pixels=new Uint8Array(size*size*4);
  let state=3527;
  const rand=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const slope=new Float32Array(size*size*2);
  for (let wave=0;wave<42;wave++){
    const freq=3+rand()**2*45;
    const angle=.86+(rand()-.5)*1.86;
    const a=Math.round(Math.cos(angle)*freq), b=Math.round(Math.sin(angle)*freq);
    const strength=(.55+rand()*.45)/Math.hypot(a,b);
    const phase=rand()*size;
    const line=new Float32Array(size);
    for(let k=0;k<size;k++) line[k]=Math.cos((k+phase)*Math.PI*2/size)*strength;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const f=line[(x*a+y*b)&255],i=(y*size+x)*2;
      slope[i]+=a*f;
      slope[i+1]+=b*f;
    }
  }
  for(let i=0;i<size*size;i++){
    for(let j=0;j<2;j++) pixels[4*i+j]=Math.max(0,Math.min(255,Math.round(127.5+15*slope[2*i+j])));
    pixels[4*i+3]=255;
  }
  const tex=new T.DataTexture(pixels,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}
