"""Ephemeral browser-test runner: actual Hub + gateway, no external cloud traffic."""
import contextlib
import http.client
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time

repo=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(repo/"install"))
from omega_connected_studio_r797 import Gateway, local_request

with tempfile.TemporaryDirectory(prefix="omega-r797-") as name:
    root=Path(name).resolve()
    (root/'project-input.csv').write_text('name,value\nalpha,12\nbeta,24\ngamma,36\n',encoding='utf-8')
    hub=subprocess.Popen([sys.executable,"-B",str(repo/"tools/omega_local_hub_r881.py"),"--root",str(root),"--port","8765"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            if hub.poll() is not None:raise RuntimeError("R797 actual Hub exited")
            try:
                status,_,body=local_request(root,"GET","/api/hub/status",b"")
                if status==200 and json.loads(body).get("schema")=="OMEGA_LOCAL_EDGE_HUB_R881":break
            except (OSError,ValueError,http.client.HTTPException):pass
            time.sleep(.1)
        else:raise RuntimeError("R797 actual Hub unavailable")
        with Gateway(repo/"dist",root,port=4177,online=False) as gateway:
            thread=threading.Thread(target=gateway.serve_forever,daemon=True)
            thread.start()
            try:
                print(gateway.launch_url,flush=True)
                sys.stdin.read()
            finally:
                gateway.shutdown()
                thread.join(5)
    finally:
        if hub.poll() is None:
            hub.terminate()
            try:hub.wait(timeout=10)
            except subprocess.TimeoutExpired:hub.kill();hub.wait()
