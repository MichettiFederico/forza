"""Optional offline edition. The site itself requires only an HTTP server."""
import sys, subprocess,shutil
from pathlib import Path
from base64 import b64encode
base=Path(__file__).resolve().parent
out=Path(sys.argv[1] if len(sys.argv)>1 else 'Sur40-v0.7.html')
html=(base/'index.html').read_text(encoding='utf8')
cmd=[shutil.which('esbuild')] if shutil.which('esbuild') else [shutil.which('npx') or 'npx','--yes','esbuild@0.28.2']
js=subprocess.check_output(cmd+['src/core/main.js','--bundle','--format=iife'],cwd=base).decode()
for name in ['three.min.js','paisaje.js','superficies.js']:
 code=(base/name).read_text(encoding='utf8').replace('</script>','<\\/script>')
 html=html.replace('<script src="'+name+'">','<script>'+code)
html=html.replace('<script type="module" src="src/core/main.js">','<script>'+js.replace('</script>','<\\/script>'))
for name in ['andes.png','portada.webp','niebla.webp']:
 html=html.replace(name,'data:image/'+name.split('.')[-1]+';base64,'+b64encode((base/name).read_bytes()).decode())
out.write_text(html.replace('</html>','<!--'+(base/'THREE-LICENSE').read_text(encoding='utf8')+'--></html>'),encoding='utf8')
