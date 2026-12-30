"""Loopback-only setup for the private Vendus training connector on this Mac."""
import base64
import html
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs
from urllib.request import build_opener, HTTPRedirectHandler, Request

REGISTER = int(os.environ["ROLL_VENDUS_REGISTER"])
STORE = int(os.environ["ROLL_VENDUS_STORE"])
ROOT = Path(__file__).resolve().parent
KEY = ROOT / "training-key"
HOST = "127.0.0.1:3511"
ORIGIN = "http://" + HOST


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def api(key, path, body=None):
    if path.split("/")[0].split("?")[0] not in {"registers", "rooms", "tables", "products", "delivery"}:
        raise ValueError("Operación no disponible")
    if body is not None and path != "delivery/":
        raise ValueError("Operación no disponible")
    headers = {"Authorization": "Basic " + base64.b64encode(key + b":").decode(), "Content-Type": "application/json"}
    req = Request("https://www.vendus.pt/ws/v1.1/" + path,
                  data=json.dumps(body).encode() if body is not None else None, headers=headers)
    with build_opener(NoRedirect()).open(req, timeout=8) as response:
        raw = response.read()
        if body is None:
            return json.loads(raw)
        location = response.headers.get("Location", "").split("?")[0].rstrip("/").split("/")[-1]
        try:
            result = json.loads(raw)
        except (ValueError, UnicodeError):
            result = None
        if isinstance(result, list) and len(result) == 1:
            result = result[0]
        if isinstance(result, dict) and str(result.get("id", "")).isdecimal():
            return result
        return {"id": location} if location.isdecimal() else {}



def training(key):
    reg = api(key, f"registers/{REGISTER}")
    if str(reg.get("id")) != str(REGISTER) or str(reg.get("store_id")) != str(STORE) or str(reg.get("mode")).lower() not in ("training", "formation", "formacao", "formação", "test", "tests"):
        raise ValueError("Caja fuera de formación")


class Setup(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def page(self, message="", done=False):
        if self.headers.get("Host") != HOST or self.path != "/":
            self.send_error(404)
            return
        form = "" if done else '<form method="post"><label>Clave API de Vendus <input type="password" name="key" required autocomplete="off"></label> <button>Verificar y guardar</button></form>'
        body = ('<!doctype html><html lang="es"><meta charset="utf-8"><title>The Roll · Formación</title><style>body{color:#f3e7d0;background:#191511;font:18px system-ui;max-width:34rem;margin:10vh auto;padding:24px}input,button{padding:12px;border-radius:20px;margin-top:12px}button{background:#e2bf85}</style><h1>The Roll · Formación</h1><p>'+html.escape(message or "Guarda la clave una vez en el Llavero de este Mac para conectar las mesas de prueba.")+'</p>'+form+'</html>').encode()
        self.send_response(200)
        for k,v in {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'","Referrer-Policy":"same-origin"}.items():
            self.send_header(k,v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.page()

    def do_POST(self):
        if self.path != "/" or self.headers.get("Host") != HOST or self.headers.get("Origin") != ORIGIN:
            self.send_error(403)
            return
        length = int(self.headers.get("Content-Length", 0))
        if not 0 < length < 2048:
            self.send_error(400)
            return
        try:
            key = parse_qs(self.rfile.read(length).decode())["key"][0].strip().encode()
            training(key)
        except HTTPError as exc:
            self.page("Vendus rechazó la clave API (401)." if exc.code == 401 else f"Vendus respondió HTTP {exc.code} al consultar la caja.")
            return
        except (URLError, TimeoutError):
            self.page("No se pudo conectar con Vendus. Comprueba la conexión del Mac y vuelve a intentarlo.")
            return
        except ValueError:
            self.page("No se pudo confirmar la caja de The Roll en modo formación.")
            return
        try:
            subprocess.run([KEY,"save"],input=key,check=True)
        except (OSError, subprocess.CalledProcessError):
            self.page("La caja está en formación, pero el Mac no pudo guardar la clave en el Llavero.")
            return
        self.page("Clave verificada y guardada. Puedes cerrar esta página.", True)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",3511),Setup).serve_forever()
