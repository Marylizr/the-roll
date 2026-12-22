"use client";
import Image from "next/image";
import Link from "next/link";

import RollHero from "@/components/RollHero";
import {useLocale} from "@/lib/i18n";
const LOGO_COLOR = "/logo-darkBG.webp";
const SUSHI =
  "https://res.cloudinary.com/da6il8qmv/image/upload/f_auto,q_auto,w_800/v1760377303/sushi2_ru7cgk.png";

export default function Home() {
  const {t}=useLocale();
  return (
    <section className="w-full overflow-hidden">
      <RollHero />

      {/* ===== LOGO + TAGLINE ===== */}
      <div className="roll-dot-field">
      <div
        className="max-w-5xl mx-auto px-6 py-14 md:py-20 text-center space-y-6"
      >
        <Image
          data-roll-motion="title"
          src={LOGO_COLOR}
          alt="The Roll"
          width={560}
          height={220}
          className="mx-auto h-auto"
          style={{ width: "clamp(12.5rem, 30vw, 26.25rem)" }}
        />
        <div data-roll-motion="title" className="section-divider" />
        <h2 data-roll-motion="title"
          className="font-light italic"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {t("Where Tradition Meets Innovation","Donde la tradición se encuentra con la innovación","Onde a tradição encontra a inovação")}
        </h2>
        <p data-roll-motion="rise" className="max-w-3xl mx-auto leading-relaxed" style={{ color: "var(--color-gray-muted)" }}>
          {t("At The Roll, we take sushi to new heights, blending centuries-old techniques with avant-garde creativity. Our master chefs meticulously select the freshest, sustainable ingredients, transforming them into edible masterpieces that tantalize the taste buds.","En The Roll llevamos el sushi a otro nivel, fusionando técnicas centenarias con creatividad de vanguardia. Nuestros chefs seleccionan cuidadosamente ingredientes frescos y sostenibles y los transforman en auténticas obras de arte para el paladar.","No The Roll, elevamos o sushi a outro nível, conjugando técnicas centenárias com criatividade de vanguarda. Os nossos chefs selecionam cuidadosamente ingredientes frescos e sustentáveis, transformando-os em verdadeiras obras de arte para o paladar.")}
        </p>
      </div>

      </div>

      {/* ===== ELEGANT AMBIANCE — full-bleed split ===== */}
      <div
        className="grid grid-cols-1 lg:grid-cols-2"
      >
        <div data-roll-motion="image" className="overflow-hidden aspect-[4/3] lg:min-h-[480px]">
          <Image
            src={SUSHI}
            alt={t("Signature roll","Roll de autor","Roll de assinatura")}
            width={800}
            height={600}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div
          className="flex items-center border-l"
          style={{ backgroundColor: "var(--color-dark-alt)", borderColor: "var(--color-gray-border)" }}
        >
          <div className="p-10 md:p-14 lg:p-16 text-center lg:text-left">
            <h2 data-roll-motion="right"
              className="font-light italic"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {t("Elegant Ambiance","Ambiente elegante","Ambiente elegante")}
            </h2>
            <div className="section-divider lg:ml-0" />
            <p data-roll-motion="rise" className="leading-relaxed max-w-xl" style={{ color: "var(--color-gray-muted)" }}>
              {t("Step into a serene oasis where contemporary design harmonizes with Japanese aesthetics. Our warm, inviting space creates the perfect backdrop for an intimate date, a lively gathering of friends, or a solo culinary adventure.","Adéntrate en un oasis de serenidad donde el diseño contemporáneo armoniza con la estética japonesa. Un espacio cálido y acogedor, perfecto para una cita íntima, una reunión entre amigos o una aventura gastronómica en solitario.","Entra num oásis de serenidade onde o design contemporâneo se harmoniza com a estética japonesa. Um espaço acolhedor, perfeito para um encontro intimista, um jantar entre amigos ou uma aventura gastronómica a solo.")}
            </p>
            <div data-roll-motion="rise" className="mt-8">
              <Link href="/locations" className="btn-outline">{t("Find Us","Dónde estamos","Onde estamos")}</Link>
            </div>
          </div>
        </div>
      </div>

      {/* ===== TWO COLUMN TEXT ===== */}
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
          <div
            className="space-y-5"
          >
            <h3 data-roll-motion="left" style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}>
              {t("Our Philosophy","Nuestra filosofía","A nossa filosofia")}
            </h3>
            <div className="section-divider ml-0" />
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("A Fusion of Flavors:","Una fusión de sabores:","Uma fusão de sabores:")}</span>{" "}{t("While we hold traditional sushi in high regard, we push boundaries. Experience innovative rolls that combine unexpected ingredients and textures for a truly unforgettable experience.","Respetamos el sushi tradicional y, al mismo tiempo, exploramos nuevas posibilidades. Descubre rolls innovadores que combinan ingredientes y texturas inesperadas para crear una experiencia inolvidable.","Respeitamos o sushi tradicional e, ao mesmo tempo, exploramos novas possibilidades. Descobre rolls inovadores que combinam ingredientes e texturas inesperados para uma experiência inesquecível.")}
            </p>
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("Global Inspirations:","Inspiración global:","Inspiração global:")}</span>{" "}{t("Our menu draws from around the world — fiery Latin American spice to the delicate balance of European cuisine. Embark on a journey of flavors that transcend borders.","Nuestra carta se inspira en todo el mundo, desde el picante latinoamericano hasta el delicado equilibrio de la cocina europea. Embárcate en un viaje de sabores que trascienden fronteras.","A nossa carta inspira-se em todo o mundo, do picante latino-americano ao delicado equilíbrio da cozinha europeia. Embarca numa viagem de sabores que transcendem fronteiras.")}
            </p>
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("Beyond Sushi:","Más allá del sushi:","Para além do sushi:")}</span>{" "}{t("From expertly crafted sashimi platters to comforting hot dishes, there's something for every palate.","Desde bandejas de sashimi elaboradas con maestría hasta reconfortantes platos calientes, hay algo para cada paladar.","Desde travessas de sashimi preparadas com mestria a pratos quentes reconfortantes, há algo para todos os paladares.")}
            </p>
          </div>

          <div
            className="space-y-5"
          >
            <h3 data-roll-motion="right" style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent)" }}>
              {t("Our Commitment","Nuestro compromiso","O nosso compromisso")}
            </h3>
            <div className="section-divider ml-0" />
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("Impeccable Service:","Servicio impecable:","Serviço impecável:")}</span>{" "}{t("Our dedicated staff is committed to a seamless experience. Whether a seasoned connoisseur or new to this world, every visit is memorable.","Nuestro equipo se dedica a ofrecer una experiencia impecable. Tanto si eres un gran conocedor como si estás descubriendo este mundo, cada visita será memorable.","A nossa equipa dedica-se a proporcionar uma experiência impecável. Quer sejas um conhecedor ou estejas a descobrir este mundo, cada visita será memorável.")}
            </p>
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("Sustainability at Heart:","Sostenibilidad en el corazón:","Sustentabilidade no coração:")}</span>{" "}{t("We are passionate about preserving the environment — from sourcing practices to waste-reduction efforts.","Nos apasiona preservar el medioambiente, desde la selección de ingredientes hasta la reducción de desperdicios.","Somos apaixonados pela preservação do ambiente, desde a seleção de ingredientes à redução do desperdício.")}
            </p>
            <p data-roll-motion="rise" style={{ color: "var(--color-gray-muted)" }}>
              <span className="text-white font-medium">{t("An Unforgettable Journey:","Un viaje inolvidable:","Uma viagem inesquecível:")}</span>{" "}
              {t("Tradition meets innovation, and every bite tells a story. Join us for a culinary adventure like no other.","La tradición se encuentra con la innovación y cada bocado cuenta una historia. Acompáñanos en una aventura gastronómica única.","A tradição encontra a inovação e cada dentada conta uma história. Junta-te a nós numa aventura gastronómica única.")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
