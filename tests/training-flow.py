"""Exercise the compiled Next server with an isolated training fixture. Run from repository root."""
import os, subprocess,tempfile,time,json,uuid,socket
from urllib.request import urlopen,Request
from urllib.error import HTTPError,URLError
from pathlib import Path
with tempfile.TemporaryDirectory() as work:
 p=Path(work)
 with socket.socket() as sock:
  sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
 origin=f'http://127.0.0.1:{port}'; api=origin+'/api/table-session'
 config=dict(training=True,staff='staff',worker='fixture-worker',tables={'4':'four','5':'five'},healthFile=str(p/'health'),stateFile=str(p/'state'),origin=origin)
 (p/'health').write_text(json.dumps({'time':time.time()*1000,'tables':['4','5']}));(p/'room').write_text(json.dumps(config))
 proc=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',str(port)],env={**os.environ,'ROLL_LOCAL_ROOM':str(p/'room')},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 def call(auth=None,name=None,args=None,key=None,worker=None,expected=200):
  headers={'Content-Type':'application/json'}
  if auth:headers['Authorization']='Bearer '+auth
  if worker:headers['x-training-worker']=worker
  data=json.dumps(dict(name=name,args=args,key=key or uuid.uuid4().hex)).encode() if name else None
  try:
   with urlopen(Request(api,data=data,headers=headers)) as res: status=res.status; raw=res.read()
  except HTTPError as exc:status=exc.code;raw=exc.read()
  assert status==expected,(name,status,expected)
  return json.loads(raw) if raw else {}
 try:
  for i in range(100):
   try:call(expected=403);break
   except URLError:time.sleep(.12)
  call('five','openTable',['4'],expected=403)
  state=call('four','openTable',['4']);sid=state['tables']['4']['sessionId']
  def send(q,key):
   return call('four','sendRound',['4',[{'id':'surf-and-turf-roll','qty':q,'price':0}],sid],key)
  one=send(2,'first')['tables']['4']['orders'][0];assert one['items'][0]['price']>0
  send(2,'first'); assert len(send(1,'second')['tables']['4']['orders'])==2
  call('four','confirmKitchen',['4',one['id']],expected=403)
  call('staff','confirmKitchen',['4',one['id']],expected=403)
  call('staff','confirmKitchen',['4',one['id']],worker='fixture-worker')
  for stage in ['received','preparing','ready']:
   args=['4',one['id'],stage]
   call('four','advanceOrder',args,expected=403)
   if stage!='ready':call('staff','advanceOrder',args,expected=403)
   result=call('staff','advanceOrder',args,worker='fixture-worker' if stage!='ready' else None)
  orders=result['tables']['4']['orders'];assert [o['status'] for o in orders]==['served','received'];assert orders[0]['kitchenConfirmed']
  assert not call('five')['tables']
  call('four','requestCash',['4',sid],expected=403);call('four','payOnline',['4',sid],expected=403)
  print('PASS: permissions, two rounds, retry, kitchen confirmation, preparation, ready, service, prices and payment boundaries.')
 finally:
  proc.terminate();proc.wait()
