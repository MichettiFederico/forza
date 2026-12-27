"""Standard Gamepad API stub for deterministic Chromium tests."""
def install(page):
    page.add_init_script("""{
      localStorage.setItem('s40v7:config', JSON.stringify({manual:true, panorama:false,view:0}));
      window.pad={id:'Test pad',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]});
    }""")


def frame(page):
    page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")


def tap(page, index):
    for value in (1, 0):
        page.evaluate("([i,v])=>{pad.buttons[i]={value:v,pressed:!!v}}", [index, value])
        frame(page)
