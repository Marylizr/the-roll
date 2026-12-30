"""One private polling worker for all QR tables. No billing operations."""
import base64
import importlib.util
import json
import os
import re
import sqlite3
import subprocess
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(os.environ["ROLL_TRAINING_DIR"])
spec = importlib.util.spec_from_file_location("access", Path(__file__).with_name("training-access.py"))
access = importlib.util.module_from_spec(spec)
spec.loader.exec_module(access)
ROOM = int(os.environ["ROLL_VENDUS_ROOM"])
STAGES = ("received", "preparing", "ready", "served")
MAPPING = {"received":"received","cooking":"preparing","pending":"preparing",
           "waiting_to_delivery":"ready","delivered":"ready"}
PREVIOUS = {"surf-and-turf-roll":"ROLL-TEST-SURF-TURF","sashimi-special":"ROLL-TEST-SASHIMI"}
config = json.loads((ROOT / "room.json").read_text())
server = config["origin"] + "/api/table-session"


def shared(body=None):
    req = Request(server, data=json.dumps(body).encode() if body else None, headers={
        "Authorization":"Bearer "+config["staff"], "Content-Type":"application/json",
        "x-training-worker":config["worker"]})
    with urlopen(req, timeout=6) as res:
        return json.load(res)


def listing(key, path, **params):
    try:
        value = access.api(key, path + "/?" + urlencode(params))
    except HTTPError as exc:
        if exc.code == 404:
            return []
        raise
    return value if isinstance(value,list) else [value]


def table_map(key):
    rooms = listing(key,"rooms",store_id=access.STORE)
    if not any(str(r.get("id"))==str(ROOM) and str(r.get("store_id"))==str(access.STORE) for r in rooms):
        raise ValueError("Sala de formación no disponible")
    mapped = {}
    for table in listing(key,"tables",parent=ROOM):
        name = re.fullmatch(r"Mesa\s+0*(\d+)", str(table.get("title","")),re.I)
        if name and str(table.get("parent",ROOM))==str(ROOM):
            n=name[1]
            if n in mapped: raise ValueError("Mesa duplicada")
            mapped[n]=int(table["id"])
    return mapped


def catalogue(key):
    result = {}
    for dish in json.loads((ROOT / "menu.json").read_text()):
        ref = PREVIOUS.get(dish["id"], "ROLL-TEST-"+dish["id"].upper())
        matches=[p for p in listing(key,"products",reference=ref,store_id=access.STORE) if p.get("reference")==ref]
        if len(matches)>1: raise ValueError("Producto de formación ambiguo")
        item={"text":dish["name"]}
        if matches:
            item.update(id=int(matches[0]["id"]),reference=ref)
        result[dish["id"]]=item
    return result


def health(tables, notice):
    path=ROOT/"health.json"
    temp=path.with_suffix(".new")
    temp.write_text(json.dumps({"time":int(time.time()*1000),"tables":list(tables),"status":notice}))
    temp.replace(path)


def work_round(key, db, table, remote_table, order, products):
    oid=order["id"]
    ref="ROLL-F-"+oid
    existing=db.execute("select ticket, finished from rounds where round_id=?", (oid,)).fetchone()
    if existing and existing[1]: return
    if existing is None:
        items=[]
        for line in order["items"]:
            item=products[line["id"]]
            items.append({**item,"qty":line["qty"],"notes":line.get("note",""),"price":0})
        access.training(key)
        with db:
            db.execute("insert into rounds(round_id) values(?)",(oid,))
        result=access.api(key,"delivery/",{"table_id":remote_table,"type":"table","source":"api","status":"received",
                    "order_id":oid,"reference":ref,"items":items})
        ticket=result.get("id") if isinstance(result,dict) else None
    else:
        ticket=existing[0]
    if not ticket:
        candidates=set()
        for field,value in (("order_id",oid),("reference",ref)):
            for row in listing(key,"delivery",**{field:value}):
                if str(row.get(field))==value and str(row.get("id","")).isdecimal(): candidates.add(int(row["id"]))
            if candidates: break
        if len(candidates)!=1: return
        ticket=candidates.pop()
    if not existing or existing[0] != int(ticket):
        with db:
            db.execute("update rounds set ticket=? where round_id=?",(int(ticket),oid))
    remote=access.api(key,f"delivery/{int(ticket)}")
    if str(remote.get("id"))!=str(ticket): raise ValueError("Identidad del pedido")
    nested=remote.get("table")
    for value in (remote.get("table_id"),nested.get("id") if isinstance(nested,dict) else None):
        if value not in (0,"0","",None) and str(value)!=str(remote_table): raise ValueError("Mesa distinta")
    stage=remote.get("status")
    if stage not in MAPPING: return
    for field, expected in (("order_id", oid), ("reference", ref)):
        # Vendus returns numeric zero for a missing delivery reference.
        # Only accept that sentinel when its order_id identifies this exact round.
        if field == "reference" and remote.get(field) in (0, "0") and remote.get("order_id") == oid:
            continue
        if remote.get(field) not in (None, "", expected):
            raise ValueError("Referencia de pedido distinta")
    if not order.get("kitchenConfirmed"):
        shared({"name":"confirmKitchen","args":[table,oid],"key":"kitchen-confirm-"+oid})
    target=STAGES.index(MAPPING[stage])
    for step in range(STAGES.index(order["status"]),target):
        shared({"name":"advanceOrder","args":[table,oid,STAGES[step]],"key":f"vendus-{oid}-{step}"})
    if stage=="delivered":
        with db: db.execute("update rounds set finished=1 where round_id=?",(oid,))


def main():
    db=sqlite3.connect(ROOT/"rounds.sqlite")
    db.execute("create table if not exists rounds(round_id text primary key, ticket integer unique, finished integer default 0)")
    key=None
    checked=0
    tables={}
    products={}
    while True:
        try:
            if key is None:
                saved=subprocess.run([ROOT/"training-key","read"],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
                if saved.returncode or not saved.stdout:
                    health([], "Pendiente de conectar Vendus");time.sleep(5);continue
                key=saved.stdout
            if time.monotonic()-checked>30 or not checked:
                access.training(key)
                tables=table_map(key)
                if not products: products=catalogue(key)
                checked=time.monotonic()
            health(tables, "Formación")
            for table,tab in shared()["tables"].items():
                if table not in tables: continue
                for order in tab["orders"]:
                    if order["status"]=="served": continue
                    try: work_round(key,db,table,tables[table],order,products)
                    except HTTPError as exc:
                        if exc.code in (401,403): raise
                        print("Seguimiento",table,order["id"],"HTTP",exc.code,flush=True)
                    except (TimeoutError,URLError,ValueError) as exc:
                        print("Seguimiento",table,order["id"],type(exc).__name__,flush=True)
        except Exception as exc:
            health([], "Pendiente de verificar formación")
            print("Conexión",type(exc).__name__,getattr(exc,"code",""),flush=True)
            key=None; checked=0
            time.sleep(3)
        time.sleep(1.5)


if __name__=="__main__":
    main()
