"""Drive without a controller or access to the Gamepad API."""
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width': 800, 'height': 450})
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("Object.defineProperty(navigator,'getGamepads',{value:undefined})")
    offline = '--offline' in sys.argv
    if offline:
        def local_only(route):
            if route.request.url.startswith(sys.argv[1]):
                route.continue_()
            else:
                errors.append(route.request.url)
                route.abort()
        p.route('**/*', local_only)
        p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    p.goto(sys.argv[1])
    p.keyboard.press('Enter')
    p.wait_for_selector('#panorama')
    assert 'M1' in p.inner_text('#status')
    p.keyboard.down('w')
    p.wait_for_function("Number(document.querySelector('#speed').textContent)>5")
    p.keyboard.press('Escape')
    p.wait_for_selector('#cityPlan')
    p.keyboard.up('w')
    p.keyboard.press('Escape')
    p.keyboard.down('ArrowDown')
    p.wait_for_function("document.querySelector('#gear').textContent==='R'")
    p.keyboard.up('ArrowDown')
    p.keyboard.press('v')
    p.wait_for_selector('#cab', state='hidden')
    p.keyboard.press('v')
    p.wait_for_selector('#panorama')
    assert not p.is_visible('#menu') and not errors, errors
    print('OK: Enter, manual panorama, W, map, reverse, camera without Gamepad API')
    if offline:
        p.goto("about:blank")
        p.wait_for_timeout(700)
    b.close()
