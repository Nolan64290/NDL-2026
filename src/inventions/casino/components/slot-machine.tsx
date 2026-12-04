"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import styles from "../styles.module.css";
import { PixelChip } from "./pixel-chips";
import {
  MUSEUM_RUBRICS,
  type MuseumRubric,
  type RarityTier,
} from "./museum-catalog";
import { recordSlotRound } from "./achievements-store";

type ResultTier = "legendary" | "jackpot" | "synergy" | "discovery" | "consolation";
type SpriteKey =
  | "gear"
  | "sun"
  | "atom"
  | "hourglass"
  | "chip"
  | "bolt"
  | "eye"
  | "rocket";

type SlotItemConfig = {
  slug: string;
  label: string;
  shortLabel: string;
  category: string;
  href: string;
  rarity: RarityTier;
  rarityLabel: string;
  weight: number;
  tripleMultiplier: number;
  pairMultiplier: number;
  sprite: SpriteKey;
  image?: string;
  accentClass: string;
  casinoBadge: string;
};

type ReelSymbol = SlotItemConfig & {
  id: string;
  familyName: string;
};

type InventionBlueprint = {
  code: string;
  title: string;
  pitch: string;
  viability: string;
  rivalSummary: string;
  rivalTaunt: string;
  croupierVerdict: string;
  aiSource: string;
  multiplier: number;
  basePayout: number;
  duelBonus: number;
  duelWinner: "player" | "rival" | "tie";
  tier: ResultTier;
  tierLabel: string;
  matchedRubrics: MuseumRubric[];
};

const BET_STEPS = [10, 25, 50] as const;

const TIER_RANK: Record<ResultTier, number> = {
  legendary: 5,
  jackpot: 4,
  synergy: 3,
  discovery: 2,
  consolation: 1,
};

/**
 * Grille économique complète des 12 items (alignée sur la Roulette TMAX) :
 * - 6 Communs : poids 10 | Triple ×2 | Paire ×1.2
 * - 4 Rares   : poids 5  | Triple ×6 | Paire ×2
 * - TMAX      : poids 4  | Triple ×15 | Paire ×3.5
 * - Puff      : poids 3  | Triple ×25 | Paire ×5
 */
const SLOT_ITEMS_CATALOG: SlotItemConfig[] = [
  // --- 6 ITEMS COMMUNS ---
  {
    slug: "coca",
    label: "Coca",
    shortLabel: "Coca",
    category: "Consommation",
    href: "/inventions/coca",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "bolt",
    image: "/images/slots/coca.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },
  {
    slug: "ecouteur-sans-fil",
    label: "Écouteur sans fil",
    shortLabel: "Écouteurs",
    category: "Audio",
    href: "/inventions/ecouteurs",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "chip",
    image: "/images/slots/airpods.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },
  {
    slug: "macfrist",
    label: "MacFrist",
    shortLabel: "MacFrist",
    category: "Gastronomie",
    href: "/inventions/macfrist",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "sun",
    image: "/images/slots/mcfirst.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },
  {
    slug: "casino-2-0",
    label: "Casino 2.0",
    shortLabel: "Casino 2.0",
    category: "Jeux",
    href: "/inventions/casino",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "gear",
    image: "/images/slots/casino20.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },
  {
    slug: "compte-offshore",
    label: "Compte offshore",
    shortLabel: "Offshore",
    category: "Finance",
    href: "/inventions/offshore",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "eye",
    image: "/images/slots/offshore.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },
  {
    slug: "pancreas-artificiel",
    label: "Pancréas artificiel",
    shortLabel: "Pancréas",
    category: "Bio-Tech",
    href: "/inventions/pancreas",
    rarity: "common",
    rarityLabel: "COMMUN",
    weight: 10,
    tripleMultiplier: 2,
    pairMultiplier: 1.2,
    sprite: "hourglass",
    image: "/images/slots/pancreas.webp",
    accentClass: "text-slate-200 border-slate-400 bg-slate-500/15",
    casinoBadge: "×2",
  },

  // --- 4 ITEMS RARES ---
  {
    slug: "mardi-poulet",
    label: "Le Mardi Poulet",
    shortLabel: "Mardi Poulet",
    category: "Gastronomie",
    href: "/inventions/mardi-poulet",
    rarity: "rare",
    rarityLabel: "★ RARE",
    weight: 5,
    tripleMultiplier: 6,
    pairMultiplier: 2,
    sprite: "sun",
    image: "/images/slots/kfc.webp",
    accentClass: "text-amber-300 border-amber-300 bg-amber-400/15",
    casinoBadge: "★ ×6",
  },
  {
    slug: "le-covid",
    label: "Le Covid",
    shortLabel: "Le Covid",
    category: "Histoire",
    href: "/inventions/covid",
    rarity: "rare",
    rarityLabel: "★ RARE",
    weight: 5,
    tripleMultiplier: 6,
    pairMultiplier: 2,
    sprite: "eye",
    accentClass: "text-amber-300 border-amber-300 bg-amber-400/15",
    casinoBadge: "★ ×6",
  },
  {
    slug: "desassembleur-atomique",
    label: "Désassembleur atomique",
    shortLabel: "Désassembleur",
    category: "Quantique",
    href: "/inventions/desassembleur",
    rarity: "rare",
    rarityLabel: "★ RARE",
    weight: 5,
    tripleMultiplier: 6,
    pairMultiplier: 2,
    sprite: "atom",
    image: "/images/slots/desassembleur.webp",
    accentClass: "text-amber-300 border-amber-300 bg-amber-400/15",
    casinoBadge: "★ ×6",
  },
  {
    slug: "chaussures-vitesse",
    label: "Les chaussures qui vont vite",
    shortLabel: "Chaussures",
    category: "Mobilité",
    href: "/inventions/chaussures",
    rarity: "rare",
    rarityLabel: "★ RARE",
    weight: 5,
    tripleMultiplier: 6,
    pairMultiplier: 2,
    sprite: "bolt",
    image: "/images/slots/chaussure.webp",
    accentClass: "text-amber-300 border-amber-300 bg-amber-400/15",
    casinoBadge: "★ ×6",
  },

  // --- 2 ITEMS SPÉCIAUX (LÉGENDAIRES) ---
  {
    slug: "tmax",
    label: "TMAX",
    shortLabel: "TMAX",
    category: "Légende",
    href: "/inventions/tmax",
    rarity: "legendary",
    rarityLabel: "✦ SPÉCIAL",
    weight: 4,
    tripleMultiplier: 15,
    pairMultiplier: 3.5,
    sprite: "rocket",
    image: "/images/slots/tmax.webp",
    accentClass: "text-emerald-300 border-emerald-300 bg-emerald-400/20",
    casinoBadge: "✦ ×15",
  },
  {
    slug: "puff-quantique",
    label: "Puff quantique",
    shortLabel: "Puff",
    category: "Quantique",
    href: "/inventions/puff",
    rarity: "legendary",
    rarityLabel: "✦ SPÉCIAL",
    weight: 3,
    tripleMultiplier: 25,
    pairMultiplier: 5,
    sprite: "atom",
    image: "/images/slots/puff.webp",
    accentClass: "text-cyan-300 border-cyan-300 bg-cyan-400/20",
    casinoBadge: "✦ ×25",
  },
];

const WIN_PARTICLES = [
  { tx: "-140px", ty: "-95px", delay: "0s" },
  { tx: "145px", ty: "-90px", delay: "0.08s" },
  { tx: "-180px", ty: "-25px", delay: "0.14s" },
  { tx: "185px", ty: "-20px", delay: "0.18s" },
  { tx: "-95px", ty: "-130px", delay: "0.05s" },
  { tx: "100px", ty: "-125px", delay: "0.12s" },
  { tx: "-125px", ty: "55px", delay: "0.2s" },
  { tx: "130px", ty: "60px", delay: "0.24s" },
] as const;

function PixelSprite({
  sprite,
  sizeClass = "h-10 w-10",
}: {
  sprite: SpriteKey;
  sizeClass?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={sizeClass}
      aria-hidden="true"
    >
      {sprite === "gear" && (
        <g fill="currentColor">
          <rect x="6" y="1" width="4" height="2" />
          <rect x="6" y="13" width="4" height="2" />
          <rect x="1" y="6" width="2" height="4" />
          <rect x="13" y="6" width="2" height="4" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="11" y="3" width="2" height="2" />
          <rect x="3" y="11" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="4" y="4" width="8" height="8" />
          <rect x="6" y="6" width="4" height="4" fill="#0b101b" />
        </g>
      )}
      {sprite === "sun" && (
        <g fill="currentColor">
          <rect x="7" y="1" width="2" height="2" />
          <rect x="7" y="13" width="2" height="2" />
          <rect x="1" y="7" width="2" height="2" />
          <rect x="13" y="7" width="2" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="11" y="3" width="2" height="2" />
          <rect x="3" y="11" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="5" y="5" width="6" height="6" />
        </g>
      )}
      {sprite === "atom" && (
        <g fill="currentColor">
          <rect x="6" y="6" width="4" height="4" />
          <rect x="2" y="3" width="12" height="1" />
          <rect x="2" y="12" width="12" height="1" />
          <rect x="3" y="2" width="1" height="12" />
          <rect x="12" y="2" width="1" height="12" />
          <rect x="2" y="2" width="2" height="2" />
          <rect x="12" y="12" width="2" height="2" />
        </g>
      )}
      {sprite === "hourglass" && (
        <g fill="currentColor">
          <rect x="3" y="1" width="10" height="2" />
          <rect x="3" y="13" width="10" height="2" />
          <rect x="4" y="3" width="8" height="2" />
          <rect x="6" y="5" width="4" height="2" />
          <rect x="7" y="7" width="2" height="2" />
          <rect x="6" y="9" width="4" height="2" />
          <rect x="4" y="11" width="8" height="2" />
        </g>
      )}
      {sprite === "chip" && (
        <g fill="currentColor">
          <rect x="4" y="4" width="8" height="8" />
          <rect x="6" y="6" width="4" height="4" fill="#0b101b" />
          <rect x="5" y="1" width="2" height="3" />
          <rect x="9" y="1" width="2" height="3" />
          <rect x="5" y="12" width="2" height="3" />
          <rect x="9" y="12" width="2" height="3" />
          <rect x="1" y="5" width="3" height="2" />
          <rect x="1" y="9" width="3" height="2" />
          <rect x="12" y="5" width="3" height="2" />
          <rect x="12" y="9" width="3" height="2" />
        </g>
      )}
      {sprite === "bolt" && (
        <g fill="currentColor">
          <rect x="8" y="1" width="4" height="3" />
          <rect x="6" y="4" width="4" height="3" />
          <rect x="4" y="7" width="8" height="2" />
          <rect x="6" y="9" width="4" height="3" />
          <rect x="4" y="12" width="4" height="3" />
        </g>
      )}
      {sprite === "eye" && (
        <g fill="currentColor">
          <rect x="4" y="4" width="8" height="2" />
          <rect x="2" y="6" width="12" height="4" />
          <rect x="4" y="10" width="8" height="2" />
          <rect x="6" y="6" width="4" height="4" fill="#0b101b" />
          <rect x="7" y="7" width="2" height="2" />
        </g>
      )}
      {sprite === "rocket" && (
        <g fill="currentColor">
          <rect x="7" y="1" width="2" height="2" />
          <rect x="6" y="3" width="4" height="3" />
          <rect x="5" y="6" width="6" height="5" />
          <rect x="3" y="9" width="2" height="3" />
          <rect x="11" y="9" width="2" height="3" />
          <rect x="6" y="11" width="4" height="2" />
          <rect x="7" y="13" width="2" height="2" fill="#facc15" />
        </g>
      )}
    </svg>
  );
}

function SlotItemVisual({
  symbol,
  size = "main",
}: {
  symbol: ReelSymbol;
  size?: "main" | "preview";
}) {
  if (symbol.image) {
    return (
      <Image
        src={symbol.image}
        width={224}
        height={128}
        unoptimized
        alt={symbol.label}
        className={
          size === "main"
            ? "h-full w-full object-contain"
            : "h-6 w-10 object-contain"
        }
      />
    );
  }

  return (
    <PixelSprite
      sprite={symbol.sprite}
      sizeClass={size === "main" ? "h-10 w-10" : "h-6 w-6"}
    />
  );
}

function PixelAvatar({ variant }: { variant: "pascal" | "mere" }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="h-8 w-8 shrink-0 border-2 border-amber-300/70 bg-[#090d16]"
      aria-hidden="true"
    >
      {variant === "pascal" ? (
        <>
          <rect x="2" y="1" width="8" height="2" fill="#f3c64f" />
          <rect x="3" y="3" width="6" height="5" fill="#fde68a" />
          <rect x="4" y="4" width="1" height="1" fill="#000" />
          <rect x="7" y="4" width="1" height="1" fill="#000" />
          <rect x="5" y="6" width="2" height="1" fill="#b45309" />
          <rect x="2" y="8" width="8" height="4" fill="#92400e" />
          <rect x="5" y="8" width="2" height="3" fill="#ffffff" />
        </>
      ) : (
        <>
          <rect x="5" y="0" width="2" height="2" fill="#f43f5e" />
          <rect x="2" y="2" width="8" height="6" fill="#94a3b8" />
          <rect x="3" y="4" width="2" height="2" fill="#f43f5e" />
          <rect x="7" y="4" width="2" height="2" fill="#f43f5e" />
          <rect x="4" y="7" width="4" height="1" fill="#0f172a" />
          <rect x="2" y="8" width="8" height="4" fill="#475569" />
        </>
      )}
    </svg>
  );
}

/**
 * Construit les 3 rouleaux (12 crans chacun) avec un décalage circulaire par rouleau.
 */
function buildMuseumReels(): [ReelSymbol[], ReelSymbol[], ReelSymbol[]] {
  const buildReel = (reelIdx: 0 | 1 | 2): ReelSymbol[] =>
    SLOT_ITEMS_CATALOG.map((_, idx) => {
      const item =
        SLOT_ITEMS_CATALOG[(idx + reelIdx * 4) % SLOT_ITEMS_CATALOG.length];
      return {
        ...item,
        id: `r${reelIdx + 1}-${item.slug}`,
        familyName: `${item.rarityLabel} • ${item.category.toUpperCase()}`,
      };
    });

  return [buildReel(0), buildReel(1), buildReel(2)];
}

/**
 * Tirage pondéré selon la rareté de chaque item sur un rouleau.
 */
function pickWeightedReelIndex(reel: ReelSymbol[]): number {
  const totalWeight = reel.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < reel.length; i += 1) {
    roll -= reel[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

export function SlotMachine() {
  const { chips, isHydrated, isMuted, placeBet, awardChips } = useCasino();

  const reelSymbols = useMemo(() => buildMuseumReels(), []);

  // Nombre total d'items uniques sur la machine (12) pour le succès "Collectionneurs"
  const totalUniqueSymbols = SLOT_ITEMS_CATALOG.length;

  const [indices, setIndices] = useState<[number, number, number]>([10, 0, 6]);
  const [bet, setBet] = useState<number>(10);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [blueprint, setBlueprint] = useState<InventionBlueprint | null>(null);
  const [discoveredCodes, setDiscoveredCodes] = useState<string[]>([]);
  const [duelScore, setDuelScore] = useState<{ player: number; rival: number }>({
    player: 0,
    rival: 0,
  });

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const stepBet = (direction: -1 | 1) => {
    if (isSpinning) return;
    const currentIdx = BET_STEPS.indexOf(bet as (typeof BET_STEPS)[number]);
    const nextIdx = Math.min(
      BET_STEPS.length - 1,
      Math.max(0, currentIdx + direction)
    );
    if (nextIdx !== currentIdx) {
      setBet(BET_STEPS[nextIdx]);
      casinoSound.play("chip", isMuted);
    }
  };

  const classifyCombination = (
    combo: [number, number, number]
  ): { tier: ResultTier; tierLabel: string; multiplier: number; code: string } => {
    const s1 = reelSymbols[0][combo[0]];
    const s2 = reelSymbols[1][combo[1]];
    const s3 = reelSymbols[2][combo[2]];
    const code = `${s1.shortLabel}-${s2.shortLabel}-${s3.shortLabel}`;

    // 1. 3 items identiques (Jackpot Commun ×2, Rare ×6, TMAX ×15, Puff ×25)
    if (s1.slug === s2.slug && s2.slug === s3.slug) {
      const isSpecial = s1.rarity === "legendary";
      return {
        tier: isSpecial ? "legendary" : "jackpot",
        tierLabel: isSpecial
          ? `✦ JACKPOT SPÉCIAL ${s1.label.toUpperCase()} (×${s1.tripleMultiplier}) ✦`
          : `★ TRIPLE ${s1.label.toUpperCase()} (×${s1.tripleMultiplier}) ★`,
        multiplier: s1.tripleMultiplier,
        code,
      };
    }

    // 2. 2 items identiques adjacents (Paire Commun ×1.2, Rare ×2, TMAX ×3.5, Puff ×5)
    if (s1.slug === s2.slug || s2.slug === s3.slug) {
      const matchedItem = s1.slug === s2.slug ? s1 : s2;
      return {
        tier: "synergy",
        tierLabel: `◆ DOUBLE ${matchedItem.label.toUpperCase()} (×${matchedItem.pairMultiplier})`,
        multiplier: matchedItem.pairMultiplier,
        code,
      };
    }

    // 3. Trio d'items Rares ou Spéciaux différents (×2.5)
    const allHighRarity = [s1, s2, s3].every(
      (item) => item.rarity === "rare" || item.rarity === "legendary"
    );
    if (allHighRarity) {
      return {
        tier: "discovery",
        tierLabel: "✦ TRIO ÉLITE RARE / SPÉCIAL (×2.5)",
        multiplier: 2.5,
        code,
      };
    }

    // 4. Autres combinaisons : perte de la mise
    return {
      tier: "consolation",
      tierLabel: "✕ ASSEMBLAGE INSTABLE (×0)",
      multiplier: 0,
      code,
    };
  };

  const evaluateDuel = (
    playerIndices: [number, number, number],
    rivalIndices: [number, number, number],
    wager: number
  ): InventionBlueprint => {
    const pClass = classifyCombination(playerIndices);
    const rClass = classifyCombination(rivalIndices);

    const s1 = reelSymbols[0][playerIndices[0]];
    const s2 = reelSymbols[1][playerIndices[1]];
    const s3 = reelSymbols[2][playerIndices[2]];

    const r1 = reelSymbols[0][rivalIndices[0]];
    const r2 = reelSymbols[1][rivalIndices[1]];
    const r3 = reelSymbols[2][rivalIndices[2]];

    const uniqueHrefs = new Set<string>();
    const matchedRubrics: MuseumRubric[] = [];
    for (const sym of [s1, s2, s3]) {
      if (!uniqueHrefs.has(sym.href)) {
        uniqueHrefs.add(sym.href);
        const found = MUSEUM_RUBRICS.find((r) => r.href === sym.href);
        matchedRubrics.push(
          found ?? {
            slug: sym.slug,
            title: sym.label,
            shortTitle: sym.shortLabel,
            category: sym.category,
            href: sym.href,
          }
        );
      }
    }

    const playerRank = TIER_RANK[pClass.tier];
    const rivalRank = TIER_RANK[rClass.tier];

    const duelWinner: "player" | "rival" | "tie" =
      playerRank > rivalRank
        ? "player"
        : rivalRank > playerRank
        ? "rival"
        : "tie";

    const DUEL_WIN_BONUS = 15;
    const basePayout = Math.round(wager * pClass.multiplier);
    const duelBonus = basePayout > 0 && duelWinner === "player" ? DUEL_WIN_BONUS : 0;

    const title =
      pClass.tier === "legendary"
        ? `JACKPOT LÉGENDAIRE : ${s1.label} (×${pClass.multiplier})`
        : pClass.tier === "jackpot"
        ? `FUSION ULTIME : ${s1.label} (×${pClass.multiplier})`
        : pClass.tier === "synergy"
        ? `Synergie : ${s1.label} + ${s2.label}`
        : pClass.tier === "discovery"
        ? `Collection Rare : ${s1.shortLabel} • ${s2.shortLabel} • ${s3.shortLabel}`
        : `Essai expérimental : ${s1.shortLabel} + ${s2.shortLabel}`;

    return {
      code: pClass.code,
      title,
      pitch:
        basePayout > 0
          ? `Combinaison validée entre « ${s1.label} », « ${s2.label} » et « ${s3.label} ».`
          : `Les items « ${s1.shortLabel} », « ${s2.shortLabel} » et « ${s3.shortLabel} » n'ont pas produit de résonance.`,
      viability:
        pClass.tier === "legendary"
          ? "100 % — SURCHARGE LÉGENDAIRE"
          : pClass.tier === "jackpot"
          ? "96 % — RENDEMENT MAX"
          : pClass.tier === "synergy"
          ? "82 % — CIRCUIT STABLE"
          : pClass.tier === "discovery"
          ? "76 % — RÉSONANCE RARE"
          : "41 % — COURT-CIRCUIT",
      rivalSummary: `${r1.shortLabel} × ${r2.shortLabel} -> ${r3.shortLabel}`,
      rivalTaunt:
        duelWinner === "player"
          ? "Automate de Méré : « Votre tirage surclasse mon assemblage ! »"
          : duelWinner === "rival"
          ? "Automate de Méré : « Mon prototype l'emporte sur cette manche ! »"
          : "Automate de Méré : « Égalité parfaite sur le banc d'essai ! »",
      croupierVerdict:
        duelBonus > 0
          ? `Maître Pascal : Victoire du joueur ! +${DUEL_WIN_BONUS} jetons de prime de duel.`
          : duelWinner === "rival"
          ? "Maître Pascal : L'Automate de Méré remporte le duel."
          : "Maître Pascal : Équilibre maintenu sur la borne.",
      aiSource: "DUO IA...",
      multiplier: pClass.multiplier,
      basePayout,
      duelBonus,
      duelWinner,
      tier: pClass.tier,
      tierLabel: pClass.tierLabel,
      matchedRubrics,
    };
  };

  const enrichWithAi = async (
    base: InventionBlueprint,
    playerReels: [string, string, string],
    rivalReels: [string, string, string],
    rivalTier: ResultTier
  ) => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/casino-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "slot-duel",
          playerReels,
          playerTier: base.tier,
          rivalReels,
          rivalTier,
          duelWinner: base.duelWinner,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          source?: string;
          pitch?: string;
          viability?: string;
          rivalTaunt?: string;
          croupierVerdict?: string;
        };

        setBlueprint((prev) =>
          prev && prev.code === base.code
            ? {
                ...prev,
                pitch: data.pitch ?? prev.pitch,
                viability: data.viability ?? prev.viability,
                rivalTaunt: data.rivalTaunt ?? prev.rivalTaunt,
                croupierVerdict: data.croupierVerdict ?? prev.croupierVerdict,
                aiSource: data.source ?? "DUO IA",
              }
            : prev
        );
      }
    } catch {
      // Fallback local
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSpin = () => {
    if (isSpinning || chips < bet) return;

    const chipsBeforeSpin = chips;
    const roundBet = bet;

    const betAccepted = placeBet(roundBet, `Borne Musée (${roundBet} jetons)`);
    if (!betAccepted) return;

    setIsSpinning(true);
    setBlueprint(null);
    casinoSound.play("spin", isMuted);

    // Tirage pondéré par rareté (Commun > Rare > TMAX > Puff quantique)
    const targetIndices: [number, number, number] = [
      pickWeightedReelIndex(reelSymbols[0]),
      pickWeightedReelIndex(reelSymbols[1]),
      pickWeightedReelIndex(reelSymbols[2]),
    ];

    const rivalIndices: [number, number, number] = [
      pickWeightedReelIndex(reelSymbols[0]),
      pickWeightedReelIndex(reelSymbols[1]),
      pickWeightedReelIndex(reelSymbols[2]),
    ];

    const tickInterval = window.setInterval(() => {
      setIndices((prev) => [
        (prev[0] + 1) % reelSymbols[0].length,
        (prev[1] + 1) % reelSymbols[1].length,
        (prev[2] + 1) % reelSymbols[2].length,
      ]);
    }, 75);

    const stopTimer = window.setTimeout(() => {
      window.clearInterval(tickInterval);
      setIndices(targetIndices);
      setIsSpinning(false);

      const result = evaluateDuel(targetIndices, rivalIndices, roundBet);
      setBlueprint(result);
      setDiscoveredCodes((prev) =>
        prev.includes(result.code) ? prev : [result.code, ...prev]
      );

      if (result.duelWinner === "player") {
        setDuelScore((prev) => ({ ...prev, player: prev.player + 1 }));
      } else if (result.duelWinner === "rival") {
        setDuelScore((prev) => ({ ...prev, rival: prev.rival + 1 }));
      }

      const totalGain = result.basePayout + result.duelBonus;
      if (totalGain > 0) {
        casinoSound.play("win", isMuted);
        awardChips(
          totalGain,
          result.duelBonus > 0
            ? `Gain Borne + Prime Duel (+${totalGain})`
            : `Gain Borne : ${result.tierLabel}`
        );
      }

      // Enregistrement des succès déblocables de la Machine à sous
      const sym0 = reelSymbols[0][targetIndices[0]];
      const sym1 = reelSymbols[1][targetIndices[1]];
      const sym2 = reelSymbols[2][targetIndices[2]];

      recordSlotRound({
        betAmount: roundBet,
        payout: totalGain,
        balanceBeforeBet: chipsBeforeSpin,
        balanceAfterRound: Math.max(0, chipsBeforeSpin - roundBet + totalGain),
        reels: [sym0.slug, sym1.slug, sym2.slug],
        totalCatalogSymbols: totalUniqueSymbols,
        isJackpotOrSecret:
          result.tier === "legendary" || result.tier === "jackpot",
      });

      const playerLabels: [string, string, string] = [
        sym0.label,
        sym1.label,
        sym2.label,
      ];
      const rivalLabels: [string, string, string] = [
        reelSymbols[0][rivalIndices[0]].label,
        reelSymbols[1][rivalIndices[1]].label,
        reelSymbols[2][rivalIndices[2]].label,
      ];
      const rivalTier = classifyCombination(rivalIndices).tier;

      void enrichWithAi(result, playerLabels, rivalLabels, rivalTier);
    }, 1050);

    timersRef.current.push(stopTimer);
  };

  const lastWinAmount = blueprint
    ? blueprint.basePayout + blueprint.duelBonus
    : 0;
  const isWinningState = !isSpinning && lastWinAmount > 0;

  return (
    <div
      className={`${styles.slotCabinet} relative overflow-hidden rounded-2xl font-mono text-white`}
    >
      {/* Particules dorées lors d'un gain */}
      {isWinningState && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          {WIN_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              style={
                {
                  "--tx": p.tx,
                  "--ty": p.ty,
                  animationDelay: p.delay,
                } as React.CSSProperties
              }
              className={`${styles.goldSparkle} inline-block`}
            >
              <PixelChip amount={idx % 2 === 0 ? 50 : 100} size="sm" won />
            </span>
          ))}
        </div>
      )}

      {/* =========================================================
          1. COURONNE LUMINEUSE SUPÉRIEURE (MARQUEE CASINO)
         ========================================================= */}
      <div className={`${styles.slotCrown} px-4 py-3.5 sm:px-6`}>
        <div
          aria-hidden="true"
          className="mb-3 flex items-center justify-between gap-1"
        >
          {Array.from({ length: 18 }).map((_, idx) => {
            const colorClass =
              idx % 3 === 0
                ? "bg-amber-300 text-amber-300"
                : idx % 3 === 1
                ? "bg-rose-500 text-rose-500"
                : "bg-violet-400 text-violet-400";
            return (
              <span
                key={idx}
                style={{ animationDelay: `${(idx % 3) * 0.25}s` }}
                className={`${styles.ledBulb} h-2 w-2 rounded-xs border border-black ${colorClass}`}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-300">
              ♦ GRAND SALON DU MUSÉE • 12 ITEMS & RARETÉS ♦
            </p>
            <h2 className="mt-0.5 text-lg font-black uppercase tracking-wider text-amber-300 drop-shadow-[2px_2px_0_#000] sm:text-2xl">
              777 MUSÉE DELUXE
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
            <div className="rounded border-2 border-rose-400/80 bg-rose-950/80 px-2.5 py-1 text-rose-100 shadow-[2px_2px_0_#000]">
              DUEL IA :{" "}
              <span className="text-emerald-300">{duelScore.player}</span> -{" "}
              <span className="text-rose-300">{duelScore.rival}</span>
            </div>
            <div className="rounded border-2 border-amber-300/80 bg-black/80 px-2.5 py-1 text-amber-200 shadow-[2px_2px_0_#000]">
              COMBINAISONS :{" "}
              <span className="text-white">{discoveredCodes.length}</span>
            </div>
          </div>
        </div>

        {/* Bandeau Table des Gains Intégrée */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-amber-400/40 bg-black/75 p-1.5 text-center text-[10px] sm:grid-cols-4 sm:text-[11px]">
          <div className="rounded border border-slate-400/30 bg-slate-500/10 px-1.5 py-1">
            <span className="block font-black text-slate-200">
              COMMUNS (6)
            </span>
            <span className="font-bold text-white">×2 (PAIRE ×1.2)</span>
          </div>
          <div className="rounded border border-amber-300/30 bg-amber-500/10 px-1.5 py-1">
            <span className="block font-black text-amber-300">
              ★ RARES (4)
            </span>
            <span className="font-bold text-white">×6 (PAIRE ×2)</span>
          </div>
          <div className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-1">
            <span className="block font-black text-emerald-300">
              ✦ TMAX
            </span>
            <span className="font-bold text-white">×15 (PAIRE ×3.5)</span>
          </div>
          <div className="rounded border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-1">
            <span className="block font-black text-cyan-300">
              ✦ PUFF QUANTIQUE
            </span>
            <span className="font-bold text-white">×25 (PAIRE ×5)</span>
          </div>
        </div>
      </div>

      {/* =========================================================
          2. VITRINE MÉCANIQUE DES 3 ROULEAUX
         ========================================================= */}
      <div className="space-y-5 p-4 sm:p-6">
        <div className="relative rounded-xl border-4 border-amber-400 bg-[#05070e] p-3 shadow-[inset_0_0_24px_rgba(0,0,0,0.95),0_0_25px_rgba(59,130,246,0.2)] sm:p-4">
          {/* Pointeurs Rubis de la Ligne de Gain Centrale (Payline) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 top-1/2 z-20 flex -translate-y-1/2 items-center justify-between"
          >
            <span className="flex items-center gap-1 rounded-r border-2 border-amber-300 bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow-[2px_2px_0_#000]">
              PAYLINE ▶
            </span>
            <span className="flex items-center gap-1 rounded-l border-2 border-amber-300 bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow-[2px_2px_0_#000]">
              ◀ PAYLINE
            </span>
          </div>

          {/* Ligne laser horizontale au centre */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1/2 z-10 h-[2px] -translate-y-1/2 bg-gradient-to-r from-rose-500 via-amber-300 to-rose-500 opacity-75 shadow-[0_0_10px_#f43f5e]"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            {([0, 1, 2] as const).map((reelIdx) => {
              const reelList = reelSymbols[reelIdx];
              const currentIndex = indices[reelIdx];
              const prevSymbol =
                reelList[(currentIndex - 1 + reelList.length) % reelList.length];
              const activeSymbol = reelList[currentIndex];
              const nextSymbol = reelList[(currentIndex + 1) % reelList.length];

              const roleTitles = ["SALLE I", "SALLE II", "SALLE III"];

              return (
                <div key={reelIdx} className="flex flex-col gap-2">
                  {/* En-tête métallique du rouleau */}
                  <div className="flex items-center justify-between gap-1 rounded border border-amber-400/50 bg-black/80 px-2.5 py-1 text-[10px] font-black uppercase">
                    <span className="shrink-0 text-amber-300">
                      {roleTitles[reelIdx]}
                    </span>
                    <span className="truncate text-violet-300">
                      {activeSymbol.familyName}
                    </span>
                  </div>

                  {/* Fenêtre cylindrique verticale (3 positions visibles) */}
                  <div
                    className={`${styles.reelViewport} relative flex flex-col items-center justify-between overflow-hidden rounded-lg px-2 py-2.5`}
                  >
                    {/* Symbole supérieur (aperçu cylindre) */}
                    <div className="flex items-center gap-2 opacity-30 scale-75 select-none">
                      <span className={prevSymbol.accentClass.split(" ")[0]}>
                        <SlotItemVisual symbol={prevSymbol} size="preview" />
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-300">
                        {prevSymbol.shortLabel}
                      </span>
                    </div>

                    {/* Symbole CENTRAL sur la ligne de gain */}
                    <div
                      className={`relative z-10 my-2 flex w-full flex-col items-center rounded-lg border-2 px-2 py-3 text-center transition-all ${
                        isWinningState
                          ? `border-amber-300 bg-amber-400/20 ${styles.winSymbolFlash}`
                          : "border-amber-300/45 bg-slate-950/85"
                      } ${isSpinning ? styles.reelSpinBlur : ""}`}
                    >
                      <span className="mb-1 rounded border border-amber-300/50 bg-black px-1.5 py-0.5 text-[9px] font-black tracking-widest text-amber-300">
                        {activeSymbol.casinoBadge}
                      </span>

                      <div
                        className={`mb-2 flex h-16 items-center justify-center overflow-hidden rounded-md border-2 shadow-[3px_3px_0_#000] ${
                          activeSymbol.image ? "w-28" : "w-16"
                        } ${activeSymbol.accentClass}`}
                      >
                        <SlotItemVisual symbol={activeSymbol} size="main" />
                      </div>

                      <p className="text-xs font-black uppercase leading-tight text-white">
                        {activeSymbol.label}
                      </p>
                    </div>

                    {/* Symbole inférieur (aperçu cylindre) */}
                    <div className="flex items-center gap-2 opacity-30 scale-75 select-none">
                      <span className={nextSymbol.accentClass.split(" ")[0]}>
                        <SlotItemVisual symbol={nextSymbol} size="preview" />
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-300">
                        {nextSymbol.shortLabel}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* =========================================================
            3. AFFICHEURS NUMÉRIQUES LED (CRÉDIT / MISE / GAIN)
           ========================================================= */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className={`${styles.ledDisplay} rounded-lg p-2.5 text-center`}>
            <span className="block text-[10px] font-black uppercase tracking-widest text-amber-300/90">
              CRÉDIT
            </span>
            <span className="mt-0.5 block text-xl font-black tracking-wider text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.7)] sm:text-2xl">
              {isHydrated ? String(chips).padStart(4, "0") : "----"}
            </span>
          </div>

          <div className={`${styles.ledDisplay} rounded-lg p-2.5 text-center`}>
            <span className="block text-[10px] font-black uppercase tracking-widest text-amber-300/90">
              MISE ACTUELLE
            </span>
            <span className="mt-0.5 block text-xl font-black tracking-wider text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)] sm:text-2xl">
              {String(bet).padStart(3, "0")}
            </span>
          </div>

          <div
            className={`${styles.ledDisplay} rounded-lg p-2.5 text-center ${
              isWinningState
                ? "border-amber-300 shadow-[0_0_18px_rgba(250,204,21,0.5)]"
                : ""
            }`}
          >
            <span className="block text-[10px] font-black uppercase tracking-widest text-amber-300/90">
              DERNIER GAIN
            </span>
            <span
              className={`mt-0.5 block text-xl font-black tracking-wider sm:text-2xl ${
                isWinningState
                  ? "animate-pulse text-amber-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]"
                  : "text-slate-500"
              }`}
            >
              {isWinningState
                ? `+${String(lastWinAmount).padStart(3, "0")}`
                : "000"}
            </span>
          </div>
        </div>

        {/* =========================================================
            4. PUPITRE DE COMMANDE CASINO (MISE -/+ & GROS BOUTON SPIN)
           ========================================================= */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border-2 border-amber-400/60 bg-gradient-to-b from-[#141026] to-[#080912] p-4 shadow-inner lg:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={isSpinning || bet === BET_STEPS[0]}
              onClick={() => stepBet(-1)}
              aria-label="Diminuer la mise"
              className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-amber-300 bg-slate-900 text-lg font-black text-amber-300 shadow-[2px_2px_0_#000] transition hover:bg-amber-400/20 disabled:opacity-35"
            >
              −
            </button>

            <div className="flex items-center gap-2">
              {BET_STEPS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    setBet(amount);
                    casinoSound.play("chip", isMuted);
                  }}
                  className={`${styles.pixelChipBtn} ${
                    bet === amount
                      ? "-translate-y-1.5 scale-110"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <PixelChip
                    amount={amount}
                    size="md"
                    selected={bet === amount}
                  />
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isSpinning || bet === BET_STEPS[BET_STEPS.length - 1]}
              onClick={() => stepBet(1)}
              aria-label="Augmenter la mise"
              className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-amber-300 bg-slate-900 text-lg font-black text-amber-300 shadow-[2px_2px_0_#000] transition hover:bg-amber-400/20 disabled:opacity-35"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={isSpinning || chips < bet}
            onClick={handleSpin}
            className={`${styles.spinArcadeButton} w-full rounded-2xl px-8 py-4 text-center uppercase tracking-widest text-white disabled:cursor-not-allowed disabled:opacity-45 lg:w-auto lg:min-w-[250px]`}
          >
            <span className="block text-base font-black drop-shadow-[2px_2px_0_#000] sm:text-lg">
              {isSpinning
                ? "ROTATION..."
                : chips < bet
                ? "CRÉDIT INSUFFISANT"
                : "★ SPIN ★"}
            </span>
            <span className="mt-0.5 block text-[10px] font-bold text-amber-200">
              {isSpinning ? "BONNE CHANCE !" : `LANCER (${bet} JETONS)`}
            </span>
          </button>
        </div>

        {/* =========================================================
            5. CONSOLE DE RÉSULTAT DU DUEL & ACCÈS DIRECT AUX SALLES
           ========================================================= */}
        {blueprint && (
          <div
            className={`rounded-xl border-2 p-4 space-y-3 shadow-[0_10px_25px_rgba(0,0,0,0.8)] transition-all ${
              blueprint.tier === "legendary" || blueprint.tier === "jackpot"
                ? "border-amber-300 bg-gradient-to-r from-amber-950/85 via-violet-950/75 to-amber-950/85"
                : lastWinAmount > 0
                ? "border-emerald-400 bg-emerald-950/60"
                : "border-slate-600 bg-slate-950/90"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/25 pb-2">
              <span
                className={`text-xs font-black uppercase ${
                  blueprint.tier === "legendary" || blueprint.tier === "jackpot"
                    ? "text-amber-300"
                    : lastWinAmount > 0
                    ? "text-emerald-300"
                    : "text-slate-400"
                }`}
              >
                {blueprint.tierLabel}
              </span>

              <div className="flex items-center gap-2">
                <span className="rounded border border-violet-400/50 bg-black/80 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                  {isGeneratingAi ? "ANALYSE IA..." : blueprint.aiSource}
                </span>
                {lastWinAmount > 0 && (
                  <span className="rounded border-2 border-black bg-amber-300 px-2.5 py-0.5 text-xs font-black text-black shadow-[2px_2px_0_#000]">
                    +{lastWinAmount} JETONS
                  </span>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black uppercase text-amber-200">
                {blueprint.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {blueprint.pitch}
              </p>
            </div>

            {/* Liens directs vers les rubriques du musée tirées */}
            {blueprint.matchedRubrics.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-amber-300/20 pt-2.5 text-xs">
                <span className="text-[10px] font-black uppercase text-amber-300">
                  EXPLORER LES SALLES TIRÉES :
                </span>
                {blueprint.matchedRubrics.map((rubric) => (
                  <Link
                    key={rubric.href + rubric.slug}
                    href={rubric.href}
                    className="rounded border border-amber-300/80 bg-amber-300/15 px-2.5 py-1 text-[11px] font-black text-amber-100 transition hover:bg-amber-300/30"
                  >
                    {rubric.title} &gt;
                  </Link>
                ))}
              </div>
            )}

            <div className="grid gap-2.5 pt-1 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-300/40 bg-black/75 p-2.5 text-slate-200">
                <PixelAvatar variant="pascal" />
                <div>
                  <p>{blueprint.croupierVerdict}</p>
                  <p className="mt-1 text-[10px] font-bold text-emerald-300">
                    DIAGNOSTIC : {blueprint.viability}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-rose-400/40 bg-black/75 p-2.5 text-slate-200">
                <PixelAvatar variant="mere" />
                <div>
                  <p>{blueprint.rivalTaunt}</p>
                  <p className="mt-1 text-[10px] font-bold text-rose-300">
                    IA : {blueprint.rivalSummary}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}