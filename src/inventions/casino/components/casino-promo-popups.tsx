// src/inventions/casino/components/casino-promo-popups.tsx
"use client";

import { useEffect, useMemo, useState, type CSSProperties, type RefObject } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { casinoSound } from "./sound";
import "./casino-promo-popups.css";

export type PopupAnchorSide = "top" | "bottom" | "left" | "right";
export type PopupPixelSprite = "chip777" | "roulette" | "crown" | "spark" | "pascal";

export type CasinoPromoPopupItem = {
  id: string;
  image: PopupPixelSprite;
  titre: string;
  texte: string;
  lien: string;
  position: PopupAnchorSide;
};

/**
 * =========================================================
 * TABLEAU PARAMÉTRABLE DES POPUPS (AJOUTER / RETIRER / RÉORDONNER ICI)
 * =========================================================
 */
export const CASINO_PROMO_POPUPS: CasinoPromoPopupItem[] = [];

function PixelPopupIcon({ sprite }: { sprite: PopupPixelSprite }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className="h-6 w-6 shrink-0 rounded border border-amber-300/70 bg-black p-0.5"
      aria-hidden="true"
    >
      {sprite === "chip777" && (
        <>
          <rect x="2" y="1" width="8" height="10" fill="#facc15" />
          <rect x="3" y="2" width="6" height="8" fill="#1e1b4b" />
          <rect x="4" y="3" width="4" height="2" fill="#f43f5e" />
          <rect x="6" y="5" width="2" height="4" fill="#f43f5e" />
        </>
      )}
      {sprite === "pascal" && (
        <>
          <rect x="2" y="1" width="8" height="2" fill="#f3c64f" />
          <rect x="3" y="3" width="6" height="5" fill="#fde68a" />
          <rect x="4" y="4" width="1" height="1" fill="#000" />
          <rect x="7" y="4" width="1" height="1" fill="#000" />
          <rect x="2" y="8" width="8" height="3" fill="#92400e" />
        </>
      )}
      {sprite === "crown" && (
        <>
          <rect x="1" y="3" width="2" height="6" fill="#facc15" />
          <rect x="5" y="2" width="2" height="7" fill="#facc15" />
          <rect x="9" y="3" width="2" height="6" fill="#facc15" />
          <rect x="1" y="7" width="10" height="3" fill="#eab308" />
          <rect x="5" y="5" width="2" height="2" fill="#f43f5e" />
        </>
      )}
      {sprite === "spark" && (
        <>
          <rect x="5" y="1" width="2" height="10" fill="#34d399" />
          <rect x="1" y="5" width="10" height="2" fill="#34d399" />
          <rect x="4" y="4" width="4" height="4" fill="#fef08a" />
        </>
      )}
      {sprite === "roulette" && (
        <>
          <rect x="2" y="2" width="8" height="8" fill="#059669" />
          <rect x="4" y="4" width="4" height="4" fill="#b91c1c" />
          <rect x="5" y="5" width="2" height="2" fill="#fef08a" />
        </>
      )}
    </svg>
  );
}

type CasinoPromoPopupsProps = {
  /** Référence du conteneur racine de l'interface de jeu (SlotMachine ou RouletteGame) */
  anchorRef: RefObject<HTMLElement | null>;
  /** Permet de relancer la cascade lors du basculement entre Machine à sous et Roulette */
  gameKey: string;
  isMuted: boolean;
  items?: CasinoPromoPopupItem[];
};

export function CasinoPromoPopups({
  anchorRef,
  gameKey,
  isMuted,
  items = CASINO_PROMO_POPUPS,
}: CasinoPromoPopupsProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [closingIds, setClosingIds] = useState<string[]>([]);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [anchorVars, setAnchorVars] = useState<Record<string, string>>({
    "--anchor-top": "140px",
    "--anchor-right": "16px",
    "--anchor-bottom": "140px",
    "--anchor-left": "16px",
  });

  // Détection mobile pour limiter le nombre de popups affichés
  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const updateMobile = () => setIsMobile(media.matches);
    updateMobile();
    media.addEventListener("change", updateMobile);
    return () => media.removeEventListener("change", updateMobile);
  }, []);

  // Réinitialise l'affichage lors d'un changement d'onglet de jeu
  useEffect(() => {
    setDismissedIds([]);
    setClosingIds([]);
  }, [gameKey]);

  // Suivi en temps réel des bords du conteneur racine du jeu
  useEffect(() => {
    const syncAnchorBounds = () => {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      setAnchorVars({
        "--anchor-top": `${Math.max(12, Math.round(rect.top))}px`,
        "--anchor-right": `${Math.max(12, Math.round(vw - rect.right))}px`,
        "--anchor-bottom": `${Math.max(12, Math.round(vh - rect.bottom))}px`,
        "--anchor-left": `${Math.max(12, Math.round(rect.left))}px`,
      });
    };

    syncAnchorBounds();

    const resizeObserver = new ResizeObserver(syncAnchorBounds);
    if (anchorRef.current) {
      resizeObserver.observe(anchorRef.current);
    }

    window.addEventListener("scroll", syncAnchorBounds, { passive: true });
    window.addEventListener("resize", syncAnchorBounds, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", syncAnchorBounds);
      window.removeEventListener("resize", syncAnchorBounds);
    };
  }, [anchorRef, gameKey]);

  const visibleItems = useMemo(() => {
    const active = items.filter((item) => !dismissedIds.includes(item.id));
    // Sur mobile : maximum 2 popups pour préserver la lisibilité et les boutons de jeu
    return isMobile ? active.slice(0, 2) : active;
  }, [dismissedIds, isMobile, items]);

  const handleClosePopup = (id: string) => {
    if (closingIds.includes(id)) return;
    casinoSound.play("click", isMuted);
    setClosingIds((prev) => [...prev, id]);
    window.setTimeout(() => {
      setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setClosingIds((prev) => prev.filter((item) => item !== id));
    }, 230);
  };

  if (visibleItems.length === 0) return null;

  // Compteur d'index par côté pour empiler chaque pile indépendamment
  const stackIndexBySide: Record<PopupAnchorSide, number> = {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  };

  return (
    <aside
      aria-label="Annonces et bonus du Salon des Possibles"
      className="casinoPopupLayer"
      style={anchorVars as CSSProperties}
    >
      {visibleItems.map((item, cascadeIdx) => {
        const stackIdx = stackIndexBySide[item.position];
        stackIndexBySide[item.position] += 1;

        const isClosing = closingIds.includes(item.id);
        const sideClass =
          item.position === "left"
            ? "posLeft"
            : item.position === "right"
            ? "posRight"
            : item.position === "top"
            ? "posTop"
            : "posBottom";

        return (
          <article
            key={`${gameKey}-${item.id}`}
            data-parity={stackIdx % 2 === 1 ? "odd" : "even"}
            style={
              {
                "--stack-index": stackIdx,
                "--cascade-index": cascadeIdx,
              } as CSSProperties
            }
            className={`casinoPopupCard ${sideClass} ${
              isClosing ? "casinoPopupCardClosing" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PixelPopupIcon sprite={item.image} />
                <h3 className="truncate text-[11px] font-black uppercase tracking-wider text-amber-300">
                  {item.titre}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => handleClosePopup(item.id)}
                aria-label={`Fermer ${item.titre}`}
                className="shrink-0 rounded border border-amber-300/40 bg-black/80 p-0.5 text-amber-200/80 transition hover:border-rose-400 hover:text-rose-300"
              >
                <X size={12} />
              </button>
            </div>

            <p className="line-clamp-2 text-[10px] leading-snug text-slate-200">
              {item.texte}
            </p>

            <div className="hidden items-center justify-end sm:flex">
              <Link
                href={item.lien}
                onClick={() => casinoSound.play("click", isMuted)}
                className="rounded border border-amber-300/60 bg-amber-400/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200 transition hover:bg-amber-300 hover:text-black"
              >
                VOIR &gt;
              </Link>
            </div>
          </article>
        );
      })}
    </aside>
  );
}