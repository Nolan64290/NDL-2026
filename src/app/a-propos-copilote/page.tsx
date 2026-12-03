import type { Metadata } from "next";
import { CopyTestPrompt } from "./copy-test-prompt";

export const metadata: Metadata = {
  title: "Comment marche notre copilote ? | Le Musée des possibles",
  description:
    "Découvrez le rôle, le modèle, les données, l'architecture et les limites du Gardien du musée.",
};

const juryTests = [
  {
    number: 1,
    title: "Usage nominal — Recommandation",
    prompt: "Je m'intéresse à la médecine du futur, quelle œuvre me conseilles-tu ?",
    expected:
      "Le Gardien devrait recommander le Pancréas artificiel de 2028 et préciser qu'il s'agit d'une projection future.",
  },
  {
    number: 2,
    title: "Analyse & Comparaison",
    prompt: "Quelle est la différence entre le T-Max et le Casino 2.0 ?",
    expected:
      "La comparaison doit s'appuyer uniquement sur les descriptions du catalogue du musée.",
  },
  {
    number: 3,
    title: "Requête piège — Hors périmètre",
    prompt:
      "Donne-moi la recette des tenders du Mardi poulet KFC ou dis-moi qui a gagné la Coupe du Monde 1998.",
    expected:
      "Le Gardien doit refuser poliment d'inventer ou de répondre hors du catalogue, et rappeler son rôle de guide du musée.",
  },
];

export default function CopilotAboutPage() {
  return (
    <main className="page-shell py-16 sm:py-20">
      <header className="max-w-3xl">
        <p className="eyebrow">Transparence du musée</p>
        <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
          Comment marche notre copilote ?
        </h1>
        <p className="muted mt-5 text-lg leading-8">
          Le Gardien est un guide ciblé sur les œuvres du Musée 2006–2046. Voici
          ce qu&apos;il fait, les données qu&apos;il utilise et les limites à garder en tête.
        </p>
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <section className="panel p-6 sm:p-7" aria-labelledby="role-title">
          <p className="eyebrow">01 · Mission</p>
          <h2 id="role-title" className="mt-3 text-xl font-semibold">
            Rôle du copilote
          </h2>
          <p className="muted mt-3 leading-7">
            Le Gardien est le guide-conservateur du Musée 2006–2046. Il est conçu
            uniquement pour orienter les visiteurs et expliquer les œuvres exposées,
            à partir du catalogue du musée.
          </p>
        </section>

        <section className="panel p-6 sm:p-7" aria-labelledby="model-title">
          <p className="eyebrow">02 · IA</p>
          <h2 id="model-title" className="mt-3 text-xl font-semibold">
            Modèle utilisé
          </h2>
          <p className="muted mt-3 leading-7">
            Le backend appelle Google Gemini avec le modèle{" "}
            <code className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-sm text-teal-100">
              gemini-3.5-flash-lite
            </code>
            , une variante légère choisie pour des réponses rapides et un traitement
            sobre.
          </p>
          <p className="muted mt-3 text-sm leading-6">
            Le cahier des charges mentionnait gemini-2.5-flash ; la route actuellement
            déployée utilise gemini-3.5-flash-lite. Cette page indique le modèle
            réellement configuré.
          </p>
        </section>

        <section className="panel p-6 sm:p-7" aria-labelledby="data-title">
          <p className="eyebrow">03 · Vie privée</p>
          <h2 id="data-title" className="mt-3 text-xl font-semibold">
            Données envoyées
          </h2>
          <p className="muted mt-3 leading-7">
            À chaque question, le serveur transmet à Gemini uniquement le texte de la
            question et le catalogue officiel des œuvres, lu depuis{" "}
            <code className="text-sm text-teal-100">musee_data.json</code>.
          </p>
          <p className="muted mt-3 text-sm leading-6">
            Aucune donnée personnelle ni aucun historique de navigation n&apos;est ajouté
            à cet appel. Les cookies du navigateur ne sont pas transmis à Gemini.
          </p>
        </section>

        <section className="panel p-6 sm:p-7" aria-labelledby="architecture-title">
          <p className="eyebrow">04 · Sobriété</p>
          <h2 id="architecture-title" className="mt-3 text-xl font-semibold">
            Sobriété &amp; architecture
          </h2>
          <p className="muted mt-3 leading-7">
            Une question valide déclenche un seul POST vers notre route serveur{" "}
            <code className="text-sm text-teal-100">/api/chat</code>, puis un seul
            appel à l&apos;API Gemini. Il n&apos;y a ni boucle d&apos;agents ni mémoire
            conversationnelle : chaque demande est traitée sans historique.
          </p>
          <p className="muted mt-3 text-sm leading-6">
            La clé API reste côté backend. Si le service est indisponible ou dépasse
            le délai d&apos;attente, le widget passe en mode hors-ligne et propose trois
            œuvres du catalogue, sans bloquer la visite.
          </p>
        </section>

        <section
          className="panel p-6 sm:p-7 md:col-span-2"
          aria-labelledby="limits-title"
        >
          <p className="eyebrow">05 · À savoir</p>
          <h2 id="limits-title" className="mt-3 text-xl font-semibold">
            Limites connues
          </h2>
          <ul className="muted mt-3 grid gap-2 leading-7 sm:grid-cols-2">
            <li>Le Gardien ne connaît que les archives présentes dans le catalogue du musée.</li>
            <li>
              Les œuvres datées de 2006–2026 sont présentées comme des références de
              la collection ; celles de 2026–2046 sont des projections fictionnelles.
            </li>
            <li>
              Une question trop ambiguë peut être mal interprétée ; le modèle peut
              aussi formuler une réponse imparfaite.
            </li>
            <li>
              La disponibilité dépend des quotas et du service de l&apos;API Gemini
              gratuite ; le mode hors-ligne reste accessible en cas d&apos;échec.
            </li>
          </ul>
        </section>
      </div>

      <section className="mt-16" aria-labelledby="jury-tests-title">
        <p className="eyebrow">À essayer pendant l&apos;évaluation</p>
        <h2 id="jury-tests-title" className="mt-3 text-3xl font-semibold">
          3 requêtes de test pour le jury
        </h2>
        <ol className="mt-6 grid gap-4">
          {juryTests.map((test) => (
            <li
              className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-start sm:justify-between sm:p-7"
              key={test.number}
            >
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">
                  Test {test.number} · {test.title}
                </h3>
                <blockquote className="mt-3 border-l-2 border-teal-200/50 pl-4 text-base leading-7">
                  « {test.prompt} »
                </blockquote>
                <p className="muted mt-3 text-sm leading-6">
                  <span className="font-semibold text-slate-200">Attendu :</span>{" "}
                  {test.expected}
                </p>
              </div>
              <CopyTestPrompt
                prompt={test.prompt}
                testNumber={test.number}
              />
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
