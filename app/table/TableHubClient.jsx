"use client";

import { useLocale } from "@/lib/i18n";
import StaffTableQR from "./StaffTableQR";
import Link from "next/link";
import { TABLE_IDS } from "@/lib/tableIds";

export default function TableHubClient({shared}) {
  const { lang, t } = useLocale();
  if (shared) return <StaffTableQR shared={shared} />;
  return <section className="pb-20">
    <div className="roll-dot-field border-b border-(--color-gray-border) py-14 px-5 text-center">
      <p className="text-(--color-accent) uppercase tracking-[.25em] !text-xs">{t("The Roll · Interactive demo", "The Roll · Demo interactiva", "The Roll · Demonstração interativa")}</p>
      <h1 className="mt-4 text-(--color-accent)" data-roll-intro="title">{t("Your table. Your pace.", "Tu mesa. Tu ritmo.", "A tua mesa. Ao teu ritmo.")}</h1>
      <div className="section-divider"/>
      <p className="max-w-xl mx-auto text-(--color-gray-muted)">{t("Order another round whenever you like. Keep your tab open, then settle it when you’re ready.", "Pide otra ronda cuando quieras. Deja la cuenta abierta y págala cuando estés listo.", "Faz outro pedido quando quiseres. Mantém a conta aberta e paga quando estiveres pronto.")}</p>
    </div>
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <article className="menu-card p-5 sm:p-8">
          <h2 className="text-(--color-accent)">{t("Choose a demo table", "Elige una mesa de la demo", "Escolhe uma mesa da demonstração")}</h2>
          <p className="mt-2 mb-6 text-(--color-gray-muted)">{shared?t("Scan the QR for your table on the same Wi-Fi.","Escanea el QR de tu mesa desde la misma wifi.","Lê o QR da tua mesa na mesma rede Wi-Fi."):t("This simulates scanning the QR on your table. No account needed.", "Esto simula escanear el QR de tu mesa. No necesitas una cuenta.", "Simula a leitura do QR na tua mesa. Não precisas de conta.")}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {TABLE_IDS.map(id => <Link key={id} prefetch={false} href={shared?shared.links[id]+"&lang="+lang:`/table/${id}`} className="btn-outline !min-h-14 !px-2 !text-sm flex flex-col">{shared&&<img src={shared.qrs[id]} width="144" height="144" alt="" className="max-w-full h-auto"/>}{t("Table", "Mesa", "Mesa")} {id}</Link>)}
          </div>
        </article>
        <article className="menu-card p-5 sm:p-8 flex flex-col gap-4">
          <p className="text-(--color-accent) uppercase tracking-[.18em] !text-xs">{t("Behind the scenes", "Entre bastidores", "Nos bastidores")}</p>
          <h2 className="text-(--color-accent)">{t("Kitchen & cashier", "Cocina y caja", "Cozinha e caixa")}</h2>
          <p className="text-(--color-gray-muted)">{t("Open the restaurant dashboard in another tab to see orders, preparation, calls for assistance and cash payments.", "Abre el panel del restaurante en otra pestaña para ver los pedidos, la preparación, las llamadas y los pagos en efectivo.", "Abre o painel do restaurante noutro separador para veres os pedidos, a preparação, os pedidos de assistência e os pagamentos em numerário.")}</p>
          <a href={`/service?lang=${lang}${shared?"&room="+shared.staff:""}`} target="_blank" rel="noopener noreferrer" className="btn-primary mt-auto w-full">{t("Open staff demo", "Abrir demo del equipo", "Abrir demonstração da equipa")}</a>
        </article>
      </div>
      <p className="mt-6 text-center !text-xs text-(--color-gray-muted)">{shared?t("Private local demo · Simulated orders and payments.","Demo privada local · Pedidos y pagos simulados.","Demonstração local privada · Pedidos e pagamentos simulados."):t("Demo only · Both views sync within the same browser. No real orders, charges or connected kitchen.", "Solo una demo · Ambas vistas se sincronizan en el mismo navegador. No hay pedidos, cobros ni cocina conectada.", "Apenas uma demonstração · As duas vistas sincronizam no mesmo navegador. Não há pedidos, cobranças nem cozinha ligada.")}</p>
      <div className="text-center mt-6"><Link href="/order" className="btn-outline">{t("Order for pickup instead", "Pedir para recoger", "Pedir para levantar")}</Link></div>
    </div>
  </section>;
}
