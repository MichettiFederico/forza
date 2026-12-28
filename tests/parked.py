"""Repeatable close-ups of the production car meshes, isolated from traffic."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
dest = root / 'artifacts'
dest.mkdir(exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/tests/')
    page.add_script_tag(url='/three.min.js')
    page.evaluate("""async () => {
      const {parkedFleet}=await import('/src/render/parked.js');
      const T=THREE, renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(960,540);
      document.body.style.margin='0';
      document.body.replaceChildren(renderer.domElement);
      const loader=new T.TextureLoader(), scene=new T.Scene();
      scene.background=new T.Color(0xb7c5d0);
      const ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshBasicMaterial({color:0x606060}));
      ground.rotation.x=-Math.PI/2;
      scene.add(ground);
      const texture=(w,h,draw)=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        draw(c.getContext('2d'));
        const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
      };
      const fronts=await loader.loadAsync('/src/render/tandil.webp');
      fronts.colorSpace=T.SRGBColorSpace;
      const fleet=parkedFleet(await loader.loadAsync('/src/render/lago.webp'),fronts,texture);
      const camera=new T.PerspectiveCamera(31,16/9,.05,100);
      const cars=fleet.batches([false,true].map(hatch=>({x:0,s:0,dx:1,ds:0,paint:hatch?1:2,hatch})),()=>0);
      scene.add(...cars);
      window.showCar=([index,x,y,z])=>{
        cars.forEach((c,i)=>c.visible=i===index);
        camera.position.set(x,y,z);camera.lookAt(0,.72,0);
        renderer.render(scene,camera);
        return renderer.info.render.triangles;
      };
    }""")
    page.wait_for_load_state('networkidle')
    for name, view in [('hatch',[1,-4.7,1.54,3.6]),('sedan',[0,4.8,1.45,-3.6]),('side',[0,0,1.1,5.4])]:
        print(name,page.evaluate('v=>showCar(v)',view))
        page.screenshot(path=dest/(name+'.png'))
        if name=='hatch':
            # A stray transform used to put the wheel image on the rear lights
            # and plate. Inspect the rendered pixels, not the source WebP.
            counts = page.evaluate("""() => {
              const gl=document.querySelector('canvas').getContext('webgl2');
              function count(x,y,w,h,test){
                const data=new Uint8Array(4*w*h);
                gl.readPixels(x,540-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
                let n=0;
                for(let i=0;i<data.length;i+=4)
                  if(test(data[i],data[i+1],data[i+2]))n++;
                return n;
              }
              return [count(269,317,115,32,(r,g,b)=>r>64 && r>2*g && r>2*b),
                      count(183,375,51,11,(r,g,b)=>r>130 && g>130 && b>130)];
            }""")
            print('red lens / light plate pixels', counts)
            assert counts[0]>500 and counts[1]>100, counts
    assert not errors, str(errors)[:1200]
    browser.close()
    server.shutdown()
