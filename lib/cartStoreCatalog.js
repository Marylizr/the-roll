export const IMG = {
  sushi6:   "/menu/sushi6.webp",
  sushi5:   "/menu/sushi5.webp",
  sushi3:   "/menu/sushi3.webp",
  sushi2:   "/menu/sushi2.webp",
  sushi1:   "/menu/sushi1.webp",
  sashimi5: "/menu/sashimi5.webp",
  sashimi4: "/menu/sashimi4.webp",
  sashimi3: "/menu/sashimi3.webp",
  soda1:    "/menu/soda1.webp",
  tea:      "/menu/tea.webp",
  mocktail: "/menu/mocktail.webp",
  img3:     "/menu/img3.webp",
  img4:     "/menu/img4.webp",
  img2:     "/menu/img2.webp",
};

export const LOGO_COLOR =
  "https://res.cloudinary.com/da6il8qmv/image/upload/f_auto,q_auto,w_420/v1744040450/logo-theroll_xpdkcj.webp";

export const DATA = {
  introLeft: [
    "Welcome to the heart and soul of The Roll Fusion Sushi — our meticulously curated menu invites you to embark on a culinary journey like no other.",
    "From the delicate artistry of our signature rolls to the sizzling intensity of our hibachi grills, every item is crafted with the freshest, sustainably sourced ingredients.",
    "Prepare to be enchanted by the unexpected, as our chefs blend global inspirations with time-honored techniques.",
  ],
  introRight:
    "Let us guide you through a symphony of tastes and an experience that transcends the ordinary. Welcome to The Roll — where every dish tells a story.",
  suggestions: [
    { id: "lobster-filet-mignon-roll", name: "LOBSTER FILET MIGNON ROLL", desc: "Lobster tempura and avocado rolled and topped with seared filet mignon, creamy wasabi sauce, green onions and red bell peppers; served with lobster tempura over fried zucchini and ginger teriyaki sauce", price: 43, image: IMG.sushi6 },
    { id: "surf-and-turf-roll", name: "SURF & TURF ROLL", desc: "Shrimp and asparagus tempura rolled and topped with seared filet mignon; finished with green onions, red bell peppers, fried onions and garlic chips; served with creamy wasabi sauce", price: 45, image: IMG.sushi5 },
    { id: "surf", name: "SURF", desc: "Spicy yellowtail mix rolled with cucumber, avocado, jalapeños and cilantro; topped with yellowtail, green onions, crispy garlic and togarashi; served with chili ponzu sauce", price: 37, image: IMG.sushi3 },
    { id: "tootsy-maki", name: "TOOTSY MAKI", desc: "Krab† mix, shrimp and cucumber rolled and topped with crunchy tempura bits; drizzled with sweet eel sauce", price: 39, image: IMG.sushi2 },
  ],
  makis: [
    { id: "scallop-dynamite-roll", name: "SCALLOP DYNAMITE ROLL", desc: "Krab and cream cheese rolled, lightly tempura battered and topped with scallop dynamite and mushrooms; finished with sweet eel sauce and sesame.", price: 38, image: IMG.sushi1 },
    { id: "adults-only-roll", name: "ADULTS ONLY ROLL", desc: "Smoked salmon, krab†, avocado, cream cheese and spicy mayo; topped with tobiko, spicy seaweed salad and red tempura bits; served on a flaming hot plate", price: 46, image: IMG.img3 },
    { id: "mango-lobster-roll", name: "MANGO LOBSTER ROLL", desc: "Lobster krab† mix, avocado and cucumber topped with thinly sliced mango; served with mango tobiko and kiwi wasabi sauces", price: 41, image: IMG.img4 },
    { id: "rackin-roll", name: '"RA"CKIN\' ROLL', desc: 'Krab† and cream cheese rolled, lightly tempura battered and topped with guacamole and "RA"ckin\' Shrimp; ginger teriyaki finish', price: 33, image: IMG.img2 },
  ],
  sashimis: [
    { id: "sashimi-special", name: "SASHIMI SPECIAL", list: ['Salmon "Sake"', 'Yellowtail "Hamachi"', 'Tuna "Maguro"', 'Albacore "Bincho Maguro"'], price: 45, image: IMG.sashimi5 },
    { id: "surf-sashimi", name: "SURF SASHIMI", list: ['Yellowtail "Hamachi"', 'Tuna "Maguro"', 'Albacore "Bincho Maguro"', 'Striped Bass "Suzuki"', 'Scallop "Hotate"'], price: 45, image: IMG.sashimi4 },
    { id: "roll-and-sashimi", name: "ROLL AND SASHIMI", list: ['Yellowtail "Hamachi"', 'Tuna "Maguro"', 'Albacore "Bincho Maguro"', 'Striped Bass "Suzuki"', 'Scallop "Hotate"'], price: 45, image: IMG.sashimi3 },
  ],
  beverages: [
    { id: "tea", name: "TEA", list: ['"RA" Iced Tea', "Iced Matcha", "Hot Japanese Tea"], price: 5, image: IMG.tea },
    { id: "mocktails", name: "MOCKTAILS", list: ["Cabana Boy — Lychee & guava lemonade", "Caribbean Passion — Coconut cream, passion fruit & pineapple", "Berry Berry Nice — Blueberry & basil lemonade"], price: 15, image: IMG.mocktail },
    { id: "drinks", name: "DRINKS", list: ["Pepsi", "Diet Pepsi", "Starry", "Mountain Dew", "Dr. Pepper"], price: 5, image: IMG.soda1 },
  ],
};

export const MENU_GROUPS = [
  ["suggestions", "Suggestions", DATA.suggestions],
  ["makis", "Makis", DATA.makis],
  ["sashimis", "Sashimis", DATA.sashimis],
  ["beverages", "Beverages", DATA.beverages],
];
