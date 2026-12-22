"use client";
import {useSyncExternalStore} from "react";
import {openTable} from "./tableStore";
import {FLOOR_KEY as KEY,BOOKING_KEY as BOOKINGS,bookingFingerprint} from "./floorReservation";

export const FLOOR_TABLES = [
  ["1",2],["2",4],["3",2],["4",4],["5",6],["6",4],["7",2],["8",6],["9",2],["10",4],["11",8],["12",4],
].map(([id,seats])=>({id,seats}));
const TABLES="the-roll:table-demo:v1";
const EVENT="the-roll:floor-change";
const EMPTY=Object.freeze({booking:null,assignment:null,completed:null});
let lastFloor=null,lastBooking=null,cache=EMPTY;

function storage(key){try{return window.localStorage.getItem(key);}catch{return null;}}
function parse(raw){try{return JSON.parse(raw);}catch{return null;}}
function read() {
 if(typeof window==="undefined")return EMPTY;
 const floor=storage(KEY),b=storage(BOOKINGS);
 if(floor===lastFloor&&b===lastBooking)return cache;
 lastFloor=floor;lastBooking=b;
 const stored=parse(floor),booking=parse(b);
 const signature=bookingFingerprint(booking);
 const assignment=stored?.assignment?.signature===signature&&signature&&FLOOR_TABLES.some(({id})=>id===stored.assignment.id)&&(!stored.assignment.sessionId||typeof stored.assignment.sessionId==="string")?stored.assignment:null;
 cache={booking:signature?booking:null,assignment,completed:signature&&stored?.completed===signature?signature:null};
 return cache;
}
function subscribe(fn){
 const sync=(e)=>{if(e.key===null||e.key===KEY||e.key===BOOKINGS)fn();};
 window.addEventListener("storage",sync);window.addEventListener(EVENT,fn);
 return ()=>{window.removeEventListener("storage",sync);window.removeEventListener(EVENT,fn);};
}
export function useFloorDemo(){return useSyncExternalStore(subscribe,read,()=>EMPTY);}
function write(assignment,completed){
 try {
  window.localStorage.setItem(KEY,JSON.stringify({assignment,completed}));
  window.dispatchEvent(new Event(EVENT));return true;
 }catch{return false;}
}
function currentTable(id){return parse(storage(TABLES))?.tables?.[id]||null;}
export function assignFloorBooking(id,signature){
 const {booking,assignment,completed}=read();
 const table=FLOOR_TABLES.find(table=>table.id===id);
 if(!signature||bookingFingerprint(booking)!==signature||completed===signature||assignment||!table||table.seats<booking.party||currentTable(id))return false;
 return write({id,signature,sessionId:null},null);
}
export function unassignFloorBooking(id,signature){
 const {assignment,completed}=read();
 if(assignment?.id!==id||assignment.signature!==signature||assignment.sessionId)return false;
 return write(null,completed);
}
export function checkInFloorBooking(id,signature){
 const {booking,assignment}=read();
 if(!signature||bookingFingerprint(booking)!==signature||assignment?.id!==id||assignment.signature!==signature||assignment.sessionId||currentTable(id))return false;
 if(!openTable(id,{guestCount:booking.party,reservationSignature:signature}))return false;
 const table=currentTable(id);
 if(!table?.sessionId)return false;
 return write({...assignment,sessionId:table.sessionId},null);
}
export function reconcileFloorAssignment() {
 const {assignment,completed}=read();
 // Drop stale records when a reservation changes/cancels, without touching an existing tab.
 if(!assignment){
  const stored=parse(storage(KEY));
  return stored?.assignment||stored?.completed&&!completed?write(null,completed):false;
 }
 const table=currentTable(assignment.id);
 if(assignment.sessionId&&table?.sessionId!==assignment.sessionId)return write(null,assignment.signature);
 if(!assignment.sessionId&&table)return write(null,completed);
 return false;
}
