import { inventionManifests } from "../../registry";
import type { InventionEra, InventionManifest } from "../../types";

export type PocketColor = "green" | "red" | "black";
export type RarityTier = "common" | "rare" | "legendary";

export type MuseumRubric = {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  era: InventionEra;
  href: string;
  isRealInvention: boolean;
};

export type RoulettePocket = {
  id: string;
  color: PocketColor;
  rarity: RarityTier;
  invention: string;
  category: string;
  era: InventionEra;
  href: string;
  isRealInvention: boolean;
};

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

// 12 numéros Rares (6 rouges, 6 noirs) => 31,6 % de rareté
const RARE_NUMBERS = new Set([
  7, 8, 13, 14, 19, 20, 25, 26, 31, 32, 35, 36,
]);

const MUSEUM_FALLBACK_RUBRICS: MuseumRubric[] = [
  {
    slug: "museum-hall",
    title: "Galerie Principale du Musée",
    shortTitle: "Galerie",
    category: "Exposition",
    era: "present",
    href: "/museum",
    isRealInvention: false,
  },
  {
    slug: "inventions-archive",
    title: "Catalogue des Possibles",
    shortTitle: "Archives",
    category: "Archives",
    era: "future",
    href: "/inventions",
    isRealInvention: false,
  },
  {
    slug: "pascal-lab",
    title: "La Pascaline & Probabilités",
    shortTitle: "Pascaline",
    category: "Histoire",
    era: "past",
    href: "/museum",
    isRealInvention: false,
  },
  {
    slug: "observatory",
    title: "Observatoire des Futurs",
    shortTitle: "Observatoire",
    category: "Prospective",
    era: "future",
    href: "/inventions",
    isRealInvention: false,
  },
];

function shortenTitle(title: string): string {
  const words = title.split(" ").filter(Boolean);
  if (words.length <= 2) return title;
  return words.slice(0, 2).join(" ");
}

/**
 * Liste dynamique des rubriques du musée issue de `registry.ts`.
 * Toute nouvelle invention ajoutée au projet est automatiquement intégrée.
 */
export function getMuseumRubrics(): MuseumRubric[] {
  const registered: InventionManifest[] = inventionManifests.filter(
    (item) => item.slug !== "casino"
  );

  const mapped: MuseumRubric[] = registered.map((item) => ({
    slug: item.slug,
    title: item.title,
    shortTitle: shortenTitle(item.title),
    category: item.category,
    era: item.era,
    href: `/inventions/${item.slug}`,
    isRealInvention: true,
  }));

  if (mapped.length === 0) return MUSEUM_FALLBACK_RUBRICS;

  // Complète jusqu'à 4 rubriques minimum pour alimenter les 4 crans des rouleaux
  const result = [...mapped];
  let fallbackIdx = 0;
  while (result.length < 4) {
    result.push(MUSEUM_FALLBACK_RUBRICS[fallbackIdx % MUSEUM_FALLBACK_RUBRICS.length]);
    fallbackIdx += 1;
  }
  return result;
}

/**
 * Génère les 38 cases de la roulette à partir des rubriques du musée.
 */
export function buildMuseumRoulettePockets(): RoulettePocket[] {
  const rubrics = getMuseumRubrics();

  const pocketSlots: Array<{ id: string; color: PocketColor; rarity: RarityTier }> = [
    { id: "0", color: "green", rarity: "legendary" },
    { id: "00", color: "green", rarity: "legendary" },
    ...Array.from({ length: 36 }, (_, idx) => {
      const n = idx + 1;
      return {
        id: String(n),
        color: RED_NUMBERS.has(n) ? ("red" as const) : ("black" as const),
        rarity: RARE_NUMBERS.has(n) ? ("rare" as const) : ("common" as const),
      };
    }),
  ];

  return pocketSlots.map((slot, index) => {
    if (slot.id === "0") {
      return {
        ...slot,
        invention: "Le Musée des Possibles (Accueil)",
        category: "Paradoxe de Pascal",
        era: "past",
        href: "/museum",
        isRealInvention: false,
      };
    }
    if (slot.id === "00") {
      return {
        ...slot,
        invention: "Toutes les Inventions du Musée",
        category: "Index Général",
        era: "future",
        href: "/inventions",
        isRealInvention: false,
      };
    }

    const rubric = rubrics[(index - 2) % rubrics.length];
    return {
      ...slot,
      invention: rubric.title,
      category: rubric.category,
      era: rubric.era,
      href: rubric.href,
      isRealInvention: rubric.isRealInvention,
    };
  });
}

export const MUSEUM_RUBRICS: MuseumRubric[] = getMuseumRubrics();
export const ALL_POCKETS: RoulettePocket[] = buildMuseumRoulettePockets();
export const POCKET_BY_ID = new Map<string, RoulettePocket>(
  ALL_POCKETS.map((p) => [p.id, p])
);