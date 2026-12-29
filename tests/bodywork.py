"""Isolated paint and geometry checks. Use tests/exterior.py for the street scene."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

views = {
    'profile': [5.95,1.45,-.44,0,.94,0],
    'quarter': [-3.78,1.74,5.55,0,.91,.55],
    'wheel': [2.38,.74,-2.42,.815,.53,-1.63],
    'brow': [1.76, 1.59, -3.46, .59, 1.03, -2.29],
    'grille': [0, 1.43, -4.63, 0, .88, -2.57],
    'bonnet': [.57, 2.69, -3.74, 0, 1.13, -2.12],
    'tailgate': [-1.22, 1.43, 4.32, 0, .86, 2.44],
}
stage = """<!doctype html><body style="margin:0">
<script src="/three.min.js"></script><script type="module">
import {truck} from '/src/render/truck.js';
const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(32,940/500,.04,30);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(940,500);
renderer.setClearColor(0xc1c4ca);
document.body.appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff8ed,0x9e9688,1.35));
const sun=new T.DirectionalLight(0xfff7e9,2.2);
sun.position.set(6,5,-6);
scene.add(sun);
let seed=97;
const flat=color=>new T.MeshBasicMaterial({color});
const model=truck({
  scene,flat,urban:true,rand:()=> (seed=seed*16807%2147483647)/2147483647,
  plane:new T.PlaneGeometry(),cube:new T.BoxGeometry(),
  white:flat(0xf5efe0),red:flat(0xec4413),mat:color=>new T.MeshLambertMaterial({color}),
  mesh(parent,g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z);
    parent.add(o);
    return o;
  },
  texture(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
});
model.position({x:0,s:0,yaw:0,heave:0,pitch:0,roll:0,foe:0,foeSpeed:0,
  braking:false,racing:false,wheelTravel:[0,0,0,0],
  track:{urban:true,height:()=>0,gradient:()=>0}});
model.body.traverse(o=>{
  if(!o.isMesh) return;
  const g=o.geometry;
  for(const attr of Object.values(g.attributes)){
    if(!attr.array.every(Number.isFinite)) throw Error('Invalid body attribute');
  }
  if(g.index && g.index.array.some(i=>i>=g.attributes.position.count))
    throw Error('Body index outside vertex buffer');
});
window.draw=([x,y,z,tx,ty,tz])=>{
  camera.position.set(x,y,z);
  camera.lookAt(tx,ty,tz);
  renderer.render(scene,camera);
  if(renderer.getContext().getError()) throw Error('WebGL draw failed');
};
// The panel is behind the camera. It can only change the vehicle via a
// reflection, never by covering the truck or contributing direct light.
window.reflectTest=()=>{
  const wall=new T.Mesh(new T.BoxGeometry(16,16,.2),flat(0xff0000));
  wall.position.set(0,1,9);
  scene.add(wall);
  renderer.setClearAlpha(0);
  const state={time:0,fps:60,options:{view:0,quality:3}};
  const gl=renderer.getContext();
  function sample(){
    model.capture(renderer,state);
    window.draw([0,1.18,5,0,1.03,2.45]);
    const pixels=new Uint8Array(940*500*4);
    gl.readPixels(0,0,940,500,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels;
  }
  const red=sample();
  wall.material.color.set(0x0000ff);
  for(let i=0;i<7;i++){
    state.time+=.1;
    model.capture(renderer,state);
  }
  state.time+=.1;
  const blue=sample();
  let changed=0;
  for(let i=0;i<red.length;i+=4)
    if(red[i]-blue[i]>20 && blue[i+2]-red[i+2]>20) changed++;
  return changed;
};
</script>"""

dest = Path(sys.argv[2])
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                           args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = b.new_page(viewport={'width':940, 'height':500})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.route('**/bodywork', lambda r: r.fulfill(content_type='text/html', body=stage))
    page.goto(sys.argv[1]+'bodywork', wait_until='networkidle', timeout=90000)
    assert not errors, errors[:2]
    for name, view in views.items():
        page.evaluate('view => window.draw(view)', view)
        page.screenshot(path=dest/('bodywork-'+name+'.png'))
        assert not errors, errors[:2]
        print(name, flush=True)
    changed = page.evaluate('window.reflectTest()')
    assert changed > 1000 and not errors, (changed, errors[:2])
    print('Reflection response in pixels:', changed)
    b.close()
