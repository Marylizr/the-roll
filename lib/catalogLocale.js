import { MENU_GROUPS } from "./cartStoreCatalog";

const copy = {
  es: {
    "lobster-filet-mignon-roll": ["Roll de langosta y solomillo", "Tempura de langosta y aguacate, con solomillo sellado, salsa cremosa de wasabi, cebolleta y pimiento rojo. Se sirve con tempura de langosta sobre calabacín frito y teriyaki de jengibre."],
    "surf-and-turf-roll": ["Roll mar y montaña", "Tempura de langostino y espárrago, con solomillo sellado, cebolleta, pimiento rojo, cebolla frita y láminas crujientes de ajo. Se sirve con salsa cremosa de wasabi."],
    surf: ["Surf", "Pez limón picante con pepino, aguacate, jalapeños y cilantro, coronado con más pez limón, cebolleta, ajo crujiente y togarashi. Se sirve con ponzu picante."],
    "tootsy-maki": ["Tootsy maki", "Surimi de cangrejo, langostino y pepino con trocitos crujientes de tempura y un toque de salsa dulce de anguila."],
    "scallop-dynamite-roll": ["Roll Dynamite de vieiras", "Cangrejo y queso crema en tempura ligera, con vieiras al estilo Dynamite, setas, salsa dulce de anguila y sésamo."],
    "adults-only-roll": ["Roll Adults Only", "Salmón ahumado, surimi de cangrejo, aguacate, queso crema y mayonesa picante, con tobiko, ensalada de algas picante y tempura roja crujiente. Se sirve en un plato caliente con llama."],
    "mango-lobster-roll": ["Roll de mango y langosta", "Mezcla de langosta y surimi de cangrejo con aguacate y pepino, cubierta de láminas de mango. Se sirve con salsas de tobiko al mango y wasabi al kiwi."],
    "rackin-roll": ['Roll «RA»ckin’', "Surimi de cangrejo y queso crema en tempura ligera, con guacamole, langostinos al estilo «RA»ckin’ y teriyaki de jengibre."],
    "sashimi-special": ["Sashimi especial", ["Salmón (sake)", "Pez limón (hamachi)", "Atún (maguro)", "Atún blanco (bincho maguro)"]],
    "surf-sashimi": ["Sashimi Surf", ["Pez limón (hamachi)", "Atún (maguro)", "Atún blanco (bincho maguro)", "Lubina rayada (suzuki)", "Vieira (hotate)"]],
    "roll-and-sashimi": ["Roll y sashimi", ["Pez limón (hamachi)", "Atún (maguro)", "Atún blanco (bincho maguro)", "Lubina rayada (suzuki)", "Vieira (hotate)"]],
    tea: ["Té", ["Té frío «RA»", "Matcha frío", "Té japonés caliente"]],
    mocktails: ["Cócteles sin alcohol", ["Cabana Boy · Limonada de lichi y guayaba", "Caribbean Passion · Crema de coco, maracuyá y piña", "Berry Berry Nice · Limonada de arándanos y albahaca"]],
    drinks: ["Refrescos", ["Pepsi", "Pepsi Light", "Starry", "Mountain Dew", "Dr. Pepper"]],
  },
  pt: {
    "lobster-filet-mignon-roll": ["Rolo de lagosta e lombo de vaca", "Tempura de lagosta e abacate, com lombo de vaca selado, molho cremoso de wasabi, cebolinho e pimento vermelho. Servido com tempura de lagosta sobre curgete frita e teriyaki de gengibre."],
    "surf-and-turf-roll": ["Rolo mar e terra", "Tempura de camarão e espargos com lombo de vaca selado, cebolinho, pimento vermelho, cebola frita e lâminas de alho crocante. Servido com molho cremoso de wasabi."],
    surf: ["Surf", "Peixe-lírio picante com pepino, abacate, jalapeños e coentros, finalizado com peixe-lírio, cebolinho, alho crocante e togarashi. Servido com ponzu picante."],
    "tootsy-maki": ["Tootsy maki", "Delícias do mar, camarão e pepino, com pedaços crocantes de tempura e um fio de molho doce de enguia."],
    "scallop-dynamite-roll": ["Rolo Dynamite de vieiras", "Caranguejo e queijo-creme em tempura ligeira, com vieiras à Dynamite, cogumelos, molho doce de enguia e sésamo."],
    "adults-only-roll": ["Rolo Adults Only", "Salmão fumado, delícias do mar, abacate, queijo-creme e maionese picante, com tobiko, salada picante de algas e tempura vermelha crocante. Servido num prato quente com chama."],
    "mango-lobster-roll": ["Rolo de manga e lagosta", "Mistura de lagosta e delícias do mar com abacate e pepino, coberta com lâminas de manga. Servido com molhos de tobiko com manga e de wasabi com kiwi."],
    "rackin-roll": ['Rolo «RA»ckin’', "Delícias do mar e queijo-creme em tempura ligeira, com guacamole, camarão à «RA»ckin’ e teriyaki de gengibre."],
    "sashimi-special": ["Sashimi especial", ["Salmão (sake)", "Peixe-lírio (hamachi)", "Atum (maguro)", "Atum-branco (bincho maguro)"]],
    "surf-sashimi": ["Sashimi Surf", ["Peixe-lírio (hamachi)", "Atum (maguro)", "Atum-branco (bincho maguro)", "Robalo-riscado (suzuki)", "Vieira (hotate)"]],
    "roll-and-sashimi": ["Rolo e sashimi", ["Peixe-lírio (hamachi)", "Atum (maguro)", "Atum-branco (bincho maguro)", "Robalo-riscado (suzuki)", "Vieira (hotate)"]],
    tea: ["Chá", ["Chá gelado «RA»", "Matcha gelado", "Chá japonês quente"]],
    mocktails: ["Cocktails sem álcool", ["Cabana Boy · Limonada de líchia e goiaba", "Caribbean Passion · Creme de coco, maracujá e ananás", "Berry Berry Nice · Limonada de mirtilos e manjericão"]],
    drinks: ["Refrigerantes", ["Pepsi", "Pepsi Light", "Starry", "Mountain Dew", "Dr. Pepper"]],
  },
};

export function localizeItem(item, lang) {
  const translation = copy[lang]?.[item?.id];
  if (!translation) return item;
  const [name, detail] = translation;
  return { ...item, name, ...(Array.isArray(detail) ? { list: detail } : { desc: detail }) };
}

export const canonicalItem = (item) => MENU_GROUPS.flatMap(([, , items]) => items).find(({ id }) => id === item.id) ?? item;
export function catalogGroup(key, t) {
  return {
    all: t("All", "Todos", "Todos"),
    suggestions: t("Suggestions", "Sugerencias", "Sugestões"),
    makis: t("Makis", "Makis", "Makis"),
    sashimis: t("Sashimis", "Sashimis", "Sashimis"),
    beverages: t("Beverages", "Bebidas", "Bebidas"),
  }[key];
}
export const catalogSearch = (text) => text?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") ?? "";
