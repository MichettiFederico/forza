"""Run after pc/build.py, using Go on Linux and Playwright Chromium."""
from pathlib import Path
from subprocess import Popen, PIPE, run
import os, sys, tempfile

root = Path(__file__).resolve().parents[1]
os.chdir(root)
assert Path('pc/game.zip').read_bytes() in Path('download/Sur40.exe').read_bytes()
with tempfile.TemporaryDirectory() as tmp:
    exe = Path(tmp)/'qa'
    run([os.getenv('GO','go'), 'build','-o',exe,'pc/main.go','pc/test_linux.go'],check=True)
    proc = Popen([exe], stdout=PIPE, text=True)
    try:
        url = proc.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        run([sys.executable, 'tests/keyboard_test.py', url, '--offline'], check=True, timeout=210)
        assert proc.wait(timeout=25) == 0
        print('OK: embedded archive, local only, automatic shutdown')
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait()
