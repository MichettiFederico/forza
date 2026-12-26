"""Empaqueta los recursos para jugar desde un único HTML, sin servidor."""
from pathlib import Path
from base64 import b64encode
import sys

base=Path(__file__).resolve().parent
s=(base/'index.html').read_text(encoding='utf8')
for name,mime in [('portada.webp','webp'),('andes.png','png'),('niebla.webp','webp')]:
    s=s.replace(name,'data:image/'+mime+';base64,'+b64encode((base/name).read_bytes()).decode())
for name in ('three.min.js','paisaje.js','superficies.js','game.js','cabina.js','interior.js'):
    code=(base/name).read_text(encoding='utf8').replace('</script>','<\\/script>')
    s=s.replace('<script src="'+name+'">','<script>'+code)
s=s.replace('</html>','<!--'+(base/'THREE-LICENSE').read_text(encoding='utf8')+'--></html>')
out=Path(sys.argv[1] if len(sys.argv)>1 else 'Sur40-v0.6.html')
out.write_text(s,encoding='utf8')
