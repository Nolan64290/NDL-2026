"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { casinoSound } from "./sound";

export type CasinoTransaction = {
  id: string;
  label: string;
  delta: number;
  timestamp: string;
};

type CasinoContextValue = {
  chips: number;
  isHydrated: boolean;
  isMuted: boolean;
  history: CasinoTransaction[];
  rewardToast: string | null;
  placeBet: (amount: number, label: string) => boolean;
  awardChips: (amount: number, label: string) => void;
  claimResearchGrant: () => boolean;
  toggleMute: () => void;
  dismissToast: () => void;
};

const STORAGE_KEY = "musee-possibles-casino-v1";
const INITIAL_CHIPS = 250;
const EXPLORATION_REWARD = 50;

const CasinoContext = createContext<CasinoContextValue | undefined>(undefined);

export function CasinoProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const [chips, setChips] = useState<number>(INITIAL_CHIPS);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [visitedPaths, setVisitedPaths] = useState<string[]>([]);
  const [history, setHistory] = useState<CasinoTransaction[]>([]);
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // 1. Chargement initial depuis localStorage après montage client
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          chips?: number;
          isMuted?: boolean;
          visitedPaths?: string[];
          history?: CasinoTransaction[];
        };
        if (typeof parsed.chips === "number") setChips(parsed.chips);
        if (typeof parsed.isMuted === "boolean") setIsMuted(parsed.isMuted);
        if (Array.isArray(parsed.visitedPaths))
          setVisitedPaths(parsed.visitedPaths);
        if (Array.isArray(parsed.history)) setHistory(parsed.history);
      }
    } catch {
      // Conservation des valeurs par défaut en cas de stockage corrompu
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // 2. Sauvegarde automatique dans localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          chips,
          isMuted,
          visitedPaths,
          history: history.slice(0, 12),
        })
      );
    } catch {
      // Ignore si quota dépassé
    }
  }, [chips, isMuted, visitedPaths, history, isHydrated]);

  const appendHistory = useCallback((label: string, delta: number) => {
    const entry: CasinoTransaction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label,
      delta,
      timestamp: new Date().toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 12));
  }, []);

  // 3. Récompense d'exploration lorsqu'on découvre le musée ou une invention
  useEffect(() => {
    if (!isHydrated || !pathname) return;
    const isExplorablePage =
      pathname === "/museum" || pathname.startsWith("/inventions/");

    if (isExplorablePage && !visitedPaths.includes(pathname)) {
      setVisitedPaths((prev) => [...prev, pathname]);
      setChips((prev) => prev + EXPLORATION_REWARD);
      appendHistory(`Exploration : ${pathname}`, EXPLORATION_REWARD);
      setRewardToast(
        `+${EXPLORATION_REWARD} jetons gagnés pour votre visite de ${pathname}`
      );
      casinoSound.play("chip", isMuted);
    }
  }, [pathname, isHydrated, visitedPaths, appendHistory, isMuted]);

  // Disparition automatique de la notification de gain
  useEffect(() => {
    if (!rewardToast) return;
    const timer = window.setTimeout(() => setRewardToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [rewardToast]);

  const placeBet = useCallback(
    (amount: number, label: string): boolean => {
      if (amount <= 0 || amount > chips) return false;
      setChips((prev) => prev - amount);
      appendHistory(label, -amount);
      casinoSound.play("chip", isMuted);
      return true;
    },
    [chips, appendHistory, isMuted]
  );

  const awardChips = useCallback(
    (amount: number, label: string) => {
      if (amount <= 0) return;
      setChips((prev) => prev + amount);
      appendHistory(label, amount);
      casinoSound.play("win", isMuted);
    },
    [appendHistory, isMuted]
  );

  const claimResearchGrant = useCallback((): boolean => {
    if (chips >= 20) return false;
    setChips((prev) => prev + 100);
    appendHistory("Bourse de recherche du Musée", 100);
    setRewardToast("+100 jetons attribués par l'Académie des possibles !");
    casinoSound.play("win", isMuted);
    return true;
  }, [chips, appendHistory, isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const dismissToast = useCallback(() => setRewardToast(null), []);

  const value = useMemo(
    () => ({
      chips,
      isHydrated,
      isMuted,
      history,
      rewardToast,
      placeBet,
      awardChips,
      claimResearchGrant,
      toggleMute,
      dismissToast,
    }),
    [
      chips,
      isHydrated,
      isMuted,
      history,
      rewardToast,
      placeBet,
      awardChips,
      claimResearchGrant,
      toggleMute,
      dismissToast,
    ]
  );

  return (
    <CasinoContext.Provider value={value}>{children}</CasinoContext.Provider>
  );
}

export function useCasino(): CasinoContextValue {
  const ctx = useContext(CasinoContext);
  if (!ctx) {
    throw new Error(
      "useCasino doit être utilisé à l'intérieur de CasinoProvider."
    );
  }
  return ctx;
}