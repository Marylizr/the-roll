"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => n * n * (3 - 2 * n);
const vars = ["--roll-motion-x", "--roll-motion-y", "--roll-motion-opacity", "--roll-image-y"];

// One read/write pass per frame. Progress is derived from the viewport, so
// the entrance reverses naturally if the visitor changes scroll direction.
export default function ScrollMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let targets = [];
    let platters = [];
    let frame = 0;
    let scan = true;
    const previous = new WeakMap();
    function clear(el) {
      vars.forEach((v) => el.style.removeProperty(v));
      previous.delete(el);
    }
    function update() {
      frame = 0;
      if (scan) {
        targets = Array.from(document.querySelectorAll("[data-roll-motion]"));
        platters = Array.from(document.querySelectorAll("[data-roll-spin]"));
        scan = false;
      }
      if (preference.matches) {
        targets.forEach(clear);
        platters.forEach((plate) => plate.style.removeProperty("--roll-spin"));
        return;
      }
      const vh = window.innerHeight;
      const mobile = window.innerWidth < 768;
      const header = document.querySelector("header")?.getBoundingClientRect().height || 0;
      const changes = targets.map((el) => {
        const rect = el.getBoundingClientRect();
        const prior = previous.get(el) || 0;
        const top = rect.top - prior;
        const bottom = top + rect.height;
        const type = el.dataset.rollMotion;
        const distance = type === "category" ? Math.min(vh * .27, 180) : Math.min(vh * .33, Math.max(80, rect.height * .64));
        const entered = smooth(clamp((vh - top) / distance));
        const exited = smooth(clamp((bottom - header) / Math.min(distance, vh * .19)));
        const progress = Math.min(entered, exited);
        const direction = entered < exited ? 1 : -1;
        const active = el.contains(document.activeElement);
        const remaining = active ? 0 : (1 - progress);
        const side = type === "left" ? -1 : type === "right" ? 1 : 0;
        const amplitude = type === "title" ? 30 : type === "image" ? 18 : 23;
        const x = type === "category" ? -(mobile ? 86 : 135) * remaining : side * (mobile ? 16 : 38) * remaining;
        const y = type === "category" ? 0 : direction * amplitude * remaining;
        const base = type === "category" ? .14 : type === "image" ? .4 : type === "card" ? .7 : .68;
        const opacity = 1 - (1 - base) * remaining;
        const imageY = type === "image" ? (clamp((vh - top) / (vh + rect.height)) - .5) * 24 : 0;
        return {el,x,y,opacity,imageY};
      });
      // A full hero-height of scroll turns the plate by 210 degrees. The
      // separate CSS rotate property composes with the load-in animation;
      // the original tabletop, logo and calls to action stay stationary.
      platters.forEach((plate) => {
        const distance = plate.closest("section")?.offsetHeight || vh;
        const angle = clamp(window.scrollY / Math.max(1, distance)) * 210;
        plate.style.setProperty("--roll-spin", `${angle.toFixed(2)}deg`);
      });
      changes.forEach(({el,x,y,opacity,imageY}) => {
        el.style.setProperty("--roll-motion-x", `${x.toFixed(2)}px`);
        el.style.setProperty("--roll-motion-y", `${y.toFixed(2)}px`);
        el.style.setProperty("--roll-motion-opacity", opacity.toFixed(3));
        el.style.setProperty("--roll-image-y", `${imageY.toFixed(2)}px`);
        previous.set(el,y);
      });
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new MutationObserver(() => { scan = true; schedule(); });
    observer.observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("load", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    preference.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      preference.removeEventListener("change", schedule);
      targets.forEach(clear);
      platters.forEach((plate) => plate.style.removeProperty("--roll-spin"));
    };
  }, [pathname]);
  return null;
}
