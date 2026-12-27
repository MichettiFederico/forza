"""Regression test for the retired wheel controls and pad-only navigation."""
from playwright.sync_api import sync_playwright
from pad import install, tap, frame
import os, sys

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width': 750, 'height': 422})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(90000)
    install(p)
    p.goto(sys.argv[1])
    p.evaluate("pad.id='Driving Force Wheel'")
    tap(p, 0)
    assert p.is_visible('#home')
    p.evaluate("pad.id='Standard Gamepad'")
    tap(p, 9)
    p.wait_for_selector('#panorama')
    tap(p, 9)
    p.evaluate('pad.axes[0]=1')
    p.wait_for_timeout(220)
    p.evaluate('pad.axes[0]=0')
    tap(p, 0)
    assert p.input_value('#destination') == 'custom'
    assert not p.is_visible('#menu')
    tap(p, 9)
    assert p.is_visible('#clearRoute')
    tap(p, 4)
    p.wait_for_function("document.querySelector('#meters').textContent.includes('MAPA')")
    tap(p, 9)
    p.evaluate('pad.axes[0]=1')
    p.wait_for_timeout(220)
    p.evaluate('pad.axes[0]=0')
    tap(p, 2)
    assert p.input_value('#destination') == 'custom'
    assert not p.is_visible('#menu')
    p.evaluate("pad.buttons[6].value=1")
    p.wait_for_function("document.querySelector('#gear').textContent==='R'")
    assert not errors, errors[:2]
    print('OK: rejected wheel, joystick cursor, waypoint, clear, LT reverse')
    b.close()
