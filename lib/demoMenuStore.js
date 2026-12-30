import {sharedToken,sharedSnapshot,subscribeShared,sharedAction} from "./tableTransport";
import { useSyncExternalStore } from "react";
import { MENU_GROUPS } from "./cartStoreCatalog";

const KEY = "the-roll:menu-demo:v1";
const CHANGE = "the-roll:menu-availability-change";
const IDS = new Set(MENU_GROUPS.flatMap(([, , items]) => items.map(({ id }) => id)));
const EMPTY = Object.freeze({ soldOut: Object.freeze([]) });
let rawCache = null;
let snapshotCache = EMPTY;

function getSnapshot() {
  if(sharedToken())return sharedSnapshot();
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== rawCache) {
      const parsed = raw ? JSON.parse(raw) : EMPTY;
      snapshotCache = Array.isArray(parsed?.soldOut) ? { soldOut: [...new Set(parsed.soldOut.filter((id) => IDS.has(id)))] } : EMPTY;
      rawCache = raw;
    }
  } catch {
    // Degrade to the last readable inventory state (or the default catalogue).
  }
  return snapshotCache;
}
function subscribe(listener) {
  if(sharedToken())return subscribeShared(listener);
  function storage(event) { if (event.key === KEY || event.key === null) listener(); }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, listener);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(CHANGE, listener);
  };
}
export function useMenuDemo() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
export function isSoldOut(id) { return getSnapshot().soldOut.includes(String(id)); }
export function setSoldOut(id, unavailable) {
  if (!IDS.has(id) || typeof unavailable !== "boolean" || typeof window === "undefined") return false;
  if(sharedToken())return sharedAction("setSoldOut",[id,unavailable]);
  const soldOut = new Set(getSnapshot().soldOut);
  if (unavailable) soldOut.add(id); else soldOut.delete(id);
  const updated = { soldOut: [...soldOut] };
  try {
    const raw = JSON.stringify(updated);
    window.localStorage.setItem(KEY, raw);
    rawCache = raw;
    snapshotCache = updated;
    window.dispatchEvent(new Event(CHANGE));
    return true;
  } catch {
    return false;
  }
}
