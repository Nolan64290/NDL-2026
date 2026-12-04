"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw, Volume2, VolumeX, Home, Sparkles } from "lucide-react";
import styles from "../styles.module.css";
import { casinoSound } from "./sound";

type StagePhase = "intro" | "shatter" | "pachinko" | "result";

type Ball = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  active: boolean;
  settledSlot: number | null;
  trail: Array<{ x: number; y: number }>;
};

type Peg = {
  x: number;
  y: number;
  radius: number;
  litTimer: number;
  kind: "pin" | "bumper";
};

type SparkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
};

type SlotBucket = {
  index: number;
  label: string;
  value: number;
  color: string;
  glowTimer: number;
};

// Matrices Pixel Art 5x7 pour former le « 404 » géant au centre
const DIGIT_4 = [
  [1, 0, 0, 1, 0],
  [1, 0, 0, 1, 0],
  [1, 0, 0, 1, 0],
  [1, 1, 1, 1, 1],
  [0, 0, 0, 1, 0],
  [0, 0, 0, 1, 0],
  [0, 0, 0, 1, 0],
];

const DIGIT_0 = [
  [0, 1, 1, 1, 0],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [1, 0, 0, 0, 1],
  [0, 1, 1, 1, 0],
];

const SLOT_CONFIGS: Array<{ label: string; value: number; color: string }> = [
  { label: "25", value: 25, color: "#a855f7" },
  { label: "50", value: 50, color: "#f43f5e" },
  { label: "100", value: 100, color: "#eab308" },
  { label: "250 ★", value: 250, color: "#10b981" },
  { label: "100", value: 100, color: "#eab308" },
  { label: "50", value: 50, color: "#f43f5e" },
  { label: "25", value: 25, color: "#a855f7" },
];

const CANVAS_W = 640;
const CANVAS_H = 520;
const GRAVITY = 0.24;
const RESTITUTION = 0.68;

function build404Balls(): Ball[] {
  const digits = [DIGIT_4, DIGIT_0, DIGIT_4];
  const cellSize = 15;
  const digitGap = 28;
  const digitW = 5 * cellSize;
  const totalW = digits.length * digitW + (digits.length - 1) * digitGap;
  const startX = (CANVAS_W - totalW) / 2 + cellSize / 2;
  const startY = 58;

  const balls: Ball[] = [];
  let id = 0;

  digits.forEach((matrix, dIdx) => {
    const offsetX = startX + dIdx * (digitW + digitGap);
    matrix.forEach((row, rIdx) => {
      row.forEach((cell, cIdx) => {
        if (cell === 1) {
          balls.push({
            id: id++,
            x: offsetX + cIdx * cellSize,
            y: startY + rIdx * cellSize,
            vx: (Math.random() - 0.5) * 2.2,
            vy: -0.6 - Math.random() * 1.4,
            radius: 6.2,
            active: true,
            settledSlot: null,
            trail: [],
          });
        }
      });
    });
  });

  return balls;
}

function buildPachinkoPegs(): Peg[] {
  const pegs: Peg[] = [];
  const rows = 6;
  const topY = 205;
  const rowSpacing = 38;
  const marginX = 56;
  const usableW = CANVAS_W - marginX * 2;

  for (let r = 0; r < rows; r++) {
    const isOffset = r % 2 === 1;
    const cols = isOffset ? 8 : 9;
    const stepX = usableW / (cols - 1);
    for (let c = 0; c < cols; c++) {
      const isBumper = (r === 2 || r === 4) && (c === 2 || c === cols - 3);
      pegs.push({
        x: marginX + c * stepX,
        y: topY + r * rowSpacing,
        radius: isBumper ? 11 : 5,
        litTimer: 0,
        kind: isBumper ? "bumper" : "pin",
      });
    }
  }

  return pegs;
}

export function Pachinko404() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const soundCooldownRef = useRef<number>(0);

  const [phase, setPhase] = useState<StagePhase>("intro");
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [runKey, setRunKey] = useState<number>(0);

  // Compteur purement local et décoratif (jamais connecté au portefeuille)
  const [rawMissedCredits, setRawMissedCredits] = useState<number>(0);
  const [displayedCredits, setDisplayedCredits] = useState<number>(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(media.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, []);

  // Animation de défilement rapide du compteur LED de crédits fictifs
  useEffect(() => {
    if (displayedCredits === rawMissedCredits) return;
    const diff = rawMissedCredits - displayedCredits;
    const step = diff > 0 ? Math.max(1, Math.ceil(diff / 8)) : diff;
    const timer = window.setTimeout(() => {
      setDisplayedCredits((prev) => prev + step);
    }, 24);
    return () => window.clearTimeout(timer);
  }, [displayedCredits, rawMissedCredits]);

  const handleReplay = useCallback(() => {
    casinoSound.play("click", isMuted);
    setRawMissedCredits(0);
    setDisplayedCredits(0);
    setPhase("intro");
    setRunKey((prev) => prev + 1);
  }, [isMuted]);

  const handleRetry = useCallback(() => {
    casinoSound.play("click", isMuted);
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      handleReplay();
    }
  }, [handleReplay, isMuted, router]);

  useEffect(() => {
    // Fallback accessible si l'utilisateur désactive les animations système
    if (reducedMotion) {
      setRawMissedCredits(1450);
      setDisplayedCredits(1450);
      setPhase("result");
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const balls = build404Balls();
    const pegs = buildPachinkoPegs();
    const sparks: SparkParticle[] = [];
    const buckets: SlotBucket[] = SLOT_CONFIGS.map((cfg, index) => ({
      index,
      label: cfg.label,
      value: cfg.value,
      color: cfg.color,
      glowTimer: 0,
    }));

    const bucketW = (CANVAS_W - 48) / buckets.length;
    const bucketTopY = CANVAS_H - 66;

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: Math.random() > 0.5 ? 3 : 2,
          color,
          alpha: 1,
          decay: 0.03 + Math.random() * 0.03,
        });
      }
    };

    const startTime = performance.now();
    let currentPhase: StagePhase = "intro";
    let shatterTriggered = false;
    let boardAlpha = 0;
    let accumulatedScore = 0;
    let resultLocked = false;

    const drawGoldBall = (x: number, y: number, r: number, pulse = 0) => {
      ctx.save();
      if (pulse > 0) {
        ctx.shadowColor = "#facc15";
        ctx.shadowBlur = 12 * pulse;
      }
      const grad = ctx.createRadialGradient(
        x - r * 0.35,
        y - r * 0.35,
        r * 0.15,
        x,
        y,
        r
      );
      grad.addColorStop(0, "#fef9c3");
      grad.addColorStop(0.45, "#facc15");
      grad.addColorStop(0.85, "#b45309");
      grad.addColorStop(1, "#451a03");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Reflet spéculaire pixelisé
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x - r * 0.45), Math.round(y - r * 0.45), 2, 2);
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;

      // Transitions d'étapes fluides
      if (elapsed < 1300) {
        if (currentPhase !== "intro") {
          currentPhase = "intro";
          setPhase("intro");
        }
      } else if (elapsed < 2100) {
        if (currentPhase !== "shatter") {
          currentPhase = "shatter";
          setPhase("shatter");
        }
        if (!shatterTriggered) {
          shatterTriggered = true;
          casinoSound.play("spin", isMuted);
          balls.forEach((b) => {
            spawnSparks(b.x, b.y, "#fde047", 3);
          });
        }
        boardAlpha = Math.min(1, (elapsed - 1300) / 750);
      } else if (!resultLocked) {
        if (currentPhase !== "pachinko") {
          currentPhase = "pachinko";
          setPhase("pachinko");
        }
        boardAlpha = 1;
      }

      // 1. Fond noir profond & grille arcade subtile
      ctx.fillStyle = "#060811";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.strokeStyle = "rgba(168, 85, 247, 0.08)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < CANVAS_W; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, CANVAS_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < CANVAS_H; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(CANVAS_W, gy);
        ctx.stroke();
      }

      // 2. Plateau de Pachinko (apparition progressive à l'étape 3)
      if (boardAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = boardAlpha;

        // Rails latéraux dorés
        ctx.strokeStyle = "#f3c64f";
        ctx.lineWidth = 3;
        ctx.strokeRect(20, 16, CANVAS_W - 40, CANVAS_H - 28);

        // Déflecteurs supérieurs inclinés pour guider les billes vers le centre
        ctx.fillStyle = "#1e1b4b";
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(22, 165);
        ctx.lineTo(68, 200);
        ctx.lineTo(22, 200);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(CANVAS_W - 22, 165);
        ctx.lineTo(CANVAS_W - 68, 200);
        ctx.lineTo(CANVAS_W - 22, 200);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Clous et bumpers néon
        pegs.forEach((peg) => {
          if (peg.litTimer > 0) peg.litTimer = Math.max(0, peg.litTimer - 0.06);

          ctx.save();
          if (peg.kind === "bumper") {
            ctx.shadowColor = peg.litTimer > 0 ? "#f43f5e" : "#a855f7";
            ctx.shadowBlur = peg.litTimer > 0 ? 18 : 8;
            ctx.fillStyle = peg.litTimer > 0 ? "#fda4af" : "#7e22ce";
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(peg.x, peg.y, peg.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = peg.litTimer > 0 ? "#fef08a" : "#94a3b8";
            ctx.beginPath();
            ctx.arc(peg.x, peg.y, peg.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });

        // Compartiments de réception en bas
        buckets.forEach((bucket, idx) => {
          if (bucket.glowTimer > 0) {
            bucket.glowTimer = Math.max(0, bucket.glowTimer - 0.04);
          }
          const bx = 24 + idx * bucketW;
          ctx.save();
          ctx.fillStyle =
            bucket.glowTimer > 0
              ? "rgba(250, 204, 21, 0.35)"
              : "rgba(15, 23, 42, 0.88)";
          ctx.strokeStyle = bucket.glowTimer > 0 ? "#fef08a" : bucket.color;
          ctx.lineWidth = 2;
          ctx.fillRect(bx + 2, bucketTopY, bucketW - 4, 52);
          ctx.strokeRect(bx + 2, bucketTopY, bucketW - 4, 52);

          ctx.fillStyle = bucket.glowTimer > 0 ? "#ffffff" : "#fde68a";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "center";
          ctx.fillText(bucket.label, bx + bucketW / 2, bucketTopY + 24);
          ctx.fillStyle = "#94a3b8";
          ctx.font = "9px monospace";
          ctx.fillText("CRÉDITS", bx + bucketW / 2, bucketTopY + 39);
          ctx.restore();
        });

        ctx.restore();
      }

      // 3. Mise à jour & rendu des billes (404 -> chute Pachinko)
      let activeCount = 0;

      balls.forEach((ball) => {
        if (!ball.active) return;
        activeCount++;

        if (currentPhase === "intro") {
          // Étape 1 : Scintillement lumineux du chiffre 404 géant
          const pulse = 0.55 + 0.45 * Math.sin(elapsed * 0.008 + ball.id * 0.3);
          const jitterX = Math.sin(elapsed * 0.015 + ball.id) * 0.6;
          drawGoldBall(ball.x + jitterX, ball.y, ball.radius + 0.6, pulse);
          return;
        }

        // Étapes 2 & 3 : Gravité, traînée lumineuse et rebonds réalistes
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 5) ball.trail.shift();

        ball.vy += GRAVITY;
        ball.vx *= 0.995;
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Rebonds sur les parois latérales
        if (ball.x - ball.radius < 24) {
          ball.x = 24 + ball.radius;
          ball.vx = Math.abs(ball.vx) * RESTITUTION;
        } else if (ball.x + ball.radius > CANVAS_W - 24) {
          ball.x = CANVAS_W - 24 - ball.radius;
          ball.vx = -Math.abs(ball.vx) * RESTITUTION;
        }

        // Collisions avec les clous et bumpers
        for (const peg of pegs) {
          const dx = ball.x - peg.x;
          const dy = ball.y - peg.y;
          const dist = Math.hypot(dx, dy);
          const minDist = ball.radius + peg.radius;

          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = peg.x + nx * (minDist + 0.5);
            ball.y = peg.y + ny * (minDist + 0.5);

            const dot = ball.vx * nx + ball.vy * ny;
            const bounceBoost = peg.kind === "bumper" ? 1.18 : RESTITUTION;
            ball.vx =
              (ball.vx - 2 * dot * nx) * bounceBoost +
              (Math.random() - 0.5) * 0.65;
            ball.vy = (ball.vy - 2 * dot * ny) * bounceBoost;

            peg.litTimer = 1;
            spawnSparks(
              peg.x + nx * peg.radius,
              peg.y + ny * peg.radius,
              peg.kind === "bumper" ? "#f43f5e" : "#fde047",
              peg.kind === "bumper" ? 6 : 3
            );

            if (now - soundCooldownRef.current > 65) {
              soundCooldownRef.current = now;
              casinoSound.play("chip", isMuted);
            }
          }
        }

        // Arrivée dans un compartiment en bas (Étape 4)
        if (ball.y + ball.radius >= bucketTopY + 8) {
          ball.active = false;
          const slotIdx = Math.min(
            buckets.length - 1,
            Math.max(0, Math.floor((ball.x - 24) / bucketW))
          );
          ball.settledSlot = slotIdx;
          const targetBucket = buckets[slotIdx];
          targetBucket.glowTimer = 1;

          accumulatedScore += targetBucket.value;
          setRawMissedCredits(accumulatedScore);
          spawnSparks(ball.x, bucketTopY, "#10b981", 8);

          if (now - soundCooldownRef.current > 70) {
            soundCooldownRef.current = now;
            casinoSound.play("click", isMuted);
          }
          return;
        }

        // Dessin de la traînée dorée
        ball.trail.forEach((pt, idx) => {
          ctx.fillStyle = `rgba(250, 204, 21, ${(idx + 1) * 0.07})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        });

        drawGoldBall(ball.x, ball.y, ball.radius, 0.4);
      });

      // 4. Particules d'explosion pixelisées
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.08;
        sp.alpha -= sp.decay;
        if (sp.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.alpha;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }

      // Fin de chute : toutes les billes ont atteint un compartiment
      if (currentPhase !== "intro" && activeCount === 0 && !resultLocked) {
        resultLocked = true;
        currentPhase = "result";
        setPhase("result");
        casinoSound.play("win", isMuted);
      }

      rafRef.current = window.requestAnimationFrame(renderFrame);
    };

    rafRef.current = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isMuted, reducedMotion, runKey]);

  return (
    <main className="min-h-screen bg-[#04050a] px-3 py-6 font-mono text-white sm:px-6 sm:py-10">
      <div
        className={`${styles.slotCabinet} mx-auto max-w-4xl overflow-hidden rounded-2xl`}
      >
        {/* =======================================================
            FRONTON ARCADE LUMINEUX (MARQUEE CASINO 16-BIT)
           ======================================================= */}
        <header className={`${styles.slotCrown} px-4 py-4 sm:px-6`}>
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
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
                ♦ ERREUR DE NAVIGATION • SALLE PACHINKO 404 ♦
              </p>
              <h1 className="mt-0.5 text-lg font-black uppercase tracking-wider text-amber-300 drop-shadow-[2px_2px_0_#000] sm:text-2xl">
                PACHINKO DES OCCASIONS MANQUÉES
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? "Activer les effets sonores" : "Couper le son"}
                className="flex items-center gap-1.5 rounded-lg border-2 border-amber-300/70 bg-black/80 px-2.5 py-1.5 text-[11px] font-black text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/15"
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isMuted ? "SON OFF" : "SON ON"}</span>
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="flex items-center gap-1.5 rounded-lg border-2 border-violet-400/80 bg-violet-950/80 px-2.5 py-1.5 text-[11px] font-black text-violet-100 transition hover:border-amber-300 hover:text-amber-200"
              >
                <RotateCcw size={13} />
                <span>REJOUER</span>
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs font-bold text-amber-100/90 sm:text-sm">
            &gt; Oups ! Tu as perdu ton chemin... Regarde ton 404 tomber dans le Pachinko !
          </p>
        </header>

        {/* =======================================================
            SCÈNE PACHINKO INTERACTIVE + COMPTEUR LED
           ======================================================= */}
        <div className="space-y-5 p-4 sm:p-6">
          {/* Afficheur LED supérieur */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`${styles.ledDisplay} rounded-xl p-3 text-center`}>
              <span className="block text-[10px] font-black uppercase tracking-widest text-violet-300">
                STATUT DE LA BORNE
              </span>
              <span className="mt-1 block text-xs font-black uppercase text-amber-200 sm:text-sm">
                {phase === "intro" && "404 DÉTECTÉ — INITIALISATION..."}
                {phase === "shatter" && "FRAGMENTATION EN BILLES D'OR !"}
                {phase === "pachinko" && "CHUTE EN COURS DANS LE PACHINKO..."}
                {phase === "result" && "TIRAGE TERMINÉ — OPPORTUNITÉ RATÉE"}
              </span>
            </div>

            <div
              className={`${styles.ledDisplay} rounded-xl p-3 text-center ${
                phase === "result"
                  ? "border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.45)]"
                  : ""
              }`}
            >
              <span className="block text-[10px] font-black uppercase tracking-widest text-amber-300">
                GAINS MANQUÉS (FICTIFS)
              </span>
              <span className="mt-0.5 block text-xl font-black tracking-wider text-amber-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.85)] sm:text-2xl">
                {String(displayedCredits).padStart(4, "0")} CRÉDITS
              </span>
            </div>
          </div>

          {/* Plateau Canvas 2D Responsive */}
          <div className="relative overflow-hidden rounded-xl border-4 border-amber-400 bg-[#05070e] shadow-[inset_0_0_28px_rgba(0,0,0,0.95),0_0_25px_rgba(168,85,247,0.25)]">
            {reducedMotion ? (
              <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-5xl font-black tracking-widest text-amber-300 drop-shadow-[3px_3px_0_#000]">
                  404
                </p>
                <p className="text-xs text-slate-300">
                  Oups ! Tu as perdu ton chemin... (Mode animations réduites actif)
                </p>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                aria-label="Animation Pachinko transformant le chiffre 404 en billes dorées"
                className="mx-auto block h-auto w-full max-w-[640px]"
              />
            )}
          </div>

          {/* =======================================================
              PANNEAU DE RÉSULTAT FINAL (« DOMMAGE ! »)
             ======================================================= */}
          {phase === "result" && (
            <section
              aria-live="polite"
              className="space-y-4 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-rose-950/85 via-[#140d29] to-amber-950/85 p-5 text-center shadow-[0_0_30px_rgba(250,204,21,0.3)]"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/70 bg-rose-950/90 px-3 py-1 text-xs font-black uppercase tracking-widest text-rose-200">
                <Sparkles size={14} className="text-amber-300" />
                <span>DOMMAGE !</span>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-200 sm:text-sm">
                  Tu aurais pu gagner :
                </p>
                <p className="text-3xl font-black tracking-wider text-amber-300 drop-shadow-[0_0_16px_rgba(250,204,21,0.95)] sm:text-4xl">
                  [{displayedCredits} CRÉDITS]
                </p>
              </div>

              <p className="mx-auto max-w-lg rounded-lg border border-amber-300/35 bg-black/75 px-3 py-2 text-[11px] font-bold text-amber-100/90">
                Ces crédits sont fictifs et ne seront pas ajoutés à ton portefeuille.
              </p>

              {/* Boutons de navigation style machine à sous */}
              <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                <Link
                  href="/"
                  onClick={() => casinoSound.play("click", isMuted)}
                  className={`${styles.spinArcadeButton} inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-xs font-black uppercase tracking-wider text-white sm:w-auto sm:text-sm`}
                >
                  <Home size={16} />
                  <span>RETOURNER À L&apos;ACCUEIL</span>
                </Link>

                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-amber-300 bg-slate-900/95 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-amber-200 shadow-[0_0_15px_rgba(250,204,21,0.25)] transition hover:bg-amber-400/20 hover:text-white hover:shadow-[0_0_22px_rgba(250,204,21,0.55)] sm:w-auto sm:text-sm"
                >
                  <RotateCcw size={16} />
                  <span>RÉESSAYER</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}