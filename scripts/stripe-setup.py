from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import subprocess,urllib.parse,urllib.request,json,os
from pathlib import Path
KEY=Path(__file__).resolve().with_name('stripe-training-key')
ACCOUNT=os.environ['ROLL_STRIPE_TEST_ACCOUNT']
class Setup(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def page(self,msg):
  body=('<html lang="es"><meta charset=utf-8><title>The Roll · Stripe de prueba</title><style>body{max-width:34rem;margin:10vh auto;background:#191511;color:#f1ddbd;font:18px system-ui}input,button{padding:10px;border-radius:20px}</style><h1>Stripe de prueba · The Roll</h1><p>'+msg+'</p><form method="post"><label>Clave secreta de prueba <input name="key" type="password" required autocomplete="off"></label> <button>Conectar</button></form></html>').encode()
  self.send_response(200);self.send_header('Cache-Control','no-store');self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");self.end_headers();self.wfile.write(body)
 def do_GET(self):
  if self.headers.get('Host')!='127.0.0.1:3512' or self.path!='/':return self.send_error(404)
  self.page('Guarda la clave de la cuenta de prueba configurada en el Llavero de este Mac.')
 def do_POST(self):
  if self.path!='/' or self.headers.get('Origin')!='http://127.0.0.1:3512' or self.headers.get('Host')!='127.0.0.1:3512':return self.send_error(403)
  try:
   n=int(self.headers['Content-Length'])
   if not 0<n<1024:return self.send_error(400)
   key=urllib.parse.parse_qs(self.rfile.read(n).decode())['key'][0].strip()
   if not key.startswith(('sk_test_','rk_test_')):return self.page('Se requiere una clave de prueba.')
   data=json.load(urllib.request.urlopen(urllib.request.Request('https://api.stripe.com/v1/account',headers={'Authorization':'Bearer '+key}),timeout=10))
   if data.get('id')!=ACCOUNT:return self.page('Esta clave pertenece a otra cuenta.')
   subprocess.run([KEY,'save'],input=key.encode(),check=True)
  except Exception:return self.page('No se pudo verificar la cuenta o guardar la clave.')
  self.page('Conexión de prueba guardada.')
ThreadingHTTPServer(('127.0.0.1',3512),Setup).serve_forever()
