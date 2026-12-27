// Horizontal planar projection adapted from Three.js r160 Water.js (MIT).
// See THIRD_PARTY_WATER.md. Only local meshes are captured. The atmospheric
// shader supplies the sky and distant terrain where the target has no coverage.
export function reservoirReflection(water, level) {
  const T=THREE, view=new T.PerspectiveCamera(), targetPoint=new T.Vector3();
  const plane=new T.Plane(), clip=new T.Vector4(), corner=new T.Vector4();
  const projection=new T.Matrix4(), normal=new T.Vector3(0,1,0);
  const uniforms=water.material.uniforms;
  uniforms.bankImage={value:null};
  uniforms.bankMatrix={value:projection};
  uniforms.bankWeight={value:0};
  const clear=new T.Color(), previous=new T.Matrix4(), hidden=[];
  let texture=null, last=-Infinity, quality=0, clock=0, failed=false;
  function reflect(camera) {
    const world=camera.matrixWorld;
    view.position.setFromMatrixPosition(world);
    if(view.position.y<=level+.04) return false;
    view.position.y=2*level-view.position.y;
    view.up.setFromMatrixColumn(world,1).reflect(normal);
    targetPoint.setFromMatrixColumn(world,2).negate().reflect(normal).add(view.position);
    view.lookAt(targetPoint);
    view.near=camera.near;
    view.far=camera.far;
    view.updateMatrixWorld(true);
    view.projectionMatrix.copy(camera.projectionMatrix);
    const m=view.projectionMatrix.elements;
    // Overscan avoids holes at the sides during camera rotation.
    m[0]*=.90;
    m[5]*=.90;
    plane.set(normal,-level).applyMatrix4(view.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    const denominator=clip.dot(corner);
    if(denominator<.00001) return false;
    clip.multiplyScalar(2/denominator);
    m[2]=clip.x;
    m[6]=clip.y;
    m[10]=clip.z+1;
    m[14]=clip.w;
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    return true;
  }
  water.onBeforeRender=(renderer,scene,camera)=>{
    uniforms.bankWeight.value=0;
    if(failed||quality<2||!camera.isPerspectiveCamera||renderer.getRenderTarget()||renderer.xr?.isPresenting) return;
    const moved=!previous.equals(camera.matrixWorld);
    const interval=moved?(quality===3?1/15:1/9):.25;
    if(texture && clock>=last && clock-last<interval) {
      uniforms.bankWeight.value=1;
      return;
    }
    if(!reflect(camera)) return;
    const auto=renderer.autoClear,alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      if(!texture) texture=new T.WebGLRenderTarget(512,288,{depthBuffer:true,stencilBuffer:false});
      water.visible=false;
      for(const object of scene.children) {
        if(object.visible && (object.isPoints || object.material?.isShaderMaterial)) {
          hidden.push(object);
          object.visible=false;
        }
      }
      renderer.setRenderTarget(texture);
      renderer.autoClear=true;
      renderer.setClearColor(0,0);
      renderer.state.buffers.depth.setMask(true);
      renderer.render(scene,view);
      uniforms.bankImage.value=texture.texture;
      uniforms.bankWeight.value=1;
      previous.copy(camera.matrixWorld);
      last=clock;
    } catch(error) {
      failed=true;
      console.warn('Reflejo del dique desactivado',error);
    } finally {
      water.visible=true;
      for(const object of hidden) object.visible=true;
      hidden.length=0;
      renderer.autoClear=auto;
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear,alpha);
    }
  };
  return {
    update(p) {
      clock=p.trafficTime||0;
      quality=p.options?.quality??0;
    },
    dispose() {
      water.onBeforeRender=()=>{};
      texture?.dispose();
      uniforms.bankImage.value=null;
    },
  };
}
