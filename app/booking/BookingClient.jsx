"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";
import styles from "./booking.module.css";
import { useWaitlist, activeWait, isFullDemoDate, WAIT_PERIODS, joinWaitlist, leaveWaitlist, declineWaitlist, acceptWaitlist, eligibleTimes } from "@/lib/waitlistStore";

const VENUE = "America/New_York";
const STORAGE = "theRoll_demo_booking_v1";
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const HOURS = [720, 750, 780, 810, 840, 1140, 1170, 1200, 1230, 1260, 1290, 1320];
const DAY = 864e5;
const DEMO_GUEST = { name: "Alex Morgan", phone: "+1 (202) 555-0146" };
function formatDate(date, locale, short = false) {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: short ? "short" : "long", month: short ? "short" : "long", day: "numeric", year: "numeric" }).format(new Date(date + "T00:00:00Z"));
}
function periodLabel(key, t) {
  return { any: t("Any seating", "Cualquier turno", "Qualquer horário"), lunch: t("Lunch", "Almuerzo", "Almoço"), dinner: t("Dinner", "Cena", "Jantar") }[key];
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function venueNow() {
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: VENUE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return { date: `${values.year}-${values.month}-${values.day}`, minute: Number(values.hour) * 60 + Number(values.minute) };
}

function ahead(key, days) {
  return dateKey(new Date(new Date(key + "T00:00:00Z").getTime() + days * DAY));
}

function monthDays(month) {
  const [year, part] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, part - 1, 1));
  const leading = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, part, 0)).getUTCDate();
  const cells = Array.from({ length: leading + length }, (_, i) => i < leading ? null : ahead(dateKey(first), i - leading));
  while (cells.length % 7) cells.push(null);
  return cells;
}

function timeLabel(minute, locale) {
  if (locale !== "en-US") return new Intl.DateTimeFormat(locale, { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }).format(new Date(Date.UTC(2000, 0, 1, 0, minute)));
  const hour = Math.floor(minute / 60);
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

function slotsFor(date, party, now) {
  const seed = Number(date.replaceAll("-", ""));
  return HOURS.map((minute, index) => {
    const capacity = [0, 2, 4, 6, 8, 8][(seed + index * 7) % 6];
    const elapsed = date < now.date || (date === now.date && minute < now.minute + 30);
    return { minute, capacity, available: !isFullDemoDate(date) && !elapsed && capacity >= party };
  });
}

function readBooking() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE) || "null");
    return value && /^DEMO-[A-Z0-9]{6}$/.test(value.reference) && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && HOURS.includes(value.time) && Number.isInteger(value.party) && value.party >= 1 && value.party <= 8 && ["confirmed", "cancelled"].includes(value.status) ? { ...value, name: typeof value.name === "string" && value.name.trim() ? value.name.slice(0, 80) : DEMO_GUEST.name, phone: typeof value.phone === "string" && value.phone.trim() ? value.phone.slice(0, 24) : DEMO_GUEST.phone } : null;
  } catch {
    return null;
  }
}

const bookingErrors = {
  "Enter a sample reservation name and a valid-format fictional phone number.": (t) => t("Enter a sample reservation name and a valid-format fictional phone number.", "Introduce un nombre de ejemplo y un número de teléfono ficticio con formato válido.", "Introduz um nome de exemplo e um número de telefone fictício com um formato válido."),
  "Availability changed. Return to seating and check again.": (t) => t("Availability changed. Return to seating and check again.", "La disponibilidad cambió. Vuelve a los horarios y compruébala de nuevo.", "A disponibilidade mudou. Volta à seleção de horário e verifica novamente."),
  "Unable to join this demo waitlist. Try another date or seating preference.": (t) => t("Unable to join this demo waitlist. Try another date or seating preference.", "No se pudo acceder a esta lista de espera de prueba. Prueba otra fecha o turno.", "Não foi possível entrar nesta lista de espera de teste. Experimenta outra data ou horário."),
  "This offer is no longer available. You can stay on the waitlist or choose another date.": (t) => t("This offer is no longer available. You can stay on the waitlist or choose another date.", "Esta oferta ya no está disponible. Puedes seguir en la lista de espera o elegir otra fecha.", "Esta proposta já não está disponível. Podes ficar na lista de espera ou escolher outra data."),
  "This waitlist entry could not be cancelled.": (t) => t("This waitlist entry could not be cancelled.", "No se pudo cancelar la inscripción en la lista de espera.", "Não foi possível cancelar a inscrição na lista de espera."),
  "That time is no longer available. Choose another seating.": (t) => t("That time is no longer available. Choose another seating.", "Ese horario ya no está disponible. Elige otro.", "Esse horário já não está disponível. Escolhe outro."),
  "This browser could not save the demo reservation. Check storage access and try again.": (t) => t("This browser could not save the demo reservation. Check storage access and try again.", "El navegador no pudo guardar la reserva de prueba. Comprueba el acceso al almacenamiento y vuelve a intentarlo.", "O navegador não conseguiu guardar a reserva de teste. Verifica o acesso ao armazenamento e tenta novamente."),
  "The demo reservation was not cancelled. Try again.": (t) => t("The demo reservation was not cancelled. Try again.", "No se canceló la reserva de prueba. Vuelve a intentarlo.", "A reserva de teste não foi cancelada. Tenta novamente."),
  "Offer not updated.": (t) => t("Offer not updated.", "No se actualizó la oferta.", "A proposta não foi atualizada."),
};

function BookingSummary({ date, time, party, name, phone }) {
  const { locale, t } = useLocale();
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {[
        [t("Date", "Fecha", "Data"), formatDate(date, locale)],
        [t("Time", "Hora", "Hora"), `${timeLabel(time, locale)} ET`],
        [t("Guests", "Personas", "Pessoas"), String(party)],
        ...(name ? [[t("Reservation name", "Nombre de la reserva", "Nome da reserva"), name], [t("Phone", "Teléfono", "Telefone"), phone]] : []),
      ].map(([label, value]) => (
        <div key={label} className="rounded-xl border border-[var(--color-gray-border)] bg-[var(--color-dark)] px-4 py-3">
          <dt className="text-xs uppercase tracking-widest text-[#a99d88]">{label}</dt>
          <dd className="mt-1 text-[var(--color-white)] break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const panel = "rounded-2xl border border-[var(--color-gray-border)] bg-[var(--color-dark-alt)] p-4 sm:p-6";
const control = "min-h-11 rounded-lg border border-[var(--color-gray-border)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]";

export default function BookingPage() {
  const { lang, locale, t } = useLocale();
  const entries = useWaitlist();
  const waiting = activeWait(entries);
  const [period, setPeriod] = useState("any");
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [now, setNow] = useState(null);
  const [month, setMonth] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState(null);
  const [party, setParty] = useState(2);
  const [name, setName] = useState(DEMO_GUEST.name);
  const [phone, setPhone] = useState(DEMO_GUEST.phone);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const dialogRef = useRef(null);
  const [step, setStep] = useState("select");
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const titleRef = useRef(null);
  const pendingFocus = useRef(false);

  useEffect(() => {
    const today = venueNow();
    const saved = readBooking();
    setNow(today);
    setDate(ahead(today.date, 1));
    setMonth(ahead(today.date, 1).slice(0, 7));
    setBooking(saved);
    if (saved) { setName(saved.name); setPhone(saved.phone); }
    if (saved?.status === "confirmed") setStep("confirmed");
    if (saved?.status === "cancelled") setStep("cancelled");
  }, []);

  useEffect(() => {
    if (!pendingFocus.current) return;
    titleRef.current?.focus();
    pendingFocus.current = false;
  }, [step]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (showConfirmation && dialog && !dialog.open) dialog.showModal();
  }, [showConfirmation, step]);

  useEffect(() => {
    if (waiting && (step === "select" || step === "cancelled") && !editing) setStep("waiting");
    if (!waiting && step === "waiting") setStep("select");
  }, [waiting, step, editing]);

  function closeConfirmation() {
    dialogRef.current?.close();
  }

  function navigate(next) {
    pendingFocus.current = true;
    setError("");
    setStep(next);
  }

  const maxDate = now ? ahead(now.date, 60) : "";
  const slots = now && date ? slotsFor(date, party, now) : [];
  const selected = slots.find((slot) => slot.minute === time && slot.available);

  function chooseParty(n) {
    setParty(n);
    setError("");
    if (!slotsFor(date, n, now).some((slot) => slot.minute === time && slot.available)) setTime(null);
  }

  function chooseDate(next) {
    setDate(next);
    setTime(null);
    setError("");
  }

  function join() {
    const current = venueNow();
    const guestName = name.trim(), guestPhone = phone.trim();
    if (guestName.length < 2 || !/^\+?[\d\s().-]{7,24}$/.test(guestPhone) || guestPhone.replace(/\D/g, "").length < 7 || guestPhone.replace(/\D/g, "").length > 15) {
      setError("Enter a sample reservation name and a valid-format fictional phone number."); return;
    }
    if (date > ahead(current.date,60) || date < current.date || slotsFor(date, party, current).some(slot=>slot.available)) {
      setError("Availability changed. Return to seating and check again."); return;
    }
    if (!joinWaitlist({date,party,name:guestName,phone:guestPhone,period})) { setError("Unable to join this demo waitlist. Try another date or seating preference."); return; }
    navigate("waiting");
  }
  function acceptOffer() {
    const value = acceptWaitlist(waiting?.reference);
    if (!value) { setError("This offer is no longer available. You can stay on the waitlist or choose another date."); return; }
    setBooking(value); setEditing(false); navigate("confirmed"); setShowConfirmation(true);
  }
  function leave() {
    if (!leaveWaitlist(waiting?.reference)) { setError("This waitlist entry could not be cancelled."); return; }
    setLeaveConfirm(false); restart(); setError("");
  }
  function confirm() {
    const guestName = name.trim();
    const guestPhone = phone.trim();
    if (guestName.length < 2 || !/^\+?[\d\s().-]{7,24}$/.test(guestPhone) || guestPhone.replace(/\D/g, "").length < 7 || guestPhone.replace(/\D/g, "").length > 15) {
      setError("Enter a sample reservation name and a valid-format fictional phone number.");
      return;
    }
    const current = venueNow();
    if (date > ahead(current.date, 60) || !slotsFor(date, party, current).some((slot) => slot.minute === time && slot.available)) {
      setNow(current);
      setTime(null);
      navigate("select");
      setError("That time is no longer available. Choose another seating.");
      return;
    }
    const value = {
      date, time, party, name: guestName, phone: guestPhone, status: "confirmed",
      reference: editing && booking ? booking.reference : `DEMO-${Array.from(crypto.getRandomValues(new Uint8Array(3)), (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`,
    };
    try {
      localStorage.setItem(STORAGE, JSON.stringify(value));
    } catch {
      setError("This browser could not save the demo reservation. Check storage access and try again.");
      return;
    }
    setBooking(value);
    setEditing(false);
    navigate("confirmed");
    setShowConfirmation(true);
  }

  function modify() {
    const current = venueNow();
    const validDate = booking.date >= current.date && booking.date <= ahead(current.date, 60);
    const next = validDate ? booking.date : ahead(current.date, 1);
    setNow(current);
    setDate(next);
    setMonth(next.slice(0, 7));
    setParty(booking.party);
    setName(booking.name);
    setPhone(booking.phone);
    setTime(slotsFor(next, booking.party, current).some((slot) => slot.minute === booking.time && slot.available) ? booking.time : null);
    setEditing(true);
    navigate("select");
  }

  function cancel() {
    const value = { ...booking, status: "cancelled" };
    try {
      localStorage.setItem(STORAGE, JSON.stringify(value));
    } catch {
      setError("The demo reservation was not cancelled. Try again.");
      return;
    }
    setBooking(value);
    setConfirmCancel(false);
    navigate("cancelled");
  }

  function restart() {
    const current = venueNow();
    const next = ahead(current.date, 1);
    setNow(current);
    setDate(next);
    setMonth(next.slice(0, 7));
    setParty(2);
    setName(DEMO_GUEST.name);
    setPhone(DEMO_GUEST.phone);
    setTime(null);
    navigate("select");
  }

  return (
    <section className="pb-20">
      <div className={`roll-dot-field border-b border-[var(--color-gray-border)] px-5 text-center ${step==="waiting"?"py-4 sm:py-6":"py-12 sm:py-16"}`}>
        <p className="mb-3 text-xs font-medium uppercase tracking-[.22em] text-[var(--color-accent)]">{t("Reservation demo", "Demostración de reservas", "Demonstração de reservas")}</p>
        <h1 data-roll-intro="title" className={`text-[var(--color-accent)] font-light ${step==="waiting"?"!text-3xl":""}`} style={{ fontFamily: "var(--font-heading)" }}>{step==="waiting"?t("Your waitlist", "Tu lista de espera", "A tua lista de espera"):t("Reserve Your Table", "Reserva tu mesa", "Reserva a tua mesa")}</h1>
        {step!=="waiting"&&<><div data-roll-intro="divider" className="section-divider" />
        <p className="mx-auto max-w-lg text-sm text-[#d0c3ad]">{t("Try the full booking experience. Times are simulated; use fictional guest details only. No real table is booked.", "Prueba el proceso de reserva completo. Los horarios son simulados; usa datos ficticios. No se reserva ninguna mesa real.", "Experimenta todo o processo de reserva. Os horários são simulados; usa apenas dados fictícios. Não é feita nenhuma reserva real.")}</p></>}
      </div>

      <div className="mx-auto grid max-w-3xl gap-5 px-4 py-6 sm:px-6 sm:py-10">
        {!now && <p role="status">{t("Loading demo availability…", "Cargando disponibilidad de prueba…", "A carregar a disponibilidade de teste…")}</p>}
        {now && step === "select" && (
          <>
            <h2 ref={titleRef} tabIndex={-1} data-roll-motion="title" className="text-[var(--color-accent)]">{editing ? t("Change your demo reservation", "Cambia tu reserva de prueba", "Altera a tua reserva de teste") : t("Choose your seating", "Elige un horario", "Escolhe um horário")}</h2>
            <div className={panel}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[var(--color-white)]">{t("Guests", "Personas", "Pessoas")}</h3>
                <div className="flex items-center gap-2">
                  <button type="button" className={`${control} w-11 disabled:opacity-40`} disabled={party <= 1} aria-label={t("Decrease party size", "Reducir número de personas", "Diminuir o número de pessoas")} onClick={() => chooseParty(party - 1)}>−</button>
                  <span className="w-8 text-center" aria-live="polite">{party}</span>
                  <button type="button" className={`${control} w-11 disabled:opacity-40`} disabled={party >= 8} aria-label={t("Increase party size", "Aumentar número de personas", "Aumentar o número de pessoas")} onClick={() => chooseParty(party + 1)}>+</button>
                </div>
              </div>
            </div>

            <div className={panel}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="capitalize text-[var(--color-white)]">{new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(month + "-01T00:00:00Z"))}</h3>
                <div className="flex gap-2">
                  {[-1, 1].map((delta) => (
                    <button key={delta} type="button" className={`${control} w-11 disabled:opacity-40`} aria-label={delta === -1 ? t("Previous month", "Mes anterior", "Mês anterior") : t("Next month", "Mes siguiente", "Mês seguinte")}
                      disabled={delta === -1 ? month <= now.date.slice(0, 7) : month >= maxDate.slice(0, 7)}
                      onClick={() => {
                        const [y, m] = month.split("-").map(Number);
                        setMonth(dateKey(new Date(Date.UTC(y, m - 1 + delta, 1))).slice(0, 7));
                      }}>{delta === -1 ? "‹" : "›"}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {(lang === "en" ? WEEKDAYS : lang === "es" ? ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"] : ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]).map((day) => <span className="py-2 text-xs text-[#b8ad99]" key={day}>{day}</span>)}
                {monthDays(month).map((day, i) => day ? (
                  <button key={day} type="button" aria-label={formatDate(day, locale)} aria-pressed={day === date}
                    disabled={day < now.date || day > maxDate}
                    className={`${control} relative border-transparent text-sm disabled:opacity-30 ${day === date ? "bg-[var(--color-accent)] text-[var(--color-black)] font-medium" : "hover:border-[var(--color-accent)]"}`}
                    onClick={() => chooseDate(day)} aria-description={isFullDemoDate(day) ? t("Fully booked demo day", "Fecha de prueba sin mesas disponibles", "Data de teste sem mesas disponíveis") : undefined}>{Number(day.slice(-2))}{isFullDemoDate(day) && day >= now.date && day <= maxDate && <span className={styles.fullDot} aria-hidden="true"/>}</button>
                ) : <span aria-hidden="true" key={`blank-${i}`} />)}
              </div>
              <p className={styles.calendarLegend}><span aria-hidden="true"/> {t("Dotted dates are fully booked in this demo.", "Las fechas con un punto no tienen mesas disponibles en esta demo.", "As datas com um ponto não têm mesas disponíveis nesta demonstração.")}</p>
            </div>

            <div className={panel}>
              <h3 data-roll-motion="title" className="text-[var(--color-white)]">{t("Available times", "Horarios disponibles", "Horários disponíveis")}</h3>
              <p className="mb-4 mt-1 text-sm text-[#d0c3ad]" aria-live="polite">{t(`${slots.filter((slot) => slot.available).length} demo seatings for ${party} ${party === 1 ? t("guest", "persona", "pessoa") : t("guests", "personas", "pessoas")} · Westbury time (ET)`, `${slots.filter((slot) => slot.available).length} horarios de prueba para ${party} ${party === 1 ? "persona" : "personas"} · Hora de Westbury (ET)`, `${slots.filter((slot) => slot.available).length} horários de teste para ${party} ${party === 1 ? "pessoa" : "pessoas"} · Hora de Westbury (ET)`)}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map(({ minute, available }) => (
                  <button type="button" key={minute} aria-pressed={time === minute} disabled={!available}
                    aria-label={available ? timeLabel(minute, locale) : `${timeLabel(minute, locale)} ${t("unavailable", "no disponible", "indisponível")}`}
                    className={`${control} px-1 text-xs sm:text-sm ${time === minute ? "bg-[var(--color-accent)] text-[var(--color-black)] font-medium" : available ? "hover:border-[var(--color-accent)]" : "text-[#a39887] line-through opacity-60"}`}
                    onClick={() => { setTime(minute); setError(""); }}>{timeLabel(minute, locale)}</button>
                ))}
              </div>
              {!slots.some((slot) => slot.available) && <div className={styles.waitNotice}>
                <p className={styles.waitKicker}>{t("Fully booked", "Sin disponibilidad", "Lotação esgotada")}</p><h3>{t("No tables available for this party.", "No hay mesas disponibles para este grupo.", "Não há mesas disponíveis para este grupo.")}</h3>
                <p>{t("Join the demo waitlist for a chance to take a released table, or choose another date.", "Apúntate a la lista de espera de prueba por si se libera una mesa, o elige otra fecha.", "Inscreve-te na lista de espera de teste para o caso de uma mesa ficar livre, ou escolhe outra data.")}</p>
                {!editing && eligibleTimes({date,period:"any"}).length>0 && <button type="button" className="btn-primary w-full mt-3" onClick={()=>navigate("waitlist-form")}>{t("Join waitlist", "Apuntarme a la lista de espera", "Entrar na lista de espera")}</button>}
                {editing && <p>{t("Choose another date to change your existing reservation.", "Elige otra fecha para cambiar tu reserva.", "Escolhe outra data para alterar a tua reserva.")}</p>}
              </div>}
            </div>

            <div className={editing ? "grid gap-3 sm:grid-cols-2" : ""}>
              {editing && <button type="button" className="btn-outline" onClick={() => { setEditing(false); navigate("confirmed"); }}>{t("Keep current booking", "Mantener la reserva actual", "Manter a reserva atual")}</button>}
              {slots.some(slot=>slot.available) && <button type="button" className="btn-primary w-full disabled:opacity-40" disabled={!selected} onClick={() => navigate("review")}>{t("Review reservation", "Revisar reserva", "Rever a reserva")}</button>}
            </div>
          </>
        )}

        {now && step === "waitlist-form" && (
          <section className={panel}>
            <p className={styles.waitKicker}>{t("Fully booked · Waitlist demo", "Sin disponibilidad · Lista de espera de prueba", "Lotação esgotada · Lista de espera de teste")}</p>
            <h2 ref={titleRef} tabIndex={-1} className="mb-3 text-[var(--color-accent)]">{t("Save your place", "Guarda tu sitio", "Guarda o teu lugar")}</h2>
            <p className="text-sm text-[#d0c3ad] mb-4">{t(`Join for ${party} ${party===1?t("guest", "persona", "pessoa"):t("guests", "personas", "pessoas")} on ${formatDate(date, locale)}. A table is not reserved until you accept an offer.`, `Apúntate para ${party} ${party === 1 ? "persona" : "personas"} el ${formatDate(date, locale)}. La mesa solo se reserva cuando aceptes una oferta.`, `Inscreve-te para ${party} ${party === 1 ? "pessoa" : "pessoas"} no dia ${formatDate(date, locale)}. A mesa só fica reservada quando aceitares uma proposta.`)}</p>
            <div className={styles.contact}>
              <label className={styles.waitLabel}>{t("Preferred seating", "Turno preferido", "Horário preferido")}
                <select value={period} onChange={e=>setPeriod(e.target.value)}>
                  {WAIT_PERIODS.map(([key])=><option key={key} value={key}>{periodLabel(key, t)}</option>)}
                </select>
              </label>
              <p>{t("Use fictional details only. No calls or messages will be sent.", "Usa solo datos ficticios. No se harán llamadas ni se enviarán mensajes.", "Usa apenas dados fictícios. Não serão feitas chamadas nem enviadas mensagens.")}</p>
              <div className={styles.contactFields}>
                <label htmlFor="wait-name">{t("Reservation name", "Nombre de la reserva", "Nome da reserva")}<input id="wait-name" value={name} maxLength={80} autoComplete="off" onChange={e=>{setName(e.target.value);setError("");}}/></label>
                <label htmlFor="wait-phone">{t("Phone number", "Número de teléfono", "Número de telefone")}<input id="wait-phone" type="tel" inputMode="tel" value={phone} maxLength={24} autoComplete="off" onChange={e=>{setPhone(e.target.value);setError("");}}/></label>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2"><button type="button" className="btn-outline" onClick={()=>navigate("select")}>{t("Back to seating", "Volver a los horarios", "Voltar aos horários")}</button><button type="button" className="btn-primary" onClick={join}>{t("Confirm waitlist", "Confirmar inscripción", "Confirmar inscrição")}</button></div>
          </section>
        )}
        {now && step === "waiting" && waiting && (
          <section className={`roll-dot-field ${styles.waitTicket}`}>
            <p className={styles.waitKicker}>{waiting.status==="offered"?t("Table available · Demo", "Mesa disponible · Demo", "Mesa disponível · Demonstração"):t("Waitlist confirmed · Demo", "Lista de espera confirmada · Demo", "Lista de espera confirmada · Demonstração")}</p>
            <h2 ref={titleRef} tabIndex={-1}>{waiting.status==="offered"?t("Your table is ready to book.", "Ya puedes reservar tu mesa.", "Já podes reservar a tua mesa."):t("You’re on the list.", "Ya estás en la lista.", "Já estás na lista.")}</h2>
            <p>{waiting.status==="offered"?t("A seating has been released. Accept the offer to confirm your reservation.", "Se ha liberado una mesa. Acepta la oferta para confirmar tu reserva.", "Ficou uma mesa livre. Aceita a proposta para confirmar a tua reserva."):t("You haven’t booked a table yet. If a seating becomes available, an offer will appear here.", "Todavía no has reservado una mesa. Si se libera una, verás una oferta aquí.", "Ainda não reservaste uma mesa. Se ficar uma mesa livre, aparece aqui uma proposta.")}</p>
            {waiting.status==="offered"&&<div className={styles.offerCallout}><p>{t("Offered time", "Hora ofrecida", "Hora proposta")} · {timeLabel(waiting.offer, locale)} ET</p><button type="button" className="btn-primary w-full" onClick={acceptOffer}>{t("Accept table", "Aceptar mesa", "Aceitar mesa")}</button></div>}
            <dl className={styles.waitDetails}>
              <div><dt>{t("Reservation for", "Reserva a nombre de", "Reserva em nome de")}</dt><dd>{waiting.name}</dd></div><div><dt>{t("Reference", "Referencia", "Referência")}</dt><dd>{waiting.reference}</dd></div>
              <div><dt>{t("Date", "Fecha", "Data")}</dt><dd>{formatDate(waiting.date, locale, true)}</dd></div><div><dt>{t("Guests", "Personas", "Pessoas")}</dt><dd>{waiting.party}</dd></div>
              <div><dt>{t("Preferred seating", "Turno preferido", "Horário preferido")}</dt><dd>{periodLabel(waiting.period, t)}</dd></div><div><dt>{t("Phone", "Teléfono", "Telefone")}</dt><dd>{waiting.phone}</dd></div>

            </dl>
            {waiting.status==="offered" && <button type="button" className="btn-outline w-full" onClick={()=>{if(!declineWaitlist(waiting.reference))setError("Offer not updated.");}}>{t("Keep waiting", "Seguir esperando", "Continuar à espera")}</button>}
            {!leaveConfirm ? <button type="button" className="btn-outline w-full" onClick={()=>setLeaveConfirm(true)}>{t("Leave waitlist", "Salir de la lista de espera", "Sair da lista de espera")}</button> : <div className="grid gap-3 sm:grid-cols-2"><button type="button" className="btn-outline" onClick={()=>setLeaveConfirm(false)}>{t("Stay on list", "Seguir en la lista", "Manter-me na lista")}</button><button type="button" className="btn-primary" onClick={leave}>{t("Confirm leave", "Confirmar salida", "Confirmar saída")}</button></div>}
            <p className={styles.demoNote}>{t("Demo only. A host can simulate releasing a table in the staff dashboard in another tab of this browser. No real notifications are sent.", "Solo para demostración. Desde otra pestaña del mismo navegador, el personal puede simular que se libera una mesa. No se envían notificaciones reales.", "Apenas para demonstração. Noutro separador do mesmo navegador, a equipa pode simular que uma mesa fica livre. Não são enviadas notificações reais.")}</p>
          </section>
        )}
        {now && step === "review" && (
          <div className={panel}>
            <p className="mb-2 text-xs uppercase tracking-widest text-[var(--color-accent)]">{t("Preview · No real booking", "Vista previa · Sin reserva real", "Pré-visualização · Sem reserva real")}</p>
            <h2 ref={titleRef} tabIndex={-1} className="mb-4 text-[var(--color-white)]">{t("Review your reservation", "Revisa tu reserva", "Revê a tua reserva")}</h2>
            <BookingSummary date={date} time={time} party={party} />
            <div className={styles.contact}>
              <h3>{t("Guest details", "Datos de contacto", "Dados de contacto")}</h3>
              <p>{t("These are prefilled fictional details. Nothing is sent to the restaurant.", "Estos datos ficticios ya están rellenados. No se envía nada al restaurante.", "Estes dados fictícios já estão preenchidos. Não é enviado nada ao restaurante.")}</p>
              <div className={styles.contactFields}>
                <label htmlFor="reservation-name">{t("Reservation name", "Nombre de la reserva", "Nome da reserva")}
                  <input id="reservation-name" type="text" autoComplete="off" maxLength={80} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="Alex Morgan" />
                </label>
                <label htmlFor="reservation-phone">{t("Phone number", "Número de teléfono", "Número de telefone")}
                  <input id="reservation-phone" type="tel" inputMode="tel" autoComplete="off" maxLength={24} value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} placeholder="+1 (202) 555-0146" />
                </label>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" className="btn-outline" onClick={() => navigate("select")}>{t("Back to seating", "Volver a los horarios", "Voltar aos horários")}</button>
              <button type="button" className="btn-primary" onClick={confirm}>{editing ? t("Save demo changes", "Guardar cambios de prueba", "Guardar alterações de teste") : t("Confirm demo booking", "Confirmar reserva de prueba", "Confirmar reserva de teste")}</button>
            </div>
          </div>
        )}

        {now && booking && (step === "confirmed" || step === "cancelled") && (
          <div className={panel}>
            <p className="mb-2 text-xs uppercase tracking-widest text-[var(--color-accent)]">{t("Demo reference", "Referencia de demostración", "Referência de demonstração")} · {booking.reference}</p>
            <h2 ref={titleRef} tabIndex={-1} className="mb-4 text-[var(--color-white)]">{step === "confirmed" ? t("Demo reservation confirmed", "Reserva de prueba confirmada", "Reserva de teste confirmada") : t("Demo reservation cancelled", "Reserva de prueba cancelada", "Reserva de teste cancelada")}</h2>
            <BookingSummary date={booking.date} time={booking.time} party={booking.party} name={booking.name} phone={booking.phone} />
            <p className="my-4 text-sm text-[#d0c3ad]">{t("This result is stored only in this browser. No real table was booked and no message was sent.", "El resultado solo se guarda en este navegador. No se reservó ninguna mesa real ni se envió ningún mensaje.", "O resultado fica guardado apenas neste navegador. Não foi feita nenhuma reserva real nem foi enviada qualquer mensagem.")}</p>
            {step === "confirmed" && !confirmCancel && (
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" className="btn-primary" onClick={modify}>{t("Change demo reservation", "Cambiar reserva de prueba", "Alterar a reserva de teste")}</button>
                <button type="button" className="btn-outline" onClick={() => setConfirmCancel(true)}>{t("Cancel demo reservation", "Cancelar reserva de prueba", "Cancelar a reserva de teste")}</button>
              </div>
            )}
            {step === "confirmed" && confirmCancel && (
              <div className="rounded-xl border border-[var(--color-gray-border)] p-4">
                <p className="mb-3 text-sm">{t("Cancel this simulated reservation?", "¿Quieres cancelar esta reserva simulada?", "Queres cancelar esta reserva simulada?")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button type="button" className="btn-outline" onClick={() => setConfirmCancel(false)}>{t("Keep reservation", "Mantener la reserva", "Manter a reserva")}</button>
                  <button type="button" className="btn-primary" onClick={cancel}>{t("Confirm cancellation", "Confirmar cancelación", "Confirmar cancelamento")}</button>
                </div>
              </div>
            )}
            {step === "cancelled" && <button type="button" className="btn-primary w-full" onClick={restart}>{t("Start a new demo reservation", "Iniciar otra reserva de prueba", "Iniciar outra reserva de teste")}</button>}
          </div>
        )}
        {now && booking && step === "confirmed" && (
          <dialog ref={dialogRef} className={styles.confirmDialog} aria-labelledby="booking-success-title" aria-describedby="booking-success-note" onClose={() => { setShowConfirmation(false); titleRef.current?.focus(); }}>
            <div className={styles.ticket}>
              <button type="button" className={styles.close} aria-label={t("Close confirmation", "Cerrar confirmación", "Fechar confirmação")} onClick={closeConfirmation}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" strokeLinecap="round"/></svg>
              </button>
              <div className={styles.successMark} aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="m13 24 8 8 15-17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
              <p className={styles.eyebrow}>{t("The Roll · Reservation", "The Roll · Reserva", "The Roll · Reserva")}</p>
              <h2 id="booking-success-title">{t("Your table awaits.", "Tu mesa te espera.", "A tua mesa espera por ti.")}</h2>
              <p className={styles.confirmLead}>{t("Demo reservation confirmed", "Reserva de prueba confirmada", "Reserva de teste confirmada")}</p>
              <div className={styles.ticketDetails}>
                <dl>
                  <div className={styles.wide}><dt>{t("Reservation for", "Reserva a nombre de", "Reserva em nome de")}</dt><dd>{booking.name}</dd></div>
                  <div><dt>{t("Date", "Fecha", "Data")}</dt><dd>{formatDate(booking.date, locale, true)}</dd></div>
                  <div><dt>{t("Time", "Hora", "Hora")}</dt><dd>{timeLabel(booking.time, locale)} ET</dd></div>
                  <div><dt>{t("Guests", "Personas", "Pessoas")}</dt><dd>{booking.party} {booking.party === 1 ? t("guest", "persona", "pessoa") : t("guests", "personas", "pessoas")}</dd></div>
                  <div><dt>{t("Phone", "Teléfono", "Telefone")}</dt><dd>{booking.phone}</dd></div>
                </dl>
                <div className={styles.reference}><span>{t("Booking reference", "Referencia de la reserva", "Referência da reserva")}</span><strong>{booking.reference}</strong></div>
              </div>
              <p id="booking-success-note" className={styles.demoNote}>{t("Simulation only · Saved on this browser. No real reservation or message was sent.", "Solo para demostración · Guardado en este navegador. No se hizo ninguna reserva real ni se envió ningún mensaje.", "Apenas para demonstração · Guardado neste navegador. Não foi efetuada nenhuma reserva real nem foi enviada qualquer mensagem.")}</p>
              <button type="button" className="btn-primary w-full" onClick={closeConfirmation}>{t("Done", "Listo", "Concluir")}</button>
            </div>
          </dialog>
        )}
        {error && <p className="rounded-xl border border-[#99705f] p-3 text-sm text-[#f3c1ab]" role="alert">{(bookingErrors[error] || (() => error))(t)}</p>}
      </div>
    </section>
  );
}
