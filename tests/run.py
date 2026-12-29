"""Run browser checks on a temporary local server."""
import argparse, subprocess, sys, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

root = Path(__file__).resolve().parents[1]
class Silent(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(root))
    def log_message(self, *args):
        pass

parser = argparse.ArgumentParser()
parser.add_argument("suite", nargs="?", choices=["roads", "exterior", "bodywork", "transmission", "start", "keyboard", "smoke", "wheel", "screens", "cabin", "waypoint", "all"], default="all")
suite = parser.parse_args().suite
with ThreadingHTTPServer(("127.0.0.1", 0), Silent) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    try:
        for name in (["transmission", "start", "keyboard", "smoke", "wheel", "screens"] if suite=="all" else [suite]):
            if name == "roads":
                subprocess.run([sys.executable, root/"tests/screens.py", url,
                                root/"artifacts", "roads"], check=True, timeout=240)
                continue
            capture = name in ("screens","cabin","waypoint","exterior","bodywork")
            script = name+".py" if capture else name+"_test.py"
            subprocess.run([sys.executable, root/"tests"/script, url,
                            *([root/"artifacts"] if capture else [])], check=True, timeout=300)
    finally:
        server.shutdown()
