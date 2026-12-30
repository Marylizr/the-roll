"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { useFloorDemo } from "@/lib/floorStore";
import { localizeItem } from "@/lib/catalogLocale";
import {sharedToken} from "@/lib/tableTransport";
import Link from "next/link";
import {
  TABLE_IDS, useTableDemo, advanceOrder, clearHelp, confirmCash, resetTable, openTable,
  getSettlement, moneyCents, runTableAction,
} from "@/lib/tableStore";
import styles from "./service.module.css";

function ticketTime(stamp, locale) {
  const date = new Date(stamp);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

function TableBadge({ state, children }) {
  return <span className={styles.badge} data-state={state}>{children}</span>;
}

export default function ServiceClient() {
  const { lang, locale, t } = useLocale();
  const ORDER_STATUS = {
    received: { label: t("New order", "Nuevo pedido", "Novo pedido"), action: t("Start preparing", "Empezar a preparar", "Começar a preparar") },
    preparing: { label: t("Preparing", "En preparación", "Em preparação"), action: t("Mark ready", "Marcar como listo", "Marcar como pronto") },
    ready: { label: t("Ready to serve", "Listo para servir", "Pronto a servir"), action: t("Mark served", "Marcar como servido", "Marcar como servido") },
    served: { label: t("Served", "Servido", "Servido") },
  };
  const TABLE_STATUS = {
    open: t("Tab open", "Cuenta abierta", "Conta aberta"),
    cash_pending: t("Cash due", "Efectivo pendiente", "Numerário pendente"),
    paid: t("Paid", "Pagada", "Paga"),
    idle: t("Available", "Disponible", "Disponível"),
    reserved: t("Reserved", "Reservada", "Reservada"),
  };

  const { assignment } = useFloorDemo();
  const { tables = {}, shared, offline, guestLinks, training } = useTableDemo() || {};
  const guestUrl=id=>guestLinks?.[id]?guestLinks[id]+"&lang="+lang:`/table/${id}?lang=${lang}`;
  const [history, setHistory] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [notice, setNotice] = useState({ lang, text: "" });
  if (notice.lang !== lang) setNotice({ lang, text: "" });
  const message = notice.lang === lang ? notice.text : "";
  const setMessage = (text) => setNotice({ lang, text });

  const overview = TABLE_IDS.map((id) => {
    const table = tables[id];
    const state = TABLE_STATUS[table?.status] ? table.status : assignment?.id === id && !assignment.sessionId ? "reserved" : "idle";
    const bill = getSettlement(table);
    return { id, table, state, bill };
  });
  const tickets = overview.flatMap(({ id, table }) => (table?.orders || []).map((order, index) => ({
    ...order, tableId: id, round: index + 1,
  }))).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const activeTickets = tickets.filter((ticket) => ticket.status !== "served");
  const servedTickets = tickets.filter((ticket) => ticket.status === "served").reverse();
  const shownTickets = history ? servedTickets : activeTickets;
  const help = overview.filter(({ table }) => table?.helpRequested);
  const cash = overview.filter(({ state }) => state === "cash_pending");

  async function run(action, success) {
    const result = await runTableAction(action).catch(() => false);
    setMessage(result === false || result?.ok === false
      ? t("That action is no longer available. Check the latest table status and try again.", "Esa acción ya no está disponible. Consulta el estado de la mesa y vuelve a intentarlo.", "Essa ação já não está disponível. Consulta o estado da mesa e volta a tentar.")
      : success);
  }

  return (
    <div className={styles.service}>
      <section className={`roll-dot-field ${styles.hero}`}>
        <div className={styles.wrapper}>
          <div className={styles.kicker}>The Roll <span aria-hidden="true">/</span> {t("Staff demo", "Demo del equipo", "Demonstração da equipa")}</div>
          <h1>{t("Kitchen & till", "Cocina y caja", "Cozinha e caixa")}</h1>
          <p>{t("Prepare each round, answer table calls and settle demo tabs.", "Prepara los pedidos, atiende los avisos y cierra las cuentas de la demo.", "Prepara os pedidos, atende as chamadas e fecha as contas da demonstração.")}</p>
          <p className={styles.demo}>{shared?t("Shared local kitchen · Updates across devices.","Cocina local compartida · Actualización entre dispositivos.","Cozinha local partilhada · Atualização entre dispositivos."):t("Simulation only. Open a guest view in this browser to see live demo updates. No real orders or payments.", "Solo una simulación. Abre una mesa en este navegador para ver las actualizaciones. No hay pedidos ni pagos reales.", "Apenas uma simulação. Abre a vista de uma mesa neste navegador para veres as atualizações. Não há pedidos nem pagamentos reais.")}</p>
          <nav className={styles.quickLinks} aria-label={t("Staff tools","Herramientas del equipo","Ferramentas da equipa")}>
            {shared&&<Link className={styles.secondary} href={`/table?room=${sharedToken()}&lang=${lang}`}>{t("Table QR codes","QR de las mesas","QR das mesas")}</Link>}
            <Link className={styles.secondary} href="/service/waitlist">{t("Manage waitlist", "Gestionar lista de espera", "Gerir lista de espera")}</Link>
            <Link className={styles.secondary} href="/service/floor">{t("Floor plan","Plano de sala","Planta da sala")}</Link>
            <Link className={styles.secondary} href={shared?`/service/menu?room=${sharedToken()}&lang=${lang}`:"/service/menu"}>{t("Menu availability","Disponibilidad de la carta","Disponibilidade da ementa")}</Link>
          </nav>
        </div>
      </section>

      <div className={styles.content}>
        <dl className={styles.metrics} aria-label={t("Service overview", "Resumen del servicio", "Resumo do serviço")}>
          <div><dt>{t("Kitchen queue", "Cola de cocina", "Fila da cozinha")}</dt><dd>{activeTickets.length}</dd></div>
          <div><dt>{t("Help requests", "Avisos de mesa", "Pedidos de assistência")}</dt><dd>{help.length}</dd></div>
          <div><dt>{t("Cash due", "Efectivo pendiente", "Numerário pendente")}</dt><dd>{cash.length}</dd></div>
        </dl>
        <p role="status" className={styles.feedback}>{offline?t("Disconnected. Check Wi-Fi.","Sin conexión. Revisa la wifi.","Sem ligação. Verifica o Wi-Fi."):message}</p>

        <div className={styles.dashboard}>
          <div className={styles.left}>
            {help.length > 0 && (
              <section className={styles.help} aria-labelledby="service-help">
                <h2 id="service-help">{t("Tables calling for help", "Mesas que piden ayuda", "Mesas que pedem assistência")}</h2>
                <ul>
                  {help.map(({ id }) => (
                    <li key={id}><strong>{t("Table", "Mesa", "Mesa")} {id}</strong>
                      <button className={styles.secondary} type="button" aria-label={t(`Acknowledge help for table ${id}`, `Atender aviso de la mesa ${id}`, `Atender pedido de assistência da mesa ${id}`)}
                        onClick={() => run(() => clearHelp(id), t(`Help request from table ${id} acknowledged.`, `Aviso de la mesa ${id} atendido.`, `Pedido de assistência da mesa ${id} atendido.`))}>{t("Acknowledge", "Atender aviso", "Atender pedido")}</button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="service-orders">
              <div className={styles.sectionHead}>
                <div>
                  <span className={styles.kicker}>{t("01 / Pass", "01 / Pase", "01 / Cozinha")}</span>
                  <h2 id="service-orders">{t("Kitchen tickets", "Comandas de cocina", "Pedidos da cozinha")}</h2>
                </div>
                <div className={styles.switch} aria-label={t("Ticket view", "Vista de comandas", "Vista dos pedidos")}>
                  <button type="button" aria-pressed={!history} onClick={() => setHistory(false)}>{t("Active","Activos","Ativos")} ({activeTickets.length})</button>
                  <button type="button" aria-pressed={history} onClick={() => setHistory(true)}>{t("Served","Servidos","Servidos")} ({servedTickets.length})</button>
                </div>
              </div>

              {shownTickets.length === 0 ? (
                <div className={styles.empty}>
                  <strong>{history ? t("No served rounds yet", "Aún no se ha servido ninguna ronda", "Ainda não foi servido nenhum pedido") : t("The kitchen is clear", "No hay pedidos pendientes", "Não há pedidos pendentes")}</strong>
                  <p>{history ? t("Completed rounds appear here until their table is reset.", "Las rondas completadas aparecen aquí hasta que se reinicie la mesa.", "Os pedidos concluídos aparecem aqui até que a mesa seja reposta.") : t("Send a round from any guest table and its dishes will appear here.", "Envía una ronda desde cualquier mesa y sus platos aparecerán aquí.", "Envia um pedido de qualquer mesa e os pratos aparecem aqui.")}</p>
                  {!history && <Link className={styles.secondary} href={guestUrl("1")} target="_blank" rel="noopener">{t("Open guest view for table 1", "Abrir vista de cliente de la mesa 1", "Abrir vista de cliente da mesa 1")}</Link>}
                </div>
              ) : (
                <div className={styles.ticketList}>
                  {shownTickets.map((ticket) => {
                    const status = ORDER_STATUS[ticket.status] || ORDER_STATUS.received;
                    return (
                      <article key={`${ticket.tableId}-${ticket.id}`} className={styles.ticket}
                        aria-label={t(`Table ${ticket.tableId}, round ${ticket.round}`, `Mesa ${ticket.tableId}, ronda ${ticket.round}`, `Mesa ${ticket.tableId}, pedido ${ticket.round}`)}>
                        <div className={styles.ticketHead}>
                          <div>
                            <h3>{t("Table", "Mesa", "Mesa")} {ticket.tableId}</h3>
                            <p>{t("Round", "Ronda", "Pedido")} {ticket.round}{ticketTime(ticket.createdAt, locale) ? ` · ${ticketTime(ticket.createdAt, locale)}` : ""}</p>
                          </div>
                          <TableBadge state={ticket.status}>{training && ticket.status==="received" && !ticket.kitchenConfirmed ? t("Awaiting kitchen confirmation","Pendiente de confirmación de cocina","A aguardar confirmação da cozinha") : status.label}</TableBadge>
                        </div>
                        <ul className={styles.items}>
                          {ticket.items.map((item, index) => (
                            <li key={`${item.id}-${index}`}><span className={styles.quantity}>{item.qty}×</span>
                              <div><strong>{localizeItem(item, lang).name}</strong>{item.note && <p className={styles.note}>{t("Note:", "Nota:", "Nota:")} {item.note}</p>}</div>
                            </li>
                          ))}
                        </ul>
                        {status.action && (!training || ticket.status==="ready") && (
                          <button type="button" className={styles.primary}
                            aria-label={t(`${status.action} for table ${ticket.tableId}, round ${ticket.round}`, `${status.action} para la mesa ${ticket.tableId}, ronda ${ticket.round}`, `${status.action} na mesa ${ticket.tableId}, pedido ${ticket.round}`)}
                            onClick={() => run(() => advanceOrder(ticket.tableId, ticket.id, ticket.status), `${t("Table","Mesa","Mesa")} ${ticket.tableId}, ${t("round","ronda","pedido")} ${ticket.round}: ${ticket.status === "received" ? t("preparing","en preparación","em preparação") : ticket.status === "preparing" ? t("ready to serve","lista para servir","pronto a servir") : t("served","servida","servido")}.`)}>
                            {status.action}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <section aria-labelledby="service-tables">
            <div className={styles.sectionHead}>
              <div>
                <span className={styles.kicker}>{t("02 / Floor", "02 / Sala", "02 / Sala")}</span>
                <h2 id="service-tables">{t("Tables & tabs", "Mesas y cuentas", "Mesas e contas")}</h2>
              </div>
            </div>
            <div className={styles.floor}>
              {overview.map(({ id, table, state, bill }) => {
                const session = table?.sessionId;
                const resettable = state === "paid" && (table.orders || []).every((order) => order.status === "served");
                const current = confirmation?.id === id && confirmation.session === session && confirmation.state === state && (state !== "paid" || resettable) && (state !== "cash_pending" || confirmation.due === bill.dueCents && confirmation.cashId === table?.pendingCash?.id);
                return (
                  <article key={id} className={styles.table} aria-label={t(`Table ${id} overview`, `Resumen de la mesa ${id}`, `Resumo da mesa ${id}`)}>
                    <div className={styles.ticketHead}>
                      <h3>{t("Table", "Mesa", "Mesa")} {id}</h3>
                      <TableBadge state={state}>{state === "open" && bill.paidCents > 0 ? t("Part-paid","Pago parcial","Pagamento parcial") : TABLE_STATUS[state]}</TableBadge>
                    </div>
                    <div className={styles.tableDetail}>
                      <span>{table?.orders?.length || 0} {(table?.orders?.length || 0) === 1 ? t("round", "ronda", "pedido") : t("rounds", "rondas", "pedidos")}
                        {table?.guestCount > 0 ? ` · ${table.guestCount} ${table.guestCount === 1 ? t("guest", "comensal", "pessoa") : t("guests", "comensales", "pessoas")}` : ""}</span>
                      <strong>{moneyCents(bill.dueCents)}</strong>
                    </div>
                    {table && <dl className={styles.balance}>
                      <div><dt>{t("Subtotal","Subtotal","Subtotal")}</dt><dd>{moneyCents(bill.subtotalCents)}</dd></div>
                      <div><dt>{t("Paid","Pagado","Pago")}</dt><dd>{moneyCents(bill.paidCents)}</dd></div>
                      <div><dt>{state === "cash_pending" ? t("Cash due","Efectivo pendiente","Numerário pendente") : t("Balance due","Saldo pendiente","Saldo em falta")}</dt><dd>{moneyCents(bill.dueCents)}</dd></div>
                    </dl>}
                    {table?.helpRequested && <p className={styles.call}>{t("Help requested", "Aviso recibido", "Assistência pedida")}</p>}
                    <div className={styles.tableActions}>
                      {state === "cash_pending" && !current && (
                        <button className={styles.primary} type="button" aria-label={t(`Record cash for table ${id}`, `Registrar efectivo de la mesa ${id}`, `Registar numerário da mesa ${id}`)}
                          onClick={() => setConfirmation({ id, session, state, due:bill.dueCents, cashId:table?.pendingCash?.id })}>{t("Record cash", "Registrar efectivo", "Registar numerário")}</button>
                      )}
                      {state === "paid" && !resettable && <p className={styles.waiting}>{t("Serve remaining rounds before resetting.", "Sirve las rondas pendientes antes de reiniciar la mesa.", "Serve os pedidos pendentes antes de repor a mesa.")}</p>}
                      {resettable && !current && (
                        <button className={styles.secondary} type="button" aria-label={t(`Reset table ${id} for next guests`, `Liberar mesa ${id} para nuevos comensales`, `Libertar mesa ${id} para os próximos clientes`)}
                          onClick={() => setConfirmation({ id, session, state })}>{t("Reset for next guests", "Liberar para nuevos comensales", "Libertar para os próximos clientes")}</button>
                      )}
                      {state === "reserved" && <Link className={styles.secondary} href="/service/floor">{t("Check in on floor plan","Registrar llegada en el plano","Registar chegada na planta")}</Link>}
                      {state === "idle" && (
                        <button className={styles.primary} type="button" aria-label={t(`Open a tab for table ${id}`, `Abrir cuenta de la mesa ${id}`, `Abrir conta da mesa ${id}`)}
                          onClick={() => run(() => openTable(id), t(`Table ${id} is open for demo orders.`, `Mesa ${id} abierta para pedidos simulados.`, `Mesa ${id} aberta para pedidos de demonstração.`))}>{t("Open tab", "Abrir cuenta", "Abrir conta")}</button>
                      )}
                      {!current && <Link aria-label={t(`Open guest view for table ${id} in a new tab`, `Abrir la vista de cliente de la mesa ${id} en otra pestaña`, `Abrir a vista de cliente da mesa ${id} noutro separador`)} href={guestUrl(id)}
                        target="_blank" rel="noopener" className={styles.tableLink}>{t("Guest view", "Vista de cliente", "Vista de cliente")}</Link>}
                    </div>
                    {current && (
                      <div className={styles.confirm} aria-label={t(`Confirm action for table ${id}`, `Confirmar acción de la mesa ${id}`, `Confirmar ação da mesa ${id}`)}>
                        <p>{state === "cash_pending"
                          ? t(`Mark ${moneyCents(bill.dueCents)} as received in this demo?`, `¿Registrar ${moneyCents(bill.dueCents)} como recibido en esta demo?`, `Registar ${moneyCents(bill.dueCents)} como recebido nesta demonstração?`)
                          : t("Clear this paid tab and its tickets for the next guests?", "¿Cerrar esta cuenta pagada y limpiar las comandas para los siguientes comensales?", "Fechar esta conta paga e limpar os pedidos para os próximos clientes?")}</p>
                        <div className={styles.tableActions}>
                          <button type="button" className={styles.primary} aria-label={state === "cash_pending" ? t(`Confirm cash receipt for table ${id}`, `Confirmar el cobro en efectivo de la mesa ${id}`, `Confirmar o recebimento em numerário da mesa ${id}`) : t(`Confirm reset for table ${id}`, `Confirmar reinicio de la mesa ${id}`, `Confirmar reposição da mesa ${id}`)}
                            onClick={() => {
                              setConfirmation(null);
                              if (state === "cash_pending") run(() => confirmCash(id, session, confirmation.due, confirmation.cashId), t(`Demo cash recorded for table ${id}.`, `Efectivo simulado registrado para la mesa ${id}.`, `Numerário simulado registado para a mesa ${id}.`));
                              else run(() => resetTable(id, session), t(`Table ${id} reset for the next guests.`, `Mesa ${id} liberada para los siguientes comensales.`, `Mesa ${id} libertada para os próximos clientes.`));
                            }}>{state === "cash_pending" ? t("Confirm receipt", "Confirmar cobro", "Confirmar recebimento") : t("Confirm reset", "Confirmar reinicio", "Confirmar reposição")}</button>
                          <button type="button" className={styles.secondary} onClick={() => setConfirmation(null)}>{t("Keep as is", "Dejar como está", "Manter como está")}</button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
