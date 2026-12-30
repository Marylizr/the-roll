"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { TABLE_IDS } from "@/lib/tableIds";

export default function StaffTableQR({ shared }) {
  const { lang, t } = useLocale();
  const [number, setNumber] = useState("");
  const [selected, setSelected] = useState("");
  const [error, setError] = useState(false);
  const label = selected.padStart(2, "0");
  const menu = selected ? new URL(shared.links[selected]) : null;
  menu?.searchParams.set("lang", lang);

  function showQR(event) {
    event.preventDefault();
    const id = String(Number(number.trim()));
    const valid = /^\d{1,2}$/.test(number.trim()) && TABLE_IDS.includes(id) && shared.qrs[id] && shared.links[id];
    setSelected(valid ? id : "");
    setError(!valid);
  }

  return <section className="roll-dot-field px-4 py-10 sm:py-16">
    <article className="menu-card mx-auto max-w-md p-6 sm:p-8">
      <h1 className="!text-4xl text-(--color-accent)">{t("Table QR code", "QR de la mesa", "QR da mesa")}</h1>
      <form className="mt-6 grid gap-3" onSubmit={showQR}>
        <label htmlFor="table-number">{t("Table number", "Número de mesa", "Número da mesa")}</label>
        <input id="table-number" type="text" inputMode="numeric" enterKeyHint="go" autoComplete="off" placeholder="04"
          className="min-h-12 w-full rounded-xl border border-(--color-accent) bg-transparent px-4 text-lg"
          value={number} aria-invalid={error} aria-describedby={error ? "table-error" : undefined}
          onChange={event => { setNumber(event.target.value); setSelected(""); setError(false); }} />
        {error && <p id="table-error" role="alert">{t("Enter a table number from 1 to 12.", "Introduce una mesa del 1 al 12.", "Introduz uma mesa de 1 a 12.")}</p>}
        <button type="submit" className="btn-primary !rounded-full">{t("Show QR code", "Mostrar QR", "Mostrar QR")}</button>
      </form>
      <div aria-live="polite">
        {menu && <div className="mt-6 grid justify-items-center gap-4 border-t border-(--color-gray-border) pt-6">
          <h2 className="text-(--color-accent)">{t("Table", "Mesa", "Mesa")} {label}</h2>
          <img src={shared.qrs[selected]} alt={t("QR code for table", "Código QR de la mesa", "Código QR da mesa") + " " + label}
            width="224" height="224" className="h-auto max-w-full" />
          <a className="btn-outline w-full !rounded-full text-center" href={menu.href}>{t("Open menu for table", "Abrir carta de la mesa", "Abrir ementa da mesa")} {label}</a>
        </div>}
      </div>
    </article>
  </section>;
}
