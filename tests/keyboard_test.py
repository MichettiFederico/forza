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
    p.goto(sys.argv[1])
    p.keyboard.press('Enter')
    p.wait_for_selector('#panorama')
    assert 'D1' in p.inner_text('#status')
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
    print('OK: Enter, automatic panorama, W, map, reverse, camera without Gamepad API')
    b.close()
