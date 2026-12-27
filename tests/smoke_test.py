from playwright.sync_api import sync_playwright
from pad import install, tap, frame
import os, sys

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width': 840, 'height': 472})
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: (print(e.stack, flush=True), errors.append(e.stack)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    install(p)
    p.goto(sys.argv[1])
    assert p.is_visible('#home')
    tap(p, 0)
    print(p.inner_text('body')[:240], flush=True)
    p.wait_for_selector('#panorama')
    assert 'D1' in p.inner_text('#status')
    tap(p, 9)
    assert p.is_visible('#cityPlan') and not p.locator('#devices,[data-option]').count()
    tap(p, 15)
    assert p.input_value('#destination') == '4'
    tap(p, 14)
    tap(p, 2)
    p.wait_for_function("document.querySelector('#stage').textContent.includes('ZARINI')")
    p.evaluate('pad.buttons[7].value=1')
    p.wait_for_function("Number(document.querySelector('#speed').textContent)>4")
    assert p.is_visible('#panorama')
    p.evaluate('pad.connected=false')
    p.wait_for_selector('#menu')
    p.keyboard.press('Escape')
    frame(p)
    assert not p.is_visible('#menu')
    p.keyboard.down('w')
    p.wait_for_function("Number(document.querySelector('#speed').textContent)>8")
    p.keyboard.up('w')
    assert not errors, errors[:2]
    print('OK: pad start, automatic cockpit, plan, Dique, drive, disconnect, keyboard recovery')
    b.close()
