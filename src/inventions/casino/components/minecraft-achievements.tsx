// src/inventions/casino/components/minecraft-achievements.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useCasino } from "./casino-context";
import { casinoSound } from "./sound";
import {
  getAchievementsSnapshot,
  markAchievementsAsRead,
  subscribeAchievements,
  unlockAchievement,
  type AchievementItem,
  type AchievementType,
} from "./achievements-store";
import "./minecraft-achievements.css";

/**
 * Formate les grands nombres : 1 000 000 -> "1 M", milliards -> "Bi", billions -> "Ti", 1e15 -> "Qa"
 */
export function formatTokens(value: number): string {
  const units = [
    { threshold: 1e15, suffix: "Qa" },
    { threshold: 1e12, suffix: "Ti" },
    { threshold: 1e9, suffix: "Bi" },
    { threshold: 1e6, suffix: "M" },
    { threshold: 1e3, suffix: "K" },
  ];

  for (const unit of units) {
    if (value >= unit.threshold) {
      const scaled = value / unit.threshold;
      const clean = Number.isInteger(scaled)
        ? String(scaled)
        : scaled.toFixed(1).replace(/\.0$/, "");
      return `${clean} ${unit.suffix}`;
    }
  }
  return String(value);
}

type TooltipState = {
  item: AchievementItem;
  x: number;
  y: number;
} | null;

type ConnectorSegment = {
  id: string;
  d: string;
};

export function MinecraftAchievements() {
  const { chips: playerTokens, isMuted, placeBet } = useCasino();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [achievements, setAchievements] = useState<AchievementItem[]>(
    () => getAchievementsSnapshot().items
  );
  const [unreadCount, setUnreadCount] = useState<number>(
    () => getAchievementsSnapshot().unreadCount
  );
  const [activeFilters, setActiveFilters] = useState<Set<AchievementType>>(
    () => new Set<AchievementType>(["unlockable", "buyable"])
  );
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  const [connectors, setConnectors] = useState<ConnectorSegment[]>([]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Synchronisation automatique avec le store (localStorage + événements de jeu)
  useEffect(() => {
    const sync = () => {
      const snap = getAchievementsSnapshot();
      setAchievements(snap.items);
      setUnreadCount(isOpen ? 0 : snap.unreadCount);
    };

    sync();
    return subscribeAchievements(sync);
  }, [isOpen]);

  // Compteurs débloqués / total
  const counts = useMemo(() => {
    const unlockables = achievements.filter((a) => a.type === "unlockable");
    const buyables = achievements.filter((a) => a.type === "buyable");

    const unlockedUnlockables = unlockables.filter((a) => a.status === "unlocked").length;
    const unlockedBuyables = buyables.filter((a) => a.status === "unlocked").length;

    return {
      unlockedUnlockables,
      totalUnlockables: unlockables.length,
      unlockedBuyables,
      totalBuyables: buyables.length,
      totalUnlocked: unlockedUnlockables + unlockedBuyables,
      totalCount: achievements.length,
    };
  }, [achievements]);

  const filteredAchievements = useMemo(
    () => achievements.filter((item) => activeFilters.has(item.type)),
    [achievements, activeFilters]
  );

  // Recalcule les lignes reliant les cases (arbre de succès Minecraft)
  const recomputeConnectorLines = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const vpRect = vp.getBoundingClientRect();
    const scrollTop = vp.scrollTop;
    const activeTiles = tileRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null
    );

    if (activeTiles.length < 2) {
      setConnectors([]);
      return;
    }

    const nextSegments: ConnectorSegment[] = [];
    for (let i = 0; i < activeTiles.length - 1; i++) {
      const a = activeTiles[i].getBoundingClientRect();
      const b = activeTiles[i + 1].getBoundingClientRect();

      const x1 = a.left - vpRect.left + a.width / 2;
      const y1 = a.top - vpRect.top + scrollTop + a.height / 2;
      const x2 = b.left - vpRect.left + b.width / 2;
      const y2 = b.top - vpRect.top + scrollTop + b.height / 2;

      const d =
        Math.abs(y1 - y2) < 4
          ? `M ${x1} ${y1} L ${x2} ${y2}`
          : `M ${x1} ${y1} L ${x1} ${(y1 + y2) / 2} L ${x2} ${(y1 + y2) / 2} L ${x2} ${y2}`;

      nextSegments.push({ id: `seg-${i}`, d });
    }
    setConnectors(nextSegments);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(recomputeConnectorLines);
    window.addEventListener("resize", recomputeConnectorLines);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", recomputeConnectorLines);
    };
  }, [isOpen, filteredAchievements, recomputeConnectorLines]);

  // Fermeture au clavier via Échap
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setTooltip(null);
        setShopNotice(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handleOpen = () => {
    casinoSound.play("click", isMuted);
    markAchievementsAsRead();
    setUnreadCount(0);
    setShopNotice(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    casinoSound.play("click", isMuted);
    setIsOpen(false);
    setTooltip(null);
    setShopNotice(null);
  };

  const handleToggleFilter = (type: AchievementType) => {
    casinoSound.play("click", isMuted);
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  /**
   * Gestion du clic sur une case : achat en tokens si le succès est "buyable"
   */
  const handleTileClick = (item: AchievementItem) => {
    if (item.status === "unlocked") {
      casinoSound.play("click", isMuted);
      setShopNotice(`✔ « ${item.name} » est déjà débloqué.`);
      return;
    }

    if (item.type !== "buyable" || typeof item.price !== "number") {
      casinoSound.play("click", isMuted);
      setShopNotice(`🔒 Déblocable uniquement en jouant (${item.source}).`);
      return;
    }

    if (playerTokens < item.price) {
      casinoSound.play("click", isMuted);
      setShopNotice(
        `✖ Solde insuffisant : ${formatTokens(playerTokens)} / ${formatTokens(item.price)} tokens.`
      );
      return;
    }

    const paid = placeBet(
      item.price,
      `Achat Succès : ${item.name} (-${formatTokens(item.price)} tokens)`
    );

    if (paid) {
      unlockAchievement(item.id);
      markAchievementsAsRead();
      casinoSound.play("win", isMuted);
      setShopNotice(`★ Succès acheté : « ${item.name} » !`);
    }
  };

  const updateTooltipPosition = (item: AchievementItem, e: MouseEvent<HTMLButtonElement>) => {
    const offset = 14;
    const estimatedW = 270;
    const estimatedH = 92;

    let x = e.clientX + offset;
    let y = e.clientY + offset;

    if (x + estimatedW > window.innerWidth - 10) {
      x = e.clientX - estimatedW - offset;
    }
    if (y + estimatedH > window.innerHeight - 10) {
      y = e.clientY - estimatedH - offset;
    }

    setTooltip({
      item,
      x: Math.max(8, x),
      y: Math.max(8, y),
    });
  };

  const progressPercent =
    counts.totalCount > 0 ? (counts.totalUnlocked / counts.totalCount) * 100 : 0;

  return (
    <div className="mcAchievementsRoot">
      {/* =================================================================
          1. BOUTON DANS LE COIN (BAS À DROITE)
         ================================================================= */}
      <button
        type="button"
        onClick={handleOpen}
        className="mcCornerTrigger"
        aria-label="Ouvrir le menu des Succès"
        title="Succès"
      >
        <svg
          className="mcTrophyIcon"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="4" y="1" width="8" height="2" fill="#ffff55" />
          <rect x="2" y="3" width="12" height="2" fill="#facc15" />
          <rect x="2" y="5" width="2" height="3" fill="#eab308" />
          <rect x="12" y="5" width="2" height="3" fill="#eab308" />
          <rect x="4" y="3" width="8" height="6" fill="#facc15" />
          <rect x="5" y="4" width="2" height="4" fill="#fef08a" />
          <rect x="5" y="9" width="6" height="2" fill="#ca8a04" />
          <rect x="7" y="11" width="2" height="2" fill="#eab308" />
          <rect x="4" y="13" width="8" height="2" fill="#854d0e" />
        </svg>

        {unreadCount > 0 && <span className="mcBadge">{unreadCount}</span>}
      </button>

      {/* =================================================================
          2. OVERLAY PLEIN ÉCRAN & PANNEAU MINECRAFT
         ================================================================= */}
      {isOpen && (
        <div
          className="mcOverlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mc-panel-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="mcPanel">
            {/* Barre de titre */}
            <header className="mcHeader">
              <h2 id="mc-panel-title" className="mcTitle">
                Succès
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="mcCloseBtn"
                aria-label="Fermer"
              >
                ✕
              </button>
            </header>

            {/* Onglets Déblocables & Achetables (sélectionnables simultanément) */}
            <div className="mcTabs" role="group" aria-label="Catégories de succès">
              <button
                type="button"
                onClick={() => handleToggleFilter("unlockable")}
                aria-pressed={activeFilters.has("unlockable")}
                className={`mcTab ${
                  activeFilters.has("unlockable") ? "mcTabActive" : ""
                }`}
              >
                <span>🎲 Déblocables</span>
                <span className="mcTabCount">
                  {counts.unlockedUnlockables}/{counts.totalUnlockables}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleFilter("buyable")}
                aria-pressed={activeFilters.has("buyable")}
                className={`mcTab ${
                  activeFilters.has("buyable") ? "mcTabActive" : ""
                }`}
              >
                <span>💰 Achetables</span>
                <span className="mcTabCount">
                  {counts.unlockedBuyables}/{counts.totalBuyables}
                </span>
              </button>
            </div>

            {/* Message retour d'interaction (achat / verrouillage) */}
            {shopNotice && (
              <div
                style={{
                  background: "#262626",
                  color: "#ffff55",
                  border: "2px solid #111",
                  padding: "6px 10px",
                  fontSize: "12px",
                  fontWeight: 900,
                  textShadow: "1px 1px 0 #000",
                }}
              >
                {shopNotice}
              </div>
            )}

            {/* Zone centrale sombre avec brouillard & grille 72x72px */}
            <div ref={viewportRef} className="mcViewport">
              <svg className="mcTreeLines" aria-hidden="true">
                {connectors.map((seg) => (
                  <g key={seg.id}>
                    <path d={seg.d} fill="none" stroke="#141414" strokeWidth="6" />
                    <path d={seg.d} fill="none" stroke="#9a9a9a" strokeWidth="2" />
                  </g>
                ))}
              </svg>

              <div className="mcGrid">
                {filteredAchievements.map((item, idx) => {
                  const isUnlocked = item.status === "unlocked";
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        tileRefs.current[idx] = el;
                      }}
                      type="button"
                      aria-label={item.name}
                      className={`mcTile ${
                        isUnlocked ? "mcTileUnlocked" : "mcTileLocked"
                      }`}
                      onMouseEnter={(e) => updateTooltipPosition(item, e)}
                      onMouseMove={(e) => updateTooltipPosition(item, e)}
                      onMouseLeave={() => setTooltip(null)}
                      onClick={() => handleTileClick(item)}
                    >
                      <span className="mcTileIcon">{item.icon}</span>
                      {item.type === "buyable" && typeof item.price === "number" && (
                        <span className="mcTilePrice">{formatTokens(item.price)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Barre de progression + bouton Done */}
            <footer className="mcFooter">
              <div className="mcProgressBox">
                <span className="mcProgressLabel">
                  {counts.totalUnlocked} / {counts.totalCount}
                </span>
                <div className="mcProgressTrack">
                  <div
                    className="mcProgressFill"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <button type="button" onClick={handleClose} className="mcDoneBtn">
                Done
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* =================================================================
          3. TOOLTIP FLOTTANT STYLE MINECRAFT
         ================================================================= */}
      {tooltip && (
        <div
          className="mcTooltip"
          role="tooltip"
          style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
        >
          <div className="mcTooltipName">{tooltip.item.name}</div>
          <div className="mcTooltipDesc">{tooltip.item.desc}</div>
          <div className="mcTooltipMeta">
            {tooltip.item.status === "unlocked" ? (
              <span className="mcStatusUnlocked">Débloqué</span>
            ) : tooltip.item.type === "buyable" &&
              typeof tooltip.item.price === "number" ? (
              <span className="mcStatusPrice">
                {formatTokens(tooltip.item.price)} tokens (cliquer pour acheter)
              </span>
            ) : (
              <span className="mcStatusLocked">Verrouillé</span>
            )}
            <span className="mcTooltipSource">{tooltip.item.source}</span>
          </div>
        </div>
      )}
    </div>
  );
}