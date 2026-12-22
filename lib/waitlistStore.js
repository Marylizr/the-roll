"use client";
import {useSyncExternalStore} from "react";

const KEY = "theRoll_demo_waitlist_v1";
const EVENT = "the-roll:waitlist-change";
const BOOKING_KEY = "theRoll_demo_booking_v1";
const EMPTY = Object.freeze([]);
export const WAIT_PERIODS = [["any","Any seating"],["lunch","Lunch"],["dinner","Dinner"]];
export const WAIT_HOURS = [720,750,780,810,840,1140,1170,1200,1230,1260,1290,1320];
let rawCache = null, cache = EMPTY;

function snapshot(){
  if(typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(KEY);
    if(raw !== rawCache){
      const parsed = raw ? JSON.parse(raw) : EMPTY;
      cache = Array.isArray(parsed) ? parsed : EMPTY;
      rawCache = raw;
    }
  } catch {cache=EMPTY;rawCache=null;}
  return cache;
}
function subscribe(fn){
  function storage(e){if(e.key===KEY||e.key===null)fn();}
  window.addEventListener("storage",storage);
  window.addEventListener(EVENT,fn);
  return ()=>{window.removeEventListener("storage",storage);window.removeEventListener(EVENT,fn);};
}
export function useWaitlist(){return useSyncExternalStore(subscribe,snapshot,()=>EMPTY);}
function save(next){
  const raw=JSON.stringify(next);
  localStorage.setItem(KEY,raw);
  rawCache=raw;cache=next;
  window.dispatchEvent(new Event(EVENT));
}
function reference(prefix){
  return prefix+Array.from(crypto.getRandomValues(new Uint8Array(3)),b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
}
export function activeWait(entries){
  return entries.find(e=>e.status==="waiting"||e.status==="offered")||null;
}
export function isFullDemoDate(date){return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number(date.slice(-2))%5===0;}
export function waitNow(){
  const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(({type,value})=>[type,value]));
  return {date:`${parts.year}-${parts.month}-${parts.day}`,minute:Number(parts.hour)*60+Number(parts.minute)};
}
export function eligibleTimes(entry){
  const now=waitNow();
  return WAIT_HOURS.filter(t=>entry.date>=now.date&&(entry.date!==now.date||t>=now.minute+30)&&(entry.period==="any"||(entry.period==="lunch"?t<1000:t>=1000)));
}
export function joinWaitlist(input){
  try{
    const previous=snapshot();
    if(activeWait(previous))return null;
    const candidate={...input,status:"waiting",reference:reference("WAIT-"),createdAt:new Date().toISOString(),offer:null};
    if(!WAIT_PERIODS.some(([p])=>p===candidate.period)||!Number.isInteger(candidate.party)||candidate.party<1||candidate.party>8||!eligibleTimes(candidate).length)return null;
    save([candidate,...previous].slice(0,30));
    return candidate;
  }catch{return null;}
}
export function leaveWaitlist(ref){
  try{
    const entries=snapshot(), entry=entries.find(e=>e.reference===ref);
    if(!entry||!["waiting","offered"].includes(entry.status))return false;
    save(entries.map(e=>e.reference===ref?{...e,status:"cancelled",offer:null}:e));return true;
  }catch{return false;}
}
export function offerWaitlist(ref,time){
  try{
    const entries=snapshot(),entry=entries.find(e=>e.reference===ref);
    if(!entry||entry.status!=="waiting"||!eligibleTimes(entry).includes(time))return false;
    save(entries.map(e=>e.reference===ref?{...e,status:"offered",offer:time}:e));return true;
  }catch{return false;}
}
export function declineWaitlist(ref){
  try{const entries=snapshot();if(!entries.some(e=>e.reference===ref&&e.status==="offered"))return false;save(entries.map(e=>e.reference===ref?{...e,status:"waiting",offer:null}:e));return true;}catch{return false;}
}
export function acceptWaitlist(ref){
  try{
    const entries=snapshot(),entry=entries.find(e=>e.reference===ref);
    if(!entry||entry.status!=="offered"||!eligibleTimes(entry).includes(entry.offer))return null;
    const prior=localStorage.getItem(BOOKING_KEY);
    if(prior && JSON.parse(prior)?.status==="confirmed") return null;
    const booking={date:entry.date,time:entry.offer,party:entry.party,name:entry.name,phone:entry.phone,status:"confirmed",reference:reference("DEMO-"),waitlistReference:ref};
    localStorage.setItem(BOOKING_KEY,JSON.stringify(booking));
    try{save(entries.map(e=>e.reference===ref?{...e,status:"accepted",bookingReference:booking.reference}:e));}
    catch{if(prior===null)localStorage.removeItem(BOOKING_KEY);else localStorage.setItem(BOOKING_KEY,prior);return null;}
    return booking;
  }catch{return null;}
}
