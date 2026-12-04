"use client";

type ChipPalette = {
  main: string;
  light: string;
  dark: string;
  spot: string;
  spotDark: string;
  inlay: string;
  text: string;
};

function getChipPalette(amount: number): ChipPalette {
  if (amount >= 100) {
    // Jeton 100 : Noir/Violet VIP + encoches dorées
    return {
      main: "#3b0764",
      light: "#7e22ce",
      dark: "#1e0536",
      spot: "#fde047",
      spotDark: "#a16207",
      inlay: "#fef9c3",
      text: "#1e0536",
    };
  }
  if (amount >= 50) {
    // Jeton 50 : Or / Ambre
    return {
      main: "#d97706",
      light: "#fbbf24",
      dark: "#78350f",
      spot: "#fefce8",
      spotDark: "#b45309",
      inlay: "#fffbeb",
      text: "#451a03",
    };
  }
  if (amount >= 25) {
    // Jeton 25 : Rouge casino
    return {
      main: "#dc2626",
      light: "#f87171",
      dark: "#7f1d1d",
      spot: "#f8fafc",
      spotDark: "#94a3b8",
      inlay: "#fffbeb",
      text: "#7f1d1d",
    };
  }
  if (amount >= 10) {
    // Jeton 10 : Vert émeraude
    return {
      main: "#059669",
      light: "#34d399",
      dark: "#064e3b",
      spot: "#f8fafc",
      spotDark: "#94a3b8",
      inlay: "#fffbeb",
      text: "#064e3b",
    };
  }
  // Jeton 5 : Bleu casino
  return {
    main: "#0284c7",
    light: "#38bdf8",
    dark: "#0c4a6e",
    spot: "#f8fafc",
    spotDark: "#94a3b8",
    inlay: "#fffbeb",
    text: "#0c4a6e",
  };
}

type PixelChipProps = {
  amount: number;
  size?: "sm" | "md";
  selected?: boolean;
  won?: boolean;
};

export function PixelChip({
  amount,
  size = "md",
  selected = false,
  won = false,
}: PixelChipProps) {
  const p = getChipPalette(amount);
  const dimClass = size === "sm" ? "h-8 w-8" : "h-12 w-12";
  const textClass =
    size === "sm"
      ? amount >= 100
        ? "text-[7px]"
        : "text-[8px]"
      : amount >= 100
      ? "text-[9px]"
      : "text-[11px]";

  return (
    <span
      className={`relative inline-flex select-none items-center justify-center ${dimClass}`}
    >
      <svg
        viewBox="0 0 20 22"
        shapeRendering="crispEdges"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Ombre portée pixelisée au sol */}
        <rect x="5" y="21" width="10" height="1" fill="rgba(0,0,0,0.55)" />

        {/* === TRANCHE 3D DU JETON (épaisseur 2px en bas) === */}
        {/* Contour noir bas */}
        <rect x="6" y="21" width="8" height="1" fill="#000" />
        <rect x="4" y="20" width="2" height="1" fill="#000" />
        <rect x="14" y="20" width="2" height="1" fill="#000" />
        <rect x="3" y="19" width="1" height="1" fill="#000" />
        <rect x="16" y="19" width="1" height="1" fill="#000" />
        <rect x="2" y="18" width="1" height="1" fill="#000" />
        <rect x="17" y="18" width="1" height="1" fill="#000" />
        <rect x="1" y="16" width="1" height="2" fill="#000" />
        <rect x="18" y="16" width="1" height="2" fill="#000" />
        <rect x="0" y="14" width="1" height="2" fill="#000" />
        <rect x="19" y="14" width="1" height="2" fill="#000" />

        {/* Corps de la tranche 3D (teinte sombre + prolongement des encoches) */}
        <rect x="1" y="14" width="18" height="2" fill={p.dark} />
        <rect x="2" y="16" width="16" height="2" fill={p.dark} />
        <rect x="3" y="18" width="14" height="1" fill={p.dark} />
        <rect x="4" y="19" width="12" height="1" fill={p.dark} />
        <rect x="6" y="20" width="8" height="1" fill={p.dark} />
        {/* Prolongement des encoches sur la tranche */}
        <rect x="9" y="19" width="2" height="2" fill={p.spotDark} />
        <rect x="3" y="17" width="2" height="2" fill={p.spotDark} />
        <rect x="15" y="17" width="2" height="2" fill={p.spotDark} />

        {/* === FACE SUPÉRIEURE DU JETON === */}
        {/* Contour extérieur noir (cercle pixelisé) */}
        <rect x="6" y="0" width="8" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="4" y="1" width="2" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="14" y="1" width="2" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="3" y="2" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="16" y="2" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="2" y="3" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="17" y="3" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="1" y="4" width="1" height="2" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="18" y="4" width="1" height="2" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="0" y="6" width="1" height="8" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="19" y="6" width="1" height="8" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="1" y="14" width="1" height="2" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="18" y="14" width="1" height="2" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="2" y="16" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="17" y="16" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="3" y="17" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="16" y="17" width="1" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="4" y="18" width="2" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="14" y="18" width="2" height="1" fill={selected || won ? "#fde047" : "#000"} />
        <rect x="6" y="19" width="8" height="1" fill={selected || won ? "#fde047" : "#000"} />

        {/* Corps principal coloré */}
        <rect x="6" y="1" width="8" height="18" fill={p.main} />
        <rect x="4" y="2" width="12" height="16" fill={p.main} />
        <rect x="3" y="3" width="14" height="14" fill={p.main} />
        <rect x="2" y="4" width="16" height="12" fill={p.main} />
        <rect x="1" y="6" width="18" height="8" fill={p.main} />

        {/* Reflet lumineux haut-gauche (relief clay) */}
        <rect x="6" y="1" width="3" height="1" fill={p.light} />
        <rect x="11" y="1" width="3" height="1" fill={p.light} />
        <rect x="2" y="5" width="1" height="4" fill={p.light} />

        {/* 8 encoches (edge spots) de vrai jeton de poker */}
        <rect x="9" y="1" width="2" height="2" fill={p.spot} />
        <rect x="9" y="17" width="2" height="2" fill={p.spot} />
        <rect x="1" y="9" width="2" height="2" fill={p.spot} />
        <rect x="17" y="9" width="2" height="2" fill={p.spot} />
        <rect x="3" y="3" width="2" height="2" fill={p.spot} />
        <rect x="15" y="3" width="2" height="2" fill={p.spot} />
        <rect x="3" y="15" width="2" height="2" fill={p.spot} />
        <rect x="15" y="15" width="2" height="2" fill={p.spot} />

        {/* Anneau intérieur sombre */}
        <rect x="7" y="4" width="6" height="1" fill={p.dark} />
        <rect x="7" y="15" width="6" height="1" fill={p.dark} />
        <rect x="5" y="5" width="2" height="1" fill={p.dark} />
        <rect x="13" y="5" width="2" height="1" fill={p.dark} />
        <rect x="5" y="14" width="2" height="1" fill={p.dark} />
        <rect x="13" y="14" width="2" height="1" fill={p.dark} />
        <rect x="4" y="6" width="1" height="8" fill={p.dark} />
        <rect x="15" y="6" width="1" height="8" fill={p.dark} />

        {/* Pastille centrale ivoire (inlay) */}
        <rect x="7" y="5" width="6" height="10" fill={p.inlay} />
        <rect x="6" y="6" width="8" height="8" fill={p.inlay} />
        <rect x="5" y="7" width="10" height="6" fill={p.inlay} />
      </svg>

      {/* Valeur centrée sur la pastille (décalée de -1px pour centrer sur la face supérieure) */}
      <span
        style={{ color: p.text }}
        className={`pointer-events-none absolute -mt-[2px] font-mono font-black leading-none tracking-tighter ${textClass}`}
      >
        {amount}
      </span>
    </span>
  );
}