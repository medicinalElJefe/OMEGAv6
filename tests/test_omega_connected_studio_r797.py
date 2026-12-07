import concurrent.futures
import contextlib
import hashlib
import http.client
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"install"))
import omega_connected_studio_r797 as gateway

class GatewayTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.root=Path(self.tmp.name).resolve()
        self.dist=self.root/"dist";self.dist.mkdir()
        (self.dist/"assets").mkdir()
        (self.dist/"index.html").write_bytes(b"<html>OMEGA original fixture</html>")
        (self.dist/"assets"/"entry-AbCd1234.js").write_bytes(b"export const field=20736;")
        (self.dist/"receipt.json").write_bytes(b'{"authority":"fixture"}')
        self.calls=[]
        self.cloud_entered=threading.Event()
        self.cloud_release=threading.Event()
        self.cloud_count=0
        self.lock=threading.Lock()
        def cloud(method,target,headers,body):
            self.calls.append(("cloud",method,target,{k.lower():v for k,v in headers.items()},body))
            if "slow=1" in target:
                with self.lock:
                    self.cloud_count+=1
                    if self.cloud_count==8:self.cloud_entered.set()
                if not self.cloud_release.wait(10):raise TimeoutError()
            if "fail=1" in target:raise OSError("fixture upstream unavailable")
            return 202 if method=="POST" else 200,{"Content-Type":"application/json","X-Omega-Proof-Closure":"R141","Set-Cookie":"upstream=held","X-Omega-Local-Token":"not-for-browser"},b'{"state":"fixture-return"}'
        def hub(root,method,target,body):
            self.calls.append(("hub",method,target,root,body))
            if "artifacts" in target:
                data=b"verified CSV fixture"
                return 200,{"Content-Type":"text/csv","X-Omega-Artifact-Sha256":hashlib.sha256(data).hexdigest()},data
            return 200,{"Content-Type":"application/json"},b'{"schema":"OMEGA_LOCAL_EDGE_HUB_R881","physicalPcAccepted":false}'
        self.server=gateway.Gateway(self.dist,self.root,port=0,cloud=cloud,hub=hub)
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
        self.origin=self.server.origin
    def tearDown(self):
        self.cloud_release.set()
        self.server.shutdown();self.thread.join(5);self.server.server_close();self.tmp.cleanup()
    def request(self,path,method="GET",headers=None,body=None):
        with contextlib.closing(http.client.HTTPConnection("127.0.0.1",self.server.server_port,timeout=15)) as c:
            c.request(method,path,body=body,headers=headers or {})
            r=c.getresponse()
            return r.status,{k.lower():v for k,v in r.getheaders()},r.read()
    def lease(self):
        path="/_omega/activate?key="+self.server.lease.nonce
        code,h,_=self.request(path)
        self.assertEqual(code,303);self.assertEqual(h["location"],"/?omega7=1")
        self.assertIn("HttpOnly",h["set-cookie"]);self.assertIn("SameSite=Strict",h["set-cookie"])
        self.assertNotIn(self.server.lease.secret,h["location"])
        self.assertEqual(self.request(path)[0],403)
        return h["set-cookie"].split(";",1)[0]
    def test_original_bytes_and_immutable_chunks(self):
        self.assertEqual(self.request("/?omega7=1")[2],(self.dist/"index.html").read_bytes())
        code,h,data=self.request("/assets/entry-AbCd1234.js")
        self.assertEqual(code,200);self.assertIn("immutable",h["cache-control"])
        self.assertEqual(h["etag"],'"'+hashlib.sha256(data).hexdigest()+'"')
        self.assertEqual(self.request("/assets/entry-AbCd1234.js",headers={"If-None-Match":h["etag"]})[0],304)
        self.assertEqual(self.request("/receipt.json")[1]["cache-control"],"no-store")
        self.assertEqual(self.request("/assets/missing.js")[0],404)
    def test_scope_and_one_time_lease(self):
        route="/_omega/hub/api/hub/status"
        self.assertEqual(self.request(route)[0],401)
        self.assertEqual(self.request("/_omega/activate?key=wrong")[0],403)
        cookie=self.lease()
        self.assertEqual(self.request(route,headers={"Cookie":cookie})[0],200)
        self.assertEqual(self.request("/_omega/hub/api/hub/jobs",headers={"Cookie":cookie})[0],403)
        self.assertEqual(self.request("/_omega/hub/api/hub/admin",headers={"Cookie":cookie})[0],403)
        self.assertEqual(self.request("/api/hub/status",headers={"Cookie":cookie})[0],403)
        self.assertEqual(self.request(route,headers={"Cookie":cookie,"Origin":"https://other.example"})[0],403)
        self.assertEqual(self.request(route,headers={"Cookie":cookie,"Sec-Fetch-Site":"same-site"})[0],403)
        self.assertEqual(self.request("/_omega/hub/disconnect","POST",{"Cookie":cookie,"Origin":self.origin},b"")[0],200)
        self.assertEqual(self.request(route,headers={"Cookie":cookie})[0],401)
    def test_hub_explicit_post_and_binary_receipt(self):
        cookie=self.lease()
        path="/_omega/hub/api/hub/jobs"
        body=b'{"operation":"SPHERE_TENSOR_STEP","args":{}}'
        self.assertEqual(self.request(path,"POST",{"Cookie":cookie},body)[0],403)
        self.assertEqual(self.request(path,"POST",{"Cookie":cookie,"Origin":self.origin},body)[0],200)
        self.assertEqual(self.calls[-1],("hub","POST","/api/hub/jobs",self.root,body))
        self.assertEqual(self.request("/_omega/hub/api/hub/artifacts/csv/"+"a"*32,headers={"Cookie":cookie})[1]["x-omega-artifact-sha256"],hashlib.sha256(b"verified CSV fixture").hexdigest())
    def test_cloud_header_separation_and_no_synthetic_success(self):
        cookie=self.lease()
        body=b'{"text":"bounded fixture"}'
        code,h,data=self.request("/api/chat","POST",{"Origin":self.origin,"Cookie":cookie,"X-Omega-Local-Token":"local-only","X-Omega-Bridge-Secret":"existing-bridge","Content-Type":"application/json"},body)
        self.assertEqual(code,202);self.assertEqual(data,b'{"state":"fixture-return"}')
        self.assertEqual(h["x-omega-proof-closure"],"R141")
        self.assertNotIn("set-cookie",h);self.assertNotIn("x-omega-local-token",h)
        _,_,_,headers,forwarded=self.calls[-1]
        self.assertEqual(headers["x-omega-bridge-secret"],"existing-bridge")
        self.assertNotIn("x-omega-local-token",headers);self.assertNotIn("cookie",headers);self.assertEqual(forwarded,body)
        self.assertEqual(self.request("/api/core-health?fail=1")[0],503)
        self.server.online=False
        before=len(self.calls);self.assertEqual(self.request("/api/core-health")[0],503);self.assertEqual(len(self.calls),before)
    def test_cloud_pressure_does_not_starve_local_assets_or_hub(self):
        cookie=self.lease()
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            calls=[pool.submit(self.request,"/api/core-health?slow=1") for _ in range(8)]
            try:
                self.assertTrue(self.cloud_entered.wait(8))
                self.assertEqual(self.request("/api/core-health")[0],503)
                self.assertEqual(self.request("/assets/entry-AbCd1234.js")[0],200)
                self.assertEqual(self.request("/_omega/hub/api/hub/status",headers={"Cookie":cookie})[0],200)
            finally:self.cloud_release.set()
            self.assertTrue(all(f.result()[0]==200 for f in calls))
    def test_refuses_confused_origin_and_path(self):
        for path in ("/../receipt.json","/%2e%2e/receipt.json","/api/earth/%2fsecret","/api/internal","/api/system/admin"):
            self.assertEqual(self.request(path)[0],403,path)
        self.assertEqual(self.request("/",headers={"Host":"evil.example"})[0],403)
        self.assertEqual(self.request("/api/chat","POST",{"Origin":"http://127.0.0.1:1"},b"{}")[0],403)

if __name__=="__main__":unittest.main()
