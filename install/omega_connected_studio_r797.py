"""R797 same-origin gateway for the original OMEGA7 Windows Studio.

No replacement UI, no new executor, no public listener. Cloud requests use the
fixed canonical TLS origin; local Hub requests use an owner-launched, short-lived
browser lease and never disclose the Hub token. Offline is a separate explicit mode.
"""
from __future__ import annotations

import argparse
import contextlib
import hashlib
import hmac
import http.client
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import socket
import ssl
import stat
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, unquote, parse_qs
import webbrowser

CANONICAL_HOST = "omegav6.jeffdeweyeljefe.workers.dev"
UI_PORT = 4177
HUB_PORT = 8765
MAX_BODY = 16 * 1024 * 1024
MAX_REPLY = 64 * 1024 * 1024
MAX_ASSET = 128 * 1024 * 1024
METHODS = {"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"}
CLOUD_FAMILIES = frozenset("archive chat core-health creation earth execution federation health hybrid intelligence live-state-spine missions orchestrator proof release-evidence restoration route-preview runtime-attestation runtime-now-r154 status swarm system".split())
CLOUD_HEADERS = frozenset("accept content-type authorization range if-none-match if-modified-since cache-control pragma x-omega-session-id x-omega-bridge-id x-omega-bridge-secret x-omega-federation-token x-omega-archive-token x-omega-calculus-revision x-omega-calculus-address x-omega-calculus-orientation x-omega-calculus-frame".split())
RETURN_HEADERS = frozenset("content-type content-encoding content-disposition content-range accept-ranges etag last-modified retry-after allow x-omega-artifact-sha256 x-omega-runtime-successor x-omega-connector-revision x-omega-proof-closure x-omega-durable-execution x-omega-executor-fabric x-omega-sovereign-mission x-omega-control-plane x-omega-core-health x-omega-core-health-state x-omega-agent-version x-omega-agent-sha256 x-omega-canonical-origin x-omega-rcwa-agent-sha256 x-omega-rcwa-worker-sha256".split())
HUB_READS = frozenset("/api/hub/status /api/hub/catalog /api/hub/models /api/hub/job-history".split())
HUB_MUTATIONS = frozenset("/api/hub/jobs /api/hub/events".split())
LEASE_COOKIE = "omega_local_r797"
LEASE_SECONDS = 12 * 3600
MIME = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".wasm":"application/wasm"}

def ordinary(path: Path, directory=False):
    path = path.absolute()
    for p in (path, *path.parents):
        s = p.lstat()
        if stat.S_ISLNK(s.st_mode) or getattr(s,"st_file_attributes",0) & 0x400:
            raise ValueError("REPARSE_PATH_HELD")
    if directory and not path.is_dir(): raise ValueError("DIRECTORY_REQUIRED")
    if not directory and not path.is_file(): raise ValueError("FILE_REQUIRED")
    return path

def safe_path(target):
    if not isinstance(target,str) or len(target)>16384 or not target.startswith("/") or target.startswith("//") or "#" in target or any(ord(c)<32 or ord(c)==127 for c in target):
        raise ValueError("INVALID_TARGET")
    path=urlsplit(target).path
    if re.search(r"%(?:2f|5c|25|00)",path,re.I): raise ValueError("ENCODED_PATH_SEPARATOR")
    path=unquote(path,errors="strict")
    if "\\" in path or ":" in path or any(ord(c)<32 or ord(c)==127 for c in path) or any(p in (".","..") for p in path.split("/")):
        raise ValueError("INVALID_PATH")
    return path

def cloud_allowed(path):
    p=path.split("/")
    return len(p)>=3 and p[1]=="api" and p[2] in CLOUD_FAMILIES and not any(x.lower() in ("admin","internal") for x in p[3:])

def hub_allowed(method,path):
    if method=="GET":
        return path in HUB_READS or bool(re.fullmatch(r"/api/hub/(?:jobs|artifacts(?:/csv)?)/[a-f0-9]{32}",path))
    return method=="POST" and (path in HUB_MUTATIONS or bool(re.fullmatch(r"/api/hub/(?:replay|cancel)/[a-f0-9]{32}",path)))

def exchange(conn,method,target,headers,body):
    with contextlib.closing(conn):
        conn.request(method,target,body=body if body or method in ("POST","PUT","PATCH","DELETE") else None,headers=headers)
        r=conn.getresponse()
        if r.status<200 or r.status>599 or (300<=r.status<400 and r.status!=304):
            raise ValueError("UPSTREAM_STATUS_HELD")
        length=r.getheader("Content-Length")
        if length and int(length)>MAX_REPLY: raise ValueError("UPSTREAM_LENGTH_HELD")
        data=r.read(MAX_REPLY+1)
        if len(data)>MAX_REPLY: raise ValueError("UPSTREAM_LENGTH_HELD")
        return r.status,dict(r.getheaders()),data

def canonical_request(method,target,headers,body):
    return exchange(http.client.HTTPSConnection(CANONICAL_HOST,443,timeout=30,context=ssl.create_default_context()),method,target,headers,body)

def local_request(root,method,target,body):
    p=ordinary(root/".omega"/"hub-r881.token")
    if p.stat().st_size>512: raise ValueError("HUB_TOKEN_HELD")
    token=p.read_text(encoding="utf-8-sig").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{32,256}",token): raise ValueError("HUB_TOKEN_HELD")
    headers={"X-Omega-Local-Token":token,"Accept":"application/json, text/csv, image/svg+xml"}
    if method=="POST": headers["Content-Type"]="application/json"
    return exchange(http.client.HTTPConnection("127.0.0.1",HUB_PORT,timeout=15),method,target,headers,body)

class LaunchLease:
    """One-time owner launch. No browser-stored real token or credential export."""
    def __init__(self):
        self.nonce=secrets.token_urlsafe(32)
        self.secret=secrets.token_urlsafe(32)
        self.activation_deadline=time.monotonic()+120
        self.expiry=0
        self.lock=threading.Lock()
    def activate(self,key):
        with self.lock:
            if not self.nonce or time.monotonic()>self.activation_deadline or not isinstance(key,str) or not re.fullmatch(r"[A-Za-z0-9_-]{32,128}",key) or not hmac.compare_digest(key,self.nonce):
                return None
            self.nonce=None
            self.expiry=time.monotonic()+LEASE_SECONDS
            return self.secret
    def revoke(self):
        with self.lock: self.expiry=0
    def valid(self,cookie):
        matches=[s.strip().partition("=")[2] for s in cookie.split(";") if s.strip().partition("=")[0]==LEASE_COOKIE]
        with self.lock:
            return len(matches)==1 and bool(re.fullmatch(r"[A-Za-z0-9_-]{32,128}",matches[0])) and time.monotonic()<self.expiry and hmac.compare_digest(matches[0],self.secret)

class Gateway(ThreadingHTTPServer):
    daemon_threads=True
    allow_reuse_address=False
    request_queue_size=64
    def __init__(self,dist,root,port=UI_PORT,online=True,cloud=canonical_request,hub=local_request):
        self.dist=ordinary(Path(dist),True)
        ordinary(self.dist/"index.html")
        self.root=ordinary(Path(root),True)
        self.online=online
        self.cloud=cloud
        self.hub=hub
        self.lease=LaunchLease()
        # Cloud/provider work cannot occupy all static/UI or local execution slots.
        self.cloud_slots=threading.BoundedSemaphore(8)
        self.hub_slots=threading.BoundedSemaphore(4)
        self.asset_slots=threading.BoundedSemaphore(16)
        self.all_slots=threading.BoundedSemaphore(40)
        self.stats_lock=threading.Lock()
        self.counts={"cloud_returns":0,"cloud_holds":0,"hub_returns":0,"hub_holds":0,"assets":0}
        super().__init__(("127.0.0.1",port),Handler)
    def server_bind(self):
        if os.name=="nt": self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
        super().server_bind()
    @property
    def origin(self): return "http://127.0.0.1:"+str(self.server_port)
    @property
    def launch_url(self): return self.origin+"/_omega/activate?key="+self.lease.nonce
    def bump(self,key):
        with self.stats_lock: self.counts[key]+=1

class Handler(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.0"
    server_version="OMEGA7-R797"
    sys_version=""
    def setup(self):
        super().setup()
        self.connection.settimeout(35)
    def log_message(self,*args): pass
    def reply(self,status,data=b"",mime="application/json; charset=utf-8",headers=None,remote=False,cache="no-store"):
        self.send_response(status)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control",cache)
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("X-Frame-Options","DENY")
        if remote: self.send_header("Content-Security-Policy","default-src 'none'; sandbox")
        for k,v in (headers or {}).items():
            if k.lower() not in ("content-type","cache-control") and "\r" not in str(v) and "\n" not in str(v): self.send_header(k,str(v))
        self.end_headers()
        if self.command!="HEAD" and status not in (204,304) and data: self.wfile.write(data)
    def fail(self,status,state):
        self.reply(status,json.dumps({"ok":False,"state":state,"canonicalMutation":False},separators=(",",":")).encode())
    def valid_context(self):
        h=self.headers
        return (h.get_all("Host",[])==["127.0.0.1:"+str(self.server.server_port)] and h.get("Origin") in (None,self.server.origin) and h.get("Sec-Fetch-Site") in (None,"none","same-origin") and (self.command in ("GET","HEAD") or h.get("Origin")==self.server.origin))
    def read_body(self):
        if self.headers.get("Transfer-Encoding"): raise ValueError("TRANSFER_ENCODING_HELD")
        fields=self.headers.get_all("Content-Length",[])
        if len(fields)>1: raise ValueError("AMBIGUOUS_LENGTH")
        value=fields[0] if fields else "0"
        if not re.fullmatch(r"[0-9]{1,10}",value): raise ValueError("LENGTH_HELD")
        n=int(value)
        if n>MAX_BODY or (n and self.command in ("GET","HEAD")): raise ValueError("BODY_SIZE_HELD")
        data=self.rfile.read(n)
        if len(data)!=n: raise ValueError("BODY_INCOMPLETE")
        return data
    def return_upstream(self,result):
        status,headers,data=result
        hs={k:v for k,v in headers.items() if k.lower() in RETURN_HEADERS}
        mime=next((v for k,v in hs.items() if k.lower()=="content-type"),"application/octet-stream")
        if "\r" in mime or "\n" in mime: raise ValueError("MIME_HELD")
        self.reply(status,data,mime,hs,remote=True)
    def route(self):
        s=self.server
        if not self.valid_context(): return self.fail(403,"LOCAL_CONTEXT_HELD")
        try: path=safe_path(self.path)
        except (ValueError,UnicodeError): return self.fail(403,"PATH_HELD")
        if self.command not in METHODS: return self.fail(405,"METHOD_HELD")
        if path=="/_omega/activate":
            if self.command!="GET": return self.fail(405,"METHOD_HELD")
            try:
                q=parse_qs(urlsplit(self.path).query,strict_parsing=True,max_num_fields=1)
                key=q["key"][0] if len(q["key"])==1 else ""
            except (ValueError,KeyError): return self.fail(403,"LAUNCH_LEASE_HELD")
            secret=s.lease.activate(key)
            if not secret: return self.fail(403,"LAUNCH_LEASE_HELD")
            return self.reply(303,b"",headers={"Location":"/?omega7=1","Set-Cookie":f"{LEASE_COOKIE}={secret}; HttpOnly; SameSite=Strict; Path=/_omega/hub/; Max-Age={LEASE_SECONDS}"})
        if path=="/_omega/status" and self.command in ("GET","HEAD"):
            with s.stats_lock: counts=dict(s.counts)
            return self.reply(200,json.dumps({"schema":"OMEGA_CONNECTED_STUDIO_R797","cloudMode":"CONNECTED" if s.online else "OFFLINE","requestCounts":counts,"physicalPcAccepted":False,"gpuProven":False},separators=(",",":")).encode())
        if path=="/_omega/hub/disconnect":
            if self.command!="POST" or not s.lease.valid(self.headers.get("Cookie","")): return self.fail(401,"LOCAL_LAUNCH_LEASE_REQUIRED")
            s.lease.revoke()
            return self.reply(200,b'{"ok":true,"state":"LOCAL_SESSION_REVOKED"}',headers={"Set-Cookie":f"{LEASE_COOKIE}=; HttpOnly; SameSite=Strict; Path=/_omega/hub/; Max-Age=0"})
        if path.startswith("/_omega/hub/"):
            target=self.path[len("/_omega/hub"):]
            actual=path[len("/_omega/hub"):]
            if not s.lease.valid(self.headers.get("Cookie","")): return self.fail(401,"LOCAL_LAUNCH_LEASE_REQUIRED")
            if not hub_allowed(self.command,actual): return self.fail(403,"HUB_ROUTE_HELD")
            if not s.hub_slots.acquire(False): return self.fail(503,"HUB_BUSY")
            try:
                data=self.read_body()
                result=s.hub(s.root,self.command,target,data)
                s.bump("hub_returns")
                return self.return_upstream(result)
            except (OSError,ValueError,http.client.HTTPException):
                s.bump("hub_holds")
                return self.fail(503,"HUB_CONNECTION_HELD")
            finally: s.hub_slots.release()
        if path.startswith("/api/"):
            if not cloud_allowed(path): return self.fail(403,"CANONICAL_ROUTE_HELD")
            if not s.online: return self.fail(503,"CLOUD_OFFLINE_SELECTED")
            if not s.cloud_slots.acquire(False): return self.fail(503,"CLOUD_BUSY")
            try:
                data=self.read_body()
                headers={k:v for k,v in self.headers.items() if k.lower() in CLOUD_HEADERS}
                if any(len(v)>8192 or "\r" in v or "\n" in v for v in headers.values()): raise ValueError("HEADER_HELD")
                headers["Accept-Encoding"]="identity"
                result=s.cloud(self.command,self.path,headers,data)
                s.bump("cloud_returns")
                return self.return_upstream(result)
            except (OSError,ValueError,http.client.HTTPException):
                s.bump("cloud_holds")
                return self.fail(503,"CANONICAL_CONNECTION_HELD")
            finally: s.cloud_slots.release()
        if path.startswith(("/api","/_omega","/admin","/internal")): return self.fail(403,"ROUTE_HELD")
        if self.command not in ("GET","HEAD"): return self.fail(405,"STATIC_READ_ONLY")
        if not s.asset_slots.acquire(False): return self.fail(503,"ASSET_BUSY")
        try:
            p=s.dist/(path.lstrip("/") or "index.html")
            if not p.is_file():
                if p.suffix: return self.fail(404,"ASSET_NOT_FOUND")
                p=s.dist/"index.html"
            p=ordinary(p)
            if not p.is_relative_to(s.dist) or p.stat().st_size>MAX_ASSET: return self.fail(403,"ASSET_HELD")
            data=p.read_bytes()
            mime=MIME.get(p.suffix.lower(),mimetypes.guess_type(p.name)[0] or "application/octet-stream")
            # Only content-addressed generated chunks may be cached. HTML, JSON,
            # manifests, evidence, source files and dynamic responses stay no-store.
            headers={}
            cache="no-store"
            if p.parent==s.dist/"assets" and re.fullmatch(r"[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css)",p.name):
                etag='"'+hashlib.sha256(data).hexdigest()+'"'
                headers["ETag"]=etag
                cache="private, max-age=31536000, immutable"
                if self.headers.get("If-None-Match")==etag: return self.reply(304,b"",mime,headers,cache=cache)
            s.bump("assets")
            return self.reply(200,data,mime,headers,cache=cache)
        except (OSError,ValueError): return self.fail(403,"ASSET_HELD")
        finally: s.asset_slots.release()
    def dispatch(self):
        if not self.server.all_slots.acquire(False): return self.fail(503,"LOCAL_BUSY")
        try: self.route()
        except (ConnectionError,OSError,TimeoutError): pass
        finally: self.server.all_slots.release()
    do_GET=do_HEAD=do_POST=do_PUT=do_PATCH=do_DELETE=do_OPTIONS=dispatch

def self_test(server):
    # Actual HTTP through compiled gateway and real local Hub, not a fake return.
    t=threading.Thread(target=server.serve_forever,daemon=True)
    t.start()
    try:
        def get(path,cookie=None):
            headers={"Cookie":cookie} if cookie else {}
            with contextlib.closing(http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=10)) as conn:
                conn.request("GET",path,headers=headers)
                r=conn.getresponse()
                return r.status,dict(r.getheaders()),r.read()
        assert get("/_omega/hub/api/hub/status")[0]==401
        activation="/_omega/activate?key="+server.lease.nonce
        code,h,_=get(activation)
        assert code==303 and h["Location"]=="/?omega7=1"
        cookie=h["Set-Cookie"].split(";",1)[0]
        assert "HttpOnly" in h["Set-Cookie"] and "SameSite=Strict" in h["Set-Cookie"]
        assert get(activation)[0]==403
        code,_,data=get("/_omega/hub/api/hub/status",cookie)
        info=json.loads(data)
        assert code==200 and info["schema"]=="OMEGA_LOCAL_EDGE_HUB_R881" and info["physicalPcAccepted"] is False
        code,_,data=get("/_omega/hub/api/hub/catalog",cookie)
        assert code==200 and "SPHERE_TENSOR_STEP" in json.loads(data)["operations"]
        assert get("/")[2]==(server.dist/"index.html").read_bytes()
        assert get("/api/core-health")[0]==503
        assert get("/_omega/hub/api/hub/admin",cookie)[0]==403
        print("R797 COMPILED GATEWAY PASS: exact Studio bytes, one-time scoped lease, actual authenticated Hub catalog/status, offline refusal",flush=True)
    finally:
        server.shutdown()
        t.join(timeout=5)

def main():
    parser=argparse.ArgumentParser(description="OMEGA7 original Studio, connected local gateway")
    parser.add_argument("--dist",required=True)
    parser.add_argument("--root",required=True)
    parser.add_argument("--port",type=int,default=UI_PORT)
    parser.add_argument("--offline",action="store_true")
    parser.add_argument("--no-browser",action="store_true")
    parser.add_argument("--self-test",action="store_true",help="Prove compiled gateway against an existing authenticated Hub; no cloud actions")
    args=parser.parse_args()
    root=ordinary(Path(args.root),True)
    if root==Path(root.anchor) or (os.name=="nt" and (root.drive.upper()==os.environ.get("SystemDrive","C:").upper() or root.drive.startswith("\\\\"))):
        raise ValueError("APPROVED_NON_SYSTEM_PROJECT_REQUIRED")
    with Gateway(args.dist,root,args.port,not args.offline) as server:
        # Readiness checks the real token-protected Hub. It does not assert PC/GPU admission.
        status,_,data=local_request(root,"GET","/api/hub/status",b"")
        info=json.loads(data)
        if status!=200 or info.get("schema")!="OMEGA_LOCAL_EDGE_HUB_R881" or info.get("physicalPcAccepted") is not False: raise ValueError("AUTHENTICATED_HUB_REQUIRED")
        if args.self_test:
            if not args.offline: raise ValueError("SELF_TEST_REQUIRES_OFFLINE")
            self_test(server)
            return
        print("OMEGA7 connected Studio ready at "+server.origin,flush=True)
        if not args.no_browser:
            threading.Thread(target=lambda:webbrowser.open(server.launch_url,new=1),daemon=True).start()
        try: server.serve_forever(poll_interval=.3)
        except KeyboardInterrupt: pass

if __name__=="__main__": main()
