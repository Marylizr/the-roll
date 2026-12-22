"use client";
import { useSyncExternalStore } from "react";
import { MENU_GROUPS } from "./cartStoreCatalog";
import { isSoldOut } from "./demoMenuStore";
import { getActiveReservationForTable } from "./floorReservation";

const KEY = "the-roll:table-demo:v1";
const CHANGE = "the-roll:table-demo-change";
import { TABLE_IDS } from "./tableIds";
export { TABLE_IDS };
const CATALOG = new Map(MENU_GROUPS.flatMap(([, , items]) => items.map(item => [item.id, item])));
const EMPTY = Object.freeze({tables: {}, revision: 0});
let cachedRaw = null;
let cached = EMPTY;
function getSnapshot() {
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
const uniqueId = () => globalThis.crypto?.randomUUID?.() || `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function runTableAction(action) {
  // Serialize mutations across participating same-origin tabs when Web Locks
  // is available. The synchronous transaction guards remain for older browsers.
  return globalThis.navigator?.locks?.request
    ? globalThis.navigator.locks.request(KEY, () => action())
    : Promise.resolve().then(action);
}
export function openTable(id, options) {
  const guestCount = typeof options === "number" ? options : options?.guestCount;
  const signature = options?.reservationSignature;
  if (guestCount !== undefined && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 12)) return false;
  function canOpen() {
    const reservation = getActiveReservationForTable(String(id));
    return reservation ? signature === reservation.signature && guestCount === reservation.guestCount : !signature;
  }
  if (!canOpen()) return false;
  if (getSnapshot().tables[String(id)]) return options === undefined;
  return transaction(id, table => table || !canOpen() ? undefined : {
    sessionId: uniqueId(), status:"open", orders:[], helpRequested:false, payment:null, guestCount:guestCount ?? 2,
  });
}
export function setGuestCount(id, count) {
  if (!Number.isInteger(count) || count < 1 || count > 12) return false;
  return transaction(id, table => table?.status === "open" ? {...table, guestCount:count} : undefined);
}
export function sendRound(id, items, sessionId) {
  if (!Array.isArray(items) || !items.length || items.length > 50) return false;
  const normalized = items.map(item => {
    const dish = CATALOG.get(item.id);
    const qty = Number(item.qty);
    if (!dish || isSoldOut(dish.id) || !Number.isInteger(qty) || qty < 1 || qty > 20) return null;
    return { id:dish.id, name:dish.name, price:dish.price, qty, image:dish.image, note:typeof item.note === "string" ? item.note.trim().slice(0,200) : "" };
  });
  if (normalized.some(item => !item)) return false;
  return transaction(id, table => table?.status === "open" && getReceipts(table).length === 0 && (!sessionId || table.sessionId === sessionId) ? {...table, orders:[...table.orders, {id:uniqueId(), createdAt:new Date().toISOString(), status:"received", items:normalized}]} : undefined);
}
export function getTableTotals(table) {
  const subtotalCents = (table?.orders || []).flatMap(o => o.items).reduce((total, item) => total + Math.round(item.price * 100) * item.qty, 0);
  const taxCents = Math.round(subtotalCents * .08);
  return {subtotalCents,taxCents,totalCents:subtotalCents+taxCents};
}
export function moneyCents(cents) { return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100); }
export function requestHelp(id, sessionId) {
  return transaction(id, table => table && table.status !== "paid" && (!sessionId || table.sessionId === sessionId) ? {...table, helpRequested:true} : undefined);
}
export function clearHelp(id) {
  return transaction(id, table => table?.helpRequested ? {...table, helpRequested:false} : undefined);
}
export function advanceOrder(tableId, orderId, expectedStatus) {
  const nextStatus = {received:"preparing",preparing:"ready",ready:"served"};
  return transaction(tableId, table => {
    const order = table?.orders.find(o => o.id === orderId);
    if (!order || !nextStatus[order.status] || (expectedStatus && order.status !== expectedStatus)) return undefined;
    return {...table, orders: table.orders.map(o => o.id === orderId ? {...o,status:nextStatus[o.status]} : o)};
  });
}
// The demo reserves one split method per tab. Paying the full remaining balance
// is always possible, irrespective of how earlier parts were allocated.
export function getReceipts(table) {
  if (Array.isArray(table?.receipts)) return table.receipts;
  return table?.status === "paid" && table.payment
    ? [{ id: "legacy", kind: "full", keys: [], ...table.payment }] : [];
}
export function getSettlement(table, people = 2) {
  const { subtotalCents, taxCents, totalCents } = getTableTotals(table);
  const receipts = getReceipts(table);
  const paidCents = receipts.reduce((sum, receipt) => sum + receipt.amountCents, 0);
  const dueCents = Math.max(0, totalCents - paidCents);
  const plan = table?.splitPlan ?? null;
  const paidKeys = new Set(receipts.flatMap(receipt => receipt.keys || []));
  // Allocate tax using cumulative rounded taxes. Telescoping differences ensure
  // the sum of all item units is always exactly the tab subtotal plus its tax.
  let runningSubtotal = 0;
  let runningTax = 0;
  const units = (table?.orders ?? []).flatMap((order, round) => order.items.flatMap((item, index) =>
    Array.from({length: item.qty}, (_, unit) => {
      const value = Math.round(item.price * 100);
      runningSubtotal += value;
      const nextTax = Math.round(runningSubtotal * .08);
      const amountCents = value + nextTax - runningTax;
      runningTax = nextTax;
      const key = `unit:${order.id}:${index}:${unit}`;
      return {key, amountCents, item, round: round + 1, unit: unit + 1, paid: paidKeys.has(key) || dueCents === 0};
    })
  ));
  const count = plan?.kind === "equal" ? plan.people :
    Number.isInteger(people) && people >= 2 && people <= 12 ? people : 2;
  const shares = Array.from({ length: count }, (_, index) => {
    const key = `share:${index + 1}`;
    return { key, number: index + 1, amountCents: Math.floor(totalCents / count) + (index < totalCents % count ? 1 : 0), paid: paidKeys.has(key) || dueCents === 0 };
  });
  const fingerprint = JSON.stringify([(table?.orders ?? []).map(order => order.id), receipts.map(receipt => receipt.id), table?.pendingCash?.id ?? null]);
  return {subtotalCents,taxCents,totalCents,paidCents,dueCents,plan,receipts,units,shares,fingerprint};
}
function receiptFor(table, selection) {
  if (!selection || !["full", "units", "equal"].includes(selection.kind)) return null;
  if (selection.kind === "equal" && (!Number.isInteger(selection.people) || selection.people < 2 || selection.people > 12)) return null;
  const bill = getSettlement(table, selection.people);
  if (!bill.dueCents || selection.fingerprint !== bill.fingerprint) return null;
  if (selection.kind === "full") return {kind:"full",keys:[],amountCents:bill.dueCents,plan:bill.plan};
  if (bill.plan && (bill.plan.kind !== selection.kind || selection.kind === "equal" && bill.plan.people !== selection.people)) return null;
  if (!Array.isArray(selection.keys)) return null;
  const keys = [...new Set(selection.keys)];
  if (!keys.length || keys.length !== selection.keys.length) return null;
  const options = new Map((selection.kind === "units" ? bill.units : bill.shares).filter(line => !line.paid).map(line => [line.key, line]));
  if (keys.some(key => !options.has(key))) return null;
  const amountCents = keys.reduce((sum, key) => sum + options.get(key).amountCents, 0);
  if (!amountCents || amountCents > bill.dueCents) return null;
  return {kind:selection.kind,keys,amountCents,plan:bill.plan ?? (selection.kind === "equal" ? {kind:"equal",people:selection.people} : {kind:"units"})};
}
function recordReceipt(table, spec, method) {
  const {plan, ...record} = spec;
  const receipt = {...record,id:uniqueId(),method,at:new Date().toISOString()};
  const bill = getSettlement(table);
  const settled = spec.amountCents === bill.dueCents;
  return {...table,status:settled ? "paid" : "open",helpRequested:settled ? false : table.helpRequested,
    payment:receipt,receipts:[...bill.receipts,receipt],splitPlan:plan,pendingCash:null};
}
export function payOnline(id, sessionId, expectedCents, selection) {
  return transaction(id, table => {
    if (table?.status !== "open" || (sessionId && table.sessionId !== sessionId)) return undefined;
    const bill = getSettlement(table);
    const spec = receiptFor(table, selection ?? {kind:"full", fingerprint:bill.fingerprint});
    if (!spec || (expectedCents != null && spec.amountCents !== expectedCents) || (selection && (!sessionId || expectedCents !== spec.amountCents))) return undefined;
    return recordReceipt(table, spec, "online");
  });
}
export function requestCash(id, sessionId, expectedCents, expectedFingerprint) {
  return transaction(id, table => {
    if (table?.status !== "open" || (sessionId && table.sessionId !== sessionId)) return undefined;
    const bill = getSettlement(table);
    if (!bill.dueCents || (expectedCents != null && expectedCents !== bill.dueCents) || (expectedFingerprint != null && expectedFingerprint !== bill.fingerprint)) return undefined;
    return {...table,status:"cash_pending",pendingCash:{id:uniqueId(),amountCents:bill.dueCents}};
  });
}
export function confirmCash(id, sessionId, expectedCents, pendingId) {
  return transaction(id, table => {
    if (table?.status !== "cash_pending" || (sessionId && table.sessionId !== sessionId)) return undefined;
    const bill = getSettlement(table);
    if (!bill.dueCents || (table.pendingCash && table.pendingCash.amountCents !== bill.dueCents) ||
      (expectedCents != null && bill.dueCents !== expectedCents) || (pendingId != null && table.pendingCash?.id !== pendingId)) return undefined;
    return recordReceipt(table, {kind:"full",keys:[],amountCents:bill.dueCents,plan:bill.plan}, "cash");
  });
}
export function resetTable(id, sessionId) {
  return transaction(id, table => table?.status === "paid" && (!sessionId || table.sessionId === sessionId) && table.orders.every(order => order.status === "served") ? null : undefined);
}
