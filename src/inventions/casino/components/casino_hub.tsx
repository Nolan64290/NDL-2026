"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Coins, Volume2, VolumeX } from "lucide-react";

import styles from "../styles.module.css";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import { SlotMachine } from "./slot-machine";
import { RouletteGame } from "./roulette-game";
import { KonamiHorseRace } from "./konami-horse-race";
import { CasinoPromoPopups } from "./casino-promo-popups";
import { MinecraftAchievements } from "./minecraft-achievements";

type CasinoTab = "slots" | "roulette";

function PixelCoinIcon() {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <rect x="3" y="1" width="6" height="1" fill="#fef08a" />
      <rect x="2" y="2" width="8" height="8" fill="#facc15" />
      <rect x="1" y="3" width="10" height="6" fill="#eab308" />
      <rect x="3" y="10" width="6" height="1" fill="#ca8a04" />
      <rect x="5" y="3" width="2" height="6" fill="#fef08a" />
    </svg>
  );
}

export function CasinoHub() {
  const [activeTab, setActiveTab] = useState<CasinoTab>("slots");
  const gameContainerRef = useRef<HTMLDivElement | null>(null);

  const {
    chips,
    isHydrated,
    isMuted,
    history,
    rewardToast,
    claimResearchGrant,
    toggleMute,
    dismissToast,
  } = useCasino();

  const handleTabChange = (tab: CasinoTab) => {
    setActiveTab(tab);
    casinoSound.play("click", isMuted);
  };

  return (
    <div className={`${styles.casinoRoot} space-y-6`}>
      {/* Fronton Borne d'Arcade 8-Bit */}
      <section
        className={`${styles.crtScreen} ${styles.pixelFelt} relative overflow-hidden p-5 sm:p-7`}
      >
        <div
          aria-hidden="true"
          className="mb-5 flex items-center justify-between gap-1.5 border-b-2 border-amber-300/30 pb-3"
        >
          {Array.from({ length: 20 }).map((_, idx) => (
            <span
              key={idx}
              style={{ animationDelay: `${(idx % 2) * 0.5}s` }}
              className={`${styles.bulb} h-2.5 w-2.5 border border-black ${
                idx % 2 === 0
                  ? "bg-amber-300 shadow-[2px_2px_0_#000]"
                  : "bg-rose-500 shadow-[2px_2px_0_#000]"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
          

            <h2
              className={`${styles.pixelTitle} text-2xl font-black uppercase text-amber-300 drop-shadow-[3px_3px_0_#000] sm:text-3xl`}
            >
              LE SALON DES POSSIBLES
            </h2>

            <p className="text-xs leading-relaxed text-amber-100/90 sm:text-sm">
              &gt; INSERT COIN : Affrontez l&apos;Automate de Méré sur la{" "}
              <strong className="text-amber-300">MACHINE À SOUS PIXEL</strong>{" "}
              ou misez sur la{" "}
              <strong className="text-amber-300">ROULETTE ROYALE 38</strong>{" "}
              arbitrée par Maître Pascal.
            </p>
          </div>

          {/* Caisse + Contrôle Audio intégré */}
          <div
            className={`${styles.pixelPanel} flex flex-col gap-3 p-4 sm:min-w-[270px]`}
          >
            <div className="flex items-center justify-between border-b-2 border-amber-300/40 pb-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                [ CREDIT BANK ]
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Activer le son" : "Couper le son"}
                  title={isMuted ? "Activer le son" : "Couper le son"}
                  className="border-2 border-amber-300/60 bg-black p-1 text-amber-200 hover:border-amber-300"
                >
                  {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                <PixelCoinIcon />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-300 drop-shadow-[2px_2px_0_#000]">
                {isHydrated ? String(chips).padStart(4, "0") : "----"}
              </span>
              <span className="text-xs font-black uppercase text-amber-100/80">
                JETONS
              </span>
            </div>

            {isHydrated && chips < 20 ? (
              <button
                type="button"
                onClick={claimResearchGrant}
                className={`${styles.btnPrimary} w-full animate-pulse text-xs uppercase`}
              >
                +100 CRÉDIT MAISON !
              </button>
            ) : (
              <Link
                href="/inventions"
                className="border-2 border-amber-300/50 bg-black px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:border-amber-300 hover:bg-amber-300/15"
              >
                &gt; VOIR LES AUTRES INVENTIONS
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Sélecteur de Borne */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => handleTabChange("slots")}
          className={
            activeTab === "slots"
              ? `${styles.btnPrimary} uppercase`
              : `${styles.btnSecondary} uppercase`
          }
        >
          [ ♠ BORNE : MACHINE À SOUS ]
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("roulette")}
          className={
            activeTab === "roulette"
              ? `${styles.btnPrimary} uppercase`
              : `${styles.btnSecondary} uppercase`
          }
        >
          [ ♦ TABLE : ROULETTE 38 ]
        </button>
      </div>

      {/* Zone de jeu (pleine largeur) + Historique en bas (pleine largeur) */}
      <section className="flex flex-col gap-6">
        <div
          ref={gameContainerRef}
          className={`${styles.crtScreen} ${styles.pixelPanel} w-full p-4 sm:p-6`}
        >
          {activeTab === "slots" ? <SlotMachine /> : <RouletteGame />}
        </div>

        {/* HISTORIQUE DES MISES & GAINS EN BAS (Machine à sous + Roulette) */}
        <footer className={`${styles.pixelPanel} w-full space-y-3.5 p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-300/40 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                [ LOG DES MISES &amp; HISTORIQUE DU SALON ]
              </span>
              <span className="rounded border border-amber-300/40 bg-black px-2 py-0.5 text-[10px] font-bold text-amber-200">
                {history.length} OPÉRATION{history.length > 1 ? "S" : ""}
              </span>
            </div>
            <span className="text-xs font-black text-amber-300/80">
              ♠ ♥ ♦ ♣
            </span>
          </div>

          {history.length === 0 ? (
            <div className="border-2 border-dashed border-amber-300/30 bg-black/60 p-3 text-xs leading-relaxed text-slate-300">
              &gt; AUCUNE PARTIE ENREGISTRÉE. POSEZ UN JETON SUR LA MACHINE À SOUS OU LA ROULETTE POUR DÉMARRER...
            </div>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-2 border-slate-800 bg-black/80 px-3 py-2 text-xs shadow-[2px_2px_0_#000]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-100">
                      {item.label}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {item.timestamp}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 font-black ${
                      item.delta >= 0
                        ? "border-emerald-500/50 bg-emerald-950/70 text-emerald-300"
                        : "border-rose-500/50 bg-rose-950/70 text-rose-300"
                    }`}
                  >
                    {item.delta >= 0 ? `+${item.delta}` : item.delta}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </footer>
      </section>

      {/* Calque de popups empilés autour de l'écran de jeu */}
      <CasinoPromoPopups
        anchorRef={gameContainerRef}
        gameKey={activeTab}
        isMuted={isMuted}
      />

      {/* Notification de gain interne au Casino */}
      {rewardToast && (
        <div className="fixed right-5 bottom-20 z-50 flex items-center gap-3 border-2 border-amber-300 bg-[#0b1f18]/95 px-4 py-3 font-mono text-xs text-amber-50 shadow-[4px_4px_0_#000]">
          <Coins className="shrink-0 text-amber-300" size={16} />
          <span>{rewardToast}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="text-amber-200/70 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Interface de Succès style Minecraft (bouton coin bas-droit + overlay) */}
      <MinecraftAchievements />

      {/* Easter Egg Konami Code : Derby du Fisqué */}
      <KonamiHorseRace />
    </div>
  );
}