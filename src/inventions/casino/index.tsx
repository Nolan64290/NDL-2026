"use client";

import { CasinoProvider } from "./components/casino-context";
import { CasinoHub } from "./components/casino_hub";
import { CasinoPopups } from "./components/casino-popups";

export default function CasinoInvention() {
  return (
    <CasinoProvider>
      <CasinoHub />
      <CasinoPopups />
    </CasinoProvider>
  );
}