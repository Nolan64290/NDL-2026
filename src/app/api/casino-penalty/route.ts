import { NextResponse } from "next/server";

type PenaltyRequestBody = {
  roundId?: string;
  clientBalance?: number;
};

// Registre en mémoire côté serveur pour bloquer toute double soumission d'une même manche
const processedRounds = new Set<string>();

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PenaltyRequestBody;
    const roundId = typeof body.roundId === "string" ? body.roundId.trim() : "";

    if (!roundId) {
      return NextResponse.json(
        { error: "Identifiant de manche manquant." },
        { status: 400 }
      );
    }

    if (processedRounds.has(roundId)) {
      return NextResponse.json(
        {
          alreadyApplied: true,
          penalty: 0,
          remainingBalance: Math.max(0, Math.floor(Number(body.clientBalance) || 0)),
        },
        { status: 200 }
      );
    }

    const rawBalance = Number(body.clientBalance);
    const sanitizedBalance = Number.isFinite(rawBalance)
      ? Math.max(0, Math.floor(rawBalance))
      : 0;

    // 67 % arrondi à l'entier inférieur, borné par le solde réel
    const rawPenalty = Math.floor(sanitizedBalance * 0.67);
    const penalty = Math.min(sanitizedBalance, Math.max(0, rawPenalty));
    const remainingBalance = Math.max(0, sanitizedBalance - penalty);

    processedRounds.add(roundId);
    // Nettoyage mémoire si le set grossit
    if (processedRounds.size > 500) {
      const oldest = processedRounds.values().next().value;
      if (oldest) processedRounds.delete(oldest);
    }

    return NextResponse.json({
      alreadyApplied: false,
      initialBalance: sanitizedBalance,
      penalty,
      remainingBalance,
    });
  } catch {
    return NextResponse.json(
      { error: "Erreur lors du calcul de la taxe du Fisque." },
      { status: 500 }
    );
  }
}