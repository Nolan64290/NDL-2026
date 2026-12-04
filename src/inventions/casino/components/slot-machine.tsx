// components/casino/slot-machine.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import styles from "../styles.module.css";
import { PixelChip } from "./pixel-chips";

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
  family: TechFamily;
  familyName: string;
  sprite: SpriteKey;
  accentClass: string;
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
};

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

function PixelSprite({ sprite }: { sprite: SpriteKey }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-10 w-10"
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
      className="h-7 w-7 shrink-0 border-2 border-black bg-[#090d16]"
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

const REEL_SYMBOLS: [ReelSymbol[], ReelSymbol[], ReelSymbol[]] = [
  [
    {
      id: "r1-pascal",
      label: "Engrenages de Pascal",
      shortLabel: "Pascal",
      family: "pascal",
      familyName: "MÉCANIQUE",
      sprite: "gear",
      accentClass: "text-amber-300 border-amber-300 bg-amber-300/15",
    },
    {
      id: "r1-eco",
      label: "Collecteur Solaire",
      shortLabel: "Solaire",
      family: "eco",
      familyName: "ÉNERGIE",
      sprite: "sun",
      accentClass: "text-emerald-300 border-emerald-300 bg-emerald-300/15",
    },
    {
      id: "r1-quantum",
      label: "Noyau Quantique",
      shortLabel: "Quantique",
      family: "quantum",
      familyName: "QUANTIQUE",
      sprite: "atom",
      accentClass: "text-cyan-300 border-cyan-300 bg-cyan-300/15",
    },
    {
      id: "r1-chrono",
      label: "Flux Temporel",
      shortLabel: "Chrono",
      family: "chrono",
      familyName: "CHRONO",
      sprite: "hourglass",
      accentClass: "text-rose-300 border-rose-300 bg-rose-300/15",
    },
  ],
  [
    {
      id: "r2-pascal",
      label: "Calculateur Mécanique",
      shortLabel: "Automate",
      family: "pascal",
      familyName: "MÉCANIQUE",
      sprite: "gear",
      accentClass: "text-amber-300 border-amber-300 bg-amber-300/15",
    },
    {
      id: "r2-eco",
      label: "Turbine Biosourcée",
      shortLabel: "Bio-Turbine",
      family: "eco",
      familyName: "ÉNERGIE",
      sprite: "bolt",
      accentClass: "text-emerald-300 border-emerald-300 bg-emerald-300/15",
    },
    {
      id: "r2-quantum",
      label: "Matrice Neuronale",
      shortLabel: "IA Neurale",
      family: "quantum",
      familyName: "QUANTIQUE",
      sprite: "chip",
      accentClass: "text-cyan-300 border-cyan-300 bg-cyan-300/15",
    },
    {
      id: "r2-chrono",
      label: "Lentille de Phase",
      shortLabel: "Optique",
      family: "chrono",
      familyName: "CHRONO",
      sprite: "eye",
      accentClass: "text-rose-300 border-rose-300 bg-rose-300/15",
    },
  ],
  [
    {
      id: "r3-pascal",
      label: "Horloge Universelle",
      shortLabel: "Horloge",
      family: "pascal",
      familyName: "MÉCANIQUE",
      sprite: "gear",
      accentClass: "text-amber-300 border-amber-300 bg-amber-300/15",
    },
    {
      id: "r3-eco",
      label: "Cité Autonome",
      shortLabel: "Éco-Cité",
      family: "eco",
      familyName: "ÉNERGIE",
      sprite: "sun",
      accentClass: "text-emerald-300 border-emerald-300 bg-emerald-300/15",
    },
    {
      id: "r3-quantum",
      label: "Propulseur Orbital",
      shortLabel: "Spatial",
      family: "quantum",
      familyName: "QUANTIQUE",
      sprite: "rocket",
      accentClass: "text-cyan-300 border-cyan-300 bg-cyan-300/15",
    },
    {
      id: "r3-chrono",
      label: "Archive du Futur",
      shortLabel: "Mémoire",
      family: "chrono",
      familyName: "CHRONO",
      sprite: "hourglass",
      accentClass: "text-rose-300 border-rose-300 bg-rose-300/15",
    },
  ],
];

const CHIP_STYLES: Record<number, string> = {
  10: "bg-emerald-600 border-2 border-emerald-200 text-white",
  25: "bg-rose-600 border-2 border-rose-200 text-white",
  50: "bg-amber-400 border-2 border-amber-100 text-[#1a1202]",
};

export function SlotMachine() {
  const { chips, isMuted, placeBet, awardChips } = useCasino();

  const [indices, setIndices] = useState<[number, number, number]>([0, 2, 1]);
  const [heldReel, setHeldReel] = useState<number | null>(null);
  const [canHold, setCanHold] = useState<boolean>(false);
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
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const toggleHold = (reelIndex: number) => {
    if (isSpinning || !canHold) return;
    casinoSound.play("click", isMuted);
    setHeldReel((prev) => (prev === reelIndex ? null : reelIndex));
  };

  const classifyCombination = (
    combo: [number, number, number]
  ): { tier: ResultTier; tierLabel: string; multiplier: number; code: string } => {
    const s1 = REEL_SYMBOLS[0][combo[0]];
    const s2 = REEL_SYMBOLS[1][combo[1]];
    const s3 = REEL_SYMBOLS[2][combo[2]];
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
        tierLabel: "◆ SYNERGIE DIRECTE (×1.5)",
        multiplier: 1.5,
        code,
      };
    }

    if (CYCLIC_ORDERS.has(familyChain)) {
      return {
        tier: "discovery",
        tierLabel: "✦ CYCLE ÉVOLUTIF (×1.2)",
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

    const s1 = REEL_SYMBOLS[0][playerIndices[0]];
    const s2 = REEL_SYMBOLS[1][playerIndices[1]];
    const s3 = REEL_SYMBOLS[2][playerIndices[2]];

    const r1 = REEL_SYMBOLS[0][rivalIndices[0]];
    const r2 = REEL_SYMBOLS[1][rivalIndices[1]];
    const r3 = REEL_SYMBOLS[2][rivalIndices[2]];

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
        ? `PROTOTYPE ULTIME : ${s3.label} × ${s1.label}`
        : pClass.tier === "synergy"
        ? `${s3.label} couplé à ${s2.shortLabel}`
        : pClass.tier === "discovery"
        ? `Cycle : ${s1.shortLabel} -> ${s2.shortLabel} -> ${s3.shortLabel}`
        : `Essai raté : ${s1.shortLabel} + ${s2.shortLabel}`;

    return {
      code: pClass.code,
      title,
      pitch:
        basePayout > 0
          ? `Couplage validé entre ${s1.label}, ${s2.label} et ${s3.label}.`
          : `Les étages ${s1.shortLabel}, ${s2.shortLabel} et ${s3.shortLabel} manquent de continuité.`,
      viability:
        pClass.tier === "jackpot"
          ? "98 % — RENDEMENT MAX"
          : pClass.tier === "synergy"
          ? "82 % — CIRCUIT STABLE"
          : pClass.tier === "discovery"
          ? "74 % — CYCLE COHÉRENT"
          : "41 % — COURT-CIRCUIT",
      rivalSummary: `${r1.shortLabel} × ${r2.shortLabel} -> ${r3.shortLabel}`,
      rivalTaunt:
        duelWinner === "player"
          ? "Automate de Méré : « Votre circuit pixel surclasse mon prototype ! »"
          : duelWinner === "rival"
          ? "Automate de Méré : « Mon assemblage l'emporte sur cette manche ! »"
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

    const betAccepted = placeBet(bet, `Borne Pixel (${bet} jetons)`);
    if (!betAccepted) return;

    setIsSpinning(true);
    setBlueprint(null);
    casinoSound.play("spin", isMuted);

    const targetIndices: [number, number, number] = [
      heldReel === 0
        ? indices[0]
        : Math.floor(Math.random() * REEL_SYMBOLS[0].length),
      heldReel === 1
        ? indices[1]
        : Math.floor(Math.random() * REEL_SYMBOLS[1].length),
      heldReel === 2
        ? indices[2]
        : Math.floor(Math.random() * REEL_SYMBOLS[2].length),
    ];

    const rivalIndices: [number, number, number] = [
      Math.floor(Math.random() * REEL_SYMBOLS[0].length),
      Math.floor(Math.random() * REEL_SYMBOLS[1].length),
      Math.floor(Math.random() * REEL_SYMBOLS[2].length),
    ];

    const usedHoldOnThisSpin = heldReel !== null;

    const tickInterval = window.setInterval(() => {
      setIndices((prev) => [
        heldReel === 0 ? prev[0] : (prev[0] + 1) % REEL_SYMBOLS[0].length,
        heldReel === 1 ? prev[1] : (prev[1] + 1) % REEL_SYMBOLS[1].length,
        heldReel === 2 ? prev[2] : (prev[2] + 1) % REEL_SYMBOLS[2].length,
      ]);
    }, 75);

    const stopTimer = window.setTimeout(() => {
      window.clearInterval(tickInterval);
      setIndices(targetIndices);
      setIsSpinning(false);

      setHeldReel(null);
      setCanHold(!usedHoldOnThisSpin);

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
        REEL_SYMBOLS[0][targetIndices[0]].label,
        REEL_SYMBOLS[1][targetIndices[1]].label,
        REEL_SYMBOLS[2][targetIndices[2]].label,
      ];
      const rivalLabels: [string, string, string] = [
        REEL_SYMBOLS[0][rivalIndices[0]].label,
        REEL_SYMBOLS[1][rivalIndices[1]].label,
        REEL_SYMBOLS[2][rivalIndices[2]].label,
      ];
      const rivalTier = classifyCombination(rivalIndices).tier;

      void enrichWithAi(result, playerLabels, rivalLabels, rivalTier);
    }, 1050);

    timersRef.current.push(stopTimer);
  };

  return (
    <div className="space-y-5 font-mono">
      {/* En-tête Borne Arcade */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="${styles.eyebrow}">
            ♠ BORNE ARCADE 8-BIT • CHANCE 50.0 % (32/64)
          </p>
          <h2 className="text-lg font-black uppercase tracking-tight text-amber-100 sm:text-xl">
            Machine à Sous des Inventions Pixel
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <div className="border-2 border-rose-400 bg-rose-950/80 px-3 py-1.5 text-rose-200 shadow-[3px_3px_0_#000]">
            DUEL IA : <span className="text-white">{duelScore.player}</span> -{" "}
            <span className="text-white">{duelScore.rival}</span>
          </div>

          <div className="border-2 border-amber-300 bg-amber-950/80 px-3 py-1.5 text-amber-200 shadow-[3px_3px_0_#000]">
            BREVETS :{" "}
            <span className="text-white">{discoveredCodes.length}</span>/64
          </div>
        </div>
      </div>

      {/* Châssis Pixel des 3 Rouleaux */}
      <div className="pixel-box bg-[#141008] p-4">
        {/* Barre supérieure façon enseigne lumineuse d'arcade */}
        <div className="mb-3 flex items-center justify-between border-2 border-amber-300/60 bg-black px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-300">
          <span>[ 777 PIXEL LAB ]</span>
          <span>50% WIN RATE</span>
          <span>[ PASCAL OS ]</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {([0, 1, 2] as const).map((reelIdx) => {
            const symbol = REEL_SYMBOLS[reelIdx][indices[reelIdx]];
            const isHeld = heldReel === reelIdx;
            const roleTitles = ["1. SOURCE", "2. MODULE", "3. SORTIE"];

            return (
              <div
                key={reelIdx}
                className={`reel-drum relative flex flex-col justify-between border-3 p-3.5 ${
                  isHeld
                    ? "border-amber-300 shadow-[4px_4px_0_#f3c64f]"
                    : "border-slate-600 shadow-[4px_4px_0_#000]"
                }`}
              >
                {/* Ligne de paiement centrale pixelisée */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-y-2 border-dashed border-amber-300/25 py-10"
                />

                <div className="flex items-center justify-between text-[10px] font-black uppercase text-amber-200">
                  <span>{roleTitles[reelIdx]}</span>
                  <span className="border border-amber-300/40 bg-black px-1.5 py-0.5 text-[9px]">
                    {symbol.familyName}
                  </span>
                </div>

                <div
                  className={`my-5 flex flex-col items-center text-center ${
                    isSpinning && !isHeld ? "opacity-70" : ""
                  }`}
                >
                  <div
                    className={`mb-2.5 flex h-16 w-16 items-center justify-center border-2 shadow-[3px_3px_0_#000] ${symbol.accentClass}`}
                  >
                    <PixelSprite sprite={symbol.sprite} />
                  </div>
                  <p className="text-xs font-black uppercase text-white">
                    {symbol.label}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSpinning || !canHold}
                  onClick={() => toggleHold(reelIdx)}
                  className={`w-full border-2 py-1.5 text-[11px] font-black uppercase tracking-wider shadow-[2px_2px_0_#000] ${
                    isHeld
                      ? "border-black bg-amber-300 text-[#1a1202]"
                      : canHold && !isSpinning
                      ? "border-amber-300 bg-amber-300/15 text-amber-100 hover:bg-amber-300/30"
                      : "cursor-not-allowed border-slate-700 bg-slate-900 text-slate-600"
                  }`}
                >
                  {isHeld ? "[ LOCKED ]" : "[ HOLD ]"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pupitre de mise Pixel */}
      <div className="pixel-box-dark flex flex-col justify-between gap-4 bg-[#072619] p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-black uppercase text-amber-200">
            INSÉRER JETON :
          </span>
          {([10, 25, 50] as const).map((amount) => (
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
        : "opacity-85 hover:opacity-100"
    }`}
  >
    <PixelChip amount={amount} size="md" selected={bet === amount} />
  </button>
))}
        </div>

        <button
          type="button"
          disabled={isSpinning || chips < bet}
          onClick={handleSpin}
          className={`button-primary gap-2 uppercase ${
            isSpinning || chips < bet ? "cursor-not-allowed opacity-50" : ""
          }`}
        >
          <span>
            {isSpinning
              ? ">>> TIRAGE EN COURS..."
              : chips < bet
              ? "JETONS INSUFFISANTS"
              : `► TIRER LE LEVIER (${bet})`}
          </span>
        </button>
      </div>

      {/* Boîte de dialogue RPG du Duel */}
      {blueprint && (
        <div
          className={`border-3 p-4 space-y-3 shadow-[5px_5px_0_#000] ${
            blueprint.tier === "jackpot"
              ? "border-amber-300 bg-amber-950/60"
              : blueprint.basePayout + blueprint.duelBonus > 0
              ? "border-emerald-400 bg-emerald-950/50"
              : "border-slate-500 bg-[#090d16]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-300/25 pb-2">
            <span
              className={`text-xs font-black uppercase ${
                blueprint.tier === "jackpot"
                  ? "text-amber-300"
                  : blueprint.basePayout + blueprint.duelBonus > 0
                  ? "text-emerald-300"
                  : "text-slate-400"
              }`}
            >
              {blueprint.tierLabel}
            </span>

            <div className="flex items-center gap-2">
              <span className="border border-amber-300/40 bg-black px-2 py-0.5 text-[10px] font-bold text-amber-200">
                {isGeneratingAi ? "IA..." : blueprint.aiSource}
              </span>
              {blueprint.basePayout + blueprint.duelBonus > 0 && (
                <span className="border-2 border-black bg-amber-300 px-2.5 py-0.5 text-xs font-black text-[#1a1202]">
                  +{blueprint.basePayout + blueprint.duelBonus} JETONS
                </span>
              )}
            </div>
          </div>

          <h3 className="text-sm font-black uppercase text-white">
            {blueprint.title}
          </h3>
          <p className="text-xs leading-relaxed text-slate-200">
            {blueprint.pitch}
          </p>

          <div className="grid gap-2.5 pt-1 text-xs sm:grid-cols-2">
            <div className="flex items-start gap-2.5 border-2 border-amber-300/40 bg-black/70 p-2.5 text-slate-200">
              <PixelAvatar variant="pascal" />
              <div>
                <p>{blueprint.croupierVerdict}</p>
                <p className="mt-1 text-[10px] font-bold text-amber-300">
                  DIAGNOSTIC : {blueprint.viability}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-2 border-rose-400/40 bg-black/70 p-2.5 text-slate-200">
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

      {/* Table des gains 50 % */}
      <div className="grid gap-2 text-[11px] text-slate-200 sm:grid-cols-3">
        <div className="border-2 border-amber-300/40 bg-black/60 px-3 py-2">
          <strong className="text-amber-300">3 FAMILLES :</strong> JACKPOT{" "}
          <span className="font-black text-white">×5</span> (6.25%)
        </div>
        <div className="border-2 border-emerald-400/40 bg-black/60 px-3 py-2">
          <strong className="text-emerald-300">2 ADJACENTES :</strong> SYNERGIE{" "}
          <span className="font-black text-white">×1.5</span> (37.5%)
        </div>
        <div className="border-2 border-cyan-400/40 bg-black/60 px-3 py-2">
          <strong className="text-cyan-300">CYCLE ORDONNÉ :</strong> PRIME{" "}
          <span className="font-black text-white">×1.2</span> (6.25%)
        </div>
      </div>
    </div>
  );
}