"use client";
import { useSyncExternalStore } from "react";
import { tableActions } from "./tableRules";
import { sharedToken, subscribeShared, sharedSnapshot, sharedAction } from "./tableTransport";
export { getTableTotals, getSettlement, getReceipts, moneyCents } from "./tableRules";
import { isSoldOut } from "./demoMenuStore";
import { getActiveReservationForTable } from "./floorReservation";

const KEY = "the-roll:table-demo:v1";
const CHANGE = "the-roll:table-demo-change";
import { TABLE_IDS } from "./tableIds";
export { TABLE_IDS };
const EMPTY = Object.freeze({tables: {}, revision: 0});
let cachedRaw = null;
let cached = EMPTY;
function getSnapshot() {
  if (sharedToken()) return sharedSnapshot();
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed = raw ? JSON.parse(raw) : EMPTY;
      cached = parsed && parsed.tables && typeof parsed.tables === "object" && Number.isInteger(parsed.revision) ? parsed : EMPTY;
    }
  } catch { cached = EMPTY; cachedRaw = null; }
  return cached;
}
function subscribe(listener) {
  if (sharedToken()) return subscribeShared(listener);
  function storage(event) { if (event.key === KEY || event.key === null) listener(); }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, listener);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(CHANGE, listener); };
}
export function useTableDemo() { return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY); }
function transaction(id, update) {
  id = String(id);
  if (!TABLE_IDS.includes(id) || typeof window === "undefined") return false;
  try {
    const prev = getSnapshot();
    const next = update(prev.tables[id]);
    if (next === undefined) return false;
    const tables = { ...prev.tables };
    if (next === null) delete tables[id]; else tables[id] = next;
    const result = { tables, revision: prev.revision + 1 };
    const raw = JSON.stringify(result);
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw; cached = result;
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch { return false; }
}
export function runTableAction(action) {
  // Serialize mutations across participating same-origin tabs when Web Locks
  // is available. The synchronous transaction guards remain for older browsers.
  return globalThis.navigator?.locks?.request
    ? globalThis.navigator.locks.request(KEY, () => action())
    : Promise.resolve().then(action);
}

const local = tableActions({transaction,getSnapshot,isSoldOut,getActiveReservationForTable});
function dispatch(name,args) {
  return sharedToken() ? sharedAction(name,args) : local[name](...args);
}
export function openTable(...args) { return dispatch("openTable",args); }
export function setGuestCount(...args) { return dispatch("setGuestCount",args); }
export function sendRound(...args) { return dispatch("sendRound",args); }
export function requestHelp(...args) { return dispatch("requestHelp",args); }
export function clearHelp(...args) { return dispatch("clearHelp",args); }
export function advanceOrder(...args) { return dispatch("advanceOrder",args); }
export function payOnline(...args) { return dispatch("payOnline",args); }
export function requestCash(...args) { return dispatch("requestCash",args); }
export function confirmCash(...args) { return dispatch("confirmCash",args); }
export function resetTable(...args) { return dispatch("resetTable",args); }
