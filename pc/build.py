"""Build one portable Windows x64 binary using only Python and Go 1.24+."""
import os, subprocess, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
os.chdir(root)
go = os.getenv('GO', 'go')
goroot = Path(subprocess.check_output([go, 'env', 'GOROOT'], text=True).strip())
files = [Path(s) for s in ('index.html','three.min.js','andes.webp','niebla.webp','portada.webp','THREE-LICENSE','JUGAR.md')]
for folder in ('src','assets'):
    files.extend(sorted(p for p in Path(folder).rglob('*') if p.suffix in ('.webp','.js','.png')))
with zipfile.ZipFile('pc/game.zip', 'w') as z:
    for path in files + [goroot / 'LICENSE']:
        name = path.as_posix() if path in files else 'GO-LICENSE'
        data = path.read_bytes()
        if name == 'index.html':
            data = data.replace(b'</html>', b'''<script>
            const heartbeat = () => fetch('./alive',{cache:'no-store'}).catch(()=>{});
            heartbeat();
            setInterval(heartbeat, 15000);
            addEventListener('pagehide', e=>{if (!e.persisted) navigator.sendBeacon('./closed')});
            </script></html>''')
        z.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
Path('download').mkdir(exist_ok=True)
subprocess.run([go, 'build', '-buildvcs=false', '-trimpath', '-ldflags=-s -w -H=windowsgui -buildid=',
                '-o', 'download/Sur40.exe', 'pc/main.go','pc/start_windows.go'],
               env=dict(os.environ, GOOS='windows', GOARCH='amd64', CGO_ENABLED='0'), check=True)
