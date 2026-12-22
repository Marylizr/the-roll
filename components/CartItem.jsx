"use client";
import { useLocale } from "@/lib/i18n";
import { localizeItem } from "@/lib/catalogLocale";
import Image from "next/image";
import { useState } from "react";

import { MAX_QUANTITY, money } from "@/lib/cartStore";

const DEFAULT_IMG = "/logo-darkBG.webp";

export default function CartItem({ item, onInc, onDec, onRemove, unavailable }) {
  const { t, lang } = useLocale();
  const name = localizeItem(item, lang).name;
  const original = item?.image?.trim() || DEFAULT_IMG;
  const [failedSrc, setFailedSrc] = useState(null);
  const imgSrc = failedSrc === original ? DEFAULT_IMG : original;

  return (
    <div className="flex items-center gap-1 sm:gap-3 px-3 py-4 sm:p-5">
      <div className="relative h-14 w-14 sm:h-20 sm:w-20 overflow-hidden rounded-xl bg-[var(--color-dark)] shrink-0 border border-[var(--color-gray-border)]">
        <Image
          src={imgSrc}
          alt=""
          fill
          className="object-cover"
          onError={() => setFailedSrc(original)}
          loading="lazy"
          sizes="(max-width:640px) 56px, 80px"
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4
              className="text-xs font-medium uppercase tracking-wide text-[var(--color-accent)] break-words"
            >
              {name}
            </h4>
            <p className="text-sm text-[var(--color-gray-muted)] mt-0.5">
              {money(item.price)}
            </p>
            {item.note && <small className="block break-words text-(--color-gray-muted)">{item.note}</small>}
            {unavailable && <small className="block text-red-200">{t("Sold out", "Agotado", "Esgotado")}</small>}
          </div>
          <button
            type="button" className="min-h-10 text-xs text-[var(--color-gray-muted)] hover:text-red-400 transition-colors shrink-0"
            onClick={onRemove}
            aria-label={t(`Remove ${name}`, `Quitar ${name}`, `Retirar ${name}`)}
          >
            {t("Remove", "Quitar", "Retirar")}
          </button>
        </div>

        <div className="mt-3 flex items-center gap-1 sm:gap-3">
          <button
            type="button" className="h-11 w-11 rounded-full border border-[var(--color-gray-border)] grid place-content-center text-[var(--color-white)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors text-sm"
            onClick={onDec}
            aria-label={t(`Decrease quantity of ${name}`, `Reducir la cantidad de ${name}`, `Diminuir a quantidade de ${name}`)}
          >
            −
          </button>
          <span className="w-6 text-center text-[var(--color-white)] text-sm">{item.qty}</span>
          <button
            type="button" className="h-11 w-11 rounded-full border border-[var(--color-gray-border)] grid place-content-center text-[var(--color-white)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors text-sm"
            onClick={onInc}
            disabled={unavailable || item.qty >= MAX_QUANTITY}
            aria-label={t(`Increase quantity of ${name}`, `Aumentar la cantidad de ${name}`, `Aumentar a quantidade de ${name}`)}
          >
            +
          </button>
          <span className="ml-auto text-sm text-[var(--color-white)]" style={{ fontFamily: "var(--font-heading)" }}>
            {money(item.price * item.qty)}
          </span>
        </div>
      </div>
    </div>
  );
}
