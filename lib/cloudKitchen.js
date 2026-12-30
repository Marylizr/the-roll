import {collection} from "./cloudTables";

async function vendus(config, path, body) {
  const response=await fetch("https://www.vendus.pt/ws/v1.1/"+path,{
    method:body?"POST":"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000),
    headers:{Authorization:"Basic "+Buffer.from(config.key+":").toString("base64"),"Content-Type":"application/json"},
    body:body?JSON.stringify(body):undefined
  });
  if(!response.ok)throw Error("Training kitchen unavailable");
  const raw=await response.text();
  if(!body)return JSON.parse(raw);
  let result;
  try {result=JSON.parse(raw);}catch{}
  const id=(Array.isArray(result)?result[0]:result)?.id || response.headers.get("location")?.split("?")[0].split("/").filter(Boolean).at(-1);
  return /^\d+$/.test(String(id))?String(id):null;
}
async function checkTraining(config){
  const reg=await vendus(config,"registers/"+config.register);
  if(String(reg.id)!==String(config.register)||String(reg.store_id)!==String(config.store)||!["training","formation","formação","formacao","test","tests"].includes(String(reg.mode).toLowerCase()))throw Error("Training required");
}
export async function syncKitchen(room,id,persist){
  const table=room.db.tables[id];
  const order=table?.orders?.find(o=>!o.kitchenConfirmed || ["received","preparing"].includes(o.status));
  if(!order)return;
  const config=JSON.parse(process.env.ROLL_VENDUS_CONFIG);
  const remoteTable=config.tables[id];if(!remoteTable)throw Error("Unmapped table");
  const ledger=await collection("kitchen");
  // A separate lease per round also permits subsequent rounds to reach the kitchen.
  for(const current of table.orders.filter(o=>!o.kitchenConfirmed || ["received","preparing"].includes(o.status))){
    const oid=current.id;
    const now=Date.now();
    let claim;
    try{
      claim=await ledger.findOneAndUpdate({_id:oid,$or:[{pollAfter:{$lte:now}},{pollAfter:{$exists:false}}]},{$set:{pollAfter:now+15000}},{upsert:true,returnDocument:"after"});
    }catch(error){if(error.code===11000)continue;throw error;}
    if(!claim)continue;
    await checkTraining(config);
    let ticket=claim.ticket;
    if(!ticket && !claim.sent){
      const items=await Promise.all(current.items.map(async line=>{
        const previous={"surf-and-turf-roll":"ROLL-TEST-SURF-TURF","sashimi-special":"ROLL-TEST-SASHIMI"};
        const reference=previous[line.id] || "ROLL-TEST-"+line.id.toUpperCase();
        const response=await vendus(config,"products/?"+new URLSearchParams({reference,store_id:String(config.store)}));
        const matches=(Array.isArray(response)?response:[response]).filter(p=>p.reference===reference);
        if(matches.length>1)throw Error("Ambiguous training product");
        const product=matches[0];
        return {...(product?{id:product.id,reference}:{}),text:line.name,qty:line.qty,price:0,notes:line.note||""};
      }));
      const won=await ledger.updateOne({_id:oid,sent:{$ne:true}},{$set:{sent:true}});
      if(!won.modifiedCount)continue;
      ticket=await vendus(config,"delivery/",{type:"table",source:"api",status:"received",order_id:oid,reference:"ROLL-F-"+oid,table_id:remoteTable,items});
    }
    if(!ticket){
      const rows=await vendus(config,"delivery/?order_id="+encodeURIComponent(oid));
      const matches=(Array.isArray(rows)?rows:[rows]).filter(row=>row.order_id===oid);
      if(matches.length!==1)continue;
      ticket=String(matches[0].id);
    }
    if(!/^\d+$/.test(String(ticket)))continue;
    await ledger.updateOne({_id:oid},{$set:{ticket}});
    const remote=await vendus(config,"delivery/"+ticket);
    if(String(remote.id)!==String(ticket)||String(remote.table_id||remote.table?.id)!==String(remoteTable)||remote.order_id!==oid)continue;
    const states={received:"received",pending:"preparing",cooking:"preparing",waiting_to_delivery:"ready",delivered:"ready"};
    const next=states[remote.status];if(!next)continue;
    const stages=["received","preparing","ready","served"];
    if(!current.kitchenConfirmed||stages.indexOf(next)>stages.indexOf(current.status)){
      current.kitchenConfirmed=true;
      if(stages.indexOf(next)>stages.indexOf(current.status))current.status=next;
      room.db.revision++;await persist(room);
    }
  }
}
