"use client";
import { useLocale } from "@/lib/i18n";
import { localizeItem } from "@/lib/catalogLocale";
import { money } from "@/lib/cartStore";
import { ALLERGENS, allergenLabel, getMenuAttributes, getMenuPairing, matchesAllergenFilter } from "@/lib/menuAttributes";

export function SmartMenuFilters({ excluded, setExcluded }) {
  const { t } = useLocale();
  return <details className="rounded-xl border border-(--color-gray-border) bg-(--color-dark-alt) p-4">
    <summary className="cursor-pointer text-sm font-medium text-(--color-accent)">{t("Hide dishes by allergen", "Ocultar plato por alérgeno", "Ocultar pratos por alergénio")}{excluded.length ? ` · ${excluded.length}` : ""}</summary>
    <p className="mt-2 !text-xs text-(--color-gray-muted)">{t("Illustrative demo tags only. This hides matches and dishes with unknown tags; it does not identify safe dishes. Ingredients and cross-contact are not verified. Ask staff in a real restaurant.", "Etiquetas orientativas de la demo. Se ocultan las coincidencias y los platos sin información; esto no identifica platos seguros. No se han verificado ingredientes ni contaminación cruzada. En un restaurante real, consulta al personal.", "Etiquetas indicativas da demonstração. São ocultadas as correspondências e os pratos sem informação; isto não identifica pratos seguros. Não foram verificados ingredientes nem contaminação cruzada. Num restaurante real, confirma com a equipa.")}</p>
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("Tags to hide", "Etiquetas que se ocultan", "Etiquetas a ocultar")}>
      {ALLERGENS.map((key) => <button key={key} type="button" aria-pressed={excluded.includes(key)} className={excluded.includes(key) ? "btn-primary !min-h-11 !px-3 !text-xs" : "btn-outline !min-h-11 !px-3 !text-xs"} onClick={() => setExcluded(excluded.includes(key) ? excluded.filter((value) => value !== key) : [...excluded, key])}>{allergenLabel(key, t)}</button>)}
      {excluded.length > 0 && <button type="button" className="btn-outline !min-h-11 !px-3 !text-xs" onClick={() => setExcluded([])}>{t("Clear allergen filters", "Quitar filtros de alérgenos", "Limpar filtros de alergénios")}</button>}
    </div>
  </details>;
}
export function DishDetails({ id }) {
  const { t } = useLocale();
  const { allergens } = getMenuAttributes(id);
  return <div className="mt-2 !text-xs leading-relaxed text-(--color-gray-muted)">
    {allergens?.length ? (
      <ul aria-label={t("Allergens", "Alérgenos", "Alergénios")} className="my-1.5 flex list-none flex-wrap gap-1 p-0">
        {allergens.map(key => <li key={key} className="rounded-full border border-[#63513c] bg-[#2b241c] px-2 py-0.5 !text-xs !leading-4 text-[#ebcfaa]">{allergenLabel(key, t)}</li>)}
      </ul>
    ) : t("Not verified", "Sin verificar", "Por verificar")}
    <span className="block">{t("Demo only · Cross-contact unknown", "Solo demo · Contaminación cruzada desconocida", "Apenas demonstração · Contaminação cruzada desconhecida")}</span>
  </div>;
}
export function PairingSuggestion({ id, onAdd, soldOut = [], excluded = [] }) {
  const { lang, t } = useLocale();
  const pairing = getMenuPairing(id);
  if (!pairing || !matchesAllergenFilter(pairing.id, excluded)) return null;
  const { name } = localizeItem(pairing, lang);
  const unavailable = soldOut.includes(pairing.id);
  return <div className="mt-3 rounded-lg border border-(--color-gray-border) px-3 py-2 text-xs">
    <p className="!text-xs text-(--color-gray-muted)">{t("Suggested pairing", "Bebida sugerida", "Bebida sugerida")} · {name}</p>
    <button type="button" disabled={unavailable} className="btn-outline mt-2 !min-h-11 !px-3 !text-xs disabled:opacity-50" onClick={() => onAdd(pairing)}>
      {unavailable ? t("Pairing sold out", "Bebida agotada", "Bebida esgotada") : t(`Add pairing · ${money(pairing.price)}`, `Añadir bebida · ${money(pairing.price)}`, `Adicionar bebida · ${money(pairing.price)}`)}
    </button>
  </div>;
}
export function DishNote({ value, onChange, disabled }) {
  const { t } = useLocale();
  return <label className="mt-3 grid gap-1 !text-xs text-(--color-gray-muted)">
    <span>{t("Dish note (optional)", "Nota para el plato (opcional)", "Nota para o prato (opcional)")}</span>
    <input type="text" maxLength={120} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={t("e.g. sauce on the side", "P. ej., salsa aparte", "P. ex., molho à parte")}
      className="w-full min-h-11 rounded-lg border border-(--color-gray-border) bg-(--color-dark) px-3 text-white" />
    <small>{t("Preferences only · Do not enter personal or allergy information.", "Solo preferencias · No incluyas datos personales ni información sobre alergias.", "Apenas preferências · Não introduzas dados pessoais nem informação sobre alergias.")}</small>
  </label>;
}

export function DishOptions({ id, note, onChange, onPairingAdd, soldOut, excluded }) {
  const { t } = useLocale();
  return <details className="my-2 rounded-lg border border-(--color-gray-border) px-3 text-xs">
    <summary className="min-h-11 cursor-pointer py-3 text-(--color-accent)">{t("Dish details & preferences", "Detalles y preferencias", "Detalhes e preferências")}</summary>
    <div className="pb-3">
      <DishDetails id={id} />
      <DishNote value={note} onChange={onChange} disabled={soldOut.includes(id)} />
      <PairingSuggestion id={id} onAdd={onPairingAdd} soldOut={soldOut} excluded={excluded} />
    </div>
  </details>;
}
