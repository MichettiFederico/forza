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
    for track, name in [("Tandil · Ciudad","ciudad"),("Dique del Fuerte","dique"),
                        ("Tandil · Sierras","sierras"),("Valle Abierto","valle")]:
        page.goto(url)
        page.get_by_role("button", name=track, exact=True).click()
        page.click('[data-race="0"]')
        page.wait_for_function("document.querySelector('#home').offsetWidth===0 || document.querySelector('#desc').innerText.includes('Error al iniciar')")
        if errors:
            raise RuntimeError(str(errors[:2])[:350])
        snap(name)
        if name == 'ciudad':
            page.keyboard.press('i')
            snap('inspeccion')
            page.keyboard.press('i')
            page.keyboard.press('v')
            snap('carroceria')
            page.keyboard.press('v')
    browser.close()
