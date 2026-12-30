"""Test overlap on both sides of a 16 m road detail cache boundary."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/tests/')
    page.add_script_tag(url='/three.min.js')
    samples = page.evaluate("""async () => {
      const {roadCloseup}=await import('/src/render/roadCloseup.js');
      const surface=roadCloseup((w,h,draw)=>{
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        draw(c.getContext('2d',{willReadFrequently:true}));
        return new THREE.CanvasTexture(c);
      });
      const ctx=surface.map.image.getContext('2d');
      const crop=(x,s)=>{
        surface.update({x,s});
        return ctx.getImageData(384+16*(x-surface.center.x),352,256,320).data;
      };
      const physical=surface.surface.image.getContext('2d');
      const material=x=>physical.getImageData(192+8*(x-surface.center.x),176,128,160).data;
      const result=[];
      for(const [x,s] of [[-104,-48],[-4296,4288]]){
        surface.update({x:x-1,s});
        const before=ctx.getImageData(512,352,256,320).data;
        const prior=material(x);
        const after=crop(x,s);
        const shifted=material(x);
        const materialVersion=surface.surface.version;
        let error=0, polished=0, dust=0;
        for(let i=0;i<prior.length;i++){
          error+=Math.abs(prior[i]-shifted[i]);
          if(i%4===0 && prior[i]>75)polished++;
          if(i%4===1 && prior[i]>65)dust++;
        }
        if(polished<50 || dust<30)throw Error('Missing wear or road edges');
        if(error/prior.length>1)throw Error('Surface discontinuity');
        const version=surface.map.version;
        surface.update({x:x+1,s});
        if(surface.map.version!==version || materialVersion!==surface.surface.version) throw Error('Unnecessary repaint');
        surface.update({x:x-1,s});
        const back=ctx.getImageData(512,352,256,320).data;
        if(!back.every((v,i)=>v===before[i])) throw Error('Non-deterministic road');
        if(!material(x).every((v,i)=>v===prior[i]))throw Error('Surface changed after return');
        let diff=0, visible=0;
        for(let i=3;i<after.length;i+=4) {
          if(before[i]>10)visible++;
          diff+=Math.abs(before[i]-after[i]);
        }
        result.push({x,visible,polished,dust,materialError:error/prior.length,alphaError:diff/(after.length/4)});
      }
      return result;
    }""")
    print(samples)
    assert all(s['visible'] > 500 and s['alphaError'] < 1 for s in samples)
    browser.close()
    server.shutdown()
