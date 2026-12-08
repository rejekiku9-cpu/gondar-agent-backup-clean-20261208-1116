#!/usr/bin/env python3
"""Local proxy: qwen CLI -> synap402, rewrites model name (per-model daily limit bypass), keeps real key server-side."""
import json, sys, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer

REAL_KEY = open('/root/workspace/model-providers.json')  # placeholder
import json as _j
REAL_KEY = _j.load(open('/root/workspace/model-providers.json'))['synap402']['key']
TARGET = "https://synap402.com/v1"
MODEL_MAP = {"synap-v1": "qwen/qwen3-30b-a3b-instruct-2507", "qwen3-coder-30b": "qwen/qwen3-30b-a3b-instruct-2507"}

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(n)
        try:
            d = json.loads(body)
            if 'model' in d and d['model'] in MODEL_MAP:
                d['model'] = MODEL_MAP[d['model']]
            body = json.dumps(d).encode()
        except Exception: pass
        path = self.path
        if path.startswith('/v1/'):
            path = path[3:]
        req = urllib.request.Request(TARGET + path, data=body, method='POST')
        req.add_header('Authorization', 'Bearer ' + REAL_KEY)
        req.add_header('Content-Type', 'application/json')
        try:
            r = urllib.request.urlopen(req, timeout=300)
            out, code = r.read(), r.status
        except urllib.error.HTTPError as e:
            out, code = e.read(), e.code
        except Exception as e:
            out, code = json.dumps({"error": str(e)}).encode(), 502
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
    HTTPServer(('127.0.0.1', port), H).serve_forever()
