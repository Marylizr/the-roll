"use client";
import { useState } from "react";
import {sharedToken} from "@/lib/tableTransport";
import Link from "next/link";
import { useLocale } from "@/lib/i18n";
import { MENU_GROUPS } from "@/lib/cartStoreCatalog";
import { localizeItem, catalogGroup } from "@/lib/catalogLocale";
import { useMenuDemo, setSoldOut } from "@/lib/demoMenuStore";

export default function ServiceMenuClient() {
  const { t, lang } = useLocale();
  const { soldOut,shared } = useMenuDemo();
  const [failed, setFailed] = useState(false);

  return <section className="roll-dot-field min-h-[65vh] px-4 py-10 md:py-14">
    <div className="mx-auto max-w-4xl">
      <Link href={shared?`/service?lang=${lang}&room=${sharedToken()}`:"/service"} className="btn-outline mb-5">{t("Back to service", "Volver al servicio", "Voltar ao serviço")}</Link>
      <h1 className="text-(--color-accent)">{t("Menu availability", "Disponibilidad de la carta", "Disponibilidade da carta")}</h1>
      <p className="my-3 text-(--color-gray-muted)">{shared?t("Availability is shared with every table.","La disponibilidad se actualiza en todas las mesas.","A disponibilidade é atualizada em todas as mesas."):t("Staff demo · Mark a dish as sold out to stop new orders in this browser. Rounds already sent stay unchanged.", "Demo de personal · Marca un plato como agotado para frenar nuevos pedidos en este navegador. Las rondas ya enviadas no cambian.", "Demonstração de serviço · Marca um prato como esgotado para bloquear novos pedidos neste navegador. Os pedidos já enviados não são alterados.")}</p>
      {failed && <p role="alert" className="mb-4 text-red-300">{t("Availability could not be saved in this browser.", "No se pudo guardar la disponibilidad en este navegador.", "Não foi possível guardar a disponibilidade neste navegador.")}</p>}
      <p className="mb-6 text-sm text-(--color-accent)" role="status">{t(`${soldOut.length} sold out`, `${soldOut.length} sin existencias`, `${soldOut.length} sem stock`)}</p>
      <div className="grid gap-5 md:grid-cols-2">
        {MENU_GROUPS.map(([key, , items]) => <section key={key} className="min-w-0 rounded-xl border border-(--color-gray-border) bg-(--color-dark-alt) p-4">
          <h2 className="text-(--color-accent)">{catalogGroup(key, t)}</h2>
          <ul className="mt-2 divide-y divide-(--color-gray-border)">{items.map((item) => {
            const { name } = localizeItem(item, lang);
            const unavailable = soldOut.includes(item.id);
            return <li key={item.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0"><span className="break-words text-sm">{name}</span><small className="block text-(--color-gray-muted)">{unavailable ? t("Sold out", "Agotado", "Esgotado") : t("Available", "Disponible", "Disponível")}</small></div>
              <button type="button" className="btn-outline !min-h-11 !px-3 !text-xs shrink-0" aria-label={unavailable ? t(`Mark ${name} available`, `Marcar ${name} disponible`, `Marcar ${name} como disponível`) : t(`Mark ${name} sold out`, `Agotar ${name}`, `Marcar ${name} como esgotado`)} onClick={async () => {try{setFailed(!await setSoldOut(item.id,!unavailable))}catch{setFailed(true)}}}>
                {unavailable ? t("Restore", "Reponer", "Repor") : t("Mark sold out", "Agotar", "Esgotar")}
              </button>
            </li>;
          })}</ul>
        </section>)}
      </div>
    </div>
  </section>;
}
