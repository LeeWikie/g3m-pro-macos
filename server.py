import json,sys,webbrowser,re,threading
lock=threading.Lock()
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer as HTTPServer
from mouse import request,Path
images=json.loads(Path(__file__).with_name("assets").joinpath("images.json").read_text())
host='127.0.0.1:39763'
url='http://'+host
class Handler(BaseHTTPRequestHandler):
    def reply(self,data,mime):
        self.send_response(200)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if self.headers.get('Host')!=host :return self.send_error(404)
        if re.fullmatch(r'/assets/p[0-9]\.png',self.path):
            local=Path(__file__).parent/self.path[1:]
            if local.is_file():return self.reply(local.read_bytes(),'image/png')
            idx=int(self.path[-5])
            self.send_response(302)
            self.send_header('Location',images[idx//2][idx%2])
            self.send_header('Referrer-Policy','no-referrer')
            self.end_headers()
            return
        if self.path in ('/light.css','/tools.js','/material.bundle.js'):
            return self.reply(Path(__file__).with_name(self.path[1:]).read_bytes(),'text/css' if self.path.endswith('css') else 'text/javascript')
        if self.path!='/':return self.send_error(404)
        self.reply(Path(__file__).with_name('index.html').read_bytes(),'text/html')
    def do_POST(self):
        if self.path!='/mouse' or self.headers.get('Host')!=host or self.headers.get('Origin')!=url or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<65536:raise ValueError('无效请求')
            data=json.loads(self.rfile.read(n))
            with lock:result=request(data)
        except Exception as e:result={'error':str(e)}
        self.reply(json.dumps(result).encode(),'application/json')
if __name__=='__main__':
    try: server=HTTPServer(('127.0.0.1',39763),Handler)
    except OSError:
        webbrowser.open(url)
        sys.exit()
    if '--silent' not in sys.argv:webbrowser.open(url)
    server.serve_forever()
