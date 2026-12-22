"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";
import { localizeItem, canonicalItem, catalogGroup, catalogSearch } from "@/lib/catalogLocale";
import { SmartMenuFilters, DishOptions } from "@/components/SmartMenu";
import { useMenuDemo, isSoldOut } from "@/lib/demoMenuStore";
import { matchesAllergenFilter } from "@/lib/menuAttributes";
import Link from "next/link";
import Image from "next/image";
import { addItem, MAX_QUANTITY, money } from "@/lib/cartStore";
import { MENU_GROUPS } from "@/lib/cartStoreCatalog";

export default function OrderPage() {
  const { t, lang } = useLocale();
  const [excluded, setExcluded] = useState([]);
  const { soldOut } = useMenuDemo();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [added, setAdded] = useState(null);
  const timeout = useRef(null);
  useEffect(() => () => clearTimeout(timeout.current), []);
  const search = catalogSearch(query.trim());
  const groups = MENU_GROUPS.filter(([key]) => category === "all" || category === key).map(([key, , items]) => [
    key, catalogGroup(key, t), items.map((item) => localizeItem(item, lang)).filter((it) => matchesAllergenFilter(it.id, excluded) && (!search || [it.name, it.desc, it.list?.join(" "), catalogGroup(key, t)].some((text) => catalogSearch(text).includes(search)))),
  ]).filter(([, , items]) => items.length);

  function onAdd(item, qty, note) {
    if (isSoldOut(item.id)) return;
    addItem({ ...canonicalItem(item), qty, note });
    setAdded({ id: item.id, name: item.name, qty });
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setAdded(null), 4200);
  }

  return (
    <section className="pb-20">
      <div className="bg-(--color-dark-alt) border-b border-(--color-gray-border) py-12 md:py-16 px-6 text-center">
        <h1 data-roll-intro="title" className="text-(--color-accent) font-light">{t("Pick-up Orders", "Pedidos para recoger", "Pedidos para levantar")}</h1>
        <div data-roll-intro="divider" className="section-divider" />
        <p className="text-(--color-gray-muted)">{t("Order ahead, choose your collection time and collect at the counter.", "Haz tu pedido, elige la hora y recógelo en el mostrador.", "Faz o teu pedido, escolhe a hora e levanta-o ao balcão.")}</p>
        <p className="mt-2 !text-xs text-(--color-accent)">{t("Interactive demo · No payment or real order", "Demo interactiva · Sin pagos ni pedidos reales", "Demonstração interativa · Sem pagamentos nem pedidos reais")}</p>
        <Link href="/table" className="btn-outline mt-5">{t("Dining in? Open a table tab", "¿Comes aquí? Abre la cuenta de tu mesa", "Vais comer cá? Abre a conta da tua mesa")}</Link>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-9">
        <div className="grid gap-3">
          <label className="sr-only" htmlFor="order-search">{t("Search dishes", "Buscar platos", "Pesquisar pratos")}</label>
          <input id="order-search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search menu...", "Buscar en la carta...", "Pesquisar na carta...")}
            className="mx-auto w-full max-w-md min-h-11 rounded-full border border-(--color-gray-border) bg-(--color-dark-alt) px-5 text-white focus:border-(--color-accent) focus:outline-none"
          />
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t("Dish categories", "Categorías de platos", "Categorias de pratos")}>
            {[["all", catalogGroup("all", t)], ...MENU_GROUPS.map(([key]) => [key, catalogGroup(key, t)])].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}
                className={category === key ? "btn-primary !min-h-10 !px-4 !text-xs" : "btn-outline !min-h-10 !px-4 !text-xs"}>{label}</button>
            ))}
          </div>
        </div>

        <SmartMenuFilters excluded={excluded} setExcluded={setExcluded} />
        {!groups.length && <div className="rounded-2xl border border-(--color-gray-border) p-8 text-center">
          <p role="status">{t("No dishes match your search.", "No encontramos platos que coincidan.", "Não encontrámos pratos que correspondam à pesquisa.")}</p>
          <button type="button" className="btn-outline mt-4" onClick={() => { setQuery(""); setCategory("all"); setExcluded([]); }}>{t("Clear filters", "Quitar filtros", "Limpar filtros")}</button>
        </div>}
        {groups.map(([key, title, list]) => (
          <section key={key} className="space-y-4" aria-labelledby={`order-${key}`}>
            <h2 id={`order-${key}`} data-roll-motion="category" className="text-(--color-accent)">{title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {list.map((item) => <Card key={item.id} item={item} onAdd={onAdd} soldOut={soldOut} excluded={excluded} />)}
            </div>
          </section>
        ))}
      </div>

      {added && (
        <div role="status" className="fixed bottom-4 left-4 right-4 sm:left-auto z-50 flex items-center justify-between gap-3 bg-(--color-dark) border border-(--color-accent) rounded-xl px-4 py-3 shadow-2xl sm:max-w-sm">
          <span className="text-sm">{added.qty} × {localizeItem(added, lang).name}{t(" added.", " en el carrito.", " no carrinho.")}</span>
          <Link href="/cart" className="btn-primary !px-3 !min-h-10 shrink-0">{t("View cart", "Ver carrito", "Ver carrinho")}</Link>
        </div>
      )}
    </section>
  );
}

function Card({ item, onAdd, soldOut, excluded }) {
  const { t } = useLocale();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const unavailable = soldOut.includes(item.id);
  return (
    <article data-roll-motion="card" className="menu-card flex flex-col">
      <div className="menu-card-image-wrapper aspect-[4/3] w-full">
        <Image src={item.image} alt="" width={700} height={525} sizes="(max-width:640px) 100vw, (max-width:1024px) 45vw, 350px" className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2 min-h-[3rem]">
          <h3 className="text-sm font-medium uppercase tracking-wide text-(--color-accent) leading-snug">{item.name}</h3>
          <span className="shrink-0">{money(item.price)}</span>
        </div>
        <p className="text-(--color-gray-muted) !text-sm mb-2">{item.desc || item.list.join(" · ")}</p>
        <DishOptions id={item.id} note={note} onChange={setNote} onPairingAdd={(pairing) => onAdd(pairing, 1)} soldOut={soldOut} excluded={excluded} />
        <div className="mt-auto">
          <div className="flex items-center justify-center gap-4 mb-3">
            <button type="button" disabled={unavailable || qty <= 1} className="w-11 h-11 rounded-full border border-(--color-gray-border) hover:border-(--color-accent) disabled:opacity-40" onClick={() => setQty(qty - 1)} aria-label={t(`Decrease quantity of ${item.name}`, `Reducir la cantidad de ${item.name}`, `Diminuir a quantidade de ${item.name}`)}>−</button>
            <span className="w-6 text-center tabular-nums">{qty}</span>
            <button type="button" disabled={unavailable || qty >= MAX_QUANTITY} className="w-11 h-11 rounded-full border border-(--color-gray-border) hover:border-(--color-accent) disabled:opacity-40" onClick={() => setQty(qty + 1)} aria-label={t(`Increase quantity of ${item.name}`, `Aumentar la cantidad de ${item.name}`, `Aumentar a quantidade de ${item.name}`)}>+</button>
          </div>
          <button type="button" disabled={unavailable} onClick={() => onAdd(item, qty, note)} className="btn-outline w-full text-xs tracking-wide">{unavailable ? t("Sold out", "Agotado", "Esgotado") : `${t(`Add ${qty} to cart`, `Añadir ${qty} al carrito`, `Adicionar ${qty} ao carrinho`)} · ${money(item.price * qty)}`}</button>
        </div>
      </div>
    </article>
  );
}
