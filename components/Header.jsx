"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { readCart } from "@/lib/cartStore";
import {useLocale} from "@/lib/i18n";

const nav = (t) => [
  { href: "/", label: t("Home","Inicio","Início") },
  { href: "/menu", label: t("Menu","Carta","Carta") },
  { href: "/order", label: t("Pick-up","Recogida","Takeaway") },
  { href: "/table", label: t("Dine-in","En mesa","À mesa") },
  { href: "/booking", label: t("Booking","Reservas","Reservas") },
  { href: "/locations", label: t("Locations","Localización","Localização") },
  { href: "/cart", label: t("Cart","Carrito","Carrinho") },
];

const LOGO_HEADER = "/logo-darkBG.webp";

export default function Header() {
  const pathname = usePathname();
  const {lang,t,setLang}=useLocale();
  const NAV=nav(t);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const update = () => setCartCount(readCart().reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0));
    update();
    window.addEventListener("the-roll:cart-change", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("the-roll:cart-change", update);
      window.removeEventListener("storage", update);
    };
  }, [pathname]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open, mounted]);

  useEffect(() => setOpen(false), [pathname]);

  const close = useCallback(() => setOpen(false), []);

  // ESC key closes drawer
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  return (
    <>
      <header
        className={[
          "sticky top-0 z-50 transition-all duration-300",
          scrolled
            ? "nav-scrolled"
            : "bg-[rgba(10,10,10,0.6)] backdrop-blur-md border-b border-(--color-gray-border)",
        ].join(" ")}
      >
        <div className="mx-auto max-w-6xl px-4 flex items-center justify-between roll-header-inner">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src={LOGO_HEADER}
              alt="The Roll"
              width={1316}
              height={750}
              className="roll-header-logo"
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden xl:flex items-center gap-1 text-sm">
            {NAV.map((item) => {
              const active = pathname === item.href || (item.href === "/table" && pathname.startsWith("/table/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "nav-link px-2.5 py-1.5 text-sm tracking-wide transition-colors duration-200",
                    active
                      ? "text-(--color-accent) active"
                      : "text-white hover:text-(--color-accent)",
                  ].join(" ")}
                >
                  {item.label}{item.href === "/cart" && cartCount > 0 && <span className="roll-cart-count">{cartCount}</span>}
                </Link>
              );
            })}
          </nav>
          <div className="hidden xl:flex"><LanguageSelector lang={lang} t={t} setLang={setLang} /></div>

          {/* Keep the approved empty home hero clean, but expose a shopping
              shortcut on the commerce routes and whenever the cart has items. */}
          <div className="xl:hidden flex items-center gap-1 sm:gap-2">
          <LanguageSelector lang={lang} t={t} setLang={setLang} />
          {(!pathname.startsWith("/table") && pathname !== "/service" && (pathname !== "/" || cartCount > 0)) && (
            <Link href="/cart" aria-label={t(`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`,`Carrito, ${cartCount} ${cartCount===1?"artículo":"artículos"}`,`Carrinho, ${cartCount} ${cartCount===1?"artigo":"artigos"}`)} className="roll-mobile-cart inline-flex h-11 w-11 items-center justify-center relative">
              <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>
              {cartCount > 0 && <span className="roll-mobile-cart-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
            </Link>
          )}
          {/* Hamburger */}
          <button
            className="xl:hidden inline-flex h-11 w-11 items-center justify-center text-white"
            onClick={() => setOpen(true)}
            aria-label={t("Open menu","Abrir menú","Abrir menu")}
            aria-expanded={open}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor" fill="none">
              <path d="M4 7h16M4 12h16M4 17h16" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mounted && open &&
        createPortal(
          <div className="fixed inset-0 z-9999" role="dialog" aria-modal="true" aria-label={t("Navigation menu","Menú de navegación","Menu de navegação")}>
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={close}
            />
            <div className="fixed inset-y-0 right-0 w-72 max-w-[85%] bg-(--color-dark) border-l border-(--color-gray-border) shadow-2xl p-6 flex flex-col overflow-y-auto">
              <div className="flex items-center justify-between mb-6 border-b border-(--color-gray-border) pb-4">
                <span
                  style={{ fontFamily: "var(--font-heading)" }}
                  className="text-(--color-accent) text-xl tracking-widest uppercase"
                >
                  {t("Menu","Menú","Menu")}
                </span>
                <button
                  className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-(--color-accent) transition-colors"
                  onClick={close}
                  aria-label={t("Close menu","Cerrar menú","Fechar menu")}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" stroke="currentColor" fill="none">
                    <path d="M6 6l12 12M18 6l-12 12" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <nav className="grid gap-1">
                {NAV.map((item) => {
                  const active = pathname === item.href || (item.href === "/table" && pathname.startsWith("/table/"));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={[
                        "px-4 py-3 rounded-lg text-sm tracking-wide transition-colors duration-200",
                        active
                            ? "bg-[rgba(201,169,110,0.12)] text-(--color-accent) border border-[rgba(201,169,110,0.2)]"
                            : "text-white hover:bg-(--color-dark-alt) hover:text-(--color-accent)",
                      ].join(" ")}
                    >
                      {item.label}{item.href === "/cart" && cartCount > 0 && <span className="roll-cart-count">{cartCount}</span>}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto pt-6 text-xs text-(--color-gray-muted) text-center">
                © The Roll — {t("Modern Japanese Cuisine","Cocina japonesa moderna","Cozinha japonesa moderna")}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function LanguageSelector({lang,t,setLang}){return <label className="roll-language"><span className="sr-only">{t("Language","Idioma","Idioma")}</span><select aria-label={t("Language","Idioma","Idioma")} value={lang} onChange={e=>setLang(e.target.value)}><option value="en">EN</option><option value="es">ES</option><option value="pt">PT</option></select><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="m4 6 4 4 4-4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></label>;}
