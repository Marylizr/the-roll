"use client";
import {useState} from "react";
import Link from "next/link";
import {useWaitlist,offerWaitlist,eligibleTimes} from "@/lib/waitlistStore";
import {useLocale} from "@/lib/i18n";
import styles from "@/app/booking/booking.module.css";

function timeLabel(minute, locale) {
 if (locale !== "en-US") return new Intl.DateTimeFormat(locale, {timeZone:"UTC",hour:"2-digit",minute:"2-digit"}).format(new Date(Date.UTC(2000,0,1,0,minute)));
 const hour=Math.floor(minute/60);
 return `${hour%12||12}:${String(minute%60).padStart(2,"0")} ${hour<12?"AM":"PM"}`;
}
function Entry({entry,onOffer}){
 const { locale, t }=useLocale();
 const options=eligibleTimes(entry);const [selected,setSelected]=useState(null);
 const labels={waiting:t("Waiting","En espera","Em espera"),offered:t("Offer sent in demo","Oferta enviada en la demo","Proposta enviada na demonstração"),accepted:t("Booked (demo)","Reservada (demo)","Reservada (demonstração)"),cancelled:t("Cancelled","Cancelada","Cancelada")};
 const periods={any:t("Any seating","Cualquier turno","Qualquer horário"),lunch:t("Lunch","Almuerzo","Almoço"),dinner:t("Dinner","Cena","Jantar")};
 const dateFormat=new Intl.DateTimeFormat(locale,{timeZone:"UTC",weekday:"short",month:"short",day:"numeric",year:"numeric"});
 return <article className={styles.hostCard}>
   <div className="flex flex-wrap gap-2 justify-between items-center"><span className={styles.waitKicker}>{entry.reference}</span><span className="text-sm text-(--color-accent)">{labels[entry.status]}</span></div>
   <h3 className="text-(--color-white) mt-1">{entry.name}</h3>
   <dl className={styles.waitDetails}><div><dt>{t("Date","Fecha","Data")}</dt><dd>{dateFormat.format(new Date(entry.date+"T00:00:00Z"))}</dd></div><div><dt>{t("Guests","Personas","Pessoas")}</dt><dd>{entry.party}</dd></div><div><dt>{t("Preference","Preferencia","Preferência")}</dt><dd>{periods[entry.period]}</dd></div><div><dt>{t("Phone (sample)","Teléfono (ejemplo)","Telefone (exemplo)")}</dt><dd>{entry.phone}</dd></div>{entry.status==="offered"&&<div className={styles.waitOffer}><dt>{t("Offered time","Hora ofrecida","Hora proposta")}</dt><dd>{timeLabel(entry.offer,locale)} ET</dd></div>}{entry.status==="accepted"&&<div className={styles.waitOffer}><dt>{t("Booking reference","Referencia de la reserva","Referência da reserva")}</dt><dd>{entry.bookingReference}</dd></div>}</dl>
   {entry.status==="waiting"&&(options.length?<div className="grid gap-3"><label className={styles.waitLabel}>{t("Release a demo seating","Liberar una mesa de prueba","Libertar uma mesa de teste")}<select value={selected??options[0]} onChange={e=>setSelected(Number(e.target.value))}>{options.map(time=><option key={time} value={time}>{timeLabel(time,locale)} ET</option>)}</select></label><button className="btn-primary w-full" type="button" onClick={()=>onOffer(entry.reference,selected??options[0])}>{t("Offer table","Ofrecer mesa","Propor mesa")}</button></div>:<p className="text-sm text-(--color-gray-muted)">{t("No future seating remains for this date.","No quedan horarios para esta fecha.","Já não há horários para esta data.")}</p>)}
 </article>
}
export default function WaitlistClient(){
 const {lang,t}=useLocale();
 const entries=useWaitlist();const [message,setMessage]=useState(null);
 const active=entries.filter(e=>e.status==="waiting"||e.status==="offered").sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const past=entries.filter(e=>e.status==="accepted"||e.status==="cancelled");
 function offer(ref,time){setMessage(offerWaitlist(ref,time)?"success":"error");}
 return <section className="pb-20"><div className="roll-dot-field border-b border-(--color-gray-border) px-5 py-9 text-center"><p className={styles.waitKicker}>{t("The Roll · Staff demo","The Roll · Demo para el personal","The Roll · Demonstração para a equipa")}</p><h1 className="text-(--color-accent) mt-2">{t("Waitlist","Lista de espera","Lista de espera")}</h1><p className="text-(--color-gray-muted) mt-3">{t("Release a simulated table when a cancellation frees a space. Guests must accept the offered time.","Libera una mesa simulada cuando quede sitio por una cancelación. Los clientes deben aceptar la hora ofrecida.","Liberte uma mesa simulada quando um cancelamento deixar uma vaga. Os clientes têm de aceitar o horário proposto.")}</p><div className="flex flex-wrap justify-center gap-3 mt-4"><Link className="btn-outline" href="/service">{t("Kitchen & till","Cocina y caja","Cozinha e caixa")}</Link><a className="btn-primary" href={`/booking?lang=${lang}`} target="_blank" rel="noopener noreferrer">{t("Open guest booking ↗","Abrir la reserva para clientes ↗","Abrir a reserva para clientes ↗")}</a></div></div>
 <div className="max-w-6xl mx-auto px-4 py-8"><h2 className="text-(--color-accent)">{t("Active waitlist","Lista de espera activa","Lista de espera ativa")} · {active.length}</h2><p role="status" className="text-sm text-(--color-accent) my-2">{message==="success"?t("Offer available in guest view. No message sent.","La oferta está disponible para el cliente. No se envió ningún mensaje.","A proposta está disponível para o cliente. Não foi enviada qualquer mensagem."):message==="error"?t("Unable to release this seating. Try again.","No se pudo liberar esta mesa. Vuelve a intentarlo.","Não foi possível libertar esta mesa. Tente novamente."):""}</p>
 {active.length?<div className="grid gap-4 md:grid-cols-2">{active.map(e=><Entry key={e.reference} entry={e} onOffer={offer}/>)}</div>:<div className={styles.hostCard}><p>{t("No guests waiting. Select a fully booked date in the guest booking demo to add an entry.","No hay nadie en espera. Elige una fecha sin disponibilidad en la reserva de prueba para añadir una inscripción.","Não há ninguém em espera. Selecione uma data sem disponibilidade na demonstração de reservas para adicionar uma inscrição.")}</p></div>}
 {past.length>0&&<><h2 className="text-(--color-accent) mt-8 mb-4">{t("History","Historial","Histórico")}</h2><div className="grid gap-4 md:grid-cols-2">{past.map(e=><Entry key={e.reference} entry={e} onOffer={offer}/>)}</div></>}
 <p className={styles.demoNote}>{t("Demo only. Updates stay in the same browser. No real table availability or SMS is connected.","Solo para demostración. Los cambios se guardan en este navegador. No hay disponibilidad real ni servicio de SMS conectado.","Apenas para demonstração. As alterações ficam neste navegador. Não existe ligação à disponibilidade real nem a um serviço de SMS.")}</p></div></section>
}
