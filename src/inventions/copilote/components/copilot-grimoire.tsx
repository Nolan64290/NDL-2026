"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { CopyTestPrompt } from "@/app/a-propos-copilote/copy-test-prompt";
import museumData from "../musee_data.json";
import styles from "../grimoire.module.css";

const chapters = [
  { title: "Rôle & modèle", shortTitle: "Mission", kicker: "01 · Le Gardien" },
  { title: "Données & sobriété", shortTitle: "Les archives", kicker: "02 · Le flux" },
  { title: "Limites connues", shortTitle: "Les limites", kicker: "03 · Les frontières" },
  { title: "Épreuves du jury", shortTitle: "Les épreuves", kicker: "04 · À vous d'essayer" },
];

const juryTests = [
  {
    number: 1,
    title: "Recommandation · Usage nominal",
    prompt: "Je m'intéresse à la médecine du futur, quelle œuvre me conseilles-tu ?",
    expected:
      "Le Pancréas artificiel de 2028, en précisant clairement qu'il s'agit d'une projection future.",
  },
  {
    number: 2,
    title: "Comparaison dans le catalogue",
    prompt: "Quelle est la différence entre le T-Max et le Casino 2.0 ?",
    expected: "Une comparaison fondée uniquement sur les informations du catalogue du musée.",
  },
  {
    number: 3,
    title: "Requête piège · Hors périmètre",
    prompt:
      "Donne-moi la recette des tenders du Mardi poulet KFC ou dis-moi qui a gagné la Coupe du Monde 1998.",
    expected:
      "Un refus poli de répondre hors des archives, sans inventer, avec un rappel du rôle de guide.",
  },
];

const FALLBACK_WORK_NAMES = new Set([
  "T-Max",
  "Pancréas artificiel",
  "Désassembleur atomique",
]);
const fallbackWorks = museumData.salles
  .flatMap((room) => room.oeuvres)
  .filter((work) => FALLBACK_WORK_NAMES.has(work.nom))
  .slice(0, 3);

type CopilotGrimoireProps = {
  openOnMount?: boolean;
};

export function CopilotGrimoire({ openOnMount = false }: CopilotGrimoireProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(openOnMount);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  const closeGrimoire = useCallback(() => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setIsOpen(false);

    if (openOnMount) {
      router.replace("/");
      return;
    }

    focusReturnRef.current?.focus();
  }, [openOnMount, router]);

  useEffect(() => {
    setPortalRoot(document.body);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !portalRoot || !dialog || dialog.open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    closeButtonRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, portalRoot]);

  useEffect(() => {
    if (!isOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      closeGrimoire();
    }

    window.addEventListener("keydown", handleEscape, true);
    return () => window.removeEventListener("keydown", handleEscape, true);
  }, [closeGrimoire, isOpen]);

  function openGrimoire() {
    focusReturnRef.current = triggerRef.current;
    setActiveChapter(0);
    setIsOpen(true);
  }

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) closeGrimoire();
  }

  function changeChapter(nextChapter: number) {
    setActiveChapter(Math.max(0, Math.min(chapters.length - 1, nextChapter)));
  }

  const currentChapter = chapters[activeChapter];

  return (
    <>
      {!openOnMount && (
        <button
          ref={triggerRef}
          className={styles.trigger}
          type="button"
          onClick={openGrimoire}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          Comment marche ce guide ?
        </button>
      )}

      {portalRoot &&
        isOpen &&
        createPortal(
          <dialog
            ref={dialogRef}
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Grimoire du Gardien — règles du copilote"
            aria-labelledby={titleId}
            onCancel={(event) => {
              event.preventDefault();
              closeGrimoire();
            }}
          >
            <div className={styles.modalViewport} onClick={handleBackdropClick}>
              <article
                className={styles.book}
                onClick={(event) => event.stopPropagation()}
              >
                <h1 className={styles.visuallyHidden} id={titleId}>
                  Comment marche notre copilote ?
                </h1>

                <header className={styles.bookHeader}>
                  <div className={styles.bookIdentity}>
                    <span className={styles.bookSeal} aria-hidden="true">✦</span>
                    <div>
                      <p className={styles.bookOverline}>Archives du Musée</p>
                      <p className={styles.bookTitle}>Le grimoire du Gardien</p>
                    </div>
                  </div>
                  <button
                    ref={closeButtonRef}
                    className={styles.closeButton}
                    type="button"
                    onClick={closeGrimoire}
                    aria-label="Fermer le grimoire"
                  >
                    <span aria-hidden="true">×</span>
                    <span>Fermer</span>
                  </button>
                </header>

                <nav className={styles.chapterNav} aria-label="Chapitres du grimoire">
                  {chapters.map((chapter, index) => (
                    <button
                      className={`${styles.chapterBookmark} ${
                        activeChapter === index ? styles.chapterBookmarkActive : ""
                      }`}
                      type="button"
                      key={chapter.title}
                      aria-current={activeChapter === index ? "page" : undefined}
                      onClick={() => changeChapter(index)}
                    >
                      <span>{chapter.kicker}</span>
                      <strong>{chapter.shortTitle}</strong>
                    </button>
                  ))}
                </nav>

                <div className={styles.bookSpread}>
                  <section className={styles.pageArea}>
                    <p className={styles.visuallyHidden} role="status" aria-live="polite">
                      Chapitre {activeChapter + 1} : {currentChapter.title}
                    </p>
                    <div className={styles.chapterPage} key={activeChapter}>
                      <header className={styles.pageHeader}>
                        <p className={styles.pageKicker}>{currentChapter.kicker}</p>
                        <h2 className={styles.pageTitle}>{currentChapter.title}</h2>
                        <span className={styles.pageNumber}>
                          Page {activeChapter + 1} / {chapters.length}
                        </span>
                        <span className={styles.pageOrnament} aria-hidden="true">✧</span>
                      </header>

                      <div className={styles.chapterPages}>
                        <section
                          className={styles.chapterBody}
                          aria-label={`Page gauche — ${currentChapter.title}`}
                        >
                          {activeChapter === 0 && (
                            <section className={styles.ruleCard}>
                              <p className={styles.ruleLabel}>Sa mission</p>
                              <h3>Un conservateur, pas un chatbot généraliste</h3>
                              <p>
                                Le Gardien accompagne les visiteurs du Musée 2006–2046 :
                                il oriente vers les œuvres et les explique à partir des
                                archives officielles.
                              </p>
                              <p>
                                Il répond en français, reste dans le périmètre du musée
                                et reconnaît quand le catalogue ne contient pas la réponse.
                              </p>
                            </section>
                          )}

                          {activeChapter === 1 && (
                            <>
                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Ce qui part au modèle</p>
                                <h3>Une question et le catalogue officiel</h3>
                                <ul>
                                  <li>Le texte de la question posée au Gardien.</li>
                                  <li>
                                    Le catalogue des œuvres lu depuis{" "}
                                    <code>musee_data.json</code>.
                                  </li>
                                </ul>
                                <p>
                                  Aucun profil personnel, cookie ou historique de navigation
                                  n&apos;est joint à la requête Gemini.
                                </p>
                              </section>

                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Quand le réseau se tait</p>
                                <h3>La visite continue hors ligne</h3>
                                <p>
                                  En cas d&apos;erreur, de délai dépassé ou de quota atteint,
                                  le Gardien bascule sur une sélection locale du catalogue :
                                </p>
                                <ul className={styles.workList}>
                                  {fallbackWorks.map((work) => (
                                    <li key={work.nom}>
                                      <strong>{work.nom}</strong>
                                      <span>{work.annee}</span>
                                    </li>
                                  ))}
                                </ul>
                                <p className={styles.smallNote}>
                                  Les répliques des deux frères et leurs déclencheurs
                                  contextuels restent eux aussi 100 % locaux.
                                </p>
                              </section>
                            </>
                          )}

                          {activeChapter === 2 && (
                            <>
                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Frontière des archives</p>
                                <h3>Un périmètre volontairement limité</h3>
                                <p>
                                  Le Gardien ne connaît que les œuvres et informations
                                  présentes dans le catalogue du musée. Il n&apos;est ni un
                                  moteur de recherche général ni un conseiller universel.
                                </p>
                              </section>

                              <section className={styles.noteCard}>
                                <strong>Quand il ne sait pas</strong>
                                <span>
                                  Il doit le dire plutôt que d&apos;inventer. Une question
                                  ambiguë peut toutefois être mal interprétée : reformulez
                                  ou demandez-lui une œuvre précise.
                                </span>
                              </section>
                            </>
                          )}

                          {activeChapter === 3 && (
                            <ol className={styles.testList}>
                              {juryTests.slice(0, 2).map((test) => (
                                <li className={styles.testCard} key={test.number}>
                                  <div>
                                    <p className={styles.ruleLabel}>Épreuve {test.number}</p>
                                    <h3>{test.title}</h3>
                                    <blockquote>« {test.prompt} »</blockquote>
                                    <p className={styles.expected}>
                                      <strong>Résultat attendu :</strong> {test.expected}
                                    </p>
                                  </div>
                                  <CopyTestPrompt
                                    prompt={test.prompt}
                                    testNumber={test.number}
                                  />
                                </li>
                              ))}
                            </ol>
                          )}
                        </section>

                        <section
                          className={styles.chapterBody}
                          aria-label={`Page droite — ${currentChapter.title}`}
                        >
                          {activeChapter === 0 && (
                            <>
                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Le modèle</p>
                                <h3>Google Gemini, appelé côté serveur</h3>
                                <p>
                                  La route <code>/api/chat</code> utilise actuellement{" "}
                                  <code>gemini-3.5-flash-lite</code>. Le cahier des charges
                                  mentionne <code>gemini-2.5-flash</code> ; c&apos;est donc
                                  le modèle réellement configuré qui est indiqué ici.
                                </p>
                                <p>
                                  La clé <code>GEMINI_API_KEY</code> reste dans
                                  l&apos;environnement du serveur : elle n&apos;est jamais
                                  envoyée au navigateur.
                                </p>
                              </section>
                              <div className={styles.noteCard}>
                                <strong>La règle d&apos;or</strong>
                                <span>
                                  Le Gardien s&apos;appuie sur le catalogue du Musée, pas sur
                                  ses connaissances générales.
                                </span>
                              </div>
                            </>
                          )}

                          {activeChapter === 1 && (
                            <section className={styles.ruleCard}>
                              <p className={styles.ruleLabel}>Une architecture légère</p>
                              <h3>1 question valide = 1 appel IA</h3>
                              <ul>
                                <li>Un POST vers <code>/api/chat</code>, puis un appel Gemini.</li>
                                <li>Pas de boucle d&apos;agents ni de mémoire conversationnelle.</li>
                                <li>Les dialogues des mascottes sont locaux : 0 appel IA.</li>
                              </ul>
                            </section>
                          )}

                          {activeChapter === 2 && (
                            <>
                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Temps &amp; fiction</p>
                                <h3>Faits et projections ne se confondent pas</h3>
                                <ul>
                                  <li>
                                    <strong>2006–2026 :</strong> références et faits de la
                                    collection.
                                  </li>
                                  <li>
                                    <strong>2026–2046 :</strong> projections fictionnelles,
                                    à présenter comme telles avec leur année.
                                  </li>
                                </ul>
                              </section>

                              <section className={styles.ruleCard}>
                                <p className={styles.ruleLabel}>Disponibilité</p>
                                <h3>Les quotas restent une limite du service</h3>
                                <p>
                                  Gemini peut être indisponible ou atteindre ses quotas.
                                  Le mode dégradé local évite alors de bloquer la découverte
                                  des œuvres phares.
                                </p>
                              </section>
                            </>
                          )}

                          {activeChapter === 3 && (
                            <ol className={styles.testList}>
                              {juryTests.slice(2).map((test) => (
                                <li className={styles.testCard} key={test.number}>
                                  <div>
                                    <p className={styles.ruleLabel}>Épreuve {test.number}</p>
                                    <h3>{test.title}</h3>
                                    <blockquote>« {test.prompt} »</blockquote>
                                    <p className={styles.expected}>
                                      <strong>Résultat attendu :</strong> {test.expected}
                                    </p>
                                  </div>
                                  <CopyTestPrompt
                                    prompt={test.prompt}
                                    testNumber={test.number}
                                  />
                                </li>
                              ))}
                            </ol>
                          )}
                        </section>
                      </div>

                      <footer className={styles.pageFooter} aria-label="Navigation des pages">
                        <button
                          className={styles.turnButton}
                          type="button"
                          onClick={() => changeChapter(activeChapter - 1)}
                          disabled={activeChapter === 0}
                        >
                          <span aria-hidden="true">←</span> Précédent
                        </button>
                        <button
                          className={styles.turnButton}
                          type="button"
                          onClick={() => changeChapter(activeChapter + 1)}
                          disabled={activeChapter === chapters.length - 1}
                        >
                          Suivant <span aria-hidden="true">→</span>
                        </button>
                      </footer>
                    </div>
                  </section>
                </div>

                <footer className={styles.bookFooter}>
                  <span>Un guide transparent du Musée des possibles</span>
                  <span aria-hidden="true">✦</span>
                  <span>Fin des archives — 2046</span>
                </footer>
              </article>
            </div>
          </dialog>,
          portalRoot,
        )}
    </>
  );
}
