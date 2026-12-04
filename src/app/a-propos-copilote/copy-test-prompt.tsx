"use client";

import { useState } from "react";

type CopyTestPromptProps = {
  prompt: string;
  testNumber: number;
};

export function CopyTestPrompt({ prompt, testNumber }: CopyTestPromptProps) {
  const [status, setStatus] = useState("");

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("Copié !");
    } catch {
      setStatus("Copie indisponible dans ce navigateur. Sélectionnez le texte pour le copier.");
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
      <button
        className="button-secondary text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200"
        type="button"
        onClick={copyPrompt}
        aria-label={`Copier la requête du test ${testNumber}`}
      >
        Copier
      </button>
      <span
        className="muted max-w-56 text-xs"
        role="status"
        aria-live="polite"
        aria-label={`État de la copie du test ${testNumber}`}
      >
        {status}
      </span>
    </div>
  );
}
