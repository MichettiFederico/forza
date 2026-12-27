"""Exercise both gearboxes and read the actual panoramic instrument labels."""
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
    assert p.is_checked('#autoBox')
    p.locator('label:has(#manualBox)').click()
    p.screenshot(path=out/'portada-caja.png')
    p.click('#play')
    def check(label):
        p.wait_for_function("g=>seen.has(g) && document.querySelector('#status').textContent.split(' · ')[1].endsWith(g)", arg=label)
        assert p.is_visible('#panorama') and not errors, errors
        print(label, flush=True)
        p.evaluate('seen.clear()')
    check('M1')
    p.screenshot(path=out/'caja-manual.png')
    p.keyboard.press('e')
    check('M2')
    p.keyboard.press('q')
    check('M1')
    tap(p, 5)
    check('M2')
    tap(p, 2)
    check('D1')
    p.screenshot(path=out/'caja-auto.png')
    p.keyboard.down('w')
    check('D2')
    p.keyboard.up('w')
    p.screenshot(path=out/'caja-cambio.png')
    p.keyboard.press('m')
    p.wait_for_function("document.querySelector('#status').textContent.includes('M')")
    assert p.is_visible('#panorama') and not errors, errors
    b.close()
