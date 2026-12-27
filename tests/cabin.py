"""Comparable reference frames. Use only in tests, with deterministic time and RNG."""
import os, sys
from pad import install, tap, frame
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
        assert page.locator('#panorama').is_visible() == (name != 'interior3d'), name
        page.screenshot(path=dest / (name+".png"))
        print(name, flush=True)
    install(page)
    page.goto(url)
    tap(page, 0)
    page.wait_for_function("document.querySelector('#home').offsetWidth===0 || document.querySelector('#desc').textContent.includes('Error al iniciar')")
    if page.locator('#home').is_visible():
        raise RuntimeError(page.inner_text('#desc'))
    snap('automatica')
    tap(page, 9)
    page.select_option('#destination','3')
    page.click('#travel')
    snap('pendiente')
    page.evaluate('pad.buttons[7].value=1; pad.axes[0]=0.45')
    for i in range(5):
        page.evaluate("window.elapsed+=125")
        frame(page)
    assert int(page.inner_text('#speed')) > 0
    snap('giro')
    page.evaluate("pad.axes[2]=0.6; window.elapsed+=115")
    frame(page)
    snap('interior3d')
    browser.close()
