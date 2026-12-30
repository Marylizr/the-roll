import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {dirname,join} from "node:path";
import {randomUUID,createHash} from "node:crypto";
import {receiptFor,recordReceipt} from "./tableRules.js";

const run=promisify(execFile);
const running=new Map();

async function testKey(config){
  if(config.cloud)return process.env.ROLL_STRIPE_TEST_KEY || "";
  const {stdout}=await run(join(dirname(config.stateFile),"stripe-training-key"),["read"]);
  return stdout.trim();
}

async function stripe(config,path,params,idempotency){
  if(!config.training) throw Error("Training required");
  const key=await testKey(config);
  if(!/^(sk|rk)_test_/.test(key)) throw Error("Test credential required");
  const response=await fetch("https://api.stripe.com/v1/checkout/sessions"+path,{
    method:params?"POST":"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000),
    headers:{Authorization:"Bearer "+key,...(idempotency?{"Idempotency-Key":idempotency}:{})},
    body:params?new URLSearchParams(params):undefined
  });
  const result=await response.json();
  if(!response.ok && !path && [400,401,403].includes(response.status)){
    throw Object.assign(Error("Creation rejected"),{rejected:true});
  }
  if(!response.ok || result.livemode!==false || !result.id?.startsWith("cs_test_")) throw Error("Stripe test session unavailable");
  return result;
}

export async function syncCheckout(room,id,persist,cancel=false){
  const table=room.db.tables[id], hold=table?.checkout;
  if(!hold) return;
  if(running.has(hold.key)){
    const result=await running.get(hold.key);
    return cancel && room.db.tables[id]?.checkout?.key===hold.key ? syncCheckout(room,id,persist,true) : result;
  }
  const work=(async()=>{
    // A lost creation response can be replayed only inside Stripe's idempotency window.
    if(!hold.session && Date.now()-hold.created>23*3600000) throw Error("Review required");
    const returnUrl=room.config.origin+"/payment-return";
    const params={mode:"payment","payment_method_types[0]":"card","line_items[0][price_data][currency]":"usd",
      "line_items[0][price_data][unit_amount]":String(hold.spec.amountCents),
      "line_items[0][price_data][product_data][name]":"The Roll · Mesa "+id.padStart(2,"0"),
      "line_items[0][quantity]":"1",client_reference_id:hold.key,
      success_url:returnUrl,cancel_url:returnUrl+"?cancel=1",expires_at:String(Math.floor(hold.created/1000)+3600)};
    let session=hold.session?await stripe(room.config,"/"+hold.session):await stripe(room.config,"",params,hold.key);
    if(session.client_reference_id!==hold.key || session.currency!=="usd" || session.amount_total!==hold.spec.amountCents)throw Error("Session mismatch");
    if(cancel && session.status==="open")session=await stripe(room.config,"/"+session.id+"/expire",{});
    const current=room.db.tables[id];
    if(current?.checkout?.key!==hold.key)return;
    if(session.payment_status==="paid" && session.status==="complete"){
      room.db.tables[id]={...recordReceipt(current,{...hold.spec,stripeReference:session.id},"online"),checkout:null};
    }else if(session.status==="expired"){room.db.tables[id]={...current,checkout:null};}
    else if(!hold.session){current.checkout={...hold,session:session.id};}
    else return session.url;
    room.db.revision++;await persist(room);
    return session.url;
  })();
  running.set(hold.key,work);
  try{return await work;}catch(error){
    if(error.rejected && !hold.session && room.db.tables[id]?.checkout?.key===hold.key){
      room.db.tables[id].checkout=null;room.db.revision++;await persist(room);
    }
    throw error;
  }finally{running.delete(hold.key);}
}

export function checkoutOwner(value){
  return typeof value==="string" && /^[a-f0-9]{48}$/.test(value) ? createHash("sha256").update(value).digest("hex") : null;
}

export async function beginCheckout(room,id,sessionId,selection,owner,persist){
  const table=room.db.tables[id];
  if(!checkoutOwner(owner)||!table||table.status!=="open"||table.sessionId!==sessionId||table.checkout)return new Response(null,{status:409});
  const spec=receiptFor(table,selection);
  if(!spec)return new Response(null,{status:409});
  // Verify access before reserving the table. Recheck state after the asynchronous read.
  if(!/^(sk|rk)_test_/.test(await testKey(room.config)))throw Error("Missing test credential");
  if(room.db.tables[id]!==table||table.checkout)return new Response(null,{status:409});
  table.checkout={key:randomUUID(),owner:checkoutOwner(owner),spec,created:Date.now()};
  room.db.revision++;await persist(room);
  const url=await syncCheckout(room,id,persist);
  if(!url?.startsWith("https://checkout.stripe.com/"))throw Error("Checkout unavailable");
  return Response.json({url},{headers:{"Cache-Control":"no-store"}});
}
