"""Comparable reference frames. Use only in tests, with deterministic time and RNG."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url, output = sys.argv[1:3]
dest = Path(output)
dest.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=[
        "--no-sandbox", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1366, "height": 768})
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.add_init_script("""{
      let seed=97;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const raf=window.requestAnimationFrame.bind(window);
      const start=performance.now();
      window.elapsed=0;
      window.requestAnimationFrame=cb=>raf(()=>cb(start+window.elapsed));
    }""")
    def snap(name):
        page.wait_for_load_state('networkidle')
        page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        if errors:
            raise RuntimeError(str(errors[:2])[:350])
        assert page.locator('#cab').is_visible(), 'Unexpected exterior fallback'
        assert page.locator('#panorama').is_visible() == (name in ('manual', 'giro')), name
        page.screenshot(path=dest / (name+".png"))
        print(name, flush=True)
    page.goto(url)
    page.click('[data-race="0"]')
    page.wait_for_function("document.querySelector('#home').offsetWidth===0 || document.querySelector('#desc').textContent.includes('Error al iniciar')")
    if page.locator('#home').is_visible():
        raise RuntimeError(page.inner_text('#desc'))
    snap('manual')
    page.keyboard.press('Escape')
    page.uncheck('[data-option=panorama]')
    page.click('#resume')
    snap('interior3d')
    page.keyboard.press('Escape')
    page.uncheck('[data-option=manual]')
    page.click('#resume')
    snap('automatica')
    page.keyboard.press('Escape')
    page.check('[data-option=manual]')
    page.click('#resume')
    page.keyboard.press('Escape')
    page.select_option('#destination','3')
    page.click('#travel')
    snap('pendiente')
    page.keyboard.press('Escape')
    page.check('[data-option=panorama]')
    page.click('#resume')
    page.keyboard.down('w')
    page.keyboard.down('d')
    for i in range(4):
        page.evaluate("()=>new Promise(done=>{window.elapsed+=125; requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))})")
    assert int(page.inner_text('#speed')) > 0
    page.keyboard.press('e')
    page.evaluate("window.elapsed+=115")
    snap('giro')
    page.keyboard.up('d')
    page.keyboard.up('w')
    browser.close()
