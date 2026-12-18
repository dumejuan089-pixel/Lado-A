import http.server, json, sys
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        n=int(self.headers.get('Content-Length',0)); b=self.rfile.read(n).decode()
        open(sys.argv[2],'a').write(self.path+' '+b[:300]+'\n')
        r={'id':'111_222','post_id':'111_222'}
        self.send_response(200); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(json.dumps(r).encode())
    do_GET=do_POST
    def log_message(self,*a): pass
http.server.HTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
