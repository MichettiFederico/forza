from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':620})
 errs=[]
 p.on('pageerror',lambda e:errs.append(e.stack))
 p.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
 p.goto(sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8000/")
 p.set_default_timeout(90000)
 try:
  p.click('[data-race="0"]')
  p.wait_for_function("document.getElementById('stage').textContent.includes('GENERAL PINTO')")
  p.keyboard.press("Escape");p.wait_for_selector("#cityPlan");p.select_option('[data-option=quality]','1');p.select_option("#destination","10");p.click("#gps")
  p.wait_for_function("document.getElementById('meters').textContent.includes('Campus')")
  p.keyboard.press('i');p.wait_for_selector('#inspectHelp')
  p.mouse.move(420,300);p.mouse.down();p.mouse.move(600,340);p.mouse.up()
  p.mouse.wheel(0,220);p.keyboard.press('i')
  p.wait_for_selector('#inspectHelp',state='hidden')
  p.keyboard.down('w');p.wait_for_function("Number(document.getElementById('speed').textContent)>4");p.keyboard.up('w')
  assert p.locator('#screen3').is_visible()
  p.keyboard.press('Escape');p.select_option('[data-option=drive]','RWD');p.check('[data-option=manual]');p.click('#resume')
  p.keyboard.press('c');p.keyboard.press('h');p.keyboard.press('e')
  p.wait_for_function("document.getElementById('status').textContent.includes('M2')")
  assert p.locator('#screen3').is_visible()
  p.keyboard.press('Escape')
  p.select_option('#destination','3')
  p.click('#travel')
  p.wait_for_function("document.getElementById('stage').textContent.includes('ZARINI')")
  assert p.locator('#clock').is_hidden()
  print('OK: city, GPS, inspection, driving, M2, travel to Dique')
 finally:print(errs[:2]);b.close()
 assert not errs
