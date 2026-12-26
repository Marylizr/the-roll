"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";
import { catalogGroup, catalogSearch, localizeItem } from "@/lib/catalogLocale";
import Image from "next/image";
import { useFloorDemo } from "@/lib/floorStore";
import { useMenuDemo } from "@/lib/demoMenuStore";
import { matchesAllergenFilter } from "@/lib/menuAttributes";
import { SmartMenuFilters, DishDetails, PairingSuggestion } from "@/components/SmartMenu";
import { MENU_GROUPS } from "@/lib/cartStoreCatalog";
import { useTableDemo, openTable, sendRound, requestHelp, payOnline, requestCash, getSettlement, moneyCents, runTableAction } from "@/lib/tableStore";
import s from "./table.module.css";

const dishes = MENU_GROUPS.flatMap(([group, , items]) => items.map((item) => ({ ...item, group })));
function revealCategoryPill(rail, pill) {
  if (!rail || !pill || !window.matchMedia("(max-width:740px)").matches) return;
  const bounds = rail.getBoundingClientRect(), button = pill.getBoundingClientRect();
  if (button.left < bounds.left + 5) rail.scrollLeft += button.left - bounds.left - 5;
  else if (button.right > bounds.right - 5) rail.scrollLeft += button.right - bounds.right + 5;
}
export default function TableClient({ id }) {
  const { lang, locale, t } = useLocale();
  const STAGES = { received: t("Received", "Recibida", "Recebido"), preparing: t("In the kitchen", "En cocina", "Na cozinha"), ready: t("Ready to serve", "Lista para servir", "Pronto a servir"), served: t("Served", "Servida", "Servido") };
  const PAYMENTS = { online: t("Online payment (demo)", "Pago en línea (demo)", "Pagamento online (demonstração)"), cash: t("Cash at the counter (demo)", "Efectivo en caja (demo)", "Numerário na caixa (demonstração)") };

  const { tables } = useTableDemo();
  const table = tables[id];
  const sidebarRef = useRef(null);
  const hasTable = Boolean(table);

  // Keep the summary nearby only while the whole panel fits below the header.
  // Long tabs and payment lists must travel with the page, not stick out of view.
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!hasTable || !sidebar || typeof ResizeObserver === "undefined") return;
    const updateFit = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const header = document.querySelector("body header")?.getBoundingClientRect().height ?? 0;
      const inset = Math.max(6 * rem, header + .5 * rem);
      sidebar.dataset.sticky = String(sidebar.getBoundingClientRect().height + inset + rem <= window.innerHeight);
    };
    const observer = new ResizeObserver(updateFit);
    observer.observe(sidebar);
    window.addEventListener("resize", updateFit);
    updateFit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateFit);
      delete sidebar.dataset.sticky;
    };
  }, [hasTable]);
  const { assignment } = useFloorDemo();
  const reserved = !table && assignment?.id === id && !assignment.sessionId;
  const { soldOut } = useMenuDemo();
  const [excluded, setExcluded] = useState([]);
  const [group, setGroup] = useState("all");
  const [visibleGroup, setVisibleGroup] = useState(null);
  const railRef = useRef(null);
  const resultsRef = useRef(null);
  const categoryJump = useRef(false);
  const [query, setQuery] = useState("");
  const [draftState, setDraft] = useState({ sessionId: null, lines: {} });
  const [reviewState, setReviewState] = useState(null);
  const [notice, setNotice] = useState({ lang, text: "" });
  if (notice.lang !== lang) setNotice({ lang, text: "" });
  const message = notice.lang === lang ? notice.text : "";
  const setMessage = (text) => setNotice({ lang, text });
  const active = table?.status === "open";
  const totals = getSettlement(table);
  const canOrder = active && !totals.receipts.length;
  const draft = draftState.sessionId === table?.sessionId ? draftState.lines : {};
  const review = Boolean(table?.sessionId && reviewState === table.sessionId);
  const lines = dishes.filter((dish) => draft[dish.id]?.qty).map((dish) => ({ ...dish, ...draft[dish.id] }));
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const roundTotal = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.qty, 0);
  const search = catalogSearch(query.trim());
  const results = dishes.map((dish) => ({ ...dish, ...localizeItem(dish, lang) })).filter((dish) => (group === "all" || dish.group === group) && matchesAllergenFilter(dish.id, excluded) &&
    (!search || [dish.name, dish.desc, ...(dish.list ?? [])].some((value) => catalogSearch(value).includes(search))));

  const groups = MENU_GROUPS.map(([key]) => [key, catalogGroup(key, t), results.filter(dish => dish.group === key)]).filter(([, , items]) => items.length);
  const visibleGroupKeys = groups.map(([key]) => key).join("|");

  function chooseCategory(key) {
    if (key === group) return;
    categoryJump.current = window.matchMedia("(max-width:740px)").matches;
    setGroup(key);
  }

  // On mobile, switching the filter while deep in the catalog keeps the new
  // results immediately below the compact rail rather than above the viewport.
  useEffect(() => {
    const rail = railRef.current;
    const content = resultsRef.current;
    if (!categoryJump.current || !rail || !content) return;
    categoryJump.current = false;
    const offset = (document.querySelector("body > header")?.getBoundingClientRect().height ?? 80) + rail.getBoundingClientRect().height + 8;
    window.scrollBy({top: content.getBoundingClientRect().top - offset, behavior:"instant"});
  }, [group]);

  // In the grouped "All" view, distinguish the current visible section from
  // the actual filter selection (All stays selected). Never jump vertically
  // while the customer is reading or adding dishes.
  useEffect(() => {
    const rail = railRef.current;
    const content = resultsRef.current;
    if (!canOrder || group !== "all" || !rail || !content) return;
    let frame = 0;
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!window.matchMedia("(max-width:740px)").matches) { setVisibleGroup(null); return; }
        const line = Math.max(0, rail.getBoundingClientRect().bottom) + 10;
        const sections = [...content.querySelectorAll("[data-menu-section]")];
        const current = sections.find(section => {
          const box = section.getBoundingClientRect();
          return box.bottom > line && box.top < window.innerHeight && line < window.innerHeight;
        });
        setVisibleGroup(current?.dataset.menuSection ?? null);
      });
    };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(refresh) : null;
    observer?.observe(content);
    window.addEventListener("scroll", refresh, {passive:true});
    window.addEventListener("resize", refresh);
    refresh();
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", refresh); window.removeEventListener("resize", refresh); };
  }, [canOrder, group, visibleGroupKeys]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !window.matchMedia("(max-width:740px)").matches) return;
    const key = group === "all" ? visibleGroup ?? "all" : group;
    const pill = rail.querySelector(`[data-category="${key}"]`);
    if (!pill) return;
    // A scroll-spy update must not pull the horizontal rail away from the
    // button a keyboard user has just focused.
    if (group === "all" && rail.contains(document.activeElement) && document.activeElement !== pill) return;
    revealCategoryPill(rail, pill);
  }, [group, visibleGroup]);

  function change(id, qty, note) {
    if (!canOrder) return;
    setReviewState(null);
    const line = draft[id] ?? { qty: 0, note: "" };
    setDraft({ sessionId: table.sessionId, lines: { ...draft, [id]: { qty: Math.max(0, Math.min(20, qty)), note: qty ? note ?? line.note : "" } } });
  }

  async function action(fn, args, success, after) {
    try {
      const result = await runTableAction(() => fn(...args));
      if (result === false || result?.ok === false || result?.error) {
        setMessage(t("Couldn’t complete that step. Check the latest table status and try again.", "No se pudo completar ese paso. Consulta el estado de la mesa y vuelve a intentarlo.", "Não foi possível concluir esse passo. Consulta o estado da mesa e volta a tentar."));
        return;
      }
      setMessage(success);
      after?.();
    } catch {
      setMessage(t("Couldn’t complete that step. Check the latest table status and try again.", "No se pudo completar ese paso. Consulta el estado de la mesa y vuelve a intentarlo.", "Não foi possível concluir esse passo. Consulta o estado da mesa e volta a tentar."));
    }
  }

  return (
    <section className={`roll-dot-field ${s.page}`} aria-labelledby="table-title">
      <header className={s.intro}>
        <p className={s.kicker}>{t("The Roll · Tableside", "The Roll · En tu mesa", "The Roll · À mesa")}</p>
        <h1 id="table-title">{t("Table", "Mesa", "Mesa")} {id.padStart(2, "0")}</h1>
        <p className={s.introCopy}>{t("Order another round whenever you like. Settle the tab when you’re ready.", "Pide otra ronda cuando quieras. Paga la cuenta cuando estés listo.", "Faz outro pedido quando quiseres. Paga a conta quando estiveres pronto.")}</p>
        <p className={s.demo}>{t("Interactive demo · No real food orders, staff calls or payments", "Demo interactiva · Sin pedidos, avisos ni pagos reales", "Demonstração interativa · Sem pedidos, chamadas ou pagamentos reais")}</p>
      </header>

      <p className={s.status} aria-live="polite">{message}</p>
      {!table && (
        <section className={`${s.panel} ${s.start}`}>
          {reserved ? <>
            <h2>{t("Reserved","Reservada","Reservada")}</h2>
            <p>{t("Ask staff to check you in before opening a tab.","Pide al equipo que confirme tu llegada antes de abrir la cuenta.","Pede à equipa que confirme a tua chegada antes de abrires a conta.")}</p>
          </> : <>
          <h2>{t("Start your table tab", "Abre la cuenta de tu mesa", "Abre a conta da tua mesa")}</h2>
          <p>{t("Pick your first round and send it to the demo kitchen.", "Elige los primeros platos y envíalos a la cocina de la demo.", "Escolhe os primeiros pratos e envia-os à cozinha da demonstração.")}</p>
          <button type="button" className={s.primary} onClick={() => action(openTable, [id], t("Table tab opened.", "Cuenta abierta.", "Conta aberta."))}>{t("Open table tab", "Abrir cuenta", "Abrir conta")}</button>
          </>}
        </section>
      )}

      {table && (
        <div className={`${s.layout} ${!canOrder ? s.closed : ""}`}>
          {canOrder && <section className={s.menu} aria-labelledby="table-menu">
            <div className={s.menuHeading}>
              <h2 id="table-menu" className={s.jumpTarget}>{t("Choose your dishes", "Elige tus platos", "Escolhe os teus pratos")}</h2>
              <a className={s.billLink} href="#table-bill">{t("View tab", "Ver cuenta", "Ver conta")}{count > 0 ? t(` · ${count} in draft`, ` · ${count} en borrador`, ` · ${count} no rascunho`) : ""}</a>
            </div>
            <label className={s.search}>{t("Search the menu", "Buscar en la carta", "Pesquisar na ementa")}
              <input value={query} type="search" placeholder={t("Try salmon or matcha", "Prueba con salmón o matcha", "Experimenta salmão ou matcha")} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <SmartMenuFilters excluded={excluded} setExcluded={setExcluded} />
            <div ref={railRef} className={s.categoryRail} role="group" aria-label={t("Menu category", "Categoría de la carta", "Categoria da ementa")}>
              {[["all", t("All", "Todo", "Tudo")], ...MENU_GROUPS].map(([key, label]) => <button key={key} type="button" data-category={key} aria-pressed={group === key} aria-current={group === "all" && key === visibleGroup ? "location" : undefined} onFocus={(event) => revealCategoryPill(railRef.current, event.currentTarget)} onClick={() => chooseCategory(key)}>{key === "all" ? label : catalogGroup(key, t)}</button>)}
            </div>
            <div ref={resultsRef} className={s.categoryResults}>
            {results.length === 0 && <div className={s.emptyResults}>
              <p role="status">{t("No dishes match. Try a different search or category.", "No hay platos que coincidan. Prueba otra búsqueda o categoría.", "Não há pratos correspondentes. Experimenta outra pesquisa ou categoria.")}</p>
              <button type="button" className={s.secondary} onClick={() => {setQuery("");setExcluded([]);chooseCategory("all");}}>{t("Clear filters", "Quitar filtros", "Limpar filtros")}</button>
            </div>}
            {groups.map(([key,title,items]) => <section key={key} data-menu-section={key} aria-labelledby={`table-menu-${key}`} className={s.categorySection}>
              <h3 id={`table-menu-${key}`} className={s.categoryHeading}>{title}</h3>
              <ul className={s.dishes}>
              {items.map((dish) => {
                const qty = draft[dish.id]?.qty ?? 0;
                const unavailable = soldOut.includes(dish.id);
                return <li key={dish.id} className={s.dish}>
                  <Image src={dish.image} alt="" width={148} height={148} className={s.dishPhoto} />
                  <div className={s.dishCopy}>
                    <h4>{dish.name}</h4>
                    <p>{dish.desc ?? dish.list?.join(" · ")}</p>
                    <strong>{moneyCents(Math.round(dish.price * 100))}</strong>
                    {unavailable && <p className={s.soldOut} role="status">{t("Sold out","Agotado","Esgotado")}</p>}
                    <DishDetails id={dish.id} />
                  </div>
                  <div className={s.qty} aria-label={t(`Quantity for ${dish.name}`, `Cantidad de ${dish.name}`, `Quantidade de ${dish.name}`)} role="group">
                    <button type="button" disabled={!qty} onClick={() => change(dish.id, qty - 1)} aria-label={t(`Remove one ${dish.name}`, `Quitar una unidad de ${dish.name}`, `Retirar uma unidade de ${dish.name}`)}>−</button>
                    <span aria-live="polite">{qty}</span>
                    <button type="button" disabled={qty >= 20 || unavailable} onClick={() => change(dish.id, qty + 1)} aria-label={t(`Add one ${dish.name}`, `Añadir una unidad de ${dish.name}`, `Adicionar uma unidade de ${dish.name}`)}>+</button>
                  </div>
                  {qty > 0 && <div className={s.pairing}><PairingSuggestion id={dish.id} soldOut={soldOut} excluded={excluded} onAdd={(pair) => change(pair.id, (draft[pair.id]?.qty ?? 0) + 1)} /></div>}
                  {qty > 0 && <label className={s.note}>{t("Dish note", "Nota para el plato", "Nota sobre o prato")} <span>{t("(optional · preferences only; no personal or allergy details)", "(opcional · solo preferencias; sin datos personales ni sobre alergias)", "(opcional · apenas preferências; sem dados pessoais nem informação sobre alergias)")}</span>
                    <input value={draft[dish.id]?.note ?? ""} maxLength={120} placeholder={t("e.g. sauce on the side", "p. ej., salsa aparte", "p. ex., molho à parte")} onChange={(e) => change(dish.id, qty, e.target.value)} />
                  </label>}
                </li>;
              })}
              </ul>
            </section>)}
            </div>
          </section>}

          <aside id="table-bill" ref={sidebarRef} className={s.sidebar} aria-label={t("Your round and table bill", "Tu ronda y la cuenta", "O teu pedido e a conta")}>
            {canOrder && <section className={s.panel} aria-labelledby="next-round">
              <div className={s.billHeading}><h2 id="next-round">{review ? t("Review this round", "Revisar esta ronda", "Rever este pedido") : t("Next round", "Siguiente ronda", "Próximo pedido")}</h2><a className={s.billLink} href="#table-menu">{t("Back to menu", "Volver a la carta", "Voltar à ementa")}</a></div>
              {lines.length === 0 ? <p>{t("Choose dishes to start your next round.", "Elige platos para empezar la siguiente ronda.", "Escolhe os pratos para começar o próximo pedido.")}</p> : <>
                <ul className={s.lines}>{lines.map((line) => <li key={line.id}>
                  <span>{line.qty} × {localizeItem(line, lang).name}{line.note && <small>{line.note}</small>}</span>
                  <strong>{moneyCents(Math.round(line.price * 100) * line.qty)}</strong>
                </li>)}</ul>
                <div className={s.totalLine}><span>{t("Round subtotal", "Subtotal de la ronda", "Subtotal do pedido")}</span><strong>{moneyCents(roundTotal)}</strong></div>
                {review ? <>
                  {lines.some(line => soldOut.includes(line.id)) && <p role="status">{t("Remove sold-out dishes from the draft before sending.","Elimina del borrador los platos agotados antes de enviarlo.","Retira os pratos esgotados do rascunho antes de o enviares.")}</p>}
                  <p>{t("This adds the round to your open tab and sends it to the simulated kitchen.", "Esto añade la ronda a tu cuenta y la envía a la cocina simulada.", "Isto adiciona o pedido à tua conta e envia-o à cozinha simulada.")}</p>
                  <button type="button" className={s.primary} disabled={lines.some(line => soldOut.includes(line.id))} onClick={() => action(sendRound, [id, lines.map(({ id, name, price, qty, image, note }) => ({ id, name, price, qty, image, note: note.trim() })), table.sessionId], t("Round sent to the demo kitchen.", "Ronda enviada a la cocina de la demo.", "Pedido enviado para a cozinha da demonstração."), () => { setDraft({ sessionId: table.sessionId, lines: {} }); setReviewState(null); })}>{t("Send round to kitchen", "Enviar ronda a cocina", "Enviar pedido para a cozinha")}</button>
                  <button type="button" className={s.secondary} onClick={() => setReviewState(null)}>{t("Keep editing", "Seguir editando", "Continuar a editar")}</button>
                </> : <button type="button" className={s.primary} onClick={() => setReviewState(table.sessionId)}>{t("Review round", "Revisar ronda", "Rever pedido")}</button>}
              </>}
            </section>}

            <section className={s.panel} aria-labelledby="open-tab">
              <div className={s.billHeading}><h2 id="open-tab">{t("Your table tab", "La cuenta de tu mesa", "A conta da tua mesa")}</h2><span className={s.chip}>{table.status === "paid" ? t("Settled", "Pagada", "Paga") : table.status === "cash_pending" ? t("Cash pending", "Pendiente de efectivo", "Numerário pendente") : totals.paidCents > 0 ? t("Part-paid","Pago parcial","Pagamento parcial") : t("Open", "Abierta", "Aberta")}</span></div>
              {table.orders.length === 0 ? <p>{t("Sent rounds and kitchen updates will appear here.", "Aquí aparecerán las rondas enviadas y las novedades de cocina.", "Os pedidos enviados e as atualizações da cozinha aparecem aqui.")}</p> : (
                <ol className={s.rounds} aria-label={t("Rounds sent to the kitchen", "Rondas enviadas a cocina", "Pedidos enviados para a cozinha")}>
                  {table.orders.map((order, index) => <li key={order.id}>
                    <div className={s.billHeading}><strong>{t("Round", "Ronda", "Pedido")} {index + 1}</strong><span className={s.chip} role="status">{STAGES[order.status] ?? order.status}</span></div>
                    <ul className={s.lines}>{order.items.map((item, lineIndex) => <li key={`${item.id}-${lineIndex}`}><span>{item.qty} × {localizeItem(item, lang).name}{item.note && <small>{item.note}</small>}</span><strong>{moneyCents(Math.round(item.price * 100) * item.qty)}</strong></li>)}</ul>
                  </li>)}
                </ol>
              )}
              <dl className={s.totals}>
                <div><dt>{t("Subtotal", "Subtotal", "Subtotal")}</dt><dd>{moneyCents(totals.subtotalCents)}</dd></div>
                <div><dt>{t("Demo tax", "Impuesto simulado", "Imposto simulado")}</dt><dd>{moneyCents(totals.taxCents)}</dd></div>
                {totals.paidCents > 0 && <div><dt>{t("Paid","Pagado","Pago")}</dt><dd>{moneyCents(totals.paidCents)}</dd></div>}
                <div className={s.totalLine}><dt>{table.status === "paid" ? t("Total settled", "Total pagado", "Total pago") : t("Total due", "Total a pagar", "Total a pagar")}</dt><dd>{moneyCents(table.status === "paid" ? totals.totalCents : totals.dueCents)}</dd></div>
              </dl>
              {totals.receipts.length > 0 && <section className={s.receiptList} aria-label={t("Demo receipts","Recibos simulados","Recibos simulados")}>
                <h3>{t("Demo receipts","Recibos simulados","Recibos simulados")}</h3>
                <ol className={s.lines}>{totals.receipts.map((receipt) => <li key={receipt.id}><span>{PAYMENTS[receipt.method] ?? t("Demo payment","Pago simulado","Pagamento simulado")}<small>{receipt.kind === "units" ? t("By dish","Por platos","Por pratos") : receipt.kind === "equal" ? t("Equal shares","A partes iguales","Em partes iguais") : t("Full balance","Saldo completo","Saldo total")}{Number.isFinite(Date.parse(receipt.at)) ? ` · ${new Date(receipt.at).toLocaleTimeString(locale,{hour:"numeric",minute:"2-digit"})}` : ""}</small></span><strong>{moneyCents(receipt.amountCents)}</strong></li>)}</ol>
                <p>{t("No money was collected.","No se cobró nada.","Não foi cobrado nenhum valor.")}</p>
              </section>}
              {table.status === "cash_pending" && <p role="status">{t("Cash requested. The demo counter will mark your tab as settled. No payment is due in real life.", "Has elegido efectivo. La caja de la demo marcará la cuenta como pagada. No hay que pagar nada de verdad.", "Escolheste numerário. A caixa da demonstração vai marcar a conta como paga. Não tens de pagar nada na realidade.")}</p>}
              {active && totals.dueCents > 0 && (count > 0 && canOrder ? <p>{t("Send or remove the dishes in your draft before settling the tab.", "Envía o elimina los platos del borrador antes de pagar la cuenta.", "Envia ou retira os pratos do rascunho antes de pagares a conta.")}</p> : <Settlement key={table.sessionId} id={id} table={table} action={action} />)}
              {table.status !== "paid" && <button type="button" className={s.secondary} disabled={table.helpRequested} onClick={() => action(requestHelp, [id, table.sessionId], t("Help requested from the demo staff.", "Aviso enviado al equipo de la demo.", "Pedido de assistência enviado à equipa da demonstração."))}>{table.helpRequested ? t("Help requested", "Aviso enviado", "Assistência pedida") : t("Request help", "Pedir ayuda", "Pedir assistência")}</button>}
            </section>
          </aside>
        </div>
      )}
      {canOrder && <div className={s.mobileDock}>
        <div><small>{count > 0 ? t(`${count} item${count === 1 ? "" : "s"} in draft`, `${count} ${count === 1 ? "plato" : "platos"} en borrador`, `${count} ${count === 1 ? "prato" : "pratos"} no rascunho`) : t("Table tab", "Cuenta de la mesa", "Conta da mesa")}</small><strong>{moneyCents(count > 0 ? roundTotal : totals.dueCents)}</strong></div>
        <a className={s.primary} href={count > 0 ? "#table-bill" : "#open-tab"} onClick={() => count > 0 && setReviewState(table.sessionId)}>{count > 0 ? t("Review round", "Revisar ronda", "Rever pedido") : t("View tab", "Ver cuenta", "Ver conta")}</a>
      </div>}
    </section>
  );
}


function Settlement({ id, table, action }) {
  const { lang, t } = useLocale();
  const [mode, setMode] = useState("full");
  const [people, setPeople] = useState(() => Math.max(2, Math.min(12, table.guestCount ?? 2)));
  const [chosen, setChosen] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const bill = getSettlement(table, people);
  const splitKind = bill.plan?.kind;
  const currentMode = mode === "full" || !splitKind || mode === splitKind ? mode : "full";
  const slots = currentMode === "units" ? bill.units : bill.shares;
  const keys = currentMode === "full" ? [] : slots.filter(line => !line.paid && chosen.includes(line.key)).map(line => line.key);
  const amount = currentMode === "full" ? bill.dueCents : slots.filter(line => keys.includes(line.key)).reduce((sum,line) => sum + line.amountCents, 0);
  const visibleConfirm = confirm?.fingerprint === bill.fingerprint ? confirm : null;
  const canConfirm = amount > 0;
  const options = [["full",t("Full balance","Saldo completo","Saldo total")],["units",t("By dish","Por platos","Por pratos")],["equal",t("Equal shares","A partes iguales","Em partes iguais")]];
  const modeCopy = {
    full:t("Pay the outstanding balance.","Paga el saldo pendiente.","Paga o saldo em falta."),
    units:t("Select the units you want to pay for. Prices include demo tax.","Elige las unidades que quieres pagar. Los importes incluyen el impuesto simulado.","Escolhe as unidades que queres pagar. Os valores incluem o imposto simulado."),
    equal:t("Select the shares you want to pay. Any extra cent is assigned from the first share onward.","Elige las partes que quieres pagar. Los céntimos sobrantes se asignan desde la primera parte.","Escolhe as partes que queres pagar. Os cêntimos que sobram são atribuídos a partir da primeira parte.")
  };
  return <section className={s.settlement} aria-label={t("Settle the bill","Pagar la cuenta","Pagar a conta")}>
    <h3>{t("Settle the bill","Pagar la cuenta","Pagar a conta")}</h3>
    <p>{t("The bill is frozen after the first payment. All payments are simulated.","La cuenta se bloquea después del primer pago. Todos los pagos son simulados.","A conta fica fechada a novos pedidos depois do primeiro pagamento. Todos os pagamentos são simulados.")}</p>
    <div className={s.filters} role="group" aria-label={t("Split method","Modo de reparto","Forma de divisão")}>
      {options.map(([kind,name]) => <button key={kind} type="button" disabled={kind !== "full" && Boolean(splitKind && splitKind !== kind)} aria-pressed={kind === currentMode} onClick={() => {setMode(kind);setChosen([]);setConfirm(null);}}>{name}</button>)}
    </div>
    <p>{modeCopy[currentMode]}</p>
    {currentMode === "equal" && <label className={s.people}>{t("People","Personas","Pessoas")} <select value={bill.plan?.people ?? people} disabled={Boolean(splitKind)} onChange={(e) => {setPeople(Number(e.target.value));setChosen([]);setConfirm(null);}}>{Array.from({length:11},(_,i)=><option key={i+2} value={i+2}>{i+2}</option>)}</select></label>}
    {currentMode !== "full" && <ul className={s.splitChoices}>{slots.map(line => <li key={line.key}>
      <label>
        <input type="checkbox" disabled={line.paid} checked={!line.paid && chosen.includes(line.key)} onChange={(e) => {setChosen(current => e.target.checked ? [...current,line.key] : current.filter(key => key !== line.key));setConfirm(null);}} />
        <span>{currentMode === "units" ? <>{localizeItem(line.item,lang).name} <small>{t(`Round ${line.round} · Unit ${line.unit}`,`Ronda ${line.round} · Unidad ${line.unit}`,`Pedido ${line.round} · Unidade ${line.unit}`)}</small></> : t(`Share ${line.number}`,`Parte ${line.number}`,`Parte ${line.number}`)}</span>
        <strong>{line.paid ? t("Paid","Pagado","Pago") : moneyCents(line.amountCents)}</strong>
      </label>
    </li>)}</ul>}
    {visibleConfirm ? <div className={s.payConfirm}>
      <p>{visibleConfirm.method === "cash" ? t(`Request cash payment for ${moneyCents(visibleConfirm.amount)} at the demo counter?`, `¿Solicitar el pago en efectivo de ${moneyCents(visibleConfirm.amount)} en la caja de la demo?`, `Pedir pagamento em numerário de ${moneyCents(visibleConfirm.amount)} na caixa da demonstração?`) : t(`Simulate an online payment of ${moneyCents(visibleConfirm.amount)}?`,`¿Simular un pago en línea de ${moneyCents(visibleConfirm.amount)}?`,`Simular um pagamento online de ${moneyCents(visibleConfirm.amount)}?`)}</p>
      <button type="button" className={s.primary} onClick={() => {
        if (visibleConfirm.method === "cash") action(requestCash,[id,table.sessionId,visibleConfirm.amount,visibleConfirm.fingerprint],t("Cash payment requested at the demo counter.","Pago en efectivo solicitado en la caja de la demo.","Pagamento em numerário solicitado na caixa da demonstração."),() => setConfirm(null));
        else action(payOnline,[id,table.sessionId,visibleConfirm.amount,visibleConfirm.selection],t("Your demo payment is complete.","Pago simulado completado.","Pagamento simulado concluído."),() => {setConfirm(null);setChosen([]);});
      }}>{visibleConfirm.method === "cash" ? t("Confirm cash request","Confirmar pago en efectivo","Confirmar pedido de pagamento em numerário") : t("Confirm demo payment","Confirmar pago simulado","Confirmar pagamento simulado")}</button>
      <button type="button" className={s.secondary} onClick={() => setConfirm(null)}>{t("Not yet","Todavía no","Ainda não")}</button>
    </div> : <div className={s.paymentChoices}>
      <button type="button" className={s.primary} disabled={!canConfirm} onClick={() => setConfirm({method:"online",amount,fingerprint:bill.fingerprint,selection:{kind:currentMode,keys,people:bill.plan?.people ?? people,fingerprint:bill.fingerprint}})}>{currentMode === "full" ? t("Pay online (demo)","Pagar en línea (demo)","Pagar online (demonstração)") : t(`Pay ${moneyCents(amount)} (demo)`,`Pagar ${moneyCents(amount)} (demo)`,`Pagar ${moneyCents(amount)} (demonstração)`)}</button>
      {currentMode === "full" && <button type="button" className={s.secondary} onClick={() => setConfirm({method:"cash",amount:bill.dueCents,fingerprint:bill.fingerprint})}>{t("Pay cash at the counter","Pagar en efectivo en caja","Pagar em numerário na caixa")}</button>}
    </div>}
  </section>;
}
