"""Fixed camera angles for the player truck and one traffic instance."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

dest = Path(sys.argv[2])
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = b.new_page(viewport={'width':960, 'height':540})
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    def instrument(route):
        response = route.fetch()
        # The clock is fixed. Draw each requested still once instead of
        # continuously rendering the same Ultra frame on software GPUs.
        source = response.text().replace('    render();', """
    if(window.lastView!==p.inspect || window.takeStill){
      render();
      window.lastView=p.inspect;
      window.takeStill=false;
    }""")
        route.fulfill(response=response,body=source.replace(
            'const p = createState();','const p = createState(); window.subject=p; window.hideTruck=()=>model.car.children.forEach(o=>o.visible=false);'))
    page.route('**/src/core/main.js*',instrument)
    page.add_init_script("""{
      const raf=requestAnimationFrame;
      window.requestAnimationFrame=cb=>raf(()=>cb(100));
      let i=97;
      Math.random=()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296);
    }""")
    page.goto(sys.argv[1])
    page.click('#play')
    page.wait_for_selector('#panorama')
    page.keyboard.press('i')
    page.wait_for_selector('#inspectHelp')
    assert page.evaluate('subject.inspect.radius >= 5')
    page.mouse.move(340,220)
    page.mouse.down()
    page.mouse.move(420,230)
    page.mouse.up()
    assert page.evaluate('Math.abs(subject.inspect.az - 2.51) > 0.1')
    page.wait_for_load_state('networkidle')
    for name,az,el,r in [('front',2.51,0.10,5.45),('rear',-0.54,0.12,5.55),
                         ('side',1.57,0.02,5.45),('traffic',2.51,0.10,5.45)]:
        page.evaluate("""([name,az,el,radius])=>{
          const p=window.subject;
          window.takeStill=true;
          document.body.classList.add('inspect');
          p.inspect={az,el:Math.atan(el),radius:radius*Math.hypot(1,el)};
          if(name==='traffic'){ window.hideTruck();
            p.traffic=[{x:p.x,s:p.s,yaw:p.yaw,angle:0,braking:false}];
          }
        }""",[name,az,el,r])
        page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        assert page.evaluate("window.takeStill===false")
        assert not errors, errors[:2]
        page.screenshot(path=dest/('exterior-'+name+'.png'))
        print(name,flush=True)
    b.close()
