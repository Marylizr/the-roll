"""Start a private single-process Next demo using Pillow and reportlab."""
import argparse, base64, io, json, os, secrets, subprocess, tempfile
from pathlib import Path
from ipaddress import ip_address
from PIL import Image, ImageDraw
from reportlab.graphics.barcode import qrencoder

def qr(url):
    code = qrencoder.QRCode(None, qrencoder.QRErrorCorrectLevel.M)
    code.addData(url)
    code.make()
    size = code.getModuleCount()
    image = Image.new('1', ((size + 8)*6,)*2, 1)
    draw = ImageDraw.Draw(image)
    for row in range(size):
        for col in range(size):
            if code.isDark(row,col):
                x,y = (col+4)*6,(row+4)*6
                draw.rectangle((x,y,x+5,y+5), fill=0)
    out=io.BytesIO()
    image.save(out,format='PNG')
    return 'data:image/png;base64,'+base64.b64encode(out.getvalue()).decode()

if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('--host',default='127.0.0.1')
    args.add_argument('--port',type=int,default=3500)
    opts=args.parse_args()
    addr=ip_address(opts.host)
    if addr.version!=4 or not addr.is_private or addr.is_unspecified:
        args.error('Use a private IPv4 address')
    origin=f'http://{addr}:{opts.port}'
    tables={str(i):secrets.token_urlsafe(20) for i in range(1,13)}
    staff=secrets.token_urlsafe(24)
    links={i:f'{origin}/table/{i}?room={token}' for i,token in tables.items()}
    with tempfile.TemporaryDirectory() as folder:
        path=Path(folder)/'room.json'
        path.write_text(json.dumps(dict(staff=staff,tables=tables,links=links,qrs={i:qr(u) for i,u in links.items()})))
        print(f'{origin}/table?lang=es&room={staff}',flush=True)
        print(f'{origin}/service?lang=es&room={staff}',flush=True)
        subprocess.run(['npm','run','start','--','-H',str(addr),'-p',str(opts.port)],cwd=Path(__file__).resolve().parents[1],env={**os.environ,'ROLL_LOCAL_ROOM':str(path)},check=True)
