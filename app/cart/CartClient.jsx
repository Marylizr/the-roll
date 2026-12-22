"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";
import { localizeItem } from "@/lib/catalogLocale";
import { useMenuDemo, isSoldOut } from "@/lib/demoMenuStore";
import Link from "next/link";
import CartItem from "@/components/CartItem";
import { CART_CHANGE, CART_KEY, PICKUP_TIMES, DEMO_PAYMENTS, readCart, setQty, removeItem, clearCart, cartTotals, readDemoOrders, placeDemoOrder, cartLineKey, money } from "@/lib/cartStore";

export default function CartPage() {
  const { t, lang } = useLocale();
  const { soldOut } = useMenuDemo();
  const pickupLabel = (slot) => ({
    [PICKUP_TIMES[0]]: t("ASAP · 25–35 min", "Lo antes posible · 25–35 min", "Assim que possível · 25–35 min"),
    [PICKUP_TIMES[1]]: t("In 45 minutes", "En 45 minutos", "Daqui a 45 minutos"),
    [PICKUP_TIMES[2]]: t("In 60 minutes", "En 60 minutos", "Daqui a 60 minutos"),
  })[slot] ?? slot;
  const paymentLabel = (method) => ({
    [DEMO_PAYMENTS[0]]: t("Demo card •••• 4242", "Tarjeta de prueba •••• 4242", "Cartão de teste •••• 4242"),
    [DEMO_PAYMENTS[1]]: t("Pay at pickup (demo)", "Pagar al recoger (demo)", "Pagar no levantamento (demonstração)"),
  })[method] ?? method;
  const [items, setItems] = useState(null);
  const [recent, setRecent] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [step, setStep] = useState("cart");
  const [pickup, setPickup] = useState(PICKUP_TIMES[0]);
  const [payment, setPayment] = useState(DEMO_PAYMENTS[0]);
  const [error, setError] = useState("");
  const titleRef = useRef(null);
  const submitting = useRef(false);

  useEffect(() => {
    const sync = () => { setItems(readCart()); setRecent(readDemoOrders()); };
    const storageSync = (e) => { if (!e.key || e.key === CART_KEY) sync(); };
    sync();
    window.addEventListener(CART_CHANGE, sync);
    window.addEventListener("storage", storageSync);
    return () => {
      window.removeEventListener(CART_CHANGE, sync);
      window.removeEventListener("storage", storageSync);
    };
  }, []);
  useEffect(() => { if (step !== "cart") titleRef.current?.focus(); }, [step]);

  const normalized = items || [];
  const unavailable = normalized.filter((item) => soldOut.includes(item.id));
  const totals = cartTotals(normalized);
  const checkedOut = step === "confirmation" && receipt;

  function submit(e) {
    e.preventDefault();
    if (step !== "review" || submitting.current) return;
    if (!readCart().length) {
      setError("empty");
      setStep("cart");
      return;
    }
    if (readCart().some((item) => isSoldOut(item.id))) {
      setError("sold-out");
      setStep("cart");
      return;
    }
    submitting.current = true;
    const order = placeDemoOrder(pickup, payment);
    submitting.current = false;
    if (!order) { setError("order"); return; }
    setError("");
    setReceipt(order);
    setStep("confirmation");
  }

  return (
    <section className="pb-16">
      <div className="roll-dot-field border-b border-(--color-gray-border) py-10 md:py-16 px-5 text-center">
        <h1 data-roll-intro="title" className="text-(--color-accent) font-light">{checkedOut ? t("Pick-up complete", "Pedido para recoger completado", "Pedido para levantar concluído") : step === "review" ? t("Pick-up checkout", "Confirmar pedido para recoger", "Confirmar pedido para levantar") : t("Pick-up cart", "Carrito de recogida", "Carrinho de pedidos para levantar")}</h1>
        <div data-roll-intro="divider" className="section-divider" />
        <p className="!text-xs text-(--color-accent)">{t("Interactive demo · No payment or real order", "Demo interactiva · Sin pagos ni pedidos reales", "Demonstração interativa · Sem pagamentos nem pedidos reais")}</p>
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {error && error !== "sold-out" && <p role="alert" className="mb-5 text-red-300">{error === "empty" ? t("Your cart is empty. Add a dish to start another order.", "Tu carrito está vacío. Añade un plato para empezar otro pedido.", "O carrinho está vazio. Adiciona um prato para começar outro pedido.") : t("The demo order could not be placed. Try again.", "No pudimos hacer el pedido de prueba. Inténtalo otra vez.", "Não foi possível fazer o pedido de teste. Tenta novamente.")}</p>}
        {!checkedOut && unavailable.length > 0 && <div role="alert" className="mb-5 rounded-xl border border-red-300 p-4 text-red-200">
          <p>{t("Some dishes have sold out. Remove them to continue.", "Algunos platos están agotados. Quítalos para continuar.", "Alguns pratos esgotaram. Retira-os para continuar.")}</p>
          <p className="!text-sm">{[...new Set(unavailable.map((item) => localizeItem(item, lang).name))].join(" · ")}</p>
          <button type="button" className="btn-outline mt-3" onClick={() => { unavailable.forEach((item) => removeItem(item.id)); setError(""); setStep("cart"); }}>{t("Remove sold-out dishes", "Quitar platos agotados", "Retirar pratos esgotados")}</button>
        </div>}
        {checkedOut ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-(--color-accent) bg-(--color-dark-alt) p-6 sm:p-8">
            <p className="!text-xs text-(--color-accent) tracking-widest uppercase">{t("Simulation complete", "Simulación completada", "Simulação concluída")}</p>
            <h2 tabIndex="-1" ref={titleRef} className="mt-2 outline-none">{t("Demo order confirmed", "Pedido de prueba confirmado", "Pedido de teste confirmado")}</h2>
            <p className="text-(--color-gray-muted) mt-2">{receipt.persistent === false ? t("Browser storage is unavailable; this receipt is visible for this visit only.", "El navegador no puede guardar el recibo. Solo estará disponible durante esta visita.", "O navegador não consegue guardar o comprovativo. Só estará disponível durante esta visita.") : t("Your order was saved on this browser only.", "Tu pedido se guardó solo en este navegador.", "O teu pedido ficou guardado apenas neste navegador.")}{t(" The restaurant was not notified and nothing was charged.", " No se avisó al restaurante ni se hizo ningún cargo.", " O restaurante não foi notificado e não foi cobrado qualquer valor.")}</p>
            <dl className="my-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt>{t("Reference", "Referencia", "Referência")}</dt><dd className="text-(--color-accent) font-semibold">{receipt.reference}</dd></div>
              <div className="flex justify-between gap-2"><dt>{t("Mock pickup", "Recogida simulada", "Levantamento simulado")}</dt><dd>{pickupLabel(receipt.pickup)}</dd></div>
              {receipt.payment && <div className="flex justify-between gap-2"><dt>{t("Mock payment", "Pago simulado", "Pagamento simulado")}</dt><dd>{paymentLabel(receipt.payment)}</dd></div>}
              <div className="flex justify-between gap-2"><dt>{t("Mock total", "Total simulado", "Total simulado")}</dt><dd>{money(receipt.total)}</dd></div>
            </dl>
            <ul className="border-t border-(--color-gray-border) pt-3 space-y-2 text-(--color-gray-muted)">
              {receipt.items.map((item) => <li key={cartLineKey(item)}>{item.qty} × {localizeItem(item, lang).name}{item.note && <small className="block text-(--color-gray-muted)">{item.note}</small>}</li>)}
            </ul>
            <Link href="/order" className="btn-primary mt-5">{t("Start another demo order", "Empezar otro pedido de prueba", "Iniciar outro pedido de teste")}</Link>
          </section>
        ) : !items ? (
          <p role="status" className="text-center text-(--color-gray-muted)">{t("Loading your cart…", "Cargando tu carrito…", "A carregar o carrinho…")}</p>
        ) : normalized.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-(--color-gray-border) bg-(--color-dark-alt) p-7 text-center">
            <h2>{t("Your cart is empty", "Tu carrito está vacío", "O carrinho está vazio")}</h2>
            <p className="mt-2 text-(--color-gray-muted)">{t("Add a dish to try the pickup checkout.", "Añade un plato para probar el pedido para recoger.", "Adiciona um prato para experimentar um pedido para levantar.")}</p>
            <Link href="/menu" className="btn-outline mt-5">{t("Browse Menu", "Ver la carta", "Ver a carta")}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl border border-(--color-gray-border) bg-(--color-dark-alt) min-w-0">
              {step === "review" ? (
                <form id="demo-checkout" onSubmit={submit} className="p-5 sm:p-7 space-y-5">
                  <div>
                    <h2 ref={titleRef} tabIndex="-1" className="outline-none">{t("Review your pickup", "Revisa tu pedido para recoger", "Revê o teu pedido para levantar")}</h2>
                    <p className="text-(--color-gray-muted) mt-2">{t("A fictional order for Demo Guest. No contact or card details needed.", "Este pedido es ficticio. No necesitamos datos de contacto ni de tarjeta.", "Este pedido é fictício. Não é preciso indicar contactos nem dados do cartão.")}</p>
                  </div>
                  <fieldset>
                    <legend className="mb-3 text-(--color-accent) font-medium">{t("Pickup time", "Hora de recogida", "Hora de levantamento")}</legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {PICKUP_TIMES.map((slot) => (
                        <label className="flex items-center gap-2 rounded-xl border border-(--color-gray-border) has-checked:border-(--color-accent) p-3 text-sm" key={slot}>
                          <input type="radio" name="pickup" checked={pickup === slot} onChange={() => setPickup(slot)} className="accent-(--color-accent)" value={slot} />
                          {pickupLabel(slot)}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="border-t border-(--color-gray-border) pt-4">
                    <p className="text-(--color-accent) mb-2">{t("Your items", "Tus platos", "Os teus pratos")}</p>
                    <ul className="space-y-2">
                      {normalized.map((item) => <li className="flex gap-3 justify-between" key={cartLineKey(item)}><span>{item.qty} × {localizeItem(item, lang).name}{item.note && <small className="block text-(--color-gray-muted)">{item.note}</small>}</span><span className="shrink-0">{money(item.qty * item.price)}</span></li>)}
                    </ul>
                  </div>
                  <fieldset>
                    <legend className="mb-3 text-(--color-accent) font-medium">{t("Payment simulation", "Simulación de pago", "Simulação de pagamento")}</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {DEMO_PAYMENTS.map((method) => (
                        <label className="flex items-center gap-2 rounded-xl border border-(--color-gray-border) has-checked:border-(--color-accent) p-3 text-sm" key={method}>
                          <input type="radio" name="payment" checked={payment === method} onChange={() => setPayment(method)} className="accent-(--color-accent)" value={method} />
                          {paymentLabel(method)}
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 !text-xs text-(--color-gray-muted)">{t("No financial information is collected and nothing is charged.", "No se recogen datos financieros ni se hace ningún cargo.", "Não são recolhidos dados financeiros nem é cobrado qualquer valor.")}</p>
                  </fieldset>
                  <div className="flex justify-center"><button type="button" className="btn-outline" onClick={() => { setError(""); setStep("cart"); }}>{t("Back to cart", "Volver al carrito", "Voltar ao carrinho")}</button></div>
                </form>
              ) : (
                <>
                  <div className="divide-y divide-(--color-gray-border)">
                    {normalized.map((item) => <CartItem key={cartLineKey(item)} item={item}
                      unavailable={soldOut.includes(item.id)}
                      onInc={() => setQty(cartLineKey(item), item.qty + 1)}
                      onDec={() => setQty(cartLineKey(item), item.qty - 1)}
                      onRemove={() => removeItem(cartLineKey(item))}
                    />)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 border-t border-(--color-gray-border)">
                    <Link href="/menu" className="text-sm text-(--color-accent) underline underline-offset-4">{t("Add more dishes", "Añadir más platos", "Adicionar mais pratos")}</Link>
                    <button type="button" className="min-h-10 text-sm text-(--color-gray-muted) hover:text-red-300" onClick={clearCart}>{t("Clear cart", "Vaciar carrito", "Esvaziar carrinho")}</button>
                  </div>
                </>
              )}
            </div>
            <aside className="rounded-2xl border border-(--color-gray-border) bg-(--color-dark-alt) p-6 h-fit lg:sticky lg:top-24">
              <h2 data-roll-motion="title" className="text-(--color-white) mb-4 !text-2xl">{t("Order summary", "Resumen del pedido", "Resumo do pedido")}</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-(--color-gray-muted)">{t("Subtotal", "Subtotal", "Subtotal")}</dt><dd>{money(totals.subtotal)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-(--color-gray-muted)">{t("Demo tax (8%)", "Impuesto simulado (8%)", "Imposto simulado (8%)")}</dt><dd>{money(totals.tax)}</dd></div>
                <div className="border-t border-(--color-gray-border) pt-3 flex justify-between gap-2 font-medium"><dt>{t("Total", "Total", "Total")}</dt><dd className="text-(--color-accent) text-lg">{money(totals.total)}</dd></div>
              </dl>
              {step === "review" ? (
                <button key="place" type="submit" disabled={unavailable.length > 0} form="demo-checkout" className="btn-primary w-full mt-5">{t("Place demo order", "Hacer pedido de prueba", "Fazer pedido de teste")}</button>
              ) : (
                <button key="review" type="button" disabled={unavailable.length > 0} className="btn-primary w-full mt-5" onClick={(event) => { event.preventDefault(); setStep("review"); }}>{t("Review checkout", "Revisar el pedido", "Rever pedido")}</button>
              )}
            </aside>
          </div>
        )}

        {!checkedOut && step === "cart" && recent.length > 0 && (
          <div className="mx-auto max-w-xl mt-7 rounded-2xl border border-(--color-gray-border) bg-(--color-dark-alt) p-5">
            <h2 className="!text-2xl">{t("Recent demo orders", "Pedidos de prueba recientes", "Pedidos de teste recentes")}</h2>
            <ul className="mt-3 space-y-2">
              {recent.map((order) => <li key={order.reference}><button type="button" className="btn-outline w-full justify-between gap-3 !px-3" onClick={() => { setReceipt(order); setStep("confirmation"); }}><span>{order.reference}</span><span>{money(order.total)}</span></button></li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
