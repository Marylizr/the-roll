import Image from "next/image";
import Link from "next/link";
import styles from "./RollHero.module.css";

export default function RollHero() {
  return (
    <section className={styles.hero} aria-label="The Roll — Modern Japanese Cuisine">
      <div className={styles.stage}>
        <div className={styles.scene} aria-hidden="true">
          <Image src="/roll-original-scene.webp" alt="" fill preload
            sizes="(max-width:640px) 116vw, 1220px" />
        </div>
        <Image src="/roll-original-plate.webp" alt="" aria-hidden="true" fill preload
          sizes="(max-width:640px) 58vw, (max-width:1024px) 74vw, 610px" className={styles.platter} />
        <div className={styles.center}>
          <h1 className={styles.brand}>
            <span className="sr-only">The Roll</span>
            <Image src="/logo-darkBG.webp" alt="" width={1316} height={750} className={styles.wordmark} />
          </h1>
          <p className={styles.welcome}>Welcome</p>
        </div>
      </div>
      <div className={styles.actions}>
        <Link href="/menu" className="btn-primary">Explore Menu</Link>
        <Link href="/booking" className="btn-outline">Reserve a Table</Link>
      </div>
    </section>
  );
}
