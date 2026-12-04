"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import styles from "../styles.module.css";
import { PixelChip } from "./pixel-chips";
import { MUSEUM_RUBRICS, type MuseumRubric } from "./museum-catalog";

type TechFamily = "pascal" | "eco" | "quantum" | "chrono";
type ResultTier = "jackpot" | "synergy" | "discovery" | "consolation";
type SpriteKey =
  | "gear"
  | "sun"
  | "atom"
  | "hourglass"
  | "chip"
  | "bolt"
  | "eye"
  | "rocket";

type ReelSymbol = {
  id: string;
  label: string;
  shortLabel: string;
  category: string;
  href: string;
  family: TechFamily;
  familyName: string;
  sprite: SpriteKey;
  accentClass: string;
  casinoBadge: string;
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
  jackpot: 4,
  synergy: 3,
  discovery: 2,
  consolation: 1,
};

// 32 / 64 combinaisons gagnantes = 50,0 % pile
const CYCLIC_ORDERS = new Set([
  "pascal-eco-quantum",
  "eco-quantum-chrono",
  "quantum-chrono-pascal",
  "chrono-pascal-eco",
]);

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

const SLOT_VISUAL_SLOTS: Array<{
  family: TechFamily;
  accentClass: string;
  casinoBadge: string;
  sprites: [SpriteKey, SpriteKey, SpriteKey];
}> = [
  {
    family: "pascal",
    accentClass: "text-amber-300 border-amber-300 bg-amber-400/15",
    casinoBadge: "777",
    sprites: ["gear", "gear", "gear"],
  },
  {
    family: "eco",
    accentClass: "text-emerald-300 border-emerald-300 bg-emerald-400/15",
    casinoBadge: "BAR",
    sprites: ["sun", "bolt", "sun"],
  },
  {
    family: "quantum",
    accentClass: "text-cyan-300 border-cyan-300 bg-cyan-400/15",
    casinoBadge: "♦",
    sprites: ["atom", "chip", "rocket"],
  },
  {
    family: "chrono",
    accentClass: "text-rose-300 border-rose-300 bg-rose-400/15",
    casinoBadge: "★",
    sprites: ["hourglass", "eye", "hourglass"],
  },
];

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
 * Construit les 3 rouleaux (4 crans chacun) directement depuis les rubriques du musée.
 */
function buildMuseumReels(): [ReelSymbol[], ReelSymbol[], ReelSymbol[]] {
  const buildReel = (reelIdx: 0 | 1 | 2): ReelSymbol[] =>
    SLOT_VISUAL_SLOTS.map((slot, slotIdx) => {
      // Décalage circulaire par rouleau pour varier les rubriques affichées
      const rubric =
        MUSEUM_RUBRICS[(slotIdx + reelIdx) % MUSEUM_RUBRICS.length];
      return {
        id: `r${reelIdx + 1}-${rubric.slug}-${slotIdx}`,
        label: rubric.title,
        shortLabel: rubric.shortTitle,
        category: rubric.category,
        href: rubric.href,
        family: slot.family,
        familyName: rubric.category.toUpperCase(),
        sprite: slot.sprites[reelIdx],
        accentClass: slot.accentClass,
        casinoBadge: slot.casinoBadge,
      };
    });

  return [buildReel(0), buildReel(1), buildReel(2)];
}

export function SlotMachine() {
  const { chips, isHydrated, isMuted, placeBet, awardChips } = useCasino();

  const reelSymbols = useMemo(() => buildMuseumReels(), []);

  const [indices, setIndices] = useState<[number, number, number]>([0, 2, 1]);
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
    const familyChain = `${s1.family}-${s2.family}-${s3.family}`;

    if (s1.family === s2.family && s2.family === s3.family) {
      return {
        tier: "jackpot",
        tierLabel: "★ JACKPOT DE LIGNÉE (×5) ★",
        multiplier: 5,
        code,
      };
    }

    if (s1.family === s2.family || s2.family === s3.family) {
      return {
        tier: "synergy",
        tierLabel: "◆ SYNERGIE DE SALLES (×1.5)",
        multiplier: 1.5,
        code,
      };
    }

    if (CYCLIC_ORDERS.has(familyChain)) {
      return {
        tier: "discovery",
        tierLabel: "✦ PARCOURS DU MUSÉE (×1.2)",
        multiplier: 1.2,
        code,
      };
    }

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

    // Rubriques uniques du musée tirées sur cette manche (pour accès direct)
    const uniqueHrefs = new Set<string>();
    const matchedRubrics: MuseumRubric[] = [];
    for (const sym of [s1, s2, s3]) {
      if (!uniqueHrefs.has(sym.href)) {
        uniqueHrefs.add(sym.href);
        const found = MUSEUM_RUBRICS.find((r) => r.href === sym.href);
        if (found) matchedRubrics.push(found);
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
      pClass.tier === "jackpot"
        ? `FUSION ULTIME : ${s1.label} × ${s3.label}`
        : pClass.tier === "synergy"
        ? `Synergie : ${s1.label} + ${s2.label}`
        : pClass.tier === "discovery"
        ? `Parcours : ${s1.shortLabel} -> ${s2.shortLabel} -> ${s3.shortLabel}`
        : `Essai expérimental : ${s1.shortLabel} + ${s2.shortLabel}`;

    return {
      code: pClass.code,
      title,
      pitch:
        basePayout > 0
          ? `Passerelle validée entre les salles « ${s1.label} », « ${s2.label} » et « ${s3.label} ».`
          : `Les rubriques « ${s1.shortLabel} », « ${s2.shortLabel} » et « ${s3.shortLabel} » manquent de résonance.`,
      viability:
        pClass.tier === "jackpot"
          ? "98 % — RENDEMENT MAX"
          : pClass.tier === "synergy"
          ? "82 % — CIRCUIT STABLE"
          : pClass.tier === "discovery"
          ? "74 % — PARCOURS COHÉRENT"
          : "41 % — COURT-CIRCUIT",
      rivalSummary: `${r1.shortLabel} × ${r2.shortLabel} -> ${r3.shortLabel}`,
      rivalTaunt:
        duelWinner === "player"
          ? "Automate de Méré : « Votre combinaison de salles surclasse mon prototype ! »"
          : duelWinner === "rival"
          ? "Automate de Méré : « Mon assemblage du musée l'emporte sur cette manche ! »"
          : "Automate de Méré : « Égalité parfaite sur le banc d'essai ! »",
      croupierVerdict:
        duelBonus > 0
          ? `Maître Pascal : Victoire du joueur ! +${DUEL_WIN_BONUS} jetons de prime de duel.`
          : duelWinner === "rival"
          ? "Maître Pascal : L'Automate de Méré remporte le duel."
          : "Maître Pascal : Équilibre 50/50 maintenu sur la borne.",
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

    const betAccepted = placeBet(bet, `Borne Musée (${bet} jetons)`);
    if (!betAccepted) return;

    setIsSpinning(true);
    setBlueprint(null);
    casinoSound.play("spin", isMuted);

    const targetIndices: [number, number, number] = [
      Math.floor(Math.random() * reelSymbols[0].length),
      Math.floor(Math.random() * reelSymbols[1].length),
      Math.floor(Math.random() * reelSymbols[2].length),
    ];

    const rivalIndices: [number, number, number] = [
      Math.floor(Math.random() * reelSymbols[0].length),
      Math.floor(Math.random() * reelSymbols[1].length),
      Math.floor(Math.random() * reelSymbols[2].length),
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

      const result = evaluateDuel(targetIndices, rivalIndices, bet);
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

      const playerLabels: [string, string, string] = [
        reelSymbols[0][targetIndices[0]].label,
        reelSymbols[1][targetIndices[1]].label,
        reelSymbols[2][targetIndices[2]].label,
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
              ♦ GRAND SALON DU MUSÉE • 50.0% WIN RATE ♦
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
              BREVETS :{" "}
              <span className="text-white">{discoveredCodes.length}</span>/64
            </div>
          </div>
        </div>

        {/* Bandeau Table des Gains Intégrée */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-amber-400/40 bg-black/75 p-1.5 text-center text-[10px] sm:text-[11px]">
          <div className="rounded border border-amber-300/30 bg-amber-500/10 px-1.5 py-1">
            <span className="block font-black text-amber-300">
              3 IDENTIQUES
            </span>
            <span className="font-bold text-white">JACKPOT ×5</span>
          </div>
          <div className="rounded border border-violet-400/30 bg-violet-500/10 px-1.5 py-1">
            <span className="block font-black text-violet-300">
              2 ADJACENTS
            </span>
            <span className="font-bold text-white">SYNERGIE ×1.5</span>
          </div>
          <div className="rounded border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-1">
            <span className="block font-black text-cyan-300">
              PARCOURS MUSÉE
            </span>
            <span className="font-bold text-white">PRIME ×1.2</span>
          </div>
        </div>
      </div>

      {/* =========================================================
          2. VITRINE MÉCANIQUE DES 3 ROULEAUX (RUBRIQUES DU MUSÉE)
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
                        <PixelSprite
                          sprite={prevSymbol.sprite}
                          sizeClass="h-6 w-6"
                        />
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
                        className={`mb-2 flex h-16 w-16 items-center justify-center rounded-md border-2 shadow-[3px_3px_0_#000] ${activeSymbol.accentClass}`}
                      >
                        <PixelSprite sprite={activeSymbol.sprite} />
                      </div>

                      <p className="text-xs font-black uppercase leading-tight text-white">
                        {activeSymbol.label}
                      </p>
                    </div>

                    {/* Symbole inférieur (aperçu cylindre) */}
                    <div className="flex items-center gap-2 opacity-30 scale-75 select-none">
                      <span className={nextSymbol.accentClass.split(" ")[0]}>
                        <PixelSprite
                          sprite={nextSymbol.sprite}
                          sizeClass="h-6 w-6"
                        />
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
              blueprint.tier === "jackpot"
                ? "border-amber-300 bg-gradient-to-r from-amber-950/85 via-violet-950/75 to-amber-950/85"
                : lastWinAmount > 0
                ? "border-emerald-400 bg-emerald-950/60"
                : "border-slate-600 bg-slate-950/90"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/25 pb-2">
              <span
                className={`text-xs font-black uppercase ${
                  blueprint.tier === "jackpot"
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