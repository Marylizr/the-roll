"use client";
import Link from "next/link";
import {useLocale} from "@/lib/i18n";

export default function Footer() {
  const {t}=useLocale();
  return (
    <footer className="border-t border-[var(--color-gray-border)] bg-[var(--color-black)]">
      <div className="mx-auto max-w-6xl px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div data-roll-motion="rise">
          <p
            className="text-[var(--color-accent)] text-lg tracking-widest uppercase mb-3"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            The Roll
          </p>
          <p className="text-[var(--color-gray-muted)] text-sm leading-relaxed">
            {t('Modern Japanese cuisine. Where tradition meets innovation.','Cocina japonesa moderna. Donde la tradición se encuentra con la innovación.','Cozinha japonesa moderna. Onde a tradição encontra a inovação.')}
          </p>
        </div>

        <div data-roll-motion="rise">
          <p className="text-[var(--color-white)] text-xs tracking-widest uppercase mb-3">
            {t('Navigate','Navegar','Navegar')}
          </p>
          <nav className="flex flex-col gap-2">
            {[
              { href: "/menu", label: t("Menu","Carta","Carta") },
              { href: "/order", label: t("Pick-up","Recoger","Takeaway") },
              { href: "/table", label: t("Dine-in","En mesa","À mesa") },
              { href: "/booking", label: t("Reservations","Reservas","Reservas") },
              { href: "/locations", label: t("Locations","Localización","Localização") },
              { href: "/service", label: t("Staff demo","Demo del personal","Demonstração da equipa") },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[var(--color-gray-muted)] text-sm hover:text-[var(--color-accent)] transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div data-roll-motion="rise">
          <p className="text-[var(--color-white)] text-xs tracking-widest uppercase mb-3">
            {t('Example location','Ubicación de ejemplo','Localização de exemplo')}
          </p>
          <p className="text-[var(--color-gray-muted)] text-sm leading-relaxed">
            920 Merchants Concourse<br />
            Westbury, NY 11590<br />
            <span className="text-[var(--color-accent)]">(516) 555-0142</span>
          </p>
        </div>
      </div>

      <div className="border-t border-[var(--color-gray-border)] py-4 text-center text-xs text-[var(--color-gray-muted)]">
        {t('Interactive portfolio demo · No real orders, payments or reservations.','Demo interactiva de portafolio · Sin pedidos, pagos ni reservas reales.','Demonstração interativa de portefólio · Sem pedidos, pagamentos ou reservas reais.')}
      </div>
    </footer>
  );
}
