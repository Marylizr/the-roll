"use client";
import Image from "next/image";
import Link from "next/link";
import styles from "./RollHero.module.css";
import {useLocale} from "@/lib/i18n";

export default function RollHero() {
  const {t,lang}=useLocale();
  const words=t(["Modern","Japanese","cuisine"],["Cocina","japonesa","moderna"],["Cozinha","japonesa","moderna"]);
  return (
    <section className={styles.hero} aria-label={t("The Roll — Modern Japanese Cuisine","The Roll — Cocina japonesa moderna","The Roll — Cozinha japonesa moderna")} data-hero-lang={lang}>
      <div className={styles.visual}>
        <div className={styles.stage}>
          <div className={styles.scene} aria-hidden="true">
            <Image src="/roll-original-scene.webp" alt="" fill preload
              sizes="(max-width:640px) 170vw, 1220px" />
          </div>
          <Image src="/roll-original-plate.webp" alt="" aria-hidden="true" data-roll-spin="" fill preload
            sizes="(max-width:640px) 85vw, (max-width:1024px) 74vw, 610px" className={styles.platter} />
          <div className={styles.center}>
            <h1 className={styles.brand}>
              <span className="sr-only">The Roll</span>
              <Image src="/logo-darkBG.webp" alt="" width={1316} height={750} className={styles.wordmark} />
            </h1>
            <p className={styles.welcome}>{t("Welcome","Bienvenidos","Bem-vindos")}</p>
          </div>
        </div>
      </div>
      <p className={styles.cuisine}>
        <span className="sr-only">{words.join(" ")}</span>
        {words.map((word, wordIndex) => (
          <span key={word} aria-hidden="true" className={styles.word} data-word={wordIndex}>
            {[...word].map((letter, index) => (
              <span key={index} className={styles.letter} style={{"--pop-delay": `${[60,440,940][wordIndex] + index * 45}ms`}}>{letter}</span>
            ))}
          </span>
        ))}
      </p>
      <div className={styles.actionGroup}>
        <p className={styles.detail}>{t("Handcrafted rolls · Premium sashimi","Rolls artesanales · Sashimi de primera calidad","Rolls artesanais · Sashimi de primeira qualidade")}</p>
        <div className={styles.actions}>
          <Link href="/menu" className="btn-primary">{t("Explore Menu","Ver la carta","Ver a carta")}</Link>
          <Link href="/booking" className="btn-outline">{t("Reserve a Table","Reservar mesa","Reservar mesa")}</Link>
        </div>
      </div>
    </section>
  );
}
