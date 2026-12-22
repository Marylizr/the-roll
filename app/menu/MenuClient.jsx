"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";
import { localizeItem, catalogGroup } from "@/lib/catalogLocale";
import { SmartMenuFilters, DishOptions } from "@/components/SmartMenu";
import { useMenuDemo, isSoldOut } from "@/lib/demoMenuStore";
import { matchesAllergenFilter } from "@/lib/menuAttributes";
import Link from "next/link";
import Image from "next/image";
import { addItem, MAX_QUANTITY } from "@/lib/cartStore";
import { IMG, DATA } from "@/lib/cartStoreCatalog";

export default function MenuClient() {
  const { t } = useLocale();
  const [excluded, setExcluded] = useState([]);
  const { soldOut } = useMenuDemo();
  const filter = (items) => items.filter((item) => matchesAllergenFilter(item.id, excluded));
  const hasMatches = [DATA.suggestions, DATA.makis, DATA.sashimis, DATA.beverages].some((items) => filter(items).length);
  const intro = [
    t(DATA.introLeft[0], "Te damos la bienvenida al corazón de The Roll Fusion Sushi. Nuestra carta te invita a un viaje culinario distinto.", "Bem-vindo ao coração do The Roll Fusion Sushi. A nossa carta convida-te para uma viagem gastronómica diferente."),
    t(DATA.introLeft[1], "De nuestros rolls de autor a la parrilla hibachi, cada plato reúne ingredientes frescos de origen responsable.", "Dos rolos de assinatura à grelha hibachi, cada prato reúne ingredientes frescos de origem responsável."),
    t(DATA.introLeft[2], "Déjate sorprender por una cocina que junta sabores de todo el mundo con técnicas de siempre.", "Deixa-te surpreender por uma cozinha que combina sabores de todo o mundo com técnicas de sempre."),
  ];
  return (
    <section className="pb-20">
      {/* Hero banner + introduction share the original dotted texture. */}
      <div className="roll-dot-field">
      <div className="border-b border-(--color-gray-border) py-12 md:py-16 px-6 text-center">
        <h1 data-roll-intro="title"
          className="text-(--color-accent) font-light"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {t("Our Menu", "Nuestra carta", "A nossa carta")}
        </h1>
        <div data-roll-intro="divider" className="section-divider" />
        <p className="text-(--color-gray-muted) max-w-xl mx-auto">
          {t("Meticulously curated. Sustainably sourced. Extraordinarily crafted.", "Una selección cuidada. Ingredientes de origen responsable. Platos preparados al detalle.", "Uma seleção cuidada. Ingredientes de origem responsável. Pratos preparados ao pormenor.")}
        </p>
        <div className="mx-auto mt-5 flex flex-wrap items-center justify-center gap-3"><Link href="/order" className="btn-primary">{t("Order for pick-up", "Pedir para recoger", "Pedir para levantar")}</Link><Link href="/table" className="btn-outline">{t("Dine-in · Table service", "Comer aquí · Servicio en mesa", "Comer no restaurante · Serviço à mesa")}</Link></div>
      </div>

      <p className="mx-auto max-w-6xl px-6 pt-5 text-center !text-xs text-(--color-gray-muted)">{t("Interactive demo · Items added here go to the pick-up cart. For table service choose Dine-in.", "Demo interactiva · Los platos se añaden al carrito de recogida. Si vas a comer aquí, elige servicio en mesa.", "Demonstração interativa · Os pratos são adicionados ao carrinho de pedidos para levantar. Se vais comer cá, escolhe o serviço à mesa.")}</p>

      {/* Intro */}
      <div
        className="max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start"
      >
        <div data-roll-motion="rise" className="space-y-4">
          {intro.map((p, i) => (
            <p key={i} className="text-(--color-gray-muted) leading-relaxed">{p}</p>
          ))}
        </div>
        <div data-roll-motion="rise" className="space-y-4">
          <div className="mx-auto w-[min(100%,240px)] lg:w-[min(100%,300px)]">
            <Image src="/logo-darkBG.webp" alt="The Roll" width={1316} height={750} className="w-full h-auto" loading="lazy" />
          </div>
          <p className="text-(--color-gray-muted) leading-relaxed">{t(DATA.introRight, "Déjate llevar por sabores que van más allá de lo habitual. En The Roll, cada plato cuenta una historia.", "Deixa-te levar por sabores que fogem ao habitual. No The Roll, cada prato conta uma história.")}</p>
        </div>
      </div>

      </div>

      <div className="mx-auto my-6 max-w-6xl px-6"><SmartMenuFilters excluded={excluded} setExcluded={setExcluded} />{!hasMatches && <p className="mt-4" role="status">{t("No dishes match these demo filters.", "Ningún plato coincide con los filtros de la demo.", "Nenhum prato corresponde aos filtros da demonstração.")}</p>}</div>
      {/* Sections */}
      <MenuSection title={catalogGroup("suggestions", t)} items={filter(DATA.suggestions)} soldOut={soldOut} excluded={excluded} imageUrl={IMG.sushi6} listSide="right" />
      <MenuSection title={catalogGroup("makis", t)}       items={filter(DATA.makis)} soldOut={soldOut} excluded={excluded}       imageUrl={IMG.sushi5} listSide="left"  />
      <MenuSection title={catalogGroup("sashimis", t)}    items={filter(DATA.sashimis)} soldOut={soldOut} excluded={excluded}    imageUrl={IMG.sashimi5} listSide="right" isBulleted />
      <MenuSection title={catalogGroup("beverages", t)}   items={filter(DATA.beverages)} soldOut={soldOut} excluded={excluded}   imageUrl={IMG.mocktail} listSide="left"  isBulleted />
    </section>
  );
}

function MenuSection({ title, items, imageUrl, listSide = "left", isBulleted = false, soldOut, excluded }) {
  if (!items.length) return null;
  return (
    <div>
      {/* Section header */}
      <div className="border-y border-(--color-gray-border) bg-(--color-dark-alt)">
        <div data-roll-motion="category" className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
          <div className="w-1 h-5 bg-(--color-accent) rounded-full" />
          <h2
            className="text-(--color-accent) tracking-[0.15em] uppercase text-sm font-medium"
            style={{ fontFamily: "var(--font-body)" }}
          >
            {title}
          </h2>
        </div>
      </div>

      {/* Split layout */}
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {listSide === "left" ? (
          <>
            <MenuList items={items} isBulleted={isBulleted} soldOut={soldOut} excluded={excluded} />
            <SideImage src={imageUrl} alt={title} />
          </>
        ) : (
          <>
            <SideImage src={imageUrl} alt={title} />
            <MenuList items={items} isBulleted={isBulleted} soldOut={soldOut} excluded={excluded} />
          </>
        )}
      </div>
    </div>
  );
}

function SideImage({ src, alt }) {
  return (
    <div data-roll-motion="image" className="rounded-2xl overflow-hidden aspect-4/3 border border-(--color-gray-border) shadow-lg">
      <Image
        src={src}
        alt={alt}
        width={700}
        height={525}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}

function MenuList({ items, isBulleted = false, soldOut, excluded }) {
  const { t, lang } = useLocale();
  const [added, setAdded] = useState(null);
  const [quantities, setQuantities] = useState({});
  const [notes, setNotes] = useState({});
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onAdd = (it, pairing = false) => {
    if (isSoldOut(it.id)) return;
    const qty = pairing ? 1 : quantities[it.id] || 1;
    addItem({ ...it, qty, note: pairing ? "" : notes[it.id] });
    setAdded({ id: it.id, name: it.name, qty });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(null), 4200);
  };
  const changeQuantity = (id, delta) => setQuantities((values) => ({
    ...values, [id]: Math.max(1, Math.min(MAX_QUANTITY, (values[id] || 1) + delta)),
  }));

  return (
    <div
      className="rounded-2xl border border-(--color-gray-border) bg-(--color-dark-alt) p-6 md:p-8 space-y-8"
    >
      {items.map((source) => {
        const it = localizeItem(source, lang);
        const unavailable = soldOut.includes(it.id);
        return (
        <div
          key={it.id}
          data-roll-motion="card"
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] items-start pb-6 border-b border-(--color-gray-border) last:border-none last:pb-0"
        >
          <div className="max-w-2xl">
            <h5
              className="text-xs font-medium uppercase tracking-[0.12em] text-(--color-accent)"
              style={{ fontFamily: "var(--font-body)" }}
            >
              {it.name}
            </h5>
            {isBulleted ? (
              <ul className="mt-2 list-disc pl-5 text-(--color-gray-muted) leading-relaxed space-y-1">
                {it.list?.map((li, i) => <li key={i}>{li}</li>)}
              </ul>
            ) : (
              <p className="mt-2 text-(--color-gray-muted) leading-relaxed">{it.desc}</p>
            )}
            <DishOptions id={it.id} note={notes[it.id] ?? ""} onChange={(note) => setNotes((prev) => ({...prev, [it.id]: note}))} onPairingAdd={(pairing) => onAdd(pairing, true)} soldOut={soldOut} excluded={excluded} />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:items-end sm:flex-col">
            <span className="mr-auto sm:mr-0 text-2xl font-light text-white" style={{ fontFamily: "var(--font-heading)" }}>${it.price}</span>
            <div className="inline-flex items-center gap-1">
              <button type="button" className="h-10 w-10 rounded-full border border-(--color-gray-border) hover:border-(--color-accent) disabled:opacity-40" aria-label={t(`Decrease quantity of ${it.name}`, `Reducir la cantidad de ${it.name}`, `Diminuir a quantidade de ${it.name}`)} disabled={unavailable || (quantities[it.id] || 1) <= 1} onClick={() => changeQuantity(it.id, -1)}>−</button>
              <span className="w-6 text-center text-sm tabular-nums">{quantities[it.id] || 1}</span>
              <button type="button" className="h-10 w-10 rounded-full border border-(--color-gray-border) hover:border-(--color-accent) disabled:opacity-40" aria-label={t(`Increase quantity of ${it.name}`, `Aumentar la cantidad de ${it.name}`, `Aumentar a quantidade de ${it.name}`)} disabled={unavailable || (quantities[it.id] || 1) >= MAX_QUANTITY} onClick={() => changeQuantity(it.id, 1)}>+</button>
            </div>
            <button type="button" disabled={unavailable} onClick={() => onAdd(source)} className={added?.id === it.id ? "btn-primary !px-4 !text-xs" : "btn-outline !px-4 !text-xs"}>
              {unavailable ? t("Sold out", "Agotado", "Esgotado") : added?.id === it.id ? t("Added ✓", "Añadido ✓", "Adicionado ✓") : t("Add to cart", "Añadir al carrito", "Adicionar ao carrinho")}
            </button>
            {added?.id === it.id && <Link className="text-xs underline underline-offset-4 text-(--color-accent)" href="/cart">{t("View cart", "Ver carrito", "Ver carrinho")}</Link>}
          </div>
        </div>
      ); })}
      {added && (
        <div className="rounded-xl border border-(--color-gray-border) p-3 flex flex-wrap items-center justify-between gap-2" role="status">
          <span className="text-sm text-(--color-accent)">{added.qty} × {localizeItem(added, lang).name}{t(" added.", " en el carrito.", " no carrinho.")}</span>
          <Link className="btn-outline !min-h-10 !px-3 !text-xs" href="/cart">{t("View cart", "Ver carrito", "Ver carrinho")}</Link>
        </div>
      )}
    </div>
  );
}
