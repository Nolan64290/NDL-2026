// src/inventions/casino/components/achievements-store.ts

export type AchievementType = "unlockable" | "buyable";
export type AchievementStatus = "locked" | "unlocked";

export type AchievementDefinition = {
  id: string;
  name: string;
  desc: string;
  icon: string;
  type: AchievementType;
  source: string;
  price?: number;
};

export type AchievementItem = AchievementDefinition & {
  status: AchievementStatus;
};

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  // --- DÉBLOCABLES ---
  {
    id: "coup_de_chance",
    name: "Coup de chance",
    desc: "Gagne gros à la roulette du premier coup.",
    icon: "🍀",
    type: "unlockable",
    source: "Roulette",
  },
  {
    id: "gambling_addict",
    name: "Gambling Addict",
    desc: "Joue 100 parties d'affilée sans t'arrêter.",
    icon: "🎰",
    type: "unlockable",
    source: "Machine à sous",
  },
  {
    id: "all_in_rouge",
    name: "All in sur le rouge",
    desc: "Mise tout ton argent sur le rouge.",
    icon: "🔴",
    type: "unlockable",
    source: "Roulette",
  },
  {
    id: "compte_offshore",
    name: "Compte offshore ?",
    desc: "Certaines choses valent mieux cachées.",
    icon: "🏝️",
    type: "unlockable",
    source: "Machine à sous",
  },
  {
    id: "pourquoi_faire",
    name: "Pourquoi faire ?",
    desc: "Mise sur absolument toutes les cases de la roulette.",
    icon: "🤔",
    type: "unlockable",
    source: "Roulette",
  },
  {
    id: "perdre_all_in",
    name: "Perdre un all in",
    desc: "Tout miser… et tout perdre.",
    icon: "💀",
    type: "unlockable",
    source: "Roulette",
  },
  {
    id: "avoir_67_tokens",
    name: "Avoir 67 tokens",
    desc: "Tomber exactement sur 67 tokens. Évidemment.",
    icon: "🪙",
    type: "unlockable",
    source: "Machine à sous",
  },
  {
    id: "encore_perdu",
    name: "Encore perdu ?",
    desc: "Reviens jouer après avoir tout perdu. Encore.",
    icon: "🔁",
    type: "unlockable",
    source: "Machine à sous",
  },
  {
    id: "collectionneurs",
    name: "Collectionneurs",
    desc: "Débloque toutes les images sur la machine à sous.",
    icon: "📚",
    type: "unlockable",
    source: "Machine à sous",
  },
  {
    id: "en_feu",
    name: "En feu",
    desc: "Gagne 10 parties d'affilée.",
    icon: "🔥",
    type: "unlockable",
    source: "Machine à sous et roulette",
  },

  // --- ACHETABLES ---
  {
    id: "millionnaire",
    name: "Millionnaire",
    desc: "Achète le succès le plus accessible des riches.",
    icon: "💵",
    type: "buyable",
    source: "Boutique",
    price: 1_000_000,
  },
  {
    id: "touche_le_cheque",
    name: "J'ai touché le chèque",
    desc: "Un million de milliards de tokens. Littéralement.",
    icon: "🏦",
    type: "buyable",
    source: "Boutique",
    price: 1_000_000_000_000_000,
  },
];

type PersistedAchievementsState = {
  unlockedIds: string[];
  unreadIds: string[];
  slotConsecutivePlays: number;
  winStreak: number;
  rouletteTotalSpins: number;
  hasHitZeroBalance: boolean;
  seenSlotSymbols: string[];
};

const STORAGE_KEY = "pascal_casino_achievements_v1";
const SYNC_EVENT = "pascal-casino-achievements-updated";

const DEFAULT_STATE: PersistedAchievementsState = {
  unlockedIds: [],
  unreadIds: [],
  slotConsecutivePlays: 0,
  winStreak: 0,
  rouletteTotalSpins: 0,
  hasHitZeroBalance: false,
  seenSlotSymbols: [],
};

function readState(): PersistedAchievementsState {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<PersistedAchievementsState>;
    return {
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      unreadIds: Array.isArray(parsed.unreadIds) ? parsed.unreadIds : [],
      slotConsecutivePlays: Number(parsed.slotConsecutivePlays) || 0,
      winStreak: Number(parsed.winStreak) || 0,
      rouletteTotalSpins: Number(parsed.rouletteTotalSpins) || 0,
      hasHitZeroBalance: Boolean(parsed.hasHitZeroBalance),
      seenSlotSymbols: Array.isArray(parsed.seenSlotSymbols) ? parsed.seenSlotSymbols : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeState(next: PersistedAchievementsState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // Ignore les erreurs de quota storage
  }
}

export function getAchievementsSnapshot(): {
  items: AchievementItem[];
  unreadCount: number;
} {
  const st = readState();
  const unlockedSet = new Set(st.unlockedIds);
  const items: AchievementItem[] = ACHIEVEMENT_CATALOG.map((def) => ({
    ...def,
    status: unlockedSet.has(def.id) ? "unlocked" : "locked",
  }));
  return {
    items,
    unreadCount: st.unreadIds.length,
  };
}

export function markAchievementsAsRead(): void {
  const st = readState();
  if (st.unreadIds.length === 0) return;
  writeState({ ...st, unreadIds: [] });
}

export function unlockAchievement(id: string): boolean {
  const exists = ACHIEVEMENT_CATALOG.some((a) => a.id === id);
  if (!exists) return false;

  const st = readState();
  if (st.unlockedIds.includes(id)) return false;

  writeState({
    ...st,
    unlockedIds: [...st.unlockedIds, id],
    unreadIds: st.unreadIds.includes(id) ? st.unreadIds : [...st.unreadIds, id],
  });
  return true;
}

/**
 * Enregistre les statistiques d'une partie de Machine à sous et débloque les succès associés.
 */
export function recordSlotRound(params: {
  betAmount: number;
  payout: number;
  balanceBeforeBet: number;
  balanceAfterRound: number;
  reels: string[];
  totalCatalogSymbols: number;
  isJackpotOrSecret: boolean;
}): void {
  const st = readState();

  const nextSlotPlays = st.slotConsecutivePlays + 1;
  const didWin = params.payout > 0;
  const nextWinStreak = didWin ? st.winStreak + 1 : 0;

  const mergedSymbols = Array.from(new Set([...st.seenSlotSymbols, ...params.reels]));
  const wasZeroBefore = st.hasHitZeroBalance || params.balanceBeforeBet <= 0;
  const isZeroNow = params.balanceAfterRound <= 0;

  const nextState: PersistedAchievementsState = {
    ...st,
    slotConsecutivePlays: nextSlotPlays,
    winStreak: nextWinStreak,
    seenSlotSymbols: mergedSymbols,
    hasHitZeroBalance: wasZeroBefore || isZeroNow,
  };
  writeState(nextState);

  if (nextSlotPlays >= 100) {
    unlockAchievement("gambling_addict");
  }
  if (nextWinStreak >= 10) {
    unlockAchievement("en_feu");
  }
  if (params.balanceAfterRound === 67) {
    unlockAchievement("avoir_67_tokens");
  }
  if (wasZeroBefore && params.betAmount > 0) {
    unlockAchievement("encore_perdu");
  }
  if (
    params.totalCatalogSymbols > 0 &&
    mergedSymbols.length >= params.totalCatalogSymbols
  ) {
    unlockAchievement("collectionneurs");
  }
  if (params.isJackpotOrSecret) {
    unlockAchievement("compte_offshore");
  }
}

/**
 * Enregistre les statistiques d'un tour de Roulette et débloque les succès associés.
 */
export function recordRouletteRound(params: {
  totalBet: number;
  payout: number;
  balanceBeforeBet: number;
  balanceAfterRound: number;
  isAllInOnRedOnly: boolean;
  isAllIn: boolean;
  coveredAll38Pockets: boolean;
}): void {
  const st = readState();

  const nextSpins = st.rouletteTotalSpins + 1;
  const didWin = params.payout > 0;
  const nextWinStreak = didWin ? st.winStreak + 1 : 0;
  const wasZeroBefore = st.hasHitZeroBalance || params.balanceBeforeBet <= 0;
  const isZeroNow = params.balanceAfterRound <= 0;

  // On réinitialise la série consécutive de machine à sous si le joueur change de jeu
  const nextState: PersistedAchievementsState = {
    ...st,
    slotConsecutivePlays: 0,
    rouletteTotalSpins: nextSpins,
    winStreak: nextWinStreak,
    hasHitZeroBalance: wasZeroBefore || isZeroNow,
  };
  writeState(nextState);

  // 1. Coup de chance : gagner gros dès le tout premier tour de roulette
  if (nextSpins === 1 && params.payout >= params.totalBet * 2 && params.payout > 0) {
    unlockAchievement("coup_de_chance");
  }
  // 3. All in sur le rouge : miser tout son solde uniquement sur la case "red"
  if (params.isAllInOnRedOnly) {
    unlockAchievement("all_in_rouge");
  }
  // 5. Pourquoi faire ? : miser sur les 38 cases de la roulette
  if (params.coveredAll38Pockets) {
    unlockAchievement("pourquoi_faire");
  }
  // 6. Perdre un all in : tout miser et finir à 0 jeton
  if (params.isAllIn && params.payout === 0 && params.balanceAfterRound === 0) {
    unlockAchievement("perdre_all_in");
  }
  // 7. Avoir 67 tokens
  if (params.balanceAfterRound === 67) {
    unlockAchievement("avoir_67_tokens");
  }
  // 8. Encore perdu ?
  if (wasZeroBefore && params.totalBet > 0) {
    unlockAchievement("encore_perdu");
  }
  // 10. En feu : 10 victoires d'affilée
  if (nextWinStreak >= 10) {
    unlockAchievement("en_feu");
  }
}

export function subscribeAchievements(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SYNC_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}