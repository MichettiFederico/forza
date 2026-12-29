// World-aligned reflection probes. Inspection is static. On the road only
// refresh one horizontal face at a time, never a six-pass cube per frame.
export function reflections(scene, car, owner) {
  const T=THREE;
  const probe={value:null}, weight={value:0};
  let still, rolling, last, cursor=0, nextFrame=0, frame=0;
  const directions=[4,0,5,1];
  const positions=directions.map(()=>new T.Vector3());
  const times=directions.map(()=>-Infinity);
  const center=new T.Vector3();
  function make(size,far,mips){
    const target=new T.WebGLCubeRenderTarget(size,{
      generateMipmaps:mips,minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    });
    return new T.CubeCamera(.28,far,target);
  }
  owner.addEventListener('dispose',()=>{
    for(const camera of [still,rolling]) camera?.renderTarget.dispose();
    probe.value=null;
    weight.value=0;
  });
  function capture(renderer,p) {
    const inspect=!!p.inspect, q=p.options.quality;
    const mode=inspect && q>=2 ? 'still' : !inspect && q===3 && p.options.view!==3 ? 'rolling' : null;
    const changed=mode!==last;
    last=mode;
    weight.value=0;
    probe.value=null;
    if(!mode) return;
    center.copy(car.position);
    center.y+=1.25;
    let camera,face;
    if(inspect){
      const size=q===3?384:192;
      if(still && still.renderTarget.width!==size){
        still.renderTarget.dispose();
        still=null;
      }
      const fresh=!still;
      camera=still??=make(size,600,true);
      if(!fresh && !changed && camera.position.distanceToSquared(center)<38){
        probe.value=camera.renderTarget.texture;
        weight.value=.87;
        return;
      }
    }else{
      // Recreate after a teleport so an old street cannot flash on a new map.
      if(changed || (rolling && rolling.position.distanceToSquared(center)>1600)){
        rolling?.renderTarget.dispose();
        rolling=null;
        times.fill(-Infinity);
        cursor=0;
        nextFrame=frame;
      }
      camera=rolling??=make(128,90,false);
      const elapsed=p.time-times[cursor];
      const moved=positions[cursor].distanceToSquared(center);
      const ready=frame++>=nextFrame;
      if(!ready || (elapsed>=0 && elapsed<.36 && moved<3.24)){
        probe.value=camera.renderTarget.texture;
        weight.value=.72;
        return;
      }
      face=directions[cursor];
      nextFrame=frame+(p.fps && p.fps<30?4:1);
    }
    const visible=car.visible, target=renderer.getRenderTarget();
    const layer=renderer.getActiveCubeFace(), mip=renderer.getActiveMipmapLevel();
    const xr=renderer.xr.enabled;
    try{
      car.visible=false;
      renderer.xr.enabled=false;
      camera.position.copy(center);
      if(inspect) camera.update(renderer,scene);
      else {
        // A fresh cube has transparent unused faces. The shader fills these
        // and the sky above the buildings with the existing panorama.
        if(camera.coordinateSystem!==renderer.coordinateSystem){
          camera.coordinateSystem=renderer.coordinateSystem;
          camera.updateCoordinateSystem();
        }
        camera.updateMatrixWorld();
        renderer.setRenderTarget(camera.renderTarget,face);
        renderer.render(scene,camera.children[face]);
        positions[cursor].copy(center);
        times[cursor]=p.time;
        cursor=(cursor+1)%directions.length;
      }
      probe.value=camera.renderTarget.texture;
      weight.value=inspect ? .87 : .72;
    }finally{
      car.visible=visible;
      renderer.xr.enabled=xr;
      renderer.setRenderTarget(target,layer,mip);
    }
  }
  return {capture,probe,weight};
}
