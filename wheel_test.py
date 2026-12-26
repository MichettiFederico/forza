"""Browser integration with a simulated non-standard wheel and an independent shifter."""
from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':500})
 p.set_default_timeout(22000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.add_init_script("""
 const button=()=>({value:0})
 window.wheel={id:'Simulated wheel',index:0,axes:[0,1,-1],buttons:Array.from({length:6},button)}
 window.stick={id:'USB stick',index:1,axes:[],buttons:[button()]}
 window.pads=[wheel,stick]
 Object.defineProperty(navigator,'getGamepads',{value:()=>pads})
 """)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8000/')
 def frames():
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
 def change(expr):
  p.evaluate(expr);frames()
 def drive():
  p.click('[data-race="0"]')
  p.wait_for_function("document.querySelector('#status').textContent.includes('ULTRA')")
 try:
  drive()
  p.keyboard.press("Escape");p.uncheck("[data-option=manual]");p.click("#resume");frames()
  assert p.evaluate('screen3.width===1600 && screen3.height===1000')
  p.keyboard.press('Escape')
  p.select_option('[data-option=quality]','1')
  assert p.evaluate('screen3.width===800')
  p.select_option('[data-option=quality]','3')
  p.click('#devices summary')
  p.wait_for_function("document.querySelector('#wheelState').textContent==='Calibrar'")
  for name,source,peak,rest in [('turn','wheel.axes[0]',1,0),('gas','wheel.axes[1]',-1,1),('brake','wheel.axes[2]',1,-1),('up','wheel.buttons[3].value',1,0),('down','wheel.buttons[4].value',1,0),('g3','stick.buttons[0].value',1,0)]:
   if name=='g3':p.click('#devices details summary')
   p.click('#bind-'+name)
   change(f'{source}={peak}')
   change(f'{source}={rest}')
   assert p.get_attribute('#bind-'+name,'aria-pressed')=='false',name
  change('wheel.axes=[-.5,0,-1]')
  assert 'Giro -48%' in p.inner_text('#metersWheel')
  assert 'Gas 48%' in p.inner_text('#metersWheel')
  change('wheel.axes=[0,1,-1]')
  p.click('#resume');frames()
  change('wheel.buttons[3].value=1')
  assert 'D1' in p.inner_text('#status')
  change('wheel.buttons[3].value=0')
  p.keyboard.press('Escape');p.check('[data-option=manual]');p.click('#resume');frames()
  change('wheel.buttons[3].value=1')
  p.wait_for_function("document.querySelector('#status').textContent.includes('M2')")
  change('wheel.axes[1]=0')
  p.wait_for_function("Number(document.querySelector('#speed').textContent)>4")
  assert 'M2' in p.inner_text('#status')
  change('wheel.buttons[3].value=0;stick.buttons[0].value=1')
  p.wait_for_function("document.querySelector('#status').textContent.includes('M3')")
  change('wheel.axes=[0,1,1]')
  p.wait_for_function("Number(document.querySelector('#speed').textContent)===0")
  change('window.pads=[]')
  assert 'VOLANTE' not in p.inner_text('#status')
  p.keyboard.down('w');p.wait_for_function("Number(document.querySelector('#speed').textContent)>2");p.keyboard.up('w')
  p.reload();drive()
  assert 'VOLANTE' in p.inner_text('#status') and 'M1' in p.inner_text('#status')
  assert not errors
  print('OK: Ultra, calibration, automatic, paddles, H-pattern, pedals, disconnect, keyboard, persistence')
 finally:
  print(errors[:2])
  b.close()
