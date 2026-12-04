"use client";

import { CasinoProvider } from "./components/casino-context";
import { CasinoHub } from "./components/casino_hub";

export default function CasinoInvention() {
  return (
    <CasinoProvider>
      <CasinoHub />
    </CasinoProvider>
  );
}