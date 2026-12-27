"""Drive the same plan that the player sees and check the actual cockpit pixels."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

dest = Path(sys.argv[2])
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1180, 'height': 680})
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text) if e.type == 'error' else None)
    page.goto(sys.argv[1])
    page.click('[data-race="0"]')
    page.wait_for_selector('#panorama')
    assert not page.locator('a:visible').count()
    def mark(x, y, name):
        page.keyboard.press('Escape')
        page.wait_for_selector('#cityPlan')
        assert page.locator('#cityPanel a').is_visible()
        page.select_option('[data-option=quality]', '2')
        plan = page.locator('#cityPlan')
        rect = plan.bounding_box()
        plan.click(position={'x': (400+(x-350)/14)*rect['width']/800,
                             'y': (250-(y+350)/14)*rect['height']/500})
        assert page.input_value('#destination') == 'custom'
        page.keyboard.press('Escape')
        page.wait_for_selector('#menu', state='hidden')
        page.wait_for_function("!document.querySelector('#meters').textContent.includes('PLANO')")
        page.wait_for_function("""() => {
          const c=document.querySelector('#panorama');
          const pixels=c.getContext('2d').getImageData(c.width*.464,c.height*.54,c.width*.108,c.height*.08).data;
          for(let i=0;i<pixels.length;i+=4)
            if(pixels[i]>190 && pixels[i+1]<120 && pixels[i+2]<165) return true;
          return false;
        }""")
        page.screenshot(path=dest/(name+'.png'))
        print(name, page.inner_text('#meters'), flush=True)
    mark(-45, -12, 'gps-cerca')
    mark(823, -1873, 'gps-lejos')
    page.keyboard.press('Escape')
    assert page.input_value('#destination') == 'custom'
    page.click('#clearRoute')
    page.wait_for_function("document.querySelector('#meters').textContent.includes('PLANO')")
    assert not errors, errors[:2]
    browser.close()
