"use client";
import {useEffect} from "react";
export default function PaymentReturn(){
  useEffect(()=>{
    const saved=sessionStorage.getItem("rollCheckoutReturn");
    if(!saved)return;
    const dest=new URL(saved,location.origin);
    if(dest.origin!==location.origin || !/^\/table\/\d+$/.test(dest.pathname))return;
    if(new URLSearchParams(location.search).has("cancel"))dest.searchParams.set("checkout_cancel","1");
    location.replace(dest.href);
  },[]);
  return <p>Vuelve a la carta de tu mesa para consultar el saldo.</p>;
}
