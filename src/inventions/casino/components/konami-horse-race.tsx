"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Zap, Trophy, X, Volume2, VolumeX } from "lucide-react";
import styles from "../styles.module.css";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";

const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

type RaceStage = "boot" | "countdown" | "racing" | "overtake" | "defeat";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
};

type PenaltyReceipt = {
  initialBalance: number;
  penalty: number;
  remainingBalance: number;
};

const CANVAS_W = 720;
const CANVAS_H = 340;
const START_X = 76;
const FINISH_X = 656;
const TRACK_LEN = FINISH_X - START_X;

function normalizeKey(key: string): string {
  if (key.length === 1) return key.toLowerCase();
  return key;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Dessine un cheval en Pixel Art 16-bit avec animation de galop sur 2 temps.
 */
function drawPixelHorse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stepPhase: number,
  variant: "player" | "fisque",
  turboActive: boolean
) {
  const px = 4; // taille d'un "pixel" 16-bit
  const gallopOffsetY = Math.sin(stepPhase * Math.PI * 2) * 3;
  const legSwing = Math.sin(stepPhase * Math.PI * 2);

  const ox = Math.round(x - 24);
  const oy = Math.round(y - 22 + gallopOffsetY);

  const bodyColor = variant === "player" ? "#38bdf8" : "#f43f5e";
  const maneColor = variant === "player" ? "#fef08a" : "#facc15";
  const saddleColor = variant === "player" ? "#1d4ed8" : "#111827";

  ctx.save();

  // Aura néon turbo pour LE FISQUÉ lors du dépassement truqué
  if (turboActive) {
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 18;
  }

  // Ombre au sol
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(ox + px, Math.round(y + 12), px * 9, px);

  // Queue
  ctx.fillStyle = maneColor;
  ctx.fillRect(ox, oy + px * 2, px * 2, px * 3);

  // Corps
  ctx.fillStyle = bodyColor;
  ctx.fillRect(ox + px * 2, oy + px * 2, px * 6, px * 3);

  // Selle / Casque du Jockey
  ctx.fillStyle = saddleColor;
  ctx.fillRect(ox + px * 4, oy + px, px * 2, px * 2);
  ctx.fillStyle = variant === "player" ? "#ffffff" : "#fde047";
  ctx.fillRect(ox + px * 4, oy, px * 2, px);

  // Cou & Tête
  ctx.fillStyle = bodyColor;
  ctx.fillRect(ox + px * 7, oy + px, px * 2, px * 3);
  ctx.fillRect(ox + px * 8, oy, px * 3, px * 2);

  // Crinière
  ctx.fillStyle = maneColor;
  ctx.fillRect(ox + px * 6, oy + px, px, px * 2);

  // Œil (rouge incandescent pour LE FISQUÉ)
  ctx.fillStyle = variant === "fisque" ? "#fef08a" : "#0f172a";
  ctx.fillRect(ox + px * 9, oy + 1, 3, 3);

  // Lunettes noires "BANQUIER" sur LE FISQUÉ
  if (variant === "fisque") {
    ctx.fillStyle = "#000000";
    ctx.fillRect(ox + px * 8 + 2, oy + 1, px * 2, 3);
  }

  // Pattes animées au galop
  ctx.fillStyle = bodyColor;
  const frontShift = Math.round(legSwing * 4);
  const backShift = Math.round(-legSwing * 4);
  ctx.fillRect(ox + px * 2 + backShift, oy + px * 5, px, px * 3);
  ctx.fillRect(ox + px * 3 - backShift, oy + px * 5, px, px * 3);
  ctx.fillRect(ox + px * 6 + frontShift, oy + px * 5, px, px * 3);
  ctx.fillRect(ox + px * 7 - frontShift, oy + px * 5, px, px * 3);

  ctx.restore();
}

export function KonamiHorseRace() {
  const { chips, isMuted, toggleMute, placeBet } = useCasino();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [stage, setStage] = useState<RaceStage>("boot");
  const [countdown, setCountdown] = useState<number>(3);
  const [spaceCount, setSpaceCount] = useState<number>(0);
  const [playerProgress, setPlayerProgress] = useState<number>(0);
  const [fisqueProgress, setFisqueProgress] = useState<number>(0);
  const [revealStep, setRevealStep] = useState<number>(0);
  const [receipt, setReceipt] = useState<PenaltyReceipt | null>(null);

  const konamiIndexRef = useRef<number>(0);
  const isOpenRef = useRef<boolean>(false);
  const stageRef = useRef<RaceStage>("boot");
  const playerProgRef = useRef<number>(0);
  const fisqueProgRef = useRef<number>(0);
  const playerStepRef = useRef<number>(0);
  const fisqueStepRef = useRef<number>(0);
  const roundIdRef = useRef<string>("");
  const penaltyAppliedRef = useRef<boolean>(false);
  const chipsSnapshotRef = useRef<number>(chips);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  isOpenRef.current = isOpen;
  stageRef.current = stage;
  chipsSnapshotRef.current = chips;

  const spawnDust = useCallback((x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y: y + (Math.random() - 0.5) * 10,
        vx: -1.5 - Math.random() * 3,
        vy: -0.5 - Math.random() * 2,
        size: Math.random() > 0.5 ? 4 : 3,
        color,
        alpha: 1,
      });
    }
  }, []);

  const launchSecretMiniGame = useCallback(() => {
    if (isOpenRef.current) return;

    roundIdRef.current = `konami-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    penaltyAppliedRef.current = false;
    playerProgRef.current = 0;
    fisqueProgRef.current = 0;
    playerStepRef.current = 0;
    fisqueStepRef.current = 0;
    particlesRef.current = [];

    setSpaceCount(0);
    setPlayerProgress(0);
    setFisqueProgress(0);
    setRevealStep(0);
    setReceipt(null);
    setCountdown(3);
    setStage("boot");
    setIsOpen(true);

    casinoSound.play("win", isMuted);
  }, [isMuted]);

  // 1. Écouteur global du Konami Code + contrôle barre espace pendant la course
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Pendant le mini-jeu : bloquer les raccourcis conflictuels (scroll Espace, flèches, Échap)
      if (isOpenRef.current) {
        if (
          e.code === "Space" ||
          e.key === " " ||
          e.key.startsWith("Arrow")
        ) {
          e.preventDefault();
          e.stopPropagation();
        }

        if (
          (e.code === "Space" || e.key === " ") &&
          !e.repeat &&
          (stageRef.current === "racing" || stageRef.current === "overtake")
        ) {
          setSpaceCount((c) => c + 1);
          // Avancée généreuse au début pour donner l'illusion de gagner, puis rendement décroissant près du but
          const resistance = playerProgRef.current > 0.78 ? 0.011 : 0.024;
          playerProgRef.current = Math.min(0.955, playerProgRef.current + resistance);
          playerStepRef.current += 0.35;
          setPlayerProgress(playerProgRef.current);

          const horseX = START_X + playerProgRef.current * TRACK_LEN;
          spawnDust(horseX - 18, 175, "#38bdf8", 4);
          casinoSound.play("click", isMuted);
        }
        return;
      }

      // Hors mini-jeu : ignorer toute frappe dans un champ texte
      if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const pressed = normalizeKey(e.key);
      const expected = KONAMI_SEQUENCE[konamiIndexRef.current];

      if (pressed === expected) {
        konamiIndexRef.current += 1;
        if (konamiIndexRef.current === KONAMI_SEQUENCE.length) {
          konamiIndexRef.current = 0;
          launchSecretMiniGame();
        }
      } else {
        konamiIndexRef.current = pressed === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isMuted, launchSecretMiniGame, spawnDust]);

  // Action tactile mobile / clic sur le bouton de galop
  const handleTapGallop = () => {
    if (stage !== "racing" && stage !== "overtake") return;
    setSpaceCount((c) => c + 1);
    const resistance = playerProgRef.current > 0.78 ? 0.011 : 0.024;
    playerProgRef.current = Math.min(0.955, playerProgRef.current + resistance);
    playerStepRef.current += 0.35;
    setPlayerProgress(playerProgRef.current);

    const horseX = START_X + playerProgRef.current * TRACK_LEN;
    spawnDust(horseX - 18, 175, "#38bdf8", 4);
    casinoSound.play("click", isMuted);
  };

  // 2. Séquence d'ouverture arcade (boot -> compte à rebours -> départ)
  useEffect(() => {
    if (!isOpen) return;

    if (stage === "boot") {
      const t = window.setTimeout(() => {
        setStage("countdown");
        casinoSound.play("chip", isMuted);
      }, 950);
      return () => window.clearTimeout(t);
    }

    if (stage === "countdown") {
      if (countdown > 1) {
        const t = window.setTimeout(() => {
          setCountdown((c) => c - 1);
          casinoSound.play("chip", isMuted);
        }, 650);
        return () => window.clearTimeout(t);
      } else {
        const t = window.setTimeout(() => {
          setStage("racing");
          casinoSound.play("spin", isMuted);
        }, 650);
        return () => window.clearTimeout(t);
      }
    }
  }, [countdown, isMuted, isOpen, stage]);

  // 3. Application unique et sécurisée de la pénalité de 67 % à la défaite
  const applyRiggedPenalty = useCallback(async () => {
    if (penaltyAppliedRef.current) return;
    penaltyAppliedRef.current = true;

    const currentBalance = Math.max(0, Math.floor(chipsSnapshotRef.current));
    const currentRoundId = roundIdRef.current;

    try {
      const res = await fetch("/api/casino-penalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roundId: currentRoundId,
          clientBalance: currentBalance,
        }),
      });

      const data = (await res.json()) as {
        alreadyApplied?: boolean;
        initialBalance?: number;
        penalty?: number;
        remainingBalance?: number;
      };

      const verifiedPenalty = Math.min(
        currentBalance,
        Math.max(0, Math.floor(data.penalty ?? Math.floor(currentBalance * 0.67)))
      );

      if (!data.alreadyApplied && verifiedPenalty > 0) {
        placeBet(
          verifiedPenalty,
          `TAXE DU FISQUÉ — Derby Truqué (-67% : -${verifiedPenalty} jetons)`
        );
      }

      setReceipt({
        initialBalance: currentBalance,
        penalty: verifiedPenalty,
        remainingBalance: Math.max(0, currentBalance - verifiedPenalty),
      });
    } catch {
      const fallbackPenalty = Math.floor(currentBalance * 0.67);
      if (fallbackPenalty > 0) {
        placeBet(
          fallbackPenalty,
          `TAXE DU FISQUÉ — Derby Truqué (-67% : -${fallbackPenalty} jetons)`
        );
      }
      setReceipt({
        initialBalance: currentBalance,
        penalty: fallbackPenalty,
        remainingBalance: Math.max(0, currentBalance - fallbackPenalty),
      });
    }
  }, [placeBet]);

  // Révélation progressive de l'écran de défaite
  useEffect(() => {
    if (!isOpen || stage !== "defeat") return;
    void applyRiggedPenalty();

    const t1 = window.setTimeout(() => setRevealStep(1), 350);
    const t2 = window.setTimeout(() => setRevealStep(2), 1150);
    const t3 = window.setTimeout(() => setRevealStep(3), 2050);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [applyRiggedPenalty, isOpen, stage]);

  // 4. Boucle Canvas 60 FPS : Hippodrome 16-bit + Logique Truquée
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const curStage = stageRef.current;

      // Mise à jour de la course truquée
      if (curStage === "racing" || curStage === "overtake") {
        const pProg = playerProgRef.current;
        const fProg = fisqueProgRef.current;

        // Phase 1 : Le Fisqué laisse croire au joueur qu'il domine (vitesse modérée au début)
        // Phase 2 : Dès que le joueur dépasse 62 % OU que le Fisqué approche de la fin, turbo imparable !
        const triggerTurbo = pProg >= 0.62 || fProg >= 0.68;

        if (triggerTurbo && curStage === "racing") {
          stageRef.current = "overtake";
          setStage("overtake");
          casinoSound.play("spin", isMuted);
        }

        let fisqueSpeed = 0.085;
        if (triggerTurbo) {
          // Calcule une vitesse qui garantit de rattraper et dépasser le joueur avant 1.0
          const leadGap = Math.max(0.08, pProg - fProg + 0.07);
          fisqueSpeed = Math.max(0.26, leadGap * 1.45);
        }

        fisqueProgRef.current = Math.min(1, fProg + fisqueSpeed * dt);
        fisqueStepRef.current += dt * (triggerTurbo ? 8 : 3.2);
        setFisqueProgress(fisqueProgRef.current);

        if (triggerTurbo && Math.random() > 0.35) {
          const fx = START_X + fisqueProgRef.current * TRACK_LEN;
          spawnDust(fx - 20, 260, "#f43f5e", 2);
        }

        // Le Fisqué franchit toujours la ligne d'arrivée en premier
        if (fisqueProgRef.current >= 1) {
          stageRef.current = "defeat";
          setStage("defeat");
        }
      } else if (curStage === "defeat") {
        // Célébration dansante du cheval du Fisqué
        fisqueStepRef.current += dt * 5;
      }

      // --- RENDU VISUEL PIXEL ART 16-BIT ---
      ctx.fillStyle = "#070913";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 1. Tribunes néon et spectateurs Pixel Art animés en haut
      ctx.fillStyle = "#13172b";
      ctx.fillRect(0, 0, CANVAS_W, 118);

      // Toit arcade doré des tribunes
      ctx.fillStyle = "#f3c64f";
      ctx.fillRect(0, 14, CANVAS_W, 4);
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(0, 114, CANVAS_W, 4);

      const excitement =
        curStage === "overtake" || curStage === "defeat"
          ? 12
          : playerProgRef.current > 0.3
          ? 7
          : 2.5;

      const crowdColors = ["#facc15", "#38bdf8", "#f43f5e", "#a855f7", "#34d399"];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 34; col++) {
          const sx = 14 + col * 21 + (row % 2) * 8;
          const jump = Math.abs(Math.sin(now * 0.008 + col * 0.7 + row)) * excitement;
          const sy = 36 + row * 24 - jump;

          // Tête & buste spectateur pixel
          ctx.fillStyle = crowdColors[(col + row) % crowdColors.length];
          ctx.fillRect(Math.round(sx), Math.round(sy), 8, 8);
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(Math.round(sx + 2), Math.round(sy - 5), 4, 4);
        }
      }

      // 2. Piste de course rétro à 2 couloirs
      ctx.fillStyle = "#1c120c";
      ctx.fillRect(0, 118, CANVAS_W, CANVAS_H - 118);

      // Bordures herbe néon
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(0, 118, CANVAS_W, 12);
      ctx.fillRect(0, CANVAS_H - 14, CANVAS_W, 14);

      // Séparation centrale des 2 couloirs
      ctx.fillStyle = "#facc15";
      for (let lx = 0; lx < CANVAS_W; lx += 28) {
        ctx.fillRect(lx, 218, 16, 4);
      }

      // Étiquettes des couloirs sur la piste
      ctx.font = "bold 11px monospace";
      ctx.fillStyle = "rgba(56, 189, 248, 0.5)";
      ctx.fillText("COULOIR 1 // LE JOUEUR", 92, 148);
      ctx.fillStyle = "rgba(244, 63, 94, 0.65)";
      ctx.fillText("COULOIR 2 // LE FISQUÉ (BANQUE)", 92, 238);

      // Ligne de départ (blanche)
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(START_X, 130, 4, CANVAS_H - 144);

      // Ligne d'arrivée damier noir & blanc
      const checkSize = 8;
      for (let cy = 130; cy < CANVAS_H - 14; cy += checkSize) {
        for (let cx = 0; cx < 16; cx += checkSize) {
          const isWhite = ((cy / checkSize + cx / checkSize) | 0) % 2 === 0;
          ctx.fillStyle = isWhite ? "#ffffff" : "#000000";
          ctx.fillRect(FINISH_X + cx, cy, checkSize, checkSize);
        }
      }

      // 3. Particules de poussière / étincelles néon
      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= dt * 2.2;
        if (p.alpha <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        ctx.restore();
      }

      // 4. Dessin des 2 chevaux
      const playerX = START_X + playerProgRef.current * TRACK_LEN;
      const fisqueX = START_X + fisqueProgRef.current * TRACK_LEN;

      drawPixelHorse(ctx, playerX, 180, playerStepRef.current, "player", false);
      drawPixelHorse(
        ctx,
        fisqueX,
        272,
        fisqueStepRef.current,
        "fisque",
        curStage === "overtake" || curStage === "defeat"
      );

      // Alerte dramatique sur le Canvas lors du dépassement truqué
      if (curStage === "overtake") {
        ctx.save();
        ctx.fillStyle = "rgba(244, 63, 94, 0.92)";
        ctx.fillRect(CANVAS_W / 2 - 175, 42, 350, 32);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.strokeRect(CANVAS_W / 2 - 175, 42, 350, 32);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText("⚠ ALERTE TURBO : LE FISQUÉ ACCÉLÈRE !", CANVAS_W / 2, 62);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isMuted, isOpen, spawnDust]);

  if (!isOpen) return null;

  const canClose = stage === "defeat" && revealStep >= 3;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mini-jeu secret Konami Code : Le Derby du Fisqué"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 font-mono text-white backdrop-blur-md sm:p-5"
    >
      <div
        className={`${styles.slotCabinet} relative w-full max-w-3xl overflow-hidden rounded-2xl border-4 border-amber-300 shadow-[0_0_55px_rgba(244,63,94,0.45)]`}
      >
        {/* Fronton Borne Arcade Secrète */}
        <div className={`${styles.slotCrown} flex items-center justify-between gap-2 px-4 py-3`}>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
              ★ EASTER EGG DÉBLOQUÉ • KONAMI CODE ★
            </p>
            <h2 className="text-base font-black uppercase tracking-wider text-white drop-shadow-[2px_2px_0_#000] sm:text-xl">
              LE DERBY DU FISQUÉ — GRAND PRIX DU CASINO
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Activer le son" : "Couper le son"}
              className="rounded-lg border-2 border-amber-300/70 bg-black p-1.5 text-amber-200 hover:border-amber-300"
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            {canClose && (
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer le mini-jeu secret"
                className="rounded-lg border-2 border-rose-400 bg-rose-950 px-2.5 py-1 text-xs font-black text-rose-100 hover:bg-rose-800"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Barres de progression + Compteur Espace */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className={`${styles.ledDisplay} rounded-lg p-2.5`}>
              <div className="flex items-center justify-between text-[10px] font-black text-sky-300">
                <span>LE JOUEUR</span>
                <span>{Math.round(playerProgress * 100)}%</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded bg-slate-900 border border-sky-400/50">
                <div
                  className="h-full bg-sky-400 transition-all duration-75"
                  style={{ width: `${Math.round(playerProgress * 100)}%` }}
                />
              </div>
            </div>

            <div className={`${styles.ledDisplay} rounded-lg p-2.5`}>
              <div className="flex items-center justify-between text-[10px] font-black text-rose-300">
                <span>LE FISQUÉ</span>
                <span>{Math.round(fisqueProgress * 100)}%</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded bg-slate-900 border border-rose-400/50">
                <div
                  className="h-full bg-rose-500 transition-all duration-75"
                  style={{ width: `${Math.round(fisqueProgress * 100)}%` }}
                />
              </div>
            </div>

            <div className={`${styles.ledDisplay} rounded-lg p-2.5 text-center`}>
              <span className="block text-[10px] font-black uppercase text-amber-300">
                FRAPPES ESPACE
              </span>
              <span className="mt-0.5 block text-xl font-black text-white">
                {String(spaceCount).padStart(3, "0")}
              </span>
            </div>
          </div>

          {/* Hippodrome Pixel Art 16-bit */}
          <div className="relative overflow-hidden rounded-xl border-4 border-amber-400 bg-[#05070e]">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="block h-auto w-full"
            />

            {/* Superposition Boot / Compte à rebours */}
            {(stage === "boot" || stage === "countdown") && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-4 text-center">
                {stage === "boot" ? (
                  <p className="animate-pulse text-lg font-black uppercase tracking-widest text-amber-300 sm:text-2xl">
                    INSERT COIN // DÉFI DU FISQUÉ !
                  </p>
                ) : (
                  <>
                    <p className="text-xs font-black uppercase tracking-widest text-amber-200">
                      PRÉPAREZ LA BARRE ESPACE !
                    </p>
                    <p className="mt-2 text-5xl font-black text-amber-300 drop-shadow-[3px_3px_0_#000]">
                      {countdown}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Écran de Défaite Révélant la Supercherie */}
            {stage === "defeat" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/88 p-4 text-center backdrop-blur-xs">
                {revealStep >= 1 && (
                  <p className="text-sm font-black uppercase tracking-widest text-rose-300 sm:text-base">
                    DOMMAGE...
                  </p>
                )}

                {revealStep >= 2 && (
                  <p className="mt-1 text-base font-black uppercase text-amber-200 sm:text-xl">
                    TU PENSAIS VRAIMENT POUVOIR GAGNER ?
                  </p>
                )}

                {revealStep >= 3 && (
                  <div className="mt-3 max-w-xl space-y-3">
                    <p className="rounded-lg border-2 border-rose-500 bg-rose-950/90 px-3 py-2 text-base font-black uppercase leading-snug text-amber-300 shadow-[0_0_25px_rgba(244,63,94,0.75)] sm:text-2xl">
                      LE JEU EST TRUQUÉ. LE FISQUÉ TE RATTRAPE TOUJOURS.
                    </p>

                    {receipt && (
                      <div className="rounded-xl border-2 border-amber-300 bg-[#0d101d] p-3 text-xs">
                        <div className="flex items-center justify-center gap-1.5 font-black uppercase text-rose-300">
                          <Trophy size={14} className="text-amber-300" />
                          <span>TAXE FISCALE DU CASINO (-67 %)</span>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded bg-black/70 p-1.5">
                            <span className="block text-[9px] text-slate-400">
                              SOLDE INITIAL
                            </span>
                            <span className="font-black text-white">
                              {receipt.initialBalance}
                            </span>
                          </div>
                          <div className="rounded border border-rose-500/60 bg-rose-950/60 p-1.5">
                            <span className="block text-[9px] text-rose-200">
                              MONTANT PERDU
                            </span>
                            <span className="font-black text-rose-300">
                              -{receipt.penalty}
                            </span>
                          </div>
                          <div className="rounded border border-emerald-500/50 bg-emerald-950/50 p-1.5">
                            <span className="block text-[9px] text-emerald-200">
                              SOLDE RESTANT
                            </span>
                            <span className="font-black text-emerald-300">
                              {receipt.remainingBalance}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className={`${styles.spinArcadeButton} mx-auto inline-flex items-center justify-center rounded-xl px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white sm:text-sm`}
                    >
                      ACCEPTER MON SORT &amp; RETOURNER AU SALON
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zone de commande : Indication Clavier + Bouton Tactile Mobile */}
          {(stage === "racing" || stage === "overtake") && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border-2 border-amber-300/60 bg-black/80 p-3 sm:flex-row">
              <p className="animate-pulse text-xs font-black uppercase text-amber-300">
                ⚡ MARTÈLE LA BARRE [ ESPACE ] POUR GALOPER PLUS VITE !
              </p>

              <button
                type="button"
                onClick={handleTapGallop}
                className={`${styles.spinArcadeButton} flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase tracking-wider text-white active:scale-95 sm:w-auto`}
              >
                <Zap size={16} />
                <span>GALOPER ! (ESPACE)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}