"""Check the actual bundled cabin independently of WebGL, including wet weather."""
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
archive = root / 'pc/game.zip'
assert archive.read_bytes() in (root / 'download/Sur40.exe').read_bytes()
with ZipFile(archive) as bundle:
    files = {name: bundle.read(name) for name in (
        'src/render/cabin/panorama.js', 'src/render/cabin/manual.webp', 'src/core/state.js')}
files[''] = b'<canvas id="screen3" width="1366" hidden></canvas><canvas id="panorama"></canvas>'

class Bundle(BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path[1:]
        if name not in files:
            self.send_error(404)
            return
        self.send_response(200)
        mime = 'text/javascript' if name.endswith('.js') else 'image/webp' if name else 'text/html'
        self.send_header('Content-Type', mime)
        self.end_headers()
        self.wfile.write(files[name])

with ThreadingHTTPServer(('127.0.0.1', 0), Bundle) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1366, 'height':769})
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.evaluate("""async () => {
      const {panoramicCabin}=await import('/src/render/cabin/panorama.js');
      const p={options:{manual:true,quality:3},v:12,gearNow:2,engineLoad:.6,yaw:0};
      const blank=document.createElement('canvas');
      window.cab=panoramicCabin(p,blank,blank,()=>{},blank);
      const canvas=document.querySelector('#panorama'), ctx=canvas.getContext('2d');
      window.sample=(turn,wet)=>{
        cab.draw(43,1800,turn,wet,.2,0,{x:0,z:0},0);
        const px=(x,y)=>ctx.getImageData(x,y,1,1).data;
        const patch=ctx.getImageData(335,465,74,62).data;
        return {glass:px(680,225)[3], pillar:px(84,27)[3], sun:px(930,400)[0],
          wheel:patch.reduce((n,v,i)=>n+v*(1+i%13),0)};
      };
    }""")
    page.wait_for_function('cab.ready()')
    straight = page.evaluate('sample(0,false)')
    wet = page.evaluate('sample(0,true)')
    turn = page.evaluate('sample(1.1,false)')
    assert straight['glass'] < 90 and straight['pillar'] > 245, straight
    assert wet['sun'] < straight['sun'], (straight, wet)
    assert turn['wheel'] != straight['wheel'], (straight, turn)
    assert page.evaluate('sample(0,false)') == straight
    browser.close()
    server.shutdown()
    print('OK: bundled glass, pillar, wet light, steering and return to centre')
