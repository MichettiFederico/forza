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
    page = browser.new_page(viewport={"width": 960, "height": 540})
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
      window.requestAnimationFrame=cb=>raf(()=>cb(start));
    }""")
    def snap(name):
        page.wait_for_load_state('networkidle')
        page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        if errors:
            raise RuntimeError(str(errors[:2])[:350])
        page.screenshot(path=dest / (name+".png"))
        print(name, flush=True)
    install(page)
    page.goto(url)
    tap(page, 0)
    page.wait_for_function("document.querySelector('#home').offsetWidth===0 || document.querySelector('#desc').textContent.includes('Error al iniciar')")
    if page.locator('#home').is_visible():
        raise RuntimeError(page.inner_text('#desc'))
    snap('ciudad')
    roads = "roads" in sys.argv[3:]
    if not roads:
        tap(page, 10)
        snap('inspeccion')
        tap(page, 10)
    tap(page, 3)
    if not roads:
        snap('carroceria')
    for place, name in [] if roads else [(3, 'dique'), (2, 'parque'), (12, 'sierras')]:
        page.keyboard.press('Escape')
        page.select_option('#destination', str(place))
        page.click('#travel')
        snap(name)
    page.keyboard.press("Escape")
    page.click("#extent")
    plan = page.locator("#cityPlan")
    rect = plan.bounding_box()
    plan.click(position={"x": (400+(-4300-1400)/36)*rect["width"]/800,
                         "y": (250-(4286+1250)/36)*rect["height"]/500})
    page.click("#travel")
    snap("rn226")
    assert "226" in page.locator("body").inner_text()
    browser.close()
