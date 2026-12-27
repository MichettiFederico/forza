"""Exercise the cover before and after module initialization."""
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    for touch in (False, True):
        page = browser.new_page(viewport={'width': 720, 'height': 405}, has_touch=touch)
        page.set_default_timeout(90000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("Object.defineProperty(navigator,'getGamepads',{value:undefined})")
        if touch:
            pending = []
            page.route('**/src/core/main.js*', lambda route: pending.append(route))
            page.goto(sys.argv[1], wait_until='commit')
            page.wait_for_selector('#play')
            page.tap('#play')
            assert page.is_disabled('#play')
            assert pending
            pending[0].continue_()
        else:
            page.goto(sys.argv[1])
            page.click('#play')
        page.wait_for_selector('#panorama')
        assert not page.is_visible('#home') and not page.is_visible('#menu')
        assert 'GENERAL PINTO' in page.inner_text('#stage')
        assert 'M1' in page.inner_text('#status') and not errors, errors
        print('OK:', 'early tap' if touch else 'click', 'to General Pinto', flush=True)
        page.close()
    browser.close()
