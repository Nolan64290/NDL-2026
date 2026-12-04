"use client";

import { useCallback, useEffect, useState } from "react";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";

type MuseumAdPopup = {
  id: string;
  title: string;
  tag: string;
  src: string;
  ctaLabel: string;
  href?: string;
};

const MUSEUM_POPUPS: MuseumAdPopup[] = [
  {
    id: "chaussures",
    title: "Vitesse Ultime — Crocs Turbo",
    tag: "SPONSOR • MOBILITÉ",
    src: "/images/popups/CHAUSSURE.webp",
    ctaLabel: "DÉCOUVRIR L'INVENTION",
  },
  {
    id: "ecouteurs",
    title: "Le Retour de l'Écouteur Sans Fil ???",
    tag: "AUDIO 2.0",
    src: "/images/popups/ecouteurPOPUPS.webp",
    ctaLabel: "ÉCOUTER LE FUTUR",
  },
  {
    id: "pancreas",
    title: "Nouveau Pancréas Cybernétique",
    tag: "BIO-TECH • SANS QUESTIONS",
    src: "/images/popups/pancreasPOPUP.webp",
    ctaLabel: "COMMANDER MAINTENANT",
  },
  {
    id: "kfc",
    title: "Mardi Bucket — Station Orbitale",
    tag: "GASTRONOMIE SPATIALE",
    src: "/images/popups/POPUPKFC.webp",
    ctaLabel: "MANGER UN BUCKET",
  },
  {
    id: "puff",
    title: "Puff Quantique (0,00% Nicotine)",
    tag: "OFFRE FLASH • 9.99 TOKENS",
    src: "/images/popups/puffPOPUP.webp",
    ctaLabel: "VOIR L'OFFRE",
  },
  {
    id: "tmax",
    title: "Exposition TMAX Vintage",
    tag: "ICÔNE ANNÉES 2000",
    src: "/images/popups/TMAXPOPUP.webp",
    ctaLabel: "VISITER L'EXPO",
  },
];

type ActivePopup = MuseumAdPopup & {
  instanceId: number;
  offsetX: number;
  offsetY: number;
};

export function CasinoPopups() {
  const { isMuted } = useCasino();
  const [activePopups, setActivePopups] = useState<ActivePopup[]>([]);
  const [adsEnabled, setAdsEnabled] = useState<boolean>(true);

  const spawnRandomPopup = useCallback(() => {
    const randomAd =
      MUSEUM_POPUPS[Math.floor(Math.random() * MUSEUM_POPUPS.length)];

    // Léger décalage aléatoire pour donner un effet "fenêtre pop-up" authentique
    const offsetX = Math.floor(Math.random() * 40) - 20;
    const offsetY = Math.floor(Math.random() * 30) - 15;

    casinoSound.play("chip", isMuted);

    setActivePopups((prev) => {
      // On limite à 2 pop-ups affichés simultanément pour ne pas bloquer le jeu
      const trimmed = prev.slice(-1);
      return [
        ...trimmed,
        {
          ...randomAd,
          instanceId: Date.now() + Math.random(),
          offsetX,
          offsetY,
        },
      ];
    });
  }, [isMuted]);

  const closePopup = (instanceId: number) => {
    casinoSound.play("click", isMuted);
    setActivePopups((prev) =>
      prev.filter((item) => item.instanceId !== instanceId)
    );
  };

  // Apparition automatique périodique tant que les pubs sont actives
  useEffect(() => {
    if (!adsEnabled) return;

    // Première apparition après 12 secondes, puis toutes les 30 secondes
    const firstTimer = window.setTimeout(spawnRandomPopup, 12_000);
    const interval = window.setInterval(spawnRandomPopup, 30_000);

    return () => {
      window.clearTimeout(firstTimer);
      window.clearInterval(interval);
    };
  }, [adsEnabled, spawnRandomPopup]);

  // Fermeture avec la touche Échap
  useEffect(() => {
    if (activePopups.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActivePopups([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePopups.length]);

  return (
    <>
      {/* Petit bouton discret en bas à gauche pour tester ou couper les pubs */}
      <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 font-mono">
        <button
          type="button"
          onClick={spawnRandomPopup}
          className="rounded-lg border-2 border-amber-300/80 bg-slate-950/90 px-2.5 py-1.5 text-[10px] font-black uppercase text-amber-200 shadow-[3px_3px_0_#000] transition hover:bg-amber-400/20"
          title="Déclencher une pub du musée"
        >
          📺 PUB TEST
        </button>

        <button
          type="button"
          onClick={() => setAdsEnabled((v) => !v)}
          className={`rounded-lg border-2 px-2.5 py-1.5 text-[10px] font-black uppercase shadow-[3px_3px_0_#000] transition ${
            adsEnabled
              ? "border-emerald-400/80 bg-emerald-950/90 text-emerald-200"
              : "border-slate-500 bg-slate-900/90 text-slate-400"
          }`}
        >
          {adsEnabled ? "PUBS : ON" : "PUBS : OFF"}
        </button>
      </div>

      {/* Fenêtres Pop-up animées */}
      {activePopups.map((popup) => (
        <div
          key={popup.instanceId}
          role="dialog"
          aria-label={popup.title}
          style={{
            transform: `translate(calc(-50% + ${popup.offsetX}px), calc(-50% + ${popup.offsetY}px))`,
          }}
          className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-[540px] animate-[popupBounce_0.28s_ease-out] overflow-hidden rounded-xl border-4 border-amber-300 bg-[#090d16] font-mono text-white shadow-[0_20px_50px_rgba(0,0,0,0.95),0_0_25px_rgba(250,204,21,0.45)]"
        >
          {/* Barre de titre rétro façon fenêtre OS / Arcade */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-amber-300/80 bg-gradient-to-r from-violet-950 via-slate-900 to-amber-950 px-3 py-2">
            <div className="flex items-center gap-2 truncate">
              <span className="inline-block h-2.5 w-2.5 animate-ping rounded-full bg-rose-500" />
              <span className="rounded border border-amber-300/60 bg-black/70 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-300">
                {popup.tag}
              </span>
              <span className="truncate text-xs font-black text-white">
                {popup.title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => closePopup(popup.instanceId)}
              aria-label="Fermer la publicité"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-black bg-rose-600 text-xs font-black text-white shadow-[2px_2px_0_#000] transition hover:bg-rose-500 active:translate-x-[1px] active:translate-y-[1px]"
            >
              ✕
            </button>
          </div>

          {/* Visuel WebP animé (balise <img> standard obligatoire pour conserver l'animation WebP) */}
          <div className="relative aspect-video w-full bg-black">
            <img
              src={popup.src}
              alt={popup.title}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Pied de fenêtre avec action */}
          <div className="flex items-center justify-between gap-3 border-t-2 border-amber-300/40 bg-slate-950 px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">
              ANNONCE CERTIFIÉE • MUSÉE PASCAL
            </span>

            <button
              type="button"
              onClick={() => closePopup(popup.instanceId)}
              className="rounded-lg border-2 border-black bg-amber-300 px-3 py-1 text-[11px] font-black uppercase text-black shadow-[2px_2px_0_#000] transition hover:bg-amber-200"
            >
              {popup.ctaLabel} &gt;
            </button>
          </div>
        </div>
      ))}
    </>
  );
}