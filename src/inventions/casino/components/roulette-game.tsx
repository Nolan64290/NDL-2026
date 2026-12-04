// src/inventions/casino/components/roulette-game.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import styles from "../styles.module.css";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import { PixelChip } from "./pixel-chips";
import {
  ALL_POCKETS,
  POCKET_BY_ID,
  type RarityTier,
  type RoulettePocket,
} from "./museum-catalog";
import { recordRouletteRound } from "./achievements-store";

type BetDescriptor = {
  key: string;
  label: string;
  shortLabel: string;
  multiplier: number;
  coveredIds: string[];
};

const CHIP_DENOMINATIONS = [5, 10, 25, 50, 100] as const;
type ChipDenomination = (typeof CHIP_DENOMINATIONS)[number];

const WHEEL_ORDER_38 = [
  "0", "28", "9", "26", "30", "11", "7", "20", "32", "17",
  "5", "22", "34", "15", "3", "24", "36", "13", "1", "00",
  "27", "10", "25", "29", "12", "8", "19", "31", "18", "6",
  "21", "33", "16", "4", "23", "35", "14", "2",
] as const;

const ITEM_SHORT_LABELS: Record<string, string> = {
  "TMAX": "TMAX",
  "Puff quantique": "Puff Q.",
  "Coca": "Coca",
  "Écouteur sans fil": "Écouteurs",
  "MacFrist": "MacFrist",
  "Casino 2.0": "Casino 2.0",
  "Compte offshore": "Offshore",
  "Pancréas artificiel": "Pancréas",
  "Le Mardi Poulet": "Mardi Poulet",
  "Le Covid": "Le Covid",
  "Désassembleur atomique": "Désass.",
  "Les chaussures qui vont vite": "Chaussures",
};

function getPocketItemShortLabel(pocket: RoulettePocket): string {
  return ITEM_SHORT_LABELS[pocket.invention] ?? pocket.invention;
}

type ItemGroupBetDef = {
  key: string;
  invention: string;
  shortLabel: string;
  rarity: RarityTier;
  category: string;
  coveredIds: string[];
  multiplier: number;
};

const ITEM_GROUP_BETS: ItemGroupBetDef[] = (() => {
  const grouped = new Map<string, ItemGroupBetDef>();
  for (const pocket of ALL_POCKETS) {
    if (pocket.rarity === "legendary") continue; // Déjà jouables en plein ×36
    const existing = grouped.get(pocket.invention);
    if (existing) {
      existing.coveredIds.push(pocket.id);
    } else {
      grouped.set(pocket.invention, {
        key: `item-${pocket.invention}`,
        invention: pocket.invention,
        shortLabel: getPocketItemShortLabel(pocket),
        rarity: pocket.rarity,
        category: pocket.category,
        coveredIds: [pocket.id],
        multiplier: 9,
      });
    }
  }
  for (const entry of grouped.values()) {
    entry.multiplier = Math.max(2, Math.floor(36 / entry.coveredIds.length));
  }
  return Array.from(grouped.values());
})();

const ITEM_GROUP_BY_KEY = new Map<string, ItemGroupBetDef>(
  ITEM_GROUP_BETS.map((item) => [item.key, item])
);

type OutsideBetDef = {
  id: string;
  label: string;
  sublabel: string;
  multiplier: number;
  styleClass: string;
  matches: (pocket: RoulettePocket) => boolean;
};

const OUTSIDE_BAND_BETS: OutsideBetDef[] = [
  {
    id: "rarity-common",
    label: "COMMUNE",
    sublabel: "×1.5 • 63%",
    multiplier: 1.5,
    styleClass: "border-slate-400/50 bg-slate-900/80 text-slate-100",
    matches: (p) => p.rarity === "common",
  },
  {
    id: "red",
    label: "◆ ROUGE",
    sublabel: "×2 • 18 CASES",
    multiplier: 2,
    styleClass: "border-red-400/70 bg-gradient-to-b from-red-700 to-red-900 text-white",
    matches: (p) => p.color === "red",
  },
  {
    id: "rarity-rare",
    label: "★ RARE",
    sublabel: "×3 • 32%",
    multiplier: 3,
    styleClass: "border-amber-300/70 bg-gradient-to-b from-amber-800/90 to-amber-950/90 text-amber-100",
    matches: (p) => p.rarity === "rare",
  },
  {
    id: "black",
    label: "♠ NOIR",
    sublabel: "×2 • 18 CASES",
    multiplier: 2,
    styleClass: "border-slate-400/70 bg-gradient-to-b from-slate-800 to-slate-950 text-white",
    matches: (p) => p.color === "black",
  },
  {
    id: "rarity-legendary",
    label: "✦ LÉGEND.",
    sublabel: "×18 • 5%",
    multiplier: 18,
    styleClass: "border-emerald-300/70 bg-gradient-to-b from-emerald-700 to-emerald-950 text-emerald-100",
    matches: (p) => p.rarity === "legendary",
  },
];

const DOZEN_DEFS = [
  { num: 1, title: "1ère Douzaine", range: "1 – 12" },
  { num: 2, title: "2ème Douzaine", range: "13 – 24" },
  { num: 3, title: "3ème Douzaine", range: "25 – 36" },
] as const;

const RARITY_BADGE: Record<RarityTier, { label: string; badgeClass: string }> = {
  common: {
    label: "COMMUNE",
    badgeClass: "border-slate-400 bg-slate-800 text-slate-200",
  },
  rare: {
    label: "★ RARE",
    badgeClass: "border-amber-300 bg-amber-900 text-amber-200",
  },
  legendary: {
    label: "✦ LÉGENDAIRE",
    badgeClass: "border-emerald-300 bg-emerald-900 text-emerald-200",
  },
};

const AMBIENT_PARTICLES = [
  { px: "-190px", py: "-130px", delay: "0s" },
  { px: "195px", py: "-115px", delay: "0.22s" },
  { px: "-210px", py: "60px", delay: "0.45s" },
  { px: "205px", py: "85px", delay: "0.68s" },
  { px: "-120px", py: "-195px", delay: "0.9s" },
  { px: "135px", py: "-185px", delay: "1.1s" },
  { px: "-145px", py: "175px", delay: "0.35s" },
  { px: "150px", py: "165px", delay: "0.78s" },
] as const;

const WIN_GLOW_CELL =
  "relative z-20 ring-2 ring-inset ring-amber-300 bg-amber-400/35 shadow-[0_0_20px_rgba(253,224,71,0.85)] animate-pulse";

const WIN_GLOW_OUTSIDE =
  "relative z-20 ring-2 ring-amber-300 brightness-125 shadow-[0_0_22px_rgba(253,224,71,0.9)] animate-pulse";

const WIN_GLOW_NODE =
  "!border-amber-200 !bg-amber-300 !text-[#1a1202] shadow-[0_0_14px_rgba(253,224,71,0.95)] scale-110 animate-pulse";

type SpinOutcome = {
  winner: RoulettePocket;
  frenchCall: string;
  playerWon: number;
  rivalWon: number;
};

type BetAction = { betKey: string; amount: number };

function roulettePhysicsEase(t: number): number {
  const p = 0.18;
  const k = 3.5;
  const oneMinusP = 1 - p;
  const denom = (p * k) / 2 + oneMinusP;
  const b = 1 / (denom * Math.pow(oneMinusP, k - 1));
  const a = k / (2 * p * denom);

  if (t <= p) {
    return a * t * t;
  }
  return 1 - b * Math.pow(1 - t, k);
}

function getBallRadius(t: number): number {
  const outerTrack = 134;
  const pocketTrack = 97;
  if (t < 0.6) return outerTrack;
  if (t < 0.88) {
    const u = (t - 0.6) / 0.28;
    const drop = 1 - Math.pow(1 - u, 2.2);
    const bounce = Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u) * 7;
    return outerTrack - (outerTrack - pocketTrack) * drop + bounce;
  }
  return pocketTrack;
}

function PixelAvatar({ variant }: { variant: "pascal" | "mere" }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="h-8 w-8 shrink-0 rounded-lg border-2 border-black bg-[#090d16]"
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

function WheelItemIcon({
  invention,
  isWinner,
}: {
  invention: string;
  isWinner: boolean;
}) {
  const fill = isWinner ? "#1a1202" : "#ffffff";
  const accent = isWinner ? "#92400e" : "#fde047";

  switch (invention) {
    case "TMAX":
      return (
        <g fill={fill}>
          <rect x="-1.5" y="-6" width="3" height="2" />
          <rect x="-2.5" y="-4" width="5" height="6" />
          <rect x="-4.5" y="0" width="2" height="3" />
          <rect x="2.5" y="0" width="2" height="3" />
          <rect x="-1.5" y="2" width="3" height="2" fill={accent} />
        </g>
      );
    case "Puff quantique":
      return (
        <g fill={fill}>
          <rect x="-2" y="-2" width="4" height="4" fill={accent} />
          <rect x="-5" y="-4" width="10" height="1" />
          <rect x="-5" y="3" width="10" height="1" />
          <rect x="-4" y="-5" width="1" height="10" />
          <rect x="3" y="-5" width="1" height="10" />
        </g>
      );
    case "Coca":
      return (
        <g fill={fill}>
          <rect x="-1.5" y="-5.5" width="3" height="1.5" fill={accent} />
          <rect x="-2.5" y="-4" width="5" height="8.5" rx="1" />
          <rect x="-2.5" y="-1" width="5" height="2" fill={accent} />
        </g>
      );
    case "Écouteur sans fil":
      return (
        <g fill={fill}>
          <rect x="-4.5" y="-3" width="3.5" height="4" rx="1" />
          <rect x="-3.5" y="1" width="1.5" height="3.5" />
          <rect x="1" y="-3" width="3.5" height="4" rx="1" />
          <rect x="2" y="1" width="1.5" height="3.5" />
        </g>
      );
    case "MacFrist":
    case "Le Mardi Poulet":
      return (
        <g fill={fill}>
          <rect x="-4" y="-4" width="8" height="2.5" rx="1" />
          <rect x="-4.5" y="-0.5" width="9" height="1.5" fill={accent} />
          <rect x="-4" y="2" width="8" height="2" rx="1" />
        </g>
      );
    case "Casino 2.0":
      return (
        <g fill={fill}>
          <rect x="-4" y="-4" width="8" height="8" rx="2" />
          <rect x="-2" y="-2" width="4" height="4" fill={accent} />
        </g>
      );
    case "Compte offshore":
      return (
        <g fill={fill}>
          <rect x="-4.5" y="-3" width="9" height="6.5" rx="1" />
          <rect x="-1" y="-1" width="2" height="2.5" fill={accent} />
        </g>
      );
    case "Pancréas artificiel":
      return (
        <g fill={fill}>
          <rect x="-3.5" y="-4.5" width="7" height="1.5" />
          <rect x="-2.5" y="-3" width="5" height="2" />
          <rect x="-1" y="-1" width="2" height="2" fill={accent} />
          <rect x="-2.5" y="1" width="5" height="2" />
          <rect x="-3.5" y="3" width="7" height="1.5" />
        </g>
      );
    case "Le Covid":
      return (
        <g fill={fill}>
          <rect x="-2.5" y="-2.5" width="5" height="5" rx="1" />
          <rect x="-0.75" y="-5" width="1.5" height="2.5" fill={accent} />
          <rect x="-0.75" y="2.5" width="1.5" height="2.5" fill={accent} />
          <rect x="-5" y="-0.75" width="2.5" height="1.5" fill={accent} />
          <rect x="2.5" y="-0.75" width="2.5" height="1.5" fill={accent} />
        </g>
      );
    case "Désassembleur atomique":
      return (
        <g fill={fill}>
          <rect x="0" y="-5" width="3" height="2.5" />
          <rect x="-1.5" y="-2.5" width="3.5" height="2.5" fill={accent} />
          <rect x="-3" y="0" width="6" height="1.5" />
          <rect x="-1.5" y="1.5" width="3.5" height="2.5" fill={accent} />
          <rect x="-3" y="4" width="3" height="1.5" />
        </g>
      );
    case "Les chaussures qui vont vite":
    default:
      return (
        <g fill={fill}>
          <rect x="-4.5" y="-1" width="7" height="3.5" />
          <rect x="-4.5" y="2.5" width="9" height="1.5" fill={accent} />
          <rect x="-4" y="-3.5" width="3.5" height="2.5" />
        </g>
      );
  }
}

function describeBetKey(betKey: string): BetDescriptor | null {
  if (betKey.startsWith("item-")) {
    const group = ITEM_GROUP_BY_KEY.get(betKey);
    if (!group) return null;
    return {
      key: betKey,
      label: `ITEM : ${group.invention.toUpperCase()} (${group.coveredIds.length} CASES • ×${group.multiplier})`,
      shortLabel: `ITEM ${group.shortLabel}`,
      multiplier: group.multiplier,
      coveredIds: group.coveredIds,
    };
  }

  if (betKey.startsWith("num-")) {
    const id = betKey.replace("num-", "");
    const pocket = POCKET_BY_ID.get(id);
    if (!pocket) return null;
    const numPrefix = pocket.id === "0" || pocket.id === "00" ? "" : `N°${pocket.id} — `;
    const itemShort = getPocketItemShortLabel(pocket);
    return {
      key: betKey,
      label: `PLEIN ${numPrefix}${pocket.invention} (${pocket.category})`,
      shortLabel:
        pocket.id === "0" || pocket.id === "00"
          ? pocket.displayLabel
          : `${itemShort} #${pocket.id}`,
      multiplier: 36,
      coveredIds: [id],
    };
  }

  if (betKey.startsWith("split-")) {
    const ids = betKey.replace("split-", "").split("-");
    if (ids.length !== 2) return null;
    const pA = POCKET_BY_ID.get(ids[0]);
    const pB = POCKET_BY_ID.get(ids[1]);
    const labelA = pA ? getPocketItemShortLabel(pA) : ids[0];
    const labelB = pB ? getPocketItemShortLabel(pB) : ids[1];
    return {
      key: betKey,
      label: `À CHEVAL (${labelA} #${ids[0]} / ${labelB} #${ids[1]}) — 2 CASES`,
      shortLabel: `${labelA}/${labelB}`,
      multiplier: 18,
      coveredIds: ids,
    };
  }

  if (betKey.startsWith("line-")) {
    const colIdx = Number(betKey.replace("line-", ""));
    if (Number.isNaN(colIdx) || colIdx < 0 || colIdx > 11) return null;
    const n1 = colIdx * 3 + 1;
    const ids = [String(n1), String(n1 + 1), String(n1 + 2)];
    return {
      key: betKey,
      label: `TRANSVERSALE (${ids.join("-")}) — 3 CASES`,
      shortLabel: `T${colIdx + 1}`,
      multiplier: 12,
      coveredIds: ids,
    };
  }

  if (betKey.startsWith("corner-")) {
    const ids = betKey.replace("corner-", "").split("-");
    if (ids.length !== 4) return null;
    return {
      key: betKey,
      label: `CARRÉ (${ids.join(", ")}) — 4 CASES`,
      shortLabel: `Carré ${ids[0]}-${ids[3]}`,
      multiplier: 9,
      coveredIds: ids,
    };
  }

  if (betKey.startsWith("sixain-")) {
    const colIdx = Number(betKey.replace("sixain-", ""));
    if (Number.isNaN(colIdx) || colIdx < 0 || colIdx > 10) return null;
    const start = colIdx * 3 + 1;
    const ids = Array.from({ length: 6 }, (_, i) => String(start + i));
    return {
      key: betKey,
      label: `SIXAIN (${start} À ${start + 5}) — 6 CASES`,
      shortLabel: `${start}-${start + 5}`,
      multiplier: 6,
      coveredIds: ids,
    };
  }

  if (betKey.startsWith("dozen-")) {
    const dozNum = Number(betKey.replace("dozen-", ""));
    if (dozNum < 1 || dozNum > 3) return null;
    const start = (dozNum - 1) * 12 + 1;
    const ids = Array.from({ length: 12 }, (_, i) => String(start + i));
    const ordinal = dozNum === 1 ? "1ère" : dozNum === 2 ? "2ème" : "3ème";
    return {
      key: betKey,
      label: `${ordinal.toUpperCase()} DOUZAINE (${start}-${start + 11})`,
      shortLabel: `${ordinal} 12`,
      multiplier: 3,
      coveredIds: ids,
    };
  }

  if (betKey.startsWith("col-")) {
    const colNum = Number(betKey.replace("col-", ""));
    if (colNum < 1 || colNum > 3) return null;
    const ids: string[] = [];
    for (let n = 1; n <= 36; n += 1) {
      if (((n - 1) % 3) + 1 === colNum) ids.push(String(n));
    }
    return {
      key: betKey,
      label: `COLONNE ${colNum} — 12 CASES`,
      shortLabel: `COL ${colNum}`,
      multiplier: 3,
      coveredIds: ids,
    };
  }

  const outside = OUTSIDE_BAND_BETS.find((b) => b.id === betKey);
  if (outside) {
    return {
      key: betKey,
      label: `${outside.label} (${outside.sublabel})`,
      shortLabel: outside.label,
      multiplier: outside.multiplier,
      coveredIds: ALL_POCKETS.filter((p) => outside.matches(p)).map((p) => p.id),
    };
  }

  return null;
}

function getTheoreticalGain(betKey: string, amount: number): number {
  if (amount <= 0) return 0;
  const desc = describeBetKey(betKey);
  if (!desc) return 0;
  return Math.round(amount * desc.multiplier);
}

function evaluateBetKey(
  betKey: string,
  amount: number,
  winningPocket: RoulettePocket
): number {
  if (amount <= 0) return 0;
  const desc = describeBetKey(betKey);
  if (!desc) return 0;
  return desc.coveredIds.includes(winningPocket.id)
    ? Math.round(amount * desc.multiplier)
    : 0;
}

function CenterChipBadge({
  amount,
  theoreticalGain,
  won = false,
}: {
  amount: number;
  theoreticalGain: number;
  won?: boolean;
}) {
  return (
    <span className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
      <PixelChip amount={amount} size="sm" won={won} />
      <span className="-mt-1 rounded border border-black bg-black/95 px-1 py-[1px] text-[8px] font-black leading-none text-emerald-300 shadow-[1px_1px_0_#000]">
        +{theoreticalGain}
      </span>
    </span>
  );
}

export function RouletteGame() {
  const { chips, isMuted, placeBet, awardChips } = useCasino();

  const [chipUnit, setChipUnit] = useState<ChipDenomination>(10);
  const [expertMode, setExpertMode] = useState<boolean>(false);
  const [bets, setBets] = useState<Record<string, number>>({});
  const [betStack, setBetStack] = useState<BetAction[]>([]);
  const [lastBets, setLastBets] = useState<Record<string, number>>({});
  const [hoveredBet, setHoveredBet] = useState<BetDescriptor | null>(null);

  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [ballAngle, setBallAngle] = useState<number>(0);
  const [ballRadius, setBallRadius] = useState<number>(97);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<SpinOutcome | null>(null);
  const [recentHistory, setRecentHistory] = useState<RoulettePocket[]>(() => [
    POCKET_BY_ID.get("7")!,
    POCKET_BY_ID.get("0")!,
    POCKET_BY_ID.get("24")!,
    POCKET_BY_ID.get("00")!,
    POCKET_BY_ID.get("13")!,
    POCKET_BY_ID.get("2")!,
  ]);

  const [rivalChips, setRivalChips] = useState<number>(500);
  const [rivalBets, setRivalBets] = useState<Record<string, number>>({
    black: 10,
    "num-00": 5,
  });
  const [rivalSpeech, setRivalSpeech] = useState<string>(
    "Automate de Méré : « J'ai misé sur NOIR ♠ et Puff quantique Légendaire. À vous ! »"
  );
  const [croupierMessage, setCroupierMessage] = useState<string>(
    "Maître Pascal : Choisissez votre jeton, placez vos mises sur les items ou les cases, puis lancez la bille !"
  );
  const [isRivalThinking, setIsRivalThinking] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const wheelRotRef = useRef<number>(0);
  const ballAngleRef = useRef<number>(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const hoveredCoveredIds = useMemo(
    () => new Set(hoveredBet?.coveredIds ?? []),
    [hoveredBet]
  );

  const isWinningZone = (betKey: string): boolean => {
    if (!outcome || isSpinning) return false;
    const desc = describeBetKey(betKey);
    if (!desc) return false;
    return desc.coveredIds.includes(outcome.winner.id);
  };

  const totalStaged = useMemo(
    () => Object.values(bets).reduce((sum, val) => sum + val, 0),
    [bets]
  );

  const remainingChips = Math.max(0, chips - totalStaged);

  const totalRivalStaged = useMemo(
    () => Object.values(rivalBets).reduce((sum, val) => sum + val, 0),
    [rivalBets]
  );

  const stats = useMemo(() => {
    const entries = Object.entries(bets).filter(([, amt]) => amt > 0);
    if (entries.length === 0) {
      return { coveredCount: 0, probability: 0, maxPayout: 0 };
    }

    let coveredCount = 0;
    let maxPayout = 0;

    for (const candidate of ALL_POCKETS) {
      let payoutForPocket = 0;
      for (const [key, amt] of entries) {
        payoutForPocket += evaluateBetKey(key, amt, candidate);
      }
      if (payoutForPocket > 0) coveredCount += 1;
      if (payoutForPocket > maxPayout) maxPayout = payoutForPocket;
    }

    const probability =
      Math.round((coveredCount / ALL_POCKETS.length) * 1000) / 10;

    return { coveredCount, probability, maxPayout };
  }, [bets]);

  const placeChipOn = (betKey: string) => {
    if (isSpinning) return;
    if (totalStaged + chipUnit > chips) {
      setCroupierMessage(
        "Maître Pascal : Solde insuffisant pour ce jeton. Sélectionnez une valeur inférieure ou lancez la bille."
      );
      return;
    }
    casinoSound.play("chip", isMuted);
    setOutcome(null);
    setBets((prev) => ({
      ...prev,
      [betKey]: (prev[betKey] ?? 0) + chipUnit,
    }));
    setBetStack((prev) => [...prev, { betKey, amount: chipUnit }]);
  };

  const removeChipFrom = (betKey: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isSpinning || !bets[betKey]) return;
    casinoSound.play("click", isMuted);
    setOutcome(null);
    setBets((prev) => {
      const next = { ...prev };
      const nextVal = (next[betKey] ?? 0) - chipUnit;
      if (nextVal <= 0) delete next[betKey];
      else next[betKey] = nextVal;
      return next;
    });
  };

  const removeEntireBet = (betKey: string) => {
    if (isSpinning || !bets[betKey]) return;
    casinoSound.play("click", isMuted);
    setOutcome(null);
    setBets((prev) => {
      const next = { ...prev };
      delete next[betKey];
      return next;
    });
    setBetStack((prev) => prev.filter((item) => item.betKey !== betKey));
  };

  const undoLastBet = () => {
    if (isSpinning || betStack.length === 0) return;
    const last = betStack[betStack.length - 1];
    casinoSound.play("click", isMuted);
    setOutcome(null);
    setBetStack((prev) => prev.slice(0, -1));
    setBets((prev) => {
      const next = { ...prev };
      const nextVal = (next[last.betKey] ?? 0) - last.amount;
      if (nextVal <= 0) delete next[last.betKey];
      else next[last.betKey] = nextVal;
      return next;
    });
  };

  const clearTable = () => {
    if (isSpinning) return;
    casinoSound.play("click", isMuted);
    setOutcome(null);
    setBets({});
    setBetStack([]);
    setCroupierMessage("Maître Pascal : Tapis nettoyé. Faites vos jeux !");
  };

  const repeatLastBets = () => {
    if (isSpinning) return;
    const needed = Object.values(lastBets).reduce((s, v) => s + v, 0);
    if (needed === 0 || needed > chips) return;
    casinoSound.play("chip", isMuted);
    setOutcome(null);
    setBets({ ...lastBets });
    setBetStack(
      Object.entries(lastBets).map(([betKey, amount]) => ({ betKey, amount }))
    );
  };

  const doubleCurrentBets = () => {
    if (isSpinning || totalStaged === 0 || totalStaged * 2 > chips) return;
    casinoSound.play("chip", isMuted);
    setOutcome(null);
    setBets((prev) => {
      const doubled: Record<string, number> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v > 0) doubled[k] = v * 2;
      }
      return doubled;
    });
  };

  const triggerRivalTurn = async (
    currentPlayerBets: Record<string, number>,
    currentRivalChips: number
  ) => {
    setIsRivalThinking(true);
    try {
      const effectiveRival = currentRivalChips < 15 ? 500 : currentRivalChips;
      if (currentRivalChips < 15) setRivalChips(500);

      const res = await fetch("/api/casino-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "roulette-rival",
          playerChips: chips,
          rivalChips: effectiveRival,
          playerBets: currentPlayerBets,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          rivalBets?: Record<string, number>;
          rivalSpeech?: string;
          croupierHint?: string;
        };
        if (data.rivalBets) setRivalBets(data.rivalBets);
        if (data.rivalSpeech) setRivalSpeech(data.rivalSpeech);
        if (data.croupierHint) setCroupierMessage(data.croupierHint);
      }
    } catch {
      setRivalBets({ "dozen-3": 10, "split-7-8": 5 });
      setRivalSpeech(
        "Automate de Méré : « Je joue la 3ème Douzaine (25-36, ×3) et l'à-cheval #7/#8 (×18) ! »"
      );
    } finally {
      setIsRivalThinking(false);
    }
  };

  const handleSpin = () => {
    if (isSpinning || totalStaged <= 0 || totalStaged > chips) return;

    const balanceBeforeSpin = chips;
    const roundStake = totalStaged;

    const accepted = placeBet(
      roundStake,
      `Roulette Royale 38 (${roundStake} jetons)`
    );
    if (!accepted) return;

    const roundBets = { ...bets };
    const roundRivalBets = { ...rivalBets };
    setLastBets(roundBets);

    const rivalStake = Math.min(totalRivalStaged, rivalChips);
    const rivalAfterBet = Math.max(0, rivalChips - rivalStake);
    setRivalChips(rivalAfterBet);

    setIsSpinning(true);
    setOutcome(null);
    casinoSound.play("spin", isMuted);
    setCroupierMessage(
      "Maître Pascal : Les jeux sont faits... Rien ne va plus !"
    );

    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

    const wheelIdx = Math.floor(Math.random() * WHEEL_ORDER_38.length);
    const winningId = WHEEL_ORDER_38[wheelIdx];
    const winningPocket = POCKET_BY_ID.get(winningId)!;

    const sliceAngle = 360 / WHEEL_ORDER_38.length;
    const pocketCenter = (wheelIdx + 0.5) * sliceAngle;
    const targetMod = (360 - (pocketCenter % 360)) % 360;

    const startWheel = wheelRotRef.current;
    const currentWheelMod = ((startWheel % 360) + 360) % 360;
    const wheelDelta = 360 * 6 + ((targetMod - currentWheelMod + 360) % 360);
    const endWheel = startWheel + wheelDelta;

    const startBall = ballAngleRef.current;
    const currentBallMod = ((startBall % 360) + 360) % 360;
    const endBall = startBall - currentBallMod - 360 * 8;

    const duration = 4200;
    const startTime = performance.now();

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }

    const stepFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = roulettePhysicsEase(t);

      const curWheel = startWheel + (endWheel - startWheel) * eased;
      const curBall = startBall + (endBall - startBall) * eased;
      const curRadius = getBallRadius(t);

      wheelRotRef.current = curWheel;
      ballAngleRef.current = curBall;
      setWheelRotation(curWheel);
      setBallAngle(curBall);
      setBallRadius(curRadius);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(stepFrame);
      } else {
        rafRef.current = null;
        setIsSpinning(false);
        setRecentHistory((prev) => [winningPocket, ...prev].slice(0, 8));

        let playerWon = 0;
        for (const [key, amt] of Object.entries(roundBets)) {
          playerWon += evaluateBetKey(key, amt, winningPocket);
        }

        let rivalWon = 0;
        for (const [key, amt] of Object.entries(roundRivalBets)) {
          rivalWon += evaluateBetKey(key, amt, winningPocket);
        }

        setBets({});
        setBetStack([]);

        const nextRivalChips = rivalAfterBet + rivalWon;
        setRivalChips(nextRivalChips);

        const rarityText =
          winningPocket.rarity === "legendary"
            ? "✦ LÉGENDAIRE"
            : winningPocket.rarity === "rare"
            ? "★ RARE"
            : "COMMUNE";

        const colorText =
          winningPocket.color === "green"
            ? "VERT"
            : winningPocket.color === "red"
            ? "ROUGE"
            : "NOIR";

        const frenchCall = `${winningPocket.invention} (#${winningPocket.id}) — ${colorText} • ${rarityText}`;

        setOutcome({
          winner: winningPocket,
          frenchCall,
          playerWon,
          rivalWon,
        });

        if (playerWon > 0) {
          casinoSound.play("win", isMuted);
          const winPrefix =
            winningPocket.id === "0" || winningPocket.id === "00"
              ? winningPocket.displayLabel
              : `N°${winningPocket.id}`;
          awardChips(
            playerWon,
            `Gain Roulette • ${winPrefix} (${winningPocket.invention})`
          );
        }

        // Enregistrement des succès déblocables de la Roulette
        const balanceAfterSpin = Math.max(0, balanceBeforeSpin - roundStake + playerWon);
        const activeKeys = Object.entries(roundBets)
          .filter(([, amt]) => amt > 0)
          .map(([k]) => k);

        const isAllIn = roundStake === balanceBeforeSpin && roundStake > 0;
        const isAllInOnRedOnly =
          isAllIn && activeKeys.length === 1 && activeKeys[0] === "red";
        const coveredAll38Pockets = ALL_POCKETS.every(
          (pocket) => (roundBets[`num-${pocket.id}`] ?? 0) > 0
        );

        recordRouletteRound({
          totalBet: roundStake,
          payout: playerWon,
          balanceBeforeBet: balanceBeforeSpin,
          balanceAfterRound: balanceAfterSpin,
          isAllInOnRedOnly,
          isAllIn,
          coveredAll38Pockets,
        });

        if (playerWon > rivalWon) {
          setCroupierMessage(
            `Maître Pascal : « ${frenchCall} ! » Superbe coup : +${playerWon} jetons !`
          );
        } else if (rivalWon > playerWon) {
          setCroupierMessage(
            `Maître Pascal : « ${frenchCall} ! » L'Automate de Méré empoche ${rivalWon} jetons.`
          );
        } else {
          setCroupierMessage(
            `Maître Pascal : « ${frenchCall} ! » Faites vos jeux pour le tour suivant.`
          );
        }

        void triggerRivalTurn(roundBets, nextRivalChips);
      }
    };

    rafRef.current = window.requestAnimationFrame(stepFrame);
  };

  const wheelSlices = useMemo(() => {
    const cx = 150;
    const cy = 150;
    const rOuter = 128;
    const rInner = 78;
    const count = WHEEL_ORDER_38.length;
    const step = 360 / count;

    return WHEEL_ORDER_38.map((id, index) => {
      const info = POCKET_BY_ID.get(id)!;
      const startDeg = index * step;
      const endDeg = (index + 1) * step;
      const midDeg = startDeg + step / 2;

      const startRad = ((startDeg - 90) * Math.PI) / 180;
      const endRad = ((endDeg - 90) * Math.PI) / 180;
      const iconRad = ((midDeg - 90) * Math.PI) / 180;

      const x1 = Number((cx + rOuter * Math.cos(startRad)).toFixed(2));
      const y1 = Number((cy + rOuter * Math.sin(startRad)).toFixed(2));
      const x2 = Number((cx + rOuter * Math.cos(endRad)).toFixed(2));
      const y2 = Number((cy + rOuter * Math.sin(endRad)).toFixed(2));

      const ix1 = Number((cx + rInner * Math.cos(endRad)).toFixed(2));
      const iy1 = Number((cy + rInner * Math.sin(endRad)).toFixed(2));
      const ix2 = Number((cx + rInner * Math.cos(startRad)).toFixed(2));
      const iy2 = Number((cy + rInner * Math.sin(startRad)).toFixed(2));

      const tx = Number((cx + 109 * Math.cos(iconRad)).toFixed(2));
      const ty = Number((cy + 109 * Math.sin(iconRad)).toFixed(2));

      const fill =
        info.color === "green"
          ? "#059669"
          : info.color === "red"
          ? "#b91c1c"
          : "#111827";

      return {
        id,
        invention: info.invention,
        isSpecial: id === "0" || id === "00",
        isRare: info.rarity === "rare",
        fill,
        pathData: `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${ix1} ${iy1} A ${rInner} ${rInner} 0 0 0 ${ix2} ${iy2} Z`,
        tx,
        ty,
        midDeg: Number(midDeg.toFixed(2)),
      };
    });
  }, []);

  const horizontalRows = useMemo(() => {
    const rowTop: RoulettePocket[] = [];
    const rowMid: RoulettePocket[] = [];
    const rowBot: RoulettePocket[] = [];

    for (let col = 0; col < 12; col += 1) {
      const base = col * 3 + 1;
      rowBot.push(POCKET_BY_ID.get(String(base))!);
      rowMid.push(POCKET_BY_ID.get(String(base + 1))!);
      rowTop.push(POCKET_BY_ID.get(String(base + 2))!);
    }

    return [
      { colNum: 3 as const, pockets: rowTop },
      { colNum: 2 as const, pockets: rowMid },
      { colNum: 1 as const, pockets: rowBot },
    ];
  }, []);

  const activeBetEntries = useMemo(
    () =>
      Object.entries(bets)
        .filter(([, amt]) => amt > 0)
        .map(([key, amt]) => ({
          key,
          amt,
          desc: describeBetKey(key),
        })),
    [bets]
  );

  const hoverProbability = hoveredBet
    ? Math.round((hoveredBet.coveredIds.length / ALL_POCKETS.length) * 1000) /
      10
    : 0;

  const ballRad = ((ballAngle - 90) * Math.PI) / 180;
  const ballX = Number((150 + ballRadius * Math.cos(ballRad)).toFixed(2));
  const ballY = Number((150 + ballRadius * Math.sin(ballRad)).toFixed(2));

  const showCelebration = !isSpinning && outcome !== null && outcome.playerWon > 0;

  return (
    <div className={`${styles.rouletteShell} p-4 sm:p-6 space-y-5 font-mono`}>
      {/* BARRE SUPÉRIEURE */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300/20 pb-4">
        <div>
          <p className={styles.eyebrow}>♦ SALON ROYAL • ROULETTE 38 CASES</p>
          <h2 className="text-lg font-black uppercase tracking-wide text-amber-100 sm:text-2xl">
            Roulette Royale du Musée
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300/40 bg-black/75 px-3 py-2 shadow-inner">
          <span className="mr-1 text-[10px] font-black uppercase tracking-wider text-amber-300/90">
            DERNIÈRES :
          </span>
          {recentHistory.map((item, idx) => {
            const badgeText = getPocketItemShortLabel(item);
            return (
              <span
                key={`${item.id}-${idx}`}
                title={`${item.invention} (#${item.id}) — ${item.category}`}
                className={`flex h-7 min-w-[2.25rem] items-center justify-center rounded-md px-1.5 text-[9.5px] font-black text-white transition ${
                  item.color === "green"
                    ? "bg-emerald-600 border border-emerald-300"
                    : item.color === "red"
                    ? "bg-red-700 border border-red-300"
                    : "bg-slate-900 border border-slate-500"
                } ${
                  idx === 0
                    ? "ring-2 ring-amber-300 shadow-[0_0_10px_rgba(253,224,71,0.7)] scale-105"
                    : "opacity-75"
                }`}
              >
                {badgeText}
              </span>
            );
          })}
        </div>
      </div>

      {/* DIALOGUES DUO IA */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl border border-amber-300/35 bg-slate-950/75 px-3.5 py-2.5 text-xs leading-relaxed text-amber-50 backdrop-blur-sm">
          <PixelAvatar variant="pascal" />
          <p>{croupierMessage}</p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-400/35 bg-slate-950/75 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <PixelAvatar variant="mere" />
            <div>
              <p>{rivalSpeech}</p>
              <span className="mt-0.5 inline-block text-[10px] font-black uppercase tracking-wider text-rose-300">
                BANQUE IA : {rivalChips} JETONS
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isSpinning || isRivalThinking}
            onClick={() => {
              casinoSound.play("click", isMuted);
              void triggerRivalTurn(bets, rivalChips);
            }}
            title="Relancer le pari de l'Automate"
            className="shrink-0 rounded-lg border border-rose-300/70 bg-rose-700/90 px-2.5 py-1.5 text-[10px] font-black text-white transition hover:bg-rose-600 disabled:opacity-40"
          >
            IA ↻
          </button>
        </div>
      </div>

      {/* SCÈNE CENTRALE */}
      <div
        ref={stageRef}
        className={`${styles.rouletteStage} ${
          isSpinning ? styles.rouletteStageSpinning : ""
        }`}
      >
        <div
          aria-hidden="true"
          className={`${styles.rouletteSpotlight} ${
            isSpinning || showCelebration ? styles.rouletteSpotlightActive : ""
          }`}
        />

        {(isSpinning || showCelebration) &&
          AMBIENT_PARTICLES.map((pt, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={styles.rouletteParticle}
              style={
                {
                  "--px": pt.px,
                  "--py": pt.py,
                  animationDelay: pt.delay,
                } as React.CSSProperties
              }
            />
          ))}

        <div className="relative flex flex-col items-center">
          <div
            aria-hidden="true"
            className="absolute -top-3 z-30 h-5 w-5 rotate-45 border-2 border-amber-950 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
          />

          <div
            className={`${styles.wheelBezel} ${
              isSpinning ? styles.wheelBezelSpinning : ""
            }`}
          >
            <div className="relative overflow-hidden rounded-full bg-[#120804]">
              <svg
                viewBox="0 0 300 300"
                className="block h-[270px] w-[270px] sm:h-[360px] sm:w-[360px] lg:h-[430px] lg:w-[430px]"
                aria-label="Cylindre de roulette professionnelle à 38 cases avec icônes des items"
              >
                <defs>
                  <radialGradient id="woodTrack" cx="50%" cy="50%" r="50%">
                    <stop offset="82%" stopColor="#1e0b04" />
                    <stop offset="93%" stopColor="#451a08" />
                    <stop offset="100%" stopColor="#260d04" />
                  </radialGradient>
                  <radialGradient id="goldTurret" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="45%" stopColor="#eab308" />
                    <stop offset="100%" stopColor="#713f12" />
                  </radialGradient>
                  <radialGradient id="ivoryBall" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="70%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#64748b" />
                  </radialGradient>
                </defs>

                <circle cx="150" cy="150" r="148" fill="url(#woodTrack)" />

                {Array.from({ length: 8 }).map((_, idx) => {
                  const deg = idx * 45 + 22.5;
                  return (
                    <rect
                      key={idx}
                      x="147.5"
                      y="7"
                      width="5"
                      height="9"
                      rx="2"
                      fill="#f3c64f"
                      stroke="#451a03"
                      strokeWidth="1"
                      transform={`rotate(${deg} 150 150)`}
                    />
                  );
                })}

                <g transform={`rotate(${wheelRotation} 150 150)`}>
                  <circle
                    cx="150"
                    cy="150"
                    r="130"
                    fill="#090d16"
                    stroke="#f3c64f"
                    strokeWidth="2.5"
                  />

                  {wheelSlices.map(
                    ({
                      id,
                      invention,
                      isSpecial,
                      isRare,
                      fill,
                      pathData,
                      tx,
                      ty,
                      midDeg,
                    }) => {
                      const isWheelWinner =
                        !isSpinning && outcome?.winner.id === id;

                      return (
                        <g key={id}>
                          <path
                            d={pathData}
                            fill={isWheelWinner ? "#facc15" : fill}
                            stroke={
                              isSpecial || isRare ? "#fde047" : "#d4af37"
                            }
                            strokeWidth={isSpecial || isRare ? "1.3" : "0.9"}
                          />
                          <g
                            transform={`translate(${tx} ${ty}) rotate(${midDeg}) scale(${
                              isSpecial ? 1.15 : 0.95
                            })`}
                          >
                            <WheelItemIcon
                              invention={invention}
                              isWinner={isWheelWinner}
                            />
                          </g>
                        </g>
                      );
                    }
                  )}

                  <circle
                    cx="150"
                    cy="150"
                    r="78"
                    fill="#1a0c05"
                    stroke="#f3c64f"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="64"
                    fill="#2b1207"
                    stroke="rgba(243,198,79,0.45)"
                    strokeWidth="1.5"
                  />

                  <rect
                    x="146"
                    y="96"
                    width="8"
                    height="108"
                    rx="4"
                    fill="url(#goldTurret)"
                  />
                  <rect
                    x="96"
                    y="146"
                    width="108"
                    height="8"
                    rx="4"
                    fill="url(#goldTurret)"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="24"
                    fill="url(#goldTurret)"
                    stroke="#451a03"
                    strokeWidth="2.5"
                  />
                  <circle cx="150" cy="150" r="10" fill="#fef08a" />
                </g>

                <g>
                  <circle
                    cx={ballX + 1.5}
                    cy={ballY + 2}
                    r="5.6"
                    fill="rgba(0,0,0,0.55)"
                  />
                  <circle
                    cx={ballX}
                    cy={ballY}
                    r="5.2"
                    fill="url(#ivoryBall)"
                    stroke="#0f172a"
                    strokeWidth="0.8"
                  />
                </g>
              </svg>
            </div>

            <div aria-hidden="true" className={styles.wheelGlassSheen} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isSpinning || totalStaged === 0 || totalStaged > chips}
              onClick={handleSpin}
              className={styles.spinCta}
            >
              {isSpinning
                ? "● BILLE EN ROTATION..."
                : totalStaged === 0
                ? "POSEZ UN JETON POUR LANCER"
                : `► LANCER LA ROULETTE (${totalStaged} JETONS)`}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] sm:gap-4">
            <span className="rounded-full border border-amber-300/30 bg-black/65 px-3 py-1 text-slate-200">
              CHANCES :{" "}
              <strong className="text-amber-300">
                {stats.probability}% ({stats.coveredCount}/38)
              </strong>
            </span>
            <span className="rounded-full border border-emerald-400/30 bg-black/65 px-3 py-1 text-slate-200">
              GAIN MAX :{" "}
              <strong className="text-emerald-300">+{stats.maxPayout}</strong>
            </span>
            <span className="rounded-full border border-slate-500/40 bg-black/65 px-3 py-1 text-slate-200">
              DISPONIBLE :{" "}
              <strong className="text-white">{remainingChips} JETONS</strong>
            </span>
          </div>
        </div>
      </div>

      {/* BANNIÈRE DE RÉSULTAT DU TIRAGE */}
      {outcome && !isSpinning && (
        <div
          className={`rounded-2xl border-2 p-4 space-y-3 shadow-xl transition-all ${
            outcome.playerWon > 0
              ? "border-amber-300 bg-gradient-to-r from-amber-950/80 via-emerald-950/75 to-amber-950/80"
              : "border-slate-600/70 bg-slate-950/85"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-11 min-w-[3.25rem] items-center justify-center rounded-xl border-2 border-amber-300 px-2.5 text-xs font-black text-white shadow-lg ${
                  outcome.winner.color === "green"
                    ? "bg-emerald-600"
                    : outcome.winner.color === "red"
                    ? "bg-red-700"
                    : "bg-slate-900"
                }`}
              >
                {getPocketItemShortLabel(outcome.winner)}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-black text-amber-200 sm:text-sm">
                    {outcome.frenchCall}
                  </p>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${
                      RARITY_BADGE[outcome.winner.rarity].badgeClass
                    }`}
                  >
                    {RARITY_BADGE[outcome.winner.rarity].label}
                  </span>
                  <span className="rounded-md border border-violet-400/50 bg-violet-950/80 px-1.5 py-0.5 text-[10px] font-black uppercase text-violet-200">
                    {outcome.winner.category}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-300">
                  ITEM GAGNANT : <strong>{outcome.winner.invention}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-black sm:text-sm">
              <span
                className={
                  outcome.playerWon > 0 ? "text-amber-300" : "text-slate-400"
                }
              >
                VOUS : {outcome.playerWon > 0 ? `+${outcome.playerWon}` : "0"}
              </span>
              <span className="text-slate-600">|</span>
              <span
                className={
                  outcome.rivalWon > 0 ? "text-rose-300" : "text-slate-400"
                }
              >
                IA : {outcome.rivalWon > 0 ? `+${outcome.rivalWon}` : "0"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/20 pt-2.5 text-xs">
            <span className="text-slate-300">SALLE DU MUSÉE ASSOCIÉE :</span>
            <Link
              href={outcome.winner.href}
              className="rounded-lg border border-amber-300/80 bg-amber-300/15 px-3 py-1 font-black text-amber-200 transition hover:bg-amber-300/30"
            >
              OUVRIR : {outcome.winner.invention} &gt;
            </Link>
          </div>
        </div>
      )}

      {/* ZONE DES MISES */}
      <section
        className={`${styles.tableSurface} ${
          isSpinning ? styles.tableSurfaceDimmed : ""
        } p-3.5 sm:p-5 space-y-4`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/25 pb-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-200">
              JETONS :
            </span>
            {CHIP_DENOMINATIONS.map((val) => {
              const isOverBudget = val > remainingChips;
              const isSelected = chipUnit === val;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    setChipUnit(val);
                    casinoSound.play("chip", isMuted);
                  }}
                  className={`${styles.pixelChipBtn} ${
                    isSelected
                      ? "-translate-y-1.5 scale-110"
                      : isOverBudget
                      ? "opacity-40 hover:opacity-75"
                      : "opacity-90 hover:opacity-100"
                  } disabled:opacity-30`}
                >
                  <PixelChip amount={val} size="md" selected={isSelected} />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setExpertMode((prev) => !prev);
                casinoSound.play("click", isMuted);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-black uppercase transition ${
                expertMode
                  ? "border-cyan-300 bg-cyan-950/90 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.3)]"
                  : "border-slate-500/70 bg-black/70 text-slate-300 hover:border-amber-300"
              }`}
            >
              {expertMode ? "EXPERT : ON (CHEVAL/CARRÉ)" : "MODE : SIMPLE"}
            </button>

            {Object.keys(lastBets).length > 0 && totalStaged === 0 && (
              <button
                type="button"
                disabled={isSpinning}
                onClick={repeatLastBets}
                className={styles.actionPill}
              >
                RÉPÉTER
              </button>
            )}

            {totalStaged > 0 && (
              <>
                <button
                  type="button"
                  disabled={isSpinning || betStack.length === 0}
                  onClick={undoLastBet}
                  className={styles.actionPill}
                >
                  ↶ ANNULER
                </button>

                <button
                  type="button"
                  disabled={isSpinning || totalStaged * 2 > chips}
                  onClick={doubleCurrentBets}
                  className={styles.actionPill}
                >
                  ×2
                </button>

                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={clearTable}
                  className="inline-flex items-center justify-center rounded-lg border border-rose-400/70 bg-rose-950/80 px-2.5 py-1.5 text-[10px] font-black text-rose-200 transition hover:bg-rose-900"
                >
                  EFFACER
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/25 bg-black/55 px-3 py-1.5 text-[11px] text-amber-100">
          <span className="truncate">
            {hoveredBet
              ? `${hoveredBet.label} • Gain potentiel : +${getTheoreticalGain(
                  hoveredBet.key,
                  chipUnit
                )} jetons`
              : "CLIC GAUCHE : POSER UN JETON • CLIC DROIT : RETIRER UN JETON"}
          </span>
          <span className="shrink-0 font-black text-amber-300">
            {hoveredBet
              ? `${hoverProbability}% • ×${hoveredBet.multiplier}`
              : `MISE : ${chipUnit}`}
          </span>
        </div>

        {/* TAPIS DE JEU AVEC LES ITEMS SUR TOUTES LES CASES */}
        <div
          onMouseLeave={() => setHoveredBet(null)}
          className="overflow-x-auto pb-1"
        >
          <div className="min-w-[920px] space-y-2.5">
            <div className="grid grid-cols-[84px_1fr_64px] rounded-xl border-2 border-amber-200/75 bg-[#042419]/90 shadow-lg">
              {/* CASES LÉGENDAIRES : TMAX & PUFF QUANTIQUE */}
              <div className="relative grid grid-rows-2 border-r-2 border-amber-200/75">
                {(["0", "00"] as const).map((zeroId, zIdx) => {
                  const pocketInfo = POCKET_BY_ID.get(zeroId)!;
                  const betKey = `num-${zeroId}`;
                  const userAmt = bets[betKey] ?? 0;
                  const rivalAmt = rivalBets[betKey] ?? 0;
                  const isHighlighted = hoveredCoveredIds.has(zeroId);
                  const won = isWinningZone(betKey);

                  return (
                    <button
                      key={zeroId}
                      type="button"
                      disabled={isSpinning}
                      title={`${pocketInfo.invention} (${pocketInfo.category})`}
                      onMouseEnter={() => setHoveredBet(describeBetKey(betKey))}
                      onClick={() => placeChipOn(betKey)}
                      onContextMenu={(e) => removeChipFrom(betKey, e)}
                      className={`${styles.tableCell} flex flex-col items-center justify-center bg-emerald-700/85 px-1.5 font-black text-white ${
                        zIdx === 0
                          ? "border-b border-amber-200/60 rounded-tl-lg"
                          : "rounded-bl-lg"
                      } ${
                        won
                          ? WIN_GLOW_CELL
                          : isHighlighted
                          ? "ring-2 ring-inset ring-cyan-300 brightness-125"
                          : ""
                      }`}
                    >
                      <span
                        className={`flex min-h-[2.4rem] w-full items-center justify-center rounded-md border-2 px-1 text-center text-[9px] leading-tight ${
                          won
                            ? "border-white bg-amber-300 text-[#1a1202]"
                            : "border-amber-200/80 bg-emerald-950/90"
                        }`}
                      >
                        {pocketInfo.displayLabel}
                      </span>
                      <span className="mt-0.5 text-[8px] text-emerald-100/85">
                        ✦ ×36
                      </span>

                      {userAmt > 0 && (
                        <CenterChipBadge
                          amount={userAmt}
                          theoreticalGain={getTheoreticalGain(betKey, userAmt)}
                          won={won}
                        />
                      )}

                      {rivalAmt > 0 && (
                        <span className="absolute left-1 top-1 z-20 rounded bg-rose-600 px-1 text-[8px] font-black text-white">
                          IA:{rivalAmt}
                        </span>
                      )}
                    </button>
                  );
                })}

                {expertMode && (
                  <button
                    type="button"
                    disabled={isSpinning}
                    title="À cheval TMAX / Puff quantique (×18)"
                    onMouseEnter={() =>
                      setHoveredBet(describeBetKey("split-0-00"))
                    }
                    onClick={() => placeChipOn("split-0-00")}
                    onContextMenu={(e) => removeChipFrom("split-0-00", e)}
                    className={`absolute left-1/2 top-1/2 z-30 flex h-5 min-w-[26px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded border text-[9px] font-black transition ${
                      isWinningZone("split-0-00")
                        ? WIN_GLOW_NODE
                        : (bets["split-0-00"] ?? 0) > 0
                        ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                        : "border-amber-200/60 bg-black/80 text-amber-200 hover:bg-amber-300 hover:text-black"
                    }`}
                  >
                    {(bets["split-0-00"] ?? 0) > 0 ? bets["split-0-00"] : "½"}
                  </button>
                )}
              </div>

              {/* 36 CASES D'ITEMS */}
              <div className="grid grid-rows-3">
                {horizontalRows.map((rowDef, rIdx) => (
                  <div
                    key={rowDef.colNum}
                    className={`grid grid-cols-12 ${
                      rIdx < 2 ? "border-b border-amber-200/40" : ""
                    }`}
                  >
                    {rowDef.pockets.map((cell, cIdx) => {
                      const numVal = Number(cell.id);
                      const cellKey = `num-${cell.id}`;
                      const userAmt = bets[cellKey] ?? 0;
                      const rivalAmt = rivalBets[cellKey] ?? 0;
                      const isRare = cell.rarity === "rare";
                      const isHighlighted = hoveredCoveredIds.has(cell.id);
                      const cellWon = isWinningZone(cellKey);
                      const shortItemLabel = getPocketItemShortLabel(cell);

                      const dozNum = Math.floor(cIdx / 4) + 1;
                      const lineKey = `line-${cIdx}`;
                      const lineWon = isWinningZone(lineKey);
                      const isPartOfWinningZone =
                        !isSpinning &&
                        outcome !== null &&
                        (cellWon ||
                          lineWon ||
                          isWinningZone(`col-${rowDef.colNum}`) ||
                          isWinningZone(`dozen-${dozNum}`));

                      const rightSplitKey =
                        cIdx < 11 ? `split-${numVal}-${numVal + 3}` : null;
                      const bottomSplitKey =
                        rIdx < 2 ? `split-${numVal - 1}-${numVal}` : null;
                      const cornerKey =
                        rIdx < 2 && cIdx < 11
                          ? `corner-${numVal - 1}-${numVal}-${numVal + 2}-${numVal + 3}`
                          : null;

                      const rightSplitAmt = rightSplitKey
                        ? bets[rightSplitKey] ?? 0
                        : 0;
                      const bottomSplitAmt = bottomSplitKey
                        ? bets[bottomSplitKey] ?? 0
                        : 0;
                      const cornerAmt = cornerKey ? bets[cornerKey] ?? 0 : 0;

                      const sixainKey =
                        rIdx === 2 && cIdx < 11 ? `sixain-${cIdx}` : null;
                      const lineAmt = bets[lineKey] ?? 0;
                      const sixainAmt = sixainKey ? bets[sixainKey] ?? 0 : 0;

                      const isDozenDivider = cIdx === 3 || cIdx === 7;

                      return (
                        <div
                          key={cell.id}
                          className={`relative h-16 ${
                            cIdx < 11
                              ? isDozenDivider
                                ? "border-r-2 border-amber-200/70"
                                : "border-r border-amber-200/35"
                              : ""
                          }`}
                        >
                          <button
                            type="button"
                            disabled={isSpinning}
                            title={`Case #${cell.id} — ${cell.invention} (${cell.category})`}
                            onMouseEnter={() =>
                              setHoveredBet(describeBetKey(cellKey))
                            }
                            onClick={() => placeChipOn(cellKey)}
                            onContextMenu={(e) => removeChipFrom(cellKey, e)}
                            className={`${styles.tableCell} flex h-full w-full items-center justify-center p-1 ${
                              cellWon
                                ? WIN_GLOW_CELL
                                : isPartOfWinningZone
                                ? "bg-amber-300/20 ring-1 ring-inset ring-amber-300/60"
                                : isHighlighted
                                ? "bg-cyan-400/25 ring-2 ring-inset ring-cyan-300"
                                : ""
                            }`}
                          >
                            {userAmt > 0 ? (
                              <CenterChipBadge
                                amount={userAmt}
                                theoreticalGain={getTheoreticalGain(
                                  cellKey,
                                  userAmt
                                )}
                                won={cellWon}
                              />
                            ) : (
                              <span
                                className={`flex h-full w-full flex-col items-center justify-center rounded-md px-0.5 text-center font-black shadow-md transition ${
                                  cellWon
                                    ? "border-2 border-white bg-amber-300 text-[#1a1202] scale-105"
                                    : cell.color === "red"
                                    ? "bg-gradient-to-b from-red-600 to-red-800 text-white"
                                    : "bg-gradient-to-b from-slate-800 to-slate-950 text-white"
                                } ${
                                  !cellWon &&
                                  (isRare
                                    ? "border-2 border-amber-300"
                                    : "border border-white/25")
                                }`}
                              >
                                <span className="line-clamp-2 text-[8.5px] leading-[1.05] tracking-tight">
                                  {shortItemLabel}
                                </span>
                                <span
                                  className={`mt-0.5 text-[7px] leading-none ${
                                    cellWon
                                      ? "text-[#1a1202]"
                                      : isRare
                                      ? "text-amber-300"
                                      : "text-white/60"
                                  }`}
                                >
                                  {isRare ? `★ #${cell.id}` : `#${cell.id}`}
                                </span>
                              </span>
                            )}

                            {rivalAmt > 0 && (
                              <span className="absolute left-0.5 top-0.5 z-20 rounded bg-rose-600 px-1 text-[7px] font-black text-white">
                                IA
                              </span>
                            )}
                          </button>

                          {expertMode && rightSplitKey && (
                            <button
                              type="button"
                              disabled={isSpinning}
                              title={`À cheval #${numVal} / #${numVal + 3} (×18)`}
                              onMouseEnter={() =>
                                setHoveredBet(describeBetKey(rightSplitKey))
                              }
                              onClick={() => placeChipOn(rightSplitKey)}
                              onContextMenu={(e) =>
                                removeChipFrom(rightSplitKey, e)
                              }
                              className={`absolute right-0 top-1/2 z-20 flex h-6 min-w-[14px] -translate-y-1/2 translate-x-1/2 items-center justify-center rounded border text-[8px] font-black transition ${
                                isWinningZone(rightSplitKey)
                                  ? WIN_GLOW_NODE
                                  : rightSplitAmt > 0
                                  ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                                  : "border-amber-200/40 bg-black/65 text-amber-200/70 hover:bg-amber-300 hover:text-black"
                              }`}
                            >
                              {rightSplitAmt > 0 ? rightSplitAmt : "+"}
                            </button>
                          )}

                          {expertMode && bottomSplitKey && (
                            <button
                              type="button"
                              disabled={isSpinning}
                              title={`À cheval #${numVal - 1} / #${numVal} (×18)`}
                              onMouseEnter={() =>
                                setHoveredBet(describeBetKey(bottomSplitKey))
                              }
                              onClick={() => placeChipOn(bottomSplitKey)}
                              onContextMenu={(e) =>
                                removeChipFrom(bottomSplitKey, e)
                              }
                              className={`absolute bottom-0 left-1/2 z-20 flex h-3.5 min-w-[22px] -translate-x-1/2 translate-y-1/2 items-center justify-center rounded border text-[8px] font-black transition ${
                                isWinningZone(bottomSplitKey)
                                  ? WIN_GLOW_NODE
                                  : bottomSplitAmt > 0
                                  ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                                  : "border-amber-200/40 bg-black/65 text-amber-200/70 hover:bg-amber-300 hover:text-black"
                              }`}
                            >
                              {bottomSplitAmt > 0 ? bottomSplitAmt : "+"}
                            </button>
                          )}

                          {expertMode && cornerKey && (
                            <button
                              type="button"
                              disabled={isSpinning}
                              title={`Carré ${numVal - 1}-${numVal}-${numVal + 2}-${numVal + 3} (×9)`}
                              onMouseEnter={() =>
                                setHoveredBet(describeBetKey(cornerKey))
                              }
                              onClick={() => placeChipOn(cornerKey)}
                              onContextMenu={(e) =>
                                removeChipFrom(cornerKey, e)
                              }
                              className={`absolute bottom-0 right-0 z-30 flex h-4 min-w-[16px] translate-x-1/2 translate-y-1/2 items-center justify-center rounded border text-[8px] font-black transition ${
                                isWinningZone(cornerKey)
                                  ? WIN_GLOW_NODE
                                  : cornerAmt > 0
                                  ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                                  : "border-amber-200/50 bg-[#093824] text-amber-200/70 hover:bg-cyan-300 hover:text-black"
                              }`}
                            >
                              {cornerAmt > 0 ? cornerAmt : "◆"}
                            </button>
                          )}

                          {expertMode && rIdx === 2 && (
                            <button
                              type="button"
                              disabled={isSpinning}
                              title={`Transversale ${cIdx * 3 + 1}-${cIdx * 3 + 3} (×12)`}
                              onMouseEnter={() =>
                                setHoveredBet(describeBetKey(lineKey))
                              }
                              onClick={() => placeChipOn(lineKey)}
                              onContextMenu={(e) => removeChipFrom(lineKey, e)}
                              className={`absolute bottom-0 left-1/2 z-30 flex h-4 min-w-[20px] -translate-x-1/2 translate-y-1/2 items-center justify-center rounded border text-[8px] font-black transition ${
                                lineWon
                                  ? WIN_GLOW_NODE
                                  : lineAmt > 0
                                  ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                                  : "border-amber-200/60 bg-slate-950 text-amber-200 hover:bg-amber-300 hover:text-black"
                              }`}
                            >
                              {lineAmt > 0 ? lineAmt : "T"}
                            </button>
                          )}

                          {expertMode && sixainKey && (
                            <button
                              type="button"
                              disabled={isSpinning}
                              title={`Sixain ${cIdx * 3 + 1}-${cIdx * 3 + 6} (×6)`}
                              onMouseEnter={() =>
                                setHoveredBet(describeBetKey(sixainKey))
                              }
                              onClick={() => placeChipOn(sixainKey)}
                              onContextMenu={(e) =>
                                removeChipFrom(sixainKey, e)
                              }
                              className={`absolute bottom-0 right-0 z-30 flex h-4 min-w-[16px] translate-x-1/2 translate-y-1/2 items-center justify-center rounded border text-[8px] font-black transition ${
                                isWinningZone(sixainKey)
                                  ? WIN_GLOW_NODE
                                  : sixainAmt > 0
                                  ? "border-black bg-amber-300 px-1 text-[#1a1202]"
                                  : "border-amber-200/60 bg-[#093824] text-cyan-200 hover:bg-cyan-300 hover:text-black"
                              }`}
                            >
                              {sixainAmt > 0 ? sixainAmt : "6"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* COLONNES 2:1 */}
              <div className="grid grid-rows-3 border-l-2 border-amber-200/75 bg-black/45">
                {horizontalRows.map((rowDef, idx) => {
                  const colKey = `col-${rowDef.colNum}`;
                  const userAmt = bets[colKey] ?? 0;
                  const rivalAmt = rivalBets[colKey] ?? 0;
                  const colWon = isWinningZone(colKey);

                  return (
                    <button
                      key={colKey}
                      type="button"
                      disabled={isSpinning}
                      onMouseEnter={() => setHoveredBet(describeBetKey(colKey))}
                      onClick={() => placeChipOn(colKey)}
                      onContextMenu={(e) => removeChipFrom(colKey, e)}
                      className={`${styles.tableCell} flex flex-col items-center justify-center text-center ${
                        idx < 2 ? "border-b border-amber-200/40" : ""
                      } ${idx === 0 ? "rounded-tr-lg" : idx === 2 ? "rounded-br-lg" : ""} ${
                        colWon ? WIN_GLOW_CELL : ""
                      }`}
                    >
                      {userAmt > 0 ? (
                        <CenterChipBadge
                          amount={userAmt}
                          theoreticalGain={getTheoreticalGain(colKey, userAmt)}
                          won={colWon}
                        />
                      ) : (
                        <>
                          <span className="text-[11px] font-black text-amber-100">
                            2:1
                          </span>
                          <span className="text-[8px] text-amber-300/80">
                            COL {rowDef.colNum}
                          </span>
                        </>
                      )}

                      {rivalAmt > 0 && (
                        <span className="absolute left-1 top-1 z-20 rounded bg-rose-600 px-1 text-[7px] font-black text-white">
                          IA
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DOUZAINES */}
            <div className="grid grid-cols-[84px_1fr_64px]">
              <div />
              <div className="grid grid-cols-3 gap-2">
                {DOZEN_DEFS.map((doz) => {
                  const dozKey = `dozen-${doz.num}`;
                  const userAmt = bets[dozKey] ?? 0;
                  const rivalAmt = rivalBets[dozKey] ?? 0;
                  const dozWon = isWinningZone(dozKey);

                  return (
                    <button
                      key={dozKey}
                      type="button"
                      disabled={isSpinning}
                      onMouseEnter={() => setHoveredBet(describeBetKey(dozKey))}
                      onClick={() => placeChipOn(dozKey)}
                      onContextMenu={(e) => removeChipFrom(dozKey, e)}
                      className={`${styles.tableCell} flex min-h-[3.25rem] items-center justify-between rounded-xl border border-amber-200/55 bg-black/45 px-4 py-2 text-left shadow-md ${
                        dozWon ? WIN_GLOW_OUTSIDE : ""
                      }`}
                    >
                      <div>
                        <div className="text-xs font-black uppercase text-amber-100">
                          {doz.title}
                        </div>
                        <div className="text-[10px] text-amber-300/85">
                          {doz.range} • ×3
                        </div>
                      </div>

                      {userAmt > 0 && (
                        <CenterChipBadge
                          amount={userAmt}
                          theoreticalGain={getTheoreticalGain(dozKey, userAmt)}
                          won={dozWon}
                        />
                      )}

                      {rivalAmt > 0 && (
                        <span className="z-20 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                          IA:{rivalAmt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div />
            </div>

            {/* CHANCES SIMPLES & RARETÉS */}
            <div className="grid grid-cols-[84px_1fr_64px]">
              <div />
              <div className="grid grid-cols-5 gap-2">
                {OUTSIDE_BAND_BETS.map((betDef) => {
                  const userAmt = bets[betDef.id] ?? 0;
                  const rivalAmt = rivalBets[betDef.id] ?? 0;
                  const won = isWinningZone(betDef.id);

                  return (
                    <button
                      key={betDef.id}
                      type="button"
                      disabled={isSpinning}
                      onMouseEnter={() =>
                        setHoveredBet(describeBetKey(betDef.id))
                      }
                      onClick={() => placeChipOn(betDef.id)}
                      onContextMenu={(e) => removeChipFrom(betDef.id, e)}
                      className={`${styles.tableCell} flex min-h-[3.4rem] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center shadow-md transition hover:brightness-115 ${
                        betDef.styleClass
                      } ${won ? WIN_GLOW_OUTSIDE : ""}`}
                    >
                      {userAmt > 0 ? (
                        <CenterChipBadge
                          amount={userAmt}
                          theoreticalGain={getTheoreticalGain(
                            betDef.id,
                            userAmt
                          )}
                          won={won}
                        />
                      ) : (
                        <>
                          <span className="text-xs font-black">
                            {betDef.label}
                          </span>
                          <span className="text-[9px] opacity-85">
                            {betDef.sublabel}
                          </span>
                        </>
                      )}

                      {rivalAmt > 0 && (
                        <span className="absolute left-1.5 top-1 z-20 rounded bg-rose-600 px-1 text-[8px] font-black text-white">
                          IA:{rivalAmt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div />
            </div>
          </div>
        </div>

        {/* PARI DIRECT PAR ITEM (MISE SUR TOUTES LES CASES D'UN MÊME ITEM) */}
        <div className="rounded-xl border border-amber-200/35 bg-black/50 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">
              PARIER SUR UN ITEM ENTIER (COUVRE TOUTES SES CASES SUR LE TAPIS) :
            </span>
            <span className="text-[10px] text-amber-300/80">
              COMMUN : 4 CASES (×9) • ★ RARE : 3 CASES (×12)
            </span>
          </div>

          <div
            onMouseLeave={() => setHoveredBet(null)}
            className="grid grid-cols-2 gap-2 sm:grid-cols-5"
          >
            {ITEM_GROUP_BETS.map((itemGroup) => {
              const userAmt = bets[itemGroup.key] ?? 0;
              const rivalAmt = rivalBets[itemGroup.key] ?? 0;
              const won = isWinningZone(itemGroup.key);
              const isRare = itemGroup.rarity === "rare";
              const isHoveredItem =
                hoveredBet?.key === itemGroup.key ||
                (!isSpinning &&
                  outcome !== null &&
                  outcome.winner.invention === itemGroup.invention);

              return (
                <button
                  key={itemGroup.key}
                  type="button"
                  disabled={isSpinning}
                  title={`Parier sur toutes les cases « ${itemGroup.invention} » (${itemGroup.coveredIds.length} cases • ×${itemGroup.multiplier})`}
                  onMouseEnter={() =>
                    setHoveredBet(describeBetKey(itemGroup.key))
                  }
                  onClick={() => placeChipOn(itemGroup.key)}
                  onContextMenu={(e) => removeChipFrom(itemGroup.key, e)}
                  className={`${styles.tableCell} relative flex min-h-[3.5rem] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left shadow-md transition ${
                    isRare
                      ? "border-amber-300/75 bg-gradient-to-br from-amber-950/90 to-slate-950 text-amber-100"
                      : "border-slate-500/65 bg-gradient-to-br from-slate-800/90 to-slate-950 text-slate-100"
                  } ${
                    won
                      ? WIN_GLOW_OUTSIDE
                      : isHoveredItem
                      ? "ring-2 ring-cyan-300 brightness-115"
                      : ""
                  }`}
                >
                  <svg
                    viewBox="-7 -7 14 14"
                    shapeRendering="crispEdges"
                    className="h-7 w-7 shrink-0 rounded-md border border-white/15 bg-black/60 p-0.5"
                    aria-hidden="true"
                  >
                    <WheelItemIcon
                      invention={itemGroup.invention}
                      isWinner={won}
                    />
                  </svg>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-black leading-tight">
                      {isRare ? `★ ${itemGroup.shortLabel}` : itemGroup.shortLabel}
                    </div>
                    <div
                      className={`text-[9px] font-bold ${
                        isRare ? "text-amber-300" : "text-slate-300/80"
                      }`}
                    >
                      {itemGroup.coveredIds.length} cases • ×{itemGroup.multiplier}
                    </div>
                  </div>

                  {userAmt > 0 && (
                    <CenterChipBadge
                      amount={userAmt}
                      theoreticalGain={getTheoreticalGain(
                        itemGroup.key,
                        userAmt
                      )}
                      won={won}
                    />
                  )}

                  {rivalAmt > 0 && (
                    <span className="absolute right-1 top-1 z-20 rounded bg-rose-600 px-1 text-[7px] font-black text-white">
                      IA:{rivalAmt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RÉCAPITULATIF DES MISES */}
        {activeBetEntries.length > 0 && (
          <div className="rounded-xl border border-amber-300/35 bg-black/60 p-3 space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              MISES POSÉES ({totalStaged} JETONS) — CLIQUEZ SUR ✕ POUR RETIRER :
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeBetEntries.map(({ key, amt, desc }) => (
                <button
                  key={key}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => removeEntireBet(key)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/65 bg-amber-300/15 px-2.5 py-1 text-[10px] font-black text-amber-100 transition hover:border-rose-300 hover:bg-rose-600/35"
                >
                  <span>
                    {desc?.shortLabel ?? key} : {amt}
                  </span>
                  <span className="text-rose-300">✕</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}