import { NextResponse } from "next/server";

type SlotAiRequest = {
  mode: "slot-duel";
  playerReels: [string, string, string];
  playerTier: "jackpot" | "synergy" | "discovery" | "consolation";
  rivalReels: [string, string, string];
  rivalTier: "jackpot" | "synergy" | "discovery" | "consolation";
  duelWinner: "player" | "rival" | "tie";
};

type RouletteAiRequest = {
  mode: "roulette-rival";
  playerChips: number;
  rivalChips: number;
  playerBets: Record<string, number>;
};

type CasinoAiRequest = SlotAiRequest | RouletteAiRequest;

function buildLocalSlotDuel(req: SlotAiRequest) {
  const [e1, m1, a1] = req.playerReels;
  const [e2, m2, a2] = req.rivalReels;

  const viability =
    req.playerTier === "jackpot"
      ? "98 % — Rendement théorique optimal"
      : req.playerTier === "synergy"
      ? "84 % — Architecture hybride stable"
      : req.playerTier === "discovery"
      ? "72 % — Prototypage expérimental recommandé"
      : "60 % — Variante déjà cataloguée";

  const rivalTaunt =
    req.duelWinner === "player"
      ? `Automate de Méré : « Mon prototype (${e2} + ${m2}) s'incline devant votre ${a1}... mais je prendrai ma revanche ! »`
      : req.duelWinner === "rival"
      ? `Automate de Méré : « Victoire calculée ! Mon assemblage ${e2} × ${m2} → ${a2} surclasse votre brevet. »`
      : `Automate de Méré : « Égalité parfaite sur le banc d'essai. Nos deux architectures se valent ! »`;

  const croupierVerdict =
    req.duelWinner === "player"
      ? "Maître Pascal (Croupier) : Le visiteur remporte le duel d'ingénierie (+15 jetons de prime) !"
      : req.duelWinner === "rival"
      ? "Maître Pascal (Croupier) : L'Automate de Méré remporte cette manche d'exposition."
      : "Maître Pascal (Croupier) : Match nul entre les deux inventeurs.";

  return {
    source: "Duo IA Local (Pascal & Méré)",
    pitch: `En couplant un module « ${e1} » avec un dispositif « ${m1} », votre invention alimente une unité de type « ${a1} » à haut rendement.`,
    viability,
    rivalTaunt,
    croupierVerdict,
  };
}

function buildLocalRouletteRival(req: RouletteAiRequest) {
  const available = Math.max(10, req.rivalChips);
  const isBluffing = Math.random() < 0.45;

  let rivalBets: Record<string, number>;
  let rivalSpeech: string;
  let croupierHint: string;

  if (isBluffing && available >= 25) {
    const legTarget = Math.random() < 0.5 ? "num-0" : "num-00";
    const legLabel = legTarget === "num-0" ? "0" : "00";
    const legStake = Math.min(5, available);
    const rareStake = Math.min(15, Math.max(5, available - legStake));
    rivalBets = {
      [legTarget]: legStake,
      "rarity-rare": rareStake,
    };

    rivalSpeech = `Automate de Méré : « Je vise la catégorie Rare ★ (×3) avec ${rareStake} jetons et un plein Légendaire sur le ${legLabel} (×35) ! »`;
    croupierHint = `Maître Pascal (Croupier) : Coup risqué de l'Automate : la catégorie Rare ne couvre que 12 cases sur 38 (31,6 %).`;
  } else {
    const colorBet = req.playerBets.red ? "black" : "red";
    const commonStake = Math.min(20, Math.floor(available * 0.45) || 10);
    const colorStake = Math.min(10, Math.max(5, available - commonStake));
    rivalBets = {
      "rarity-common": commonStake,
      [colorBet]: colorStake,
    };

    rivalSpeech = `Automate de Méré : « Je sécurise la catégorie Commune (24/38 cases, ×1.5) avec ${commonStake} jetons et ${colorStake} sur ${
      colorBet === "red" ? "Rouge ◆" : "Noir ♠"
    }. »`;
    croupierHint =
      "Maître Pascal (Croupier) : Stratégie mathématique solide — la catégorie Commune couvre 63,2 % du cylindre.";
  }

  return {
    source: "Duo IA Local (Pascal & Méré)",
    rivalBets,
    isBluffing,
    rivalSpeech,
    croupierHint,
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CasinoAiRequest;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      const prompt =
        body.mode === "slot-duel"
          ? `Tu animes un casino scientifique dans le "Musée des possibles" avec "Maître Pascal" (Croupier) et "L'Automate de Méré" (Faux Joueur). Joueur: [${body.playerReels.join(", ")}] (${body.playerTier}), Faux Joueur: [${body.rivalReels.join(", ")}] (${body.rivalTier}), vainqueur: ${body.duelWinner}. Réponds en JSON valide avec les clés: "pitch", "viability", "rivalTaunt", "croupierVerdict".`
          : `Tu animes une roulette américaine à 38 cases (0, 00 Légendaires verts ; 24 Communes 12R/12N ; 12 Rares 6R/6N) avec "Maître Pascal" (Croupier) et "L'Automate de Méré" (Faux Joueur ayant ${body.rivalChips} jetons). Clés de mise valides: "num-0", "num-00", "num-1" à "num-36", "rarity-common", "rarity-rare", "rarity-legendary", "red", "black". Somme <= ${Math.max(10, body.rivalChips)}. Réponds en JSON valide avec les clés: "rivalBets" (objet clé->mise), "isBluffing" (boolean), "rivalSpeech" (1 phrase), "croupierHint" (1 phrase).`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText) as Record<string, unknown>;
            return NextResponse.json({
              source: "Gemini 2.5 Flash (Pascal & Méré)",
              ...parsed,
            });
          }
        }
      } catch {
        clearTimeout(timeoutId);
      }
    }

    if (body.mode === "slot-duel") {
      return NextResponse.json(buildLocalSlotDuel(body));
    }
    return NextResponse.json(buildLocalRouletteRival(body));
  } catch {
    return NextResponse.json(
      { error: "Erreur du service Croupier & Faux Joueur IA." },
      { status: 400 }
    );
  }
}