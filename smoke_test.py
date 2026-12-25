import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':1100,'height':640})
    errors=[]
    p.on('pageerror',lambda error: errors.append(str(error)))
    p.goto(pathlib.Path('index.html').resolve().as_uri())
    p.locator('[data-race="1"]').click()
    p.wait_for_function('window.THREE && document.getElementById("meters").textContent.length>0',timeout=12000)
    p.wait_for_function('foliage.visible')
    p.screenshot(path='sur40-test.png')
    print(p.evaluate('[renderer.info.render.calls,renderer.info.render.triangles]'),flush=True)
    def run(n,buttons):
        return p.evaluate("""([n,buttons])=>{keys=buttons;for(let j=0;j<n&&!done;j++)step(1/120);keys={};return [v,roll,s,time,done,paused,splits.length]}""",[n,buttons])
    initial=run(500,{"KeyW":True})
    turn=run(40,{"KeyW":True,"KeyD":True})
    brake=run(200,{"Space":True})
    p.evaluate("reset();s=200;recover()")
    reverse=run(120,{"KeyS":True})
    p.evaluate("reset()")
    result=run(120000,{"KeyW":True})
    print(initial,turn,brake,reverse,result,flush=True)
    assert result[4:]==[True,True,5] and brake[0]<initial[0] and turn[1]!=0 and reverse[0]<0
    assert p.evaluate("pause();s===0&&v===0&&time===0&&splits.length===0&&bestSplits.length===5")
    for key in ['g','c','c','Escape']:
        p.keyboard.press(key)
    assert p.evaluate('paused&&quality===1&&view===2')
    p.keyboard.press('Escape')
    p.keyboard.down('w');p.wait_for_timeout(1300);p.keyboard.up('w')
    assert p.evaluate('!paused&&v>0')
    p.keyboard.press('Escape')
    p.locator('#back').click()
    p.locator('[data-race="0"]').click()
    assert p.evaluate('race===0&&!home')
    duel=run(90000,{"KeyW":True})
    assert duel[4:]==[True,True,5]
    print("Duelo",duel,p.evaluate('[foe,foeFinish,collisions]'))
    assert p.evaluate('Number(localStorage.sur40)===record && record===bestSplits[4]')
    p.locator('#back').click()
    p.locator('[data-race="2"]').click()
    assert p.evaluate('race===2&&document.getElementById("clock").hidden')
    tour=run(90000,{"KeyW":True})
    assert tour[4:]==[True,True,5]
    assert p.evaluate('Number(localStorage.sur40)===record && record===bestSplits[4]')
    print("Paseo",tour)
    p.locator('#resume').click()
    p.keyboard.press('l')
    assert p.evaluate('!guide&&time===0&&!done&&!paused')
    assert not errors,errors
    print('OK')
    b.close()
