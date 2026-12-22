"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useState} from "react";
import {usePathname} from "next/navigation";

export const LANGS = ["en","es","pt"];
const LOCALES = {en:"en-US",es:"es-ES",pt:"pt-PT"};
const KEY="the-roll:language";
const CONTEXT=createContext({lang:"en",locale:"en-US",t:(en)=>en,setLang:()=>{}});
function valid(value){return LANGS.includes(value);}
function preferred(){
  try{
    const query=new URLSearchParams(location.search).get("lang");
    if(valid(query))return query;
    const saved=sessionStorage.getItem(KEY)||localStorage.getItem(KEY);
    return valid(saved)?saved:"en";
  }catch{return "en";}
}
export function LocaleProvider({children}){
  const [lang,setState]=useState("en");
  const [mounted,setMounted]=useState(false);
  const pathname=usePathname();
  const t=useCallback((en,es,pt)=>lang==="es"?(es??en):lang==="pt"?(pt??en):en,[lang]);
  useEffect(()=>{
    const next=preferred();setState(next);setMounted(true);
    try{sessionStorage.setItem(KEY,next);if(valid(new URLSearchParams(location.search).get("lang")))localStorage.setItem(KEY,next);}catch{}
  },[]);
  const setLang=useCallback(next=>{
    if(!valid(next))return;
    setState(next);
    try{sessionStorage.setItem(KEY,next);localStorage.setItem(KEY,next);}catch{}
    try{const url=new URL(location.href);url.searchParams.set("lang",next);window.history.replaceState(window.history.state,"",url);}catch{}
  },[]);
  useEffect(()=>{
    if(!mounted)return;
    document.documentElement.lang=LOCALES[lang];
    try{const url=new URL(location.href);if(lang!=="en"&&url.searchParams.get("lang")!==lang){url.searchParams.set("lang",lang);window.history.replaceState(window.history.state,"",url);}}catch{}
    const title=pathname==="/"?t("Modern Japanese Cuisine","Cocina japonesa moderna","Cozinha japonesa moderna"):
      pathname==="/menu"?t("Our Menu","Nuestra carta","A nossa carta"):
      pathname==="/order"?t("Pick-up Orders","Pedidos para recoger","Pedidos para levar"):
      pathname==="/cart"?t("Cart and Checkout","Carrito y pago","Carrinho e pagamento"):
      pathname==="/booking"?t("Reserve Your Table","Reserva tu mesa","Reserva a tua mesa"):
      pathname==="/locations"?t("Our Location","Dónde estamos","Onde estamos"):
      pathname==="/service/waitlist"?t("Waitlist","Lista de espera","Lista de espera"):
      pathname==="/service/floor"?t("Floor plan","Mapa de sala","Mapa da sala"):
      pathname==="/service/menu"?t("Menu management","Gestión de carta","Gestão da carta"):
      pathname==="/service"?t("Kitchen & till","Cocina y caja","Cozinha e caixa"):
      pathname.startsWith("/table/")?t("Your table","Tu mesa","A tua mesa"):t("Dine-in","En mesa","À mesa");
    document.title=pathname==="/"?`The Roll — ${title}`:`${title} | The Roll`;
  },[lang,mounted,pathname,t]);
  const value=useMemo(()=>({lang,locale:LOCALES[lang],t,setLang}),[lang,t,setLang]);
  return <CONTEXT.Provider value={value}>{children}</CONTEXT.Provider>;
}
export function useLocale(){return useContext(CONTEXT);}
