import type { InventionManifest } from "./types";

import brickBreakManifest from "./brick_break/manifest";
import casinoManifest from "./casino/manifest";

/**
 * Registre des métadonnées utilisé par le catalogue et les routes.
 * Ajouter ici le manifeste de chaque nouvelle invention.
 */
export const inventionManifests: InventionManifest[] = [
  brickBreakManifest,
  casinoManifest,
];

/**
 * Chargeurs de composants utilisés côté client.
 * La clé doit correspondre exactement au slug du manifeste.
 */
export const inventionLoaders = {
  "brick_break": () => import("./brick_break"),
  casino: () => import("./casino"),
} as const;

export type InventionSlug = keyof typeof inventionLoaders;
