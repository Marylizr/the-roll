"use client";

import {useEffect,useState} from "react";
import Link from "next/link";
import {useLocale} from "@/lib/i18n";
import {useTableDemo,getTableTotals,getSettlement,runTableAction} from "@/lib/tableStore";
import {useWaitlist} from "@/lib/waitlistStore";
import {FLOOR_TABLES,useFloorDemo,assignFloorBooking,unassignFloorBooking,checkInFloorBooking,reconcileFloorAssignment} from "@/lib/floorStore";
import {bookingFingerprint} from "@/lib/floorReservation";
import styles from "./floor.module.css";

const tone = (table, assigned) => table?.status==="open"?(getSettlement(table).paidCents>0?"cash":"occupied"):table?.status==="cash_pending"?"cash":table?.status==="paid"?"paid":assigned?"reserved":"available";
function bookingDate(booking, locale) {
 return new Intl.DateTimeFormat(locale,{timeZone:"UTC",weekday:"short",day:"numeric",month:"short",year:"numeric"}).format(new Date(booking.date+"T00:00:00Z"));
}
function bookingTime(booking, locale) {
 return new Intl.DateTimeFormat(locale,{timeZone:"UTC",hour:"numeric",minute:"2-digit"}).format(new Date(Date.UTC(2000,0,1,0,booking.time)));
}

export default function FloorClient(){
 const {lang,locale,t}=useLocale();
 const {tables}=useTableDemo();
 const entries=useWaitlist();
 const {booking,assignment,completed}=useFloorDemo();
 const signature=bookingFingerprint(booking);
 const active=entries.filter(entry=>["waiting","offered"].includes(entry.status)).length;
 const [selected,setSelected]=useState("1");
 const [flash,setFlash]=useState(null);
 const labels={
  available:t("Available","Libre","Livre"),
  reserved:t("Reserved","Reservada","Reservada"),
  occupied:t("Occupied","Ocupada","Ocupada"),
  cash:t("Payment pending","Pago pendiente","Pagamento pendente"),
  paid:t("Settled","Pagada","Paga"),
  assigned:t("Reservation assigned to this table.","Reserva asignada a esta mesa.","Reserva atribuída a esta mesa."),
  released:t("Table assignment removed.","Se ha retirado la asignación de la mesa.","A atribuição da mesa foi retirada."),
  checkedIn:t("Guests checked in and their tab is open.","Llegada registrada y cuenta abierta.","Chegada registada e conta aberta."),
  fail:t("This action is no longer available. Check the latest table status and try again.","La acción ya no está disponible. Comprueba el estado de la mesa y vuelve a intentarlo.","Esta ação já não está disponível. Confirme o estado da mesa e tente novamente."),
 };
 const seats=FLOOR_TABLES.find(({id})=>id===selected).seats;
 const current=tables[selected];
 const selectedStatus=tone(current,assignment?.id===selected);
 const checkedIn=!!assignment?.sessionId&&tables[assignment.id]?.sessionId===assignment.sessionId;
 const total=current?getTableTotals(current).totalCents:0;
 const cashDisplay=new Intl.NumberFormat(locale,{style:"currency",currency:"USD"});
 const roundCount=current?.orders?.length||0;
 const available=FLOOR_TABLES.filter(({id})=>tone(tables[id],assignment?.id===id)==="available").length;
 const tableName=(id)=>t(`Table ${id}`,`Mesa ${id}`,`Mesa ${id}`);
 const seatLabel=(count)=>t(`${count} seats`,`${count} plazas`,`${count} lugares`);

 useEffect(()=>{runTableAction(reconcileFloorAssignment).catch(()=>{});},[tables,assignment,booking,completed]);

 async function act(fn, key){
  try { setFlash(await runTableAction(()=>fn(selected,signature))?key:"fail"); }
  catch { setFlash("fail"); }
 }

 return <div className={styles.floor}>
  <header className={`roll-dot-field ${styles.hero}`}>
   <div className={styles.wrap}>
    <p className={styles.kicker}>{t("The Roll · Staff demo","The Roll · Demo para el personal","The Roll · Demonstração para a equipa")}</p>
    <h1>{t("Dining room","Plano del restaurante","Planta do restaurante")}</h1>
    <p>{t("See the room at a glance and seat confirmed reservations.","Consulta la sala de un vistazo y asigna mesas a las reservas confirmadas.","Veja a sala num relance e atribua mesas às reservas confirmadas.")}</p>
    <nav aria-label={t("Staff navigation","Navegación del personal","Navegação da equipa")} className={styles.links}>
     <Link href="/service" className={styles.outline}>{t("Kitchen & till","Cocina y caja","Cozinha e caixa")}</Link>
     <Link href="/service/waitlist" className={styles.outline}>{t("Waitlist","Lista de espera","Lista de espera")} <span className={styles.count}>{active}</span></Link>
    </nav>
   </div>
  </header>
  <div className={`${styles.wrap} ${styles.workspace}`}>
   <div className={styles.layout}>
    <section className={styles.roomCard} aria-labelledby="room-title">
     <div className={styles.roomHead}>
      <div><p className={styles.kicker}>{t("Front of house","Sala","Sala")}</p><h2 id="room-title">{t("The floor","Plano de mesas","Mapa das mesas")}</h2></div>
      <span className={styles.status} data-tone="available">{t(`${available} free`,`${available} libres`,`${available} livres`)}</span>
     </div>
     <ul className={styles.legend} aria-label={t("Table status legend","Leyenda de estados","Legenda dos estados")}>
      {["available","reserved","occupied","cash","paid"].map(key=><li key={key} className={styles.status} data-tone={key}>{labels[key]}</li>)}
     </ul>
     <div className={styles.map}>
      <div className={styles.zone}><span aria-hidden="true">◈</span>{t("Sushi counter","Barra de sushi","Balcão de sushi")}<span aria-hidden="true">◈</span></div>
      <div className={styles.plan}>
       {FLOOR_TABLES.map(({id,seats})=>{
        const state=tone(tables[id],assignment?.id===id);
        return <button key={id} type="button" className={styles.table} data-tone={state} data-seats={seats}
         aria-label={`${tableName(id)} · ${seatLabel(seats)} · ${labels[state]}`} aria-pressed={selected===id}
         onClick={()=>{setSelected(id);setFlash(null);}}>
          <span className={styles.seatRow} aria-hidden="true">{Array.from({length:seats/2},(_,i)=><i key={i}/>)}</span>
          <span className={styles.tableTop}><strong>{id.padStart(2,"0")}</strong><small>{seatLabel(seats)}</small><span className={styles.marker} aria-hidden="true"/></span>
          <span className={styles.seatRow} aria-hidden="true">{Array.from({length:seats/2},(_,i)=><i key={i}/>)}</span>
        </button>;
       })}
      </div>
      <div className={styles.zone}><span aria-hidden="true">◇</span>{t("Entrance & host desk","Entrada y recepción","Entrada e receção")}<span aria-hidden="true">◇</span></div>
     </div>
     <p className={styles.mapTip}>{t("Select a table to see details below or alongside the map.","Selecciona una mesa para ver sus detalles debajo o al lado del plano.","Selecione uma mesa para ver os detalhes abaixo ou ao lado do mapa.")}</p>
    </section>

    <aside className={styles.details} aria-label={t("Selected table details","Detalles de la mesa seleccionada","Detalhes da mesa selecionada")}>
     <section className={styles.detailCard}>
      <p className={styles.kicker}>{t("Selected table","Mesa seleccionada","Mesa selecionada")}</p>
      <div className={styles.roomHead}><h2>{tableName(selected)}</h2><span className={styles.status} data-tone={selectedStatus}>{labels[selectedStatus]}</span></div>
      <dl className={styles.stats}>
       <div><dt>{t("Capacity","Capacidad","Capacidade")}</dt><dd>{seatLabel(seats)}</dd></div>
       {current&&<><div><dt>{t("Guests","Personas","Pessoas")}</dt><dd>{current.guestCount}</dd></div>
       <div><dt>{t("Rounds","Rondas","Rondas")}</dt><dd>{roundCount}</dd></div>
       <div><dt>{t("Tab total","Total de la cuenta","Total da conta")}</dt><dd>{cashDisplay.format(total/100)}</dd></div></>}
      </dl>
      {current&&<Link className={styles.outline} href={`/table/${selected}?lang=${lang}`} target="_blank" rel="noopener noreferrer">{t("Open guest view ↗","Abrir vista para clientes ↗","Abrir vista para clientes ↗")}</Link>}
     </section>
     <section className={styles.detailCard} aria-labelledby="floor-booking">
      <p className={styles.kicker}>{t("Reservations","Reservas","Reservas")}</p>
      <h2 id="floor-booking">{t("Confirmed booking","Reserva confirmada","Reserva confirmada")}</h2>
      {!booking?<><p>{t("No confirmed demo reservation is stored in this browser.","No hay ninguna reserva de prueba confirmada en este navegador.","Não há nenhuma reserva de teste confirmada neste navegador.")}</p><Link className={styles.outline} href="/booking">{t("Open demo booking","Abrir reservas de prueba","Abrir reservas de teste")}</Link></>:<>
       <div className={styles.booking}>
        <strong>{booking.name}</strong><span>{booking.reference}</span>
        <span>{bookingDate(booking,locale)} · {bookingTime(booking,locale)} ET</span>
        <span>{t(`${booking.party} ${booking.party===1?"guest":"guests"}`,`${booking.party} ${booking.party===1?"persona":"personas"}`,`${booking.party} ${booking.party===1?"pessoa":"pessoas"}`)}</span>
       </div>
       {completed===signature?<p>{t("This reservation has completed service.","El servicio de esta reserva ya ha terminado.","O serviço desta reserva já terminou.")}</p>:checkedIn?<p>{t(`Checked in at table ${assignment.id}.`,`Llegada registrada en la mesa ${assignment.id}.`,`Chegada registada na mesa ${assignment.id}.`)}</p>:assignment?.id===selected?<div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={()=>act(checkInFloorBooking,"checkedIn")}>{t("Check in & open tab","Registrar llegada y abrir cuenta","Registar chegada e abrir conta")}</button>
        <button type="button" className={styles.outline} onClick={()=>act(unassignFloorBooking,"released")}>{t("Remove assignment","Retirar asignación","Retirar atribuição")}</button>
       </div>:assignment?<p>{t(`Assigned to table ${assignment.id}. Select that table to check in or release it.`,`Asignada a la mesa ${assignment.id}. Selecciónala para registrar la llegada o liberarla.`,`Atribuída à mesa ${assignment.id}. Selecione essa mesa para registar a chegada ou libertá-la.`)}</p>:selectedStatus!=="available"?<p>{t("Choose an available table to seat this reservation.","Elige una mesa libre para esta reserva.","Escolha uma mesa livre para esta reserva.")}</p>:seats<booking.party?<p>{t("This table is too small for the booking.","La mesa es demasiado pequeña para esta reserva.","Esta mesa é demasiado pequena para a reserva.")}</p>:<button type="button" className={styles.primary} onClick={()=>act(assignFloorBooking,"assigned")}>{t("Assign to this table","Asignar a esta mesa","Atribuir a esta mesa")}</button>}
      </>}
      <p className={styles.flash} role="status">{flash?labels[flash]:null}</p>
     </section>
    </aside>
   </div>
   <p className={styles.foot}>{t("Demo only · Assignments and tabs stay in this browser. No real tables or payments are affected.","Solo para demostración · Las asignaciones y las cuentas quedan en este navegador. No se afectan mesas ni pagos reales.","Apenas para demonstração · As atribuições e contas ficam neste navegador. Não são afetadas mesas nem pagamentos reais.")}</p>
  </div>
 </div>;
}
