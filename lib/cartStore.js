import { isSoldOut } from "./demoMenuStore";
import { MENU_GROUPS } from "./cartStoreCatalog";

export const CART_KEY = "theRoll_cart";
export const CART_CHANGE = "the-roll:cart-change";
export const MAX_QUANTITY = 99;
const ORDER_KEY = "theRoll_demo_orders";
export const PICKUP_TIMES = ["ASAP · 25–35 min", "In 45 minutes", "In 60 minutes"];
export const DEMO_PAYMENTS = ["Demo card •••• 4242", "Pay at pickup (demo)"];
let fallbackCart = [];
let fallbackOrders = [];
let storageBlocked = false;

function load(key, fallback) {
  if (typeof window === "undefined") return [];
  if (storageBlocked) return fallback;
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    storageBlocked = true;
  }
}
export function normalizeCartItem(item) {
  if (!item || item.id == null || typeof item.name !== "string") return null;
  const price = Number(item.price);
  const qty = Math.min(MAX_QUANTITY, Math.floor(Number(item.qty ?? 1)));
  if (!Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty < 1) return null;
  // Resolve a known dish to its original image bundled with the demo, also
  // for carts saved before the remote-photo fix. Preserve existing qty/price.
  const known = MENU_GROUPS.flatMap(([, , items]) => items).find((dish) => dish.id === String(item.id));
  const previous = typeof (item.image || item.img) === "string" ? (item.image || item.img) : "";
  const legacy = {sushi1:"sushi1",sushi2:"sushi2",sushi3:"sushi3",sushi5:"sushi5",sushi6:"sushi6",sashimi3:"sashimi3",sashimi4:"sashimi4",sashimi5:"sashimi5",soda1:"soda1",tea:"tea",mocktail:"mocktail","img-3":"img3","img_4":"img4","img_2":"img2"};
  const legacyKey = Object.keys(legacy).find((key) => previous.includes(`/${key}_`) || previous.includes(`/${key}.`));
  const image = known?.image || (legacyKey ? `/menu/${legacy[legacyKey]}.webp` : previous.startsWith("/menu/") ? previous : "/logo-darkBG.webp");
  return { id: String(item.id), name: item.name, price: Math.round(price * 100) / 100, image, qty, ...(typeof item.note === "string" && item.note.trim() ? { note: item.note.trim().slice(0, 120) } : {}) };
}
function normalize(items) {
  return items.map(normalizeCartItem).filter(Boolean);
}
export function readCart() {
  return normalize(load(CART_KEY, fallbackCart));
}
export function writeCart(items) {
  const clean = normalize(items);
  if (typeof window === "undefined") return clean;
  fallbackCart = clean;
  save(CART_KEY, clean);
  window.dispatchEvent(new CustomEvent(CART_CHANGE));
  return clean;
}
export const cartLineKey = (item) => JSON.stringify([String(item.id), item.note ?? ""]);
export function addItem(item) {
  const next = normalizeCartItem(item);
  const cart = readCart();
  if (!next || isSoldOut(next.id)) return cart;
  const existing = cart.find((line) => cartLineKey(line) === cartLineKey(next));
  if (existing) existing.qty = Math.min(MAX_QUANTITY, existing.qty + next.qty);
  else cart.push(next);
  return writeCart(cart);
}
export function setQty(key, qty) {
  const cart = readCart();
  const target = cart.find((item) => cartLineKey(item) === key) ?? cart.find((item) => item.id === String(key));
  if (!target || (qty > target.qty && isSoldOut(target.id))) return cart;
  return writeCart(cart.map((item) => item === target ? { ...item, qty } : item));
}
export function removeItem(key) {
  return writeCart(readCart().filter((item) => cartLineKey(item) !== key && item.id !== String(key)));
}
export function clearCart() {
  return writeCart([]);
}
export function cartTotals(items) {
  const subtotalCents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.qty, 0);
  const taxCents = Math.round(subtotalCents * .08);
  return { subtotal: subtotalCents / 100, tax: taxCents / 100, total: (subtotalCents + taxCents) / 100 };
}
export function readDemoOrders() {
  return load(ORDER_KEY, fallbackOrders).filter((order) => order?.reference && Array.isArray(order.items));
}
export function placeDemoOrder(pickup, payment) {
  if (typeof window === "undefined") return null;
  const items = readCart();
  if (!items.length || items.some((item) => isSoldOut(item.id)) || !PICKUP_TIMES.includes(pickup) || !DEMO_PAYMENTS.includes(payment)) return null;
  const randomId = window.crypto?.randomUUID?.().slice(0, 7) || Date.now().toString(36).slice(-7);
  const order = {
    reference: `DEMO-${randomId.toUpperCase()}`,
    createdAt: new Date().toISOString(),
    pickup,
    payment,
    items,
    ...cartTotals(items),
  };
  fallbackOrders = [order, ...readDemoOrders()].slice(0, 5);
  save(ORDER_KEY, fallbackOrders);
  clearCart();
  return { ...order, persistent: !storageBlocked };
}
export const money = (amount) => `$${Number(amount).toFixed(2)}`;
