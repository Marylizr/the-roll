"use client";
const empty = Object.freeze({tables:{}, revision:-1,soldOut:[]});
let lastToken, snapshot=empty, timer, retry, networkError=false;
const listeners=new Set();
export function sharedToken() {
  if(typeof window==="undefined")return null;
  if(!/^\/(table(\/\d+)?|service(\/menu)?)\/?$/.test(location.pathname))return null;
  return new URLSearchParams(location.search).get("room");
}
export function sharedSnapshot(){return lastToken===sharedToken()?snapshot:empty}
function accept(token,data){
  if(token!==sharedToken())return;
  if(lastToken===token && data.revision<snapshot.revision)return;
  if(lastToken===token && data.revision===snapshot.revision && data.trainingReady===snapshot.trainingReady && !networkError)return;
  lastToken=token;networkError=false;snapshot={...data,shared:true};
  for(const notify of listeners)notify();
}
async function refresh(){
  const token=sharedToken();
  if(!token)return;
  try{
    const r=await fetch("/api/table-session",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    if(!r.ok)throw Error();
    accept(token,await r.json());
  }catch{
    if(token===sharedToken()&&!networkError){
      networkError=true;snapshot={...sharedSnapshot(),offline:true};lastToken=token;
      for(const notify of listeners)notify();
    }
  }
}
export function subscribeShared(notify){
  listeners.add(notify);
  if(listeners.size===1){refresh();timer=setInterval(refresh,1500)}
  return ()=>{listeners.delete(notify);if(!listeners.size)clearInterval(timer)};
}
export async function sharedAction(name,args){
  const token=sharedToken(), signature=JSON.stringify([token,name,args]);
  if(!retry||retry.signature!==signature)retry={signature,key:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random()};
  const r=await fetch("/api/table-session",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({name,args,key:retry.key})});
  if(!r.ok&&r.status!==409)throw Error("Table session unavailable");
  accept(token,await r.json());retry=null;return r.ok;
}
