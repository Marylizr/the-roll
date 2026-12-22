import { MENU_GROUPS } from "./cartStoreCatalog";

export const ALLERGENS = ["fish", "crustaceans", "molluscs", "gluten", "eggs", "milk", "soy", "sesame"];
const ITEMS = new Map(MENU_GROUPS.flatMap(([, , items]) => items.map((item) => [item.id, item])));
// Tags describe example recipes, not verified ingredients or trace risks.
const DATABASE = {
  "lobster-filet-mignon-roll": [["crustaceans", "gluten", "soy"], "tea"],
  "surf-and-turf-roll": [["crustaceans", "gluten"], "mocktails"],
  surf: [["fish", "soy"], "tea"],
  "tootsy-maki": [["fish", "crustaceans", "gluten", "soy"], "mocktails"],
  "scallop-dynamite-roll": [["crustaceans", "molluscs", "milk", "gluten", "soy", "sesame"], "tea"],
  "adults-only-roll": [["fish", "milk", "eggs", "gluten"], "mocktails"],
  "mango-lobster-roll": [["fish", "crustaceans"], "mocktails"],
  "rackin-roll": [["fish", "crustaceans", "milk", "gluten", "soy"], "tea"],
  "sashimi-special": [["fish"], "tea"],
  "surf-sashimi": [["fish", "molluscs"], "tea"],
  "roll-and-sashimi": [["fish", "molluscs"], "mocktails"],
  tea: [null, null], mocktails: [["milk"], null], drinks: [null, null],
};
export function getMenuAttributes(id) {
  const [allergens, pairingId] = DATABASE[id] ?? [null, null];
  return { allergens, pairingId };
}
export function matchesAllergenFilter(id, excluded) {
  if (!excluded?.length) return true;
  const { allergens } = getMenuAttributes(id);
  return !!allergens && excluded.every((key) => !allergens.includes(key));
}
export function getMenuPairing(id) {
  return ITEMS.get(getMenuAttributes(id).pairingId) ?? null;
}
export function allergenLabel(key, t) {
  return {
    fish: t("Fish", "Pescado", "Peixe"),
    crustaceans: t("Crustaceans", "Crustáceos", "Crustáceos"),
    molluscs: t("Molluscs", "Moluscos", "Moluscos"),
    gluten: t("Gluten", "Gluten", "Glúten"),
    eggs: t("Eggs", "Huevos", "Ovos"),
    milk: t("Milk", "Leche", "Leite"),
    soy: t("Soy", "Soja", "Soja"),
    sesame: t("Sesame", "Sésamo", "Sésamo"),
  }[key] ?? key;
}
