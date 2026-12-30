import {syncKitchen} from "@/lib/cloudKitchen";
import {cloudConfig,loadRoom,saveRoom} from "@/lib/cloudTables";
import {beginCheckout,syncCheckout,checkoutOwner} from "@/lib/stripeTraining";
import {readFileSync,writeFileSync,existsSync,renameSync} from "node:fs";
import {tableActions} from "@/lib/tableRules";
import {MENU_GROUPS} from "@/lib/cartStoreCatalog";
import {TABLE_IDS} from "@/lib/tableIds";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const catalog=new Set(MENU_GROUPS.flatMap(([, , items])=>items.map(item=>item.id)));
const guest=new Set(["openTable","sendRound","requestHelp","payOnline","requestCash"]);
const staff=new Set([...guest,"advanceOrder","clearHelp","confirmCash","resetTable","setGuestCount"]);
let roomConfig;
async function context(req){
  const path=process.env.ROLL_LOCAL_ROOM;
  if(!path && !process.env.ROLL_ROOM_SECRET)return null;
  const token=/^Bearer (\S+)$/.exec(req.headers.get("authorization") || "")?.[1];
  if(!token)return null;
  const config=roomConfig ??= (path ? JSON.parse(readFileSync(path,"utf8")) : cloudConfig());
  const scope=token===config.staff?"staff":TABLE_IDS.find(id=>config.tables[id]===token);
  if(!scope)return null;
  if(config.cloud)return loadRoom(config,scope);
  let db=globalThis.__rollShared;
  if(!db){
    const saved=config.stateFile && existsSync(config.stateFile)?JSON.parse(readFileSync(config.stateFile,"utf8")):{};
    db=globalThis.__rollShared={tables:saved.tables??{},revision:saved.revision??0,seen:new Map(saved.seen),soldOut:new Set(saved.soldOut)};
  }
  return {db,scope,config};
}
async function persist(room){
  if(room.config.cloud)return saveRoom(room);
  const {db,config}=room;
  if(!config.stateFile)return;
  const temp=config.stateFile+".new";
  writeFileSync(temp,JSON.stringify({...db,seen:[...db.seen],soldOut:[...db.soldOut]}),{mode:0o600});
  renameSync(temp,config.stateFile);
}
function available(config,id){
  if(config.cloud)return Boolean(process.env.ROLL_VENDUS_CONFIG);
  if(!config.training)return true;
  try{
    const health=JSON.parse(readFileSync(config.healthFile,"utf8"));
    return Date.now()-health.time<90000 && health.tables.includes(String(id));
  }catch{return false;}
}
function view({db,scope,config},status=200){
  const tables=scope==="staff"?db.tables:db.tables[scope]?{[scope]:db.tables[scope]}:{};
  // QR clients only need to know that a payment is in progress.
  const visibleTables=Object.fromEntries(Object.entries(tables).map(([id,table])=>{
    const {checkout,receipts,...rest}=table;
    const visibleReceipts=receipts?.map(({stripeReference,...receipt})=>receipt);
    const {stripeReference,...payment}=rest.payment || {};
    return [id,{...rest,payment:rest.payment ? payment : null,receipts:visibleReceipts,checkout:Boolean(checkout)}];
  }));
  return Response.json({tables:visibleTables,training:!!config.training,trainingReady:available(config,scope),revision:db.revision,soldOut:[...db.soldOut],...(scope==="staff"?{guestLinks:config.links}:{})},{status,headers:{"Cache-Control":"no-store"}});
}
const denied=()=>new Response(null,{status:403});
const nextPoll=new Map();
export async function GET(req){
  const room=await context(req);if(!room)return denied();
  const id=room.scope;
  if(room.config.cloud && id!=="staff"){
    try{await syncKitchen(room,id,persist);}catch{return view(await context(req));}
  }
  if(room.config.training && room.db.tables[id]?.checkout && Date.now()>(nextPoll.get(id)||0)){
    nextPoll.set(id,Date.now()+2500);
    try{await syncCheckout(room,id,persist);}catch{/* Keep the reservation until Stripe confirms its state. */}
  }
  return view(room);
}
export async function POST(req){
  const room=await context(req);if(!room)return denied();
  const {db,scope}=room;
  if(Number(req.headers.get("content-length"))>64000)return denied();
  let cmd;
  try {
    const reader=req.body.getReader(), chunks=[];
    let size=0;
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>64000){await reader.cancel();return denied();}
      chunks.push(value);
    }
    cmd=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }catch{return denied()}
  if(!cmd||!Array.isArray(cmd.args)||typeof cmd.key!=="string"||cmd.key.length>100||!cmd.key)return denied();
  const {name,args,key}=cmd,id=String(args[0]);
  if(!TABLE_IDS.includes(id) && name!=="setSoldOut")return denied();
  if(scope!=="staff" && scope!==id)return denied();
  const receiptKey=scope+":"+key, signature=JSON.stringify([name,args]);
  if(db.seen.has(receiptKey))return view(room,db.seen.get(receiptKey)===signature?200:409);
  if(room.config.training){
    if(name==="confirmKitchen"){
      if(scope!=="staff" || !room.config.worker || req.headers.get("x-training-worker")!==room.config.worker)return denied();
      const order=db.tables[id]?.orders.find(item=>item.id===args[1]);
      if(!order)return view(room,409);
      if(!order.kitchenConfirmed){order.kitchenConfirmed=true;db.revision++;await persist(room);}
      return view(room);
    }
    if(name==="stripeCheckout" || name==="cancelStripe"){
      if(scope!==id || !TABLE_IDS.includes(id))return denied();
      try{
        if(name==="stripeCheckout")return await beginCheckout(room,id,args[1],args[2],args[3],persist);
        if(!args[1] || db.tables[id]?.checkout?.owner!==checkoutOwner(args[1]))return denied();
        await syncCheckout(room,id,persist,true);return view(room);
      }catch{return new Response(null,{status:503});}
    }
    if(db.tables[id]?.checkout && ["sendRound","resetTable"].includes(name))return view(room,409);
    if(["payOnline","requestCash","confirmCash"].includes(name))return denied();
    if(name==="sendRound" && !available(room.config,id))return view(room,409);
    if(name==="advanceOrder" && args[2]!=="ready" && (!room.config.worker || req.headers.get("x-training-worker")!==room.config.worker))return denied();
  }
  if(name==="setSoldOut"){
    if(scope!=="staff"||!catalog.has(args[0])||typeof args[1]!=="boolean")return denied();
    if(db.soldOut.has(id)!==args[1]){
      if(args[1])db.soldOut.add(id);else db.soldOut.delete(id);
      db.revision++;await persist(room);
    }
    return view(room);
  }
  if(!TABLE_IDS.includes(id)||!(scope==="staff"?staff:guest).has(name)||(scope!=="staff"&&id!==scope))return denied();
  if(name==="openTable"&&args.length!==1)return denied();
  if(name==="sendRound"&&(!Array.isArray(args[1])||!args[1].every(line=>line&&typeof line==="object")))return denied();
  if(["requestHelp","resetTable","confirmCash","payOnline","requestCash","sendRound"].includes(name)){
    const session=name==="sendRound"?args[2]:args[1];
    if(!session||session!==db.tables[id]?.sessionId)return view(room,409);
  }
  if(name==="payOnline"&&(!Number.isInteger(args[2])||!args[3]?.fingerprint))return denied();
  // No await inside this operation: validation, allocation and receipt are atomic in the single local Node process.
  const ops=tableActions({getSnapshot:()=>db,isSoldOut:id=>db.soldOut.has(id),getActiveReservationForTable:()=>null,
    transaction:(tableId,update)=>{
      const next=update(db.tables[tableId]);if(next===undefined)return false;
      if(next===null)delete db.tables[tableId];else db.tables[tableId]=next;
      db.revision++;return true;
    }});
  if(!ops[name](...args))return view(room,409);
  db.seen.set(receiptKey,signature);await persist(room);
  if(room.config.cloud && name==="sendRound"){
    try{await syncKitchen(room,id,persist);}catch{return view(await context(req));}
  }
  return view(room);
}
