// src/inventions/casino/components/museum-catalog.ts

export type RarityTier = "common" | "rare" | "legendary";
export type PocketColor = "green" | "red" | "black";

export type MuseumRubric = {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  href: string;
  rarity?: RarityTier;
};

export type RoulettePocket = {
  id: string;           // "0", "00", "1".."36"
  displayLabel: string; // "TMAX", "Puff quantique", ou "1".."36"
  shortName: string;    // Nom court affiché directement sur les cases du tapis
  color: PocketColor;
  rarity: RarityTier;
  invention: string;
  category: string;
  href: string;
};

type ItemDefinition = {
  slug: string;
  invention: string;
  shortName: string;
  category: string;
  href: string;
  rarity: RarityTier;
};

const COMMON_ITEMS: ItemDefinition[] = [
  {
    slug: "coca",
    invention: "Coca",
    shortName: "Coca",
    category: "Consommation",
    href: "/inventions/coca",
    rarity: "common",
  },
  {
    slug: "ecouteur-sans-fil",
    invention: "Écouteur sans fil",
    shortName: "Écouteurs",
    category: "Audio",
    href: "/inventions/ecouteurs",
    rarity: "common",
  },
  {
    slug: "macfrist",
    invention: "MacFrist",
    shortName: "MacFrist",
    category: "Gastronomie",
    href: "/inventions/macfrist",
    rarity: "common",
  },
  {
    slug: "casino-2-0",
    invention: "Casino 2.0",
    shortName: "Casino 2.0",
    category: "Jeux",
    href: "/inventions/casino",
    rarity: "common",
  },
  {
    slug: "compte-offshore",
    invention: "Compte offshore",
    shortName: "Offshore",
    category: "Finance",
    href: "/inventions/offshore",
    rarity: "common",
  },
  {
    slug: "pancreas-artificiel",
    invention: "Pancréas artificiel",
    shortName: "Pancréas",
    category: "Bio-Tech",
    href: "/inventions/pancreas",
    rarity: "common",
  },
];

const RARE_ITEMS: ItemDefinition[] = [
  {
    slug: "mardi-poulet",
    invention: "Le Mardi Poulet",
    shortName: "Mardi Poulet",
    category: "Gastronomie",
    href: "/inventions/mardi-poulet",
    rarity: "rare",
  },
  {
    slug: "le-covid",
    invention: "Le Covid",
    shortName: "Le Covid",
    category: "Histoire",
    href: "/inventions/covid",
    rarity: "rare",
  },
  {
    slug: "desassembleur-atomique",
    invention: "Désassembleur atomique",
    shortName: "Désass.",
    category: "Quantique",
    href: "/inventions/desassembleur",
    rarity: "rare",
  },
  {
    slug: "chaussures-vitesse",
    invention: "Les chaussures qui vont vite",
    shortName: "Chaussures",
    category: "Mobilité",
    href: "/inventions/chaussures",
    rarity: "rare",
  },
];

const LEGENDARY_ITEMS: ItemDefinition[] = [
  {
    slug: "tmax",
    invention: "TMAX",
    shortName: "TMAX",
    category: "Légende",
    href: "/inventions/tmax",
    rarity: "legendary",
  },
  {
    slug: "puff-quantique",
    invention: "Puff quantique",
    shortName: "Puff Q.",
    category: "Quantique",
    href: "/inventions/puff",
    rarity: "legendary",
  },
];

/**
 * Catalogue complet des 12 rubriques / items du Musée (Machine à sous & Référentiel).
 */
export const MUSEUM_RUBRICS: MuseumRubric[] = [
  ...COMMON_ITEMS,
  ...RARE_ITEMS,
  ...LEGENDARY_ITEMS,
].map((item) => ({
  slug: item.slug,
  title: item.invention,
  shortTitle: item.shortName,
  category: item.category,
  href: item.href,
  rarity: item.rarity,
}));

// Numéros rouges standards de la roulette américaine/européenne (18 cases)
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18,
  19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

// Les 12 numéros attribués aux 4 items rares (3 cases par item rare = 12/38 ≈ 31.6%)
const RARE_NUMBER_SLOTS = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36]);

const LEGENDARY_POCKETS: RoulettePocket[] = [
  {
    id: "0",
    displayLabel: "TMAX",
    shortName: "TMAX",
    color: "green",
    rarity: "legendary",
    invention: "TMAX",
    category: "Légende",
    href: "/inventions/tmax",
  },
  {
    id: "00",
    displayLabel: "Puff quantique",
    shortName: "Puff Q.",
    color: "green",
    rarity: "legendary",
    invention: "Puff quantique",
    category: "Quantique",
    href: "/inventions/puff",
  },
];

const NUMBER_POCKETS: RoulettePocket[] = (() => {
  let commonCursor = 0;
  let rareCursor = 0;

  return Array.from({ length: 36 }, (_, idx) => {
    const num = idx + 1;
    const isRare = RARE_NUMBER_SLOTS.has(num);

    const assignedItem = isRare
      ? RARE_ITEMS[rareCursor++ % RARE_ITEMS.length]
      : COMMON_ITEMS[commonCursor++ % COMMON_ITEMS.length];

    return {
      id: String(num),
      displayLabel: String(num),
      shortName: assignedItem.shortName,
      color: RED_NUMBERS.has(num) ? "red" : "black",
      rarity: assignedItem.rarity,
      invention: assignedItem.invention,
      category: assignedItem.category,
      href: assignedItem.href,
    };
  });
})();

/**
 * Les 38 cases complètes de la Roulette Royale du Musée :
 * - 2 cases Légendaires vertes ("0" = TMAX, "00" = Puff quantique)
 * - 24 cases Communes (6 items × 4 cases)
 * - 12 cases Rares (4 items × 3 cases)
 */
export const ALL_POCKETS: RoulettePocket[] = [
  ...LEGENDARY_POCKETS,
  ...NUMBER_POCKETS,
];

export const POCKET_BY_ID = new Map<string, RoulettePocket>(
  ALL_POCKETS.map((pocket) => [pocket.id, pocket])
);