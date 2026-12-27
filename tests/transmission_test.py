"""Exercise manual shifts and read the actual panoramic instrument labels."""
from playwright.sync_api import sync_playwright
from pad import install, tap
from pathlib import Path
import os, sys

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width': 720, 'height': 405})
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    install(p)
    p.add_init_script("""{
      const raf = window.requestAnimationFrame.bind(window);
      window.ms = 100;
      window.requestAnimationFrame = cb => raf(() => cb(window.ms));
      const text = CanvasRenderingContext2D.prototype.fillText;
      window.seen = new Set();
      CanvasRenderingContext2D.prototype.fillText = function(label, x, y, ...rest) {
        if (this.canvas.id==='panorama' && x===283 && y===285) seen.add(label);
        return text.call(this,label,x,y,...rest);
      };
    }""")
    p.goto(sys.argv[1])
    out = Path('artifacts')
    out.mkdir(exist_ok=True)
    assert not p.locator('#autoBox,#manualBox').count()
    p.keyboard.press('m')
    tap(p, 2)
    p.screenshot(path=out/'portada-caja.png')
    p.click('#play')
    def check(label):
        p.wait_for_function("g=>seen.has(g) && document.querySelector('#status').textContent.split(' · ')[1].endsWith(g)", arg=label)
        assert p.is_visible('#panorama') and not errors, errors
        print(label, flush=True)
        p.evaluate('seen.clear()')
    check('M1')
    p.screenshot(path=out/'caja-manual.png')
    def advance(ms):
        p.evaluate('dt=>window.ms+=dt', ms)
        p.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
    p.keyboard.press('e')
    advance(120)
    assert p.evaluate("seen.has('N')")
    assert 'M1 → M2' in p.inner_text('#status')
    p.screenshot(path=out/'caja-cambio.png')
    advance(140)
    check('M2')
    p.screenshot(path=out/'caja-segunda.png')
    p.keyboard.press('q')
    advance(140)
    advance(140)
    check('M1')
    tap(p, 5)
    advance(140)
    advance(140)
    check('M2')
    p.keyboard.press('m')
    tap(p, 2)
    check('M2')
    tap(p, 4)
    advance(140)
    advance(140)
    check('M1')
    b.close()
