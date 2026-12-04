"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import museumData from "../musee_data.json";
import styles from "../mascotte-duo.module.css";

const PREFERENCES_KEY = "ndl-musee-mascottes-v1";
const TWIN_IMAGE_PATH = "/mascots/pauliakov-2.png";
const FEATURED_WORK_NAMES = new Set([
  "T-Max",
  "Pancréas artificiel",
  "Désassembleur atomique",
]);
const GUIDE_SPEAKER = "Le Gardien";
const TWIN_SPEAKER = "Son jumeau";
const featuredWorks = museumData.salles
  .flatMap((room) => room.oeuvres)
  .filter((work) => FEATURED_WORK_NAMES.has(work.nom))
  .slice(0, 3);

type IntrusionLevel = 0 | 1 | 2 | 3;
type DialogueLine = {
  speaker: string;
  text: string;
};
type MascotPreferences = {
  level: IntrusionLevel;
  visible: boolean;
};

const levelLabels: Record<IntrusionLevel, string> = {
  0: "Silencieux",
  1: "Discret",
  2: "Bavard",
  3: "Mode Clippy",
};

const idleDialogues: DialogueLine[][] = [
  [
    { speaker: GUIDE_SPEAKER, text: "Le Pancréas artificiel est une projection de 2028." },
    { speaker: TWIN_SPEAKER, text: "Ça se branche sur une prise ou dans une purée ?" },
    { speaker: GUIDE_SPEAKER, text: "Ni l'un ni l'autre. C'est une fiction du musée, suis un peu." },
  ],
  [
    { speaker: GUIDE_SPEAKER, text: "Le T-Max est une œuvre d'archive datée de 2006." },
    { speaker: TWIN_SPEAKER, text: "Je croyais que c'était ton nouveau surnom." },
    { speaker: GUIDE_SPEAKER, text: "Très drôle. Ouvre le guide pour lire sa fiche." },
  ],
  [
    { speaker: GUIDE_SPEAKER, text: "Le Casino 2.0 est une projection pour 2032." },
    { speaker: TWIN_SPEAKER, text: "On peut y gagner une machine à remonter le temps ?" },
    { speaker: GUIDE_SPEAKER, text: "C'est fictif. Le Gardien peut t'expliquer l'œuvre." },
  ],
];

function isIntrusionLevel(value: unknown): value is IntrusionLevel {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function parsePreferences(value: unknown): MascotPreferences | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("level" in value) ||
    !("visible" in value) ||
    !isIntrusionLevel(value.level) ||
    typeof value.visible !== "boolean"
  ) {
    return null;
  }

  return { level: value.level, visible: value.visible };
}

function getNavigationDialogue(pathname: string): DialogueLine[] {
  if (pathname === "/museum") {
    return [
      { speaker: GUIDE_SPEAKER, text: "Nous voilà dans les salles du musée." },
      { speaker: TWIN_SPEAKER, text: "Je cherche la salle des goûters." },
      { speaker: GUIDE_SPEAKER, text: "Il n'y en a pas. Je peux t'aider à choisir une œuvre." },
    ];
  }

  if (pathname.startsWith("/inventions")) {
    return [
      { speaker: GUIDE_SPEAKER, text: "La collection s'agrandit à chaque détour." },
      { speaker: TWIN_SPEAKER, text: "Tu crois qu'ils exposent aussi les chaussettes ?" },
      { speaker: GUIDE_SPEAKER, text: "Non. Demande-moi plutôt une œuvre à découvrir." },
    ];
  }

  if (pathname === "/a-propos-copilote") {
    return [
      { speaker: GUIDE_SPEAKER, text: "Ici, on explique comment fonctionne le Gardien." },
      { speaker: TWIN_SPEAKER, text: "Et comment il fait semblant de me supporter." },
      { speaker: GUIDE_SPEAKER, text: "Je ne fais pas semblant. Lis aussi ses limites." },
    ];
  }

  return [
    { speaker: GUIDE_SPEAKER, text: "Une nouvelle étape dans le musée." },
    { speaker: TWIN_SPEAKER, text: "J'espère qu'on ne va pas encore se perdre." },
    { speaker: GUIDE_SPEAKER, text: "Le guide est là si tu as une question." },
  ];
}

type MascotteDuoProps = {
  copilotOpen: boolean;
  offlineMode: boolean;
  onVisibilityChange: (visible: boolean) => void;
  onOpenCopilot: () => void;
};

export function MascotteDuo({
  copilotOpen,
  offlineMode,
  onVisibilityChange,
  onOpenCopilot,
}: MascotteDuoProps) {
  const pathname = usePathname();
  const [intrusionLevel, setIntrusionLevel] = useState<IntrusionLevel>(1);
  const [mascotsVisible, setMascotsVisible] = useState(true);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [preferenceStatus, setPreferenceStatus] = useState("");
  const [dialogue, setDialogue] = useState<DialogueLine[] | null>(null);
  const [dialogueVisible, setDialogueVisible] = useState(false);
  const [dialogueTurn, setDialogueTurn] = useState(0);
  const [dialogueRun, setDialogueRun] = useState(0);
  const [showFeaturedShortcut, setShowFeaturedShortcut] = useState(false);
  const [twinImageLoaded, setTwinImageLoaded] = useState(false);
  const [twinImageUnavailable, setTwinImageUnavailable] = useState(false);
  const previousPath = useRef(pathname);
  const previousOfflineMode = useRef(offlineMode);
  const dialogueIndex = useRef(0);

  const showDialogue = useCallback((lines: DialogueLine[], showFeatured = false) => {
    setDialogue(lines);
    setDialogueTurn(0);
    setDialogueVisible(true);
    setShowFeaturedShortcut(showFeatured);
    setDialogueRun((run) => run + 1);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREFERENCES_KEY);
      if (saved) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(saved);
        } catch (error) {
          console.error("Could not parse saved mascot preferences.", error);
          setPreferenceStatus("Préférences illisibles : les réglages par défaut sont utilisés.");
          parsed = null;
        }

        const preferences = parsePreferences(parsed);
        if (preferences) {
          setIntrusionLevel(preferences.level);
          setMascotsVisible(preferences.visible);
        } else if (parsed !== null) {
          console.warn("Saved mascot preferences are invalid; using defaults.");
          setPreferenceStatus("Préférences invalides : les réglages par défaut sont utilisés.");
        }
      }
    } catch (error) {
      console.error("Could not read mascot preferences from localStorage.", error);
      setPreferenceStatus("Les préférences ne peuvent pas être lues dans ce navigateur.");
    } finally {
      setPreferencesLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;

    try {
      window.localStorage.setItem(
        PREFERENCES_KEY,
        JSON.stringify({ level: intrusionLevel, visible: mascotsVisible }),
      );
    } catch (error) {
      console.error("Could not save mascot preferences to localStorage.", error);
      setPreferenceStatus("Les préférences ne peuvent pas être enregistrées dans ce navigateur.");
    }
  }, [intrusionLevel, mascotsVisible, preferencesLoaded]);

  useEffect(() => {
    if (preferencesLoaded) onVisibilityChange(mascotsVisible);
  }, [mascotsVisible, onVisibilityChange, preferencesLoaded]);

  useEffect(() => {
    if (!preferencesLoaded || !mascotsVisible || intrusionLevel === 0 || copilotOpen) {
      return;
    }

    let timeoutId: number;
    const delay =
      intrusionLevel === 3 ? 10000 : intrusionLevel === 2 ? 20000 : 30000;

    const announceIdle = () => {
      const nextDialogue = idleDialogues[dialogueIndex.current % idleDialogues.length];
      dialogueIndex.current += 1;
      showDialogue(nextDialogue);
      if (intrusionLevel === 3) {
        timeoutId = window.setTimeout(announceIdle, delay);
      }
    };

    const scheduleIdle = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(announceIdle, delay);
    };

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "focusin",
      "scroll",
      "touchstart",
    ] as const;
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, scheduleIdle, { passive: true }),
    );
    scheduleIdle();

    return () => {
      window.clearTimeout(timeoutId);
      activityEvents.forEach((eventName) =>
        window.removeEventListener(eventName, scheduleIdle),
      );
    };
  }, [copilotOpen, intrusionLevel, mascotsVisible, preferencesLoaded, showDialogue]);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;

    if (!preferencesLoaded || !mascotsVisible || intrusionLevel === 0) return;
    showDialogue(getNavigationDialogue(pathname));
  }, [intrusionLevel, mascotsVisible, pathname, preferencesLoaded, showDialogue]);

  useEffect(() => {
    const becameOffline = offlineMode && !previousOfflineMode.current;
    previousOfflineMode.current = offlineMode;

    if (!becameOffline || !preferencesLoaded || !mascotsVisible || intrusionLevel === 0) {
      return;
    }

    showDialogue(
      [
        { speaker: GUIDE_SPEAKER, text: "Le réseau est en pause; l'IA ne répond pas." },
        { speaker: TWIN_SPEAKER, text: "Pas grave, les œuvres phares sont encore là !" },
      ],
      true,
    );
  }, [intrusionLevel, mascotsVisible, offlineMode, preferencesLoaded, showDialogue]);

  useEffect(() => {
    if (
      !dialogueVisible ||
      !dialogue ||
      dialogue.length < 2 ||
      !mascotsVisible ||
      intrusionLevel === 0 ||
      copilotOpen
    ) {
      return;
    }

    setDialogueTurn(0);
    let turn = 0;
    const intervalId = window.setInterval(() => {
      turn += 1;
      if (turn >= dialogue.length) {
        window.clearInterval(intervalId);
        return;
      }
      setDialogueTurn(turn);
    }, 3200);
    return () => window.clearInterval(intervalId);
  }, [
    copilotOpen,
    dialogue,
    dialogueRun,
    dialogueVisible,
    intrusionLevel,
    mascotsVisible,
  ]);

  function startLocalDialogue() {
    showDialogue(idleDialogues[dialogueIndex.current % idleDialogues.length]);
    dialogueIndex.current += 1;
  }

  function updateIntrusionLevel(value: string) {
    const nextLevel = Number(value);
    if (!isIntrusionLevel(nextLevel)) return;
    setPreferenceStatus("");
    setIntrusionLevel(nextLevel);
    if (nextLevel === 0) {
      setDialogueVisible(false);
      setShowFeaturedShortcut(false);
    }
  }

  function toggleMascots() {
    setPreferenceStatus("");
    setMascotsVisible((visible) => !visible);
    setDialogueVisible(false);
    setShowFeaturedShortcut(false);
  }

  return (
    <aside className={styles.duoWidget} aria-label="Mascottes des frères Pau'liakov">
      {mascotsVisible && (
        <div className={styles.mascotPair}>
          <div className={styles.twinMascot}>
            {!twinImageUnavailable && (
              <Image
                className={styles.twinImage}
                src={TWIN_IMAGE_PATH}
                alt="Pau'liakov, le frère jumeau"
                width={2048}
                height={2048}
                onLoad={() => setTwinImageLoaded(true)}
                onError={() => setTwinImageUnavailable(true)}
                style={{ visibility: twinImageLoaded ? "visible" : "hidden" }}
              />
            )}
            {(!twinImageLoaded || twinImageUnavailable) && (
              <span
                className={styles.twinPlaceholder}
                role="img"
                aria-label={
                  twinImageUnavailable
                    ? "Emplacement du frère jumeau prêt pour pauliakov-2.png"
                    : "Chargement de l'image du frère jumeau"
                }
              >
                {twinImageUnavailable ? "Jumeau à venir" : "Chargement…"}
              </span>
            )}
          </div>
        </div>
      )}

      {mascotsVisible && !copilotOpen && dialogueVisible && dialogue && (
        <div className={styles.dialogueBubble}>
          <button
            className={styles.closeDialogue}
            type="button"
            onClick={() => setDialogueVisible(false)}
            aria-label="Fermer le dialogue des frères"
          >
            ×
          </button>
          <div role="status" aria-live="polite" aria-atomic="true">
            {dialogue[dialogueTurn] && (
              <p
                className={`${styles.dialogueMessage} ${
                  dialogueTurn % 2 === 0 ? styles.firstBrother : styles.secondBrother
                }`}
                key={`${dialogue[dialogueTurn].speaker}-${dialogue[dialogueTurn].text}`}
              >
                <strong>{dialogue[dialogueTurn].speaker} :</strong>{" "}
                {dialogue[dialogueTurn].text}
              </p>
            )}
          </div>
          {showFeaturedShortcut && (
            <div className={styles.featuredWorks}>
              <p>Les œuvres phares restent consultables :</p>
              <ul>
                {featuredWorks.map((work) => (
                  <li key={work.nom}>
                    {work.nom} · {work.annee}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            className={styles.openGuide}
            type="button"
            onClick={onOpenCopilot}
            aria-label={
              showFeaturedShortcut
                ? "Ouvrir le guide et consulter les œuvres phares hors ligne"
                : "Ouvrir le copilote et poser une question"
            }
          >
            {showFeaturedShortcut ? "Voir les œuvres phares" : "Ouvrir le copilote"}
          </button>
        </div>
      )}

      <div className={styles.controls}>
        {mascotsVisible && !copilotOpen && (
          <button
            className={styles.dialogueButton}
            type="button"
            onClick={startLocalDialogue}
            aria-label="Afficher un échange local entre les frères Pau'liakov"
          >
            Leur échange
          </button>
        )}
        <button
          className={styles.visibilityButton}
          type="button"
          onClick={toggleMascots}
          aria-pressed={mascotsVisible}
          aria-label={mascotsVisible ? "Masquer les mascottes" : "Rappeler les mascottes"}
        >
          {mascotsVisible ? "Masquer" : "Rappeler"}
        </button>
        <details className={styles.settings}>
          <summary>Réglages</summary>
          <div className={styles.settingsPanel}>
            <label htmlFor="mascot-intrusion-level">
              Niveau d&apos;intrusion
              <select
                id="mascot-intrusion-level"
                aria-describedby="mascot-intrusion-help"
                value={intrusionLevel}
                onChange={(event) => updateIntrusionLevel(event.target.value)}
              >
                {([0, 1, 2, 3] as const).map((level) => (
                  <option value={level} key={level}>
                    {level} — {levelLabels[level]}
                  </option>
                ))}
              </select>
            </label>
            <p id="mascot-intrusion-help">
              Niveau 1 : après 30 s. Niveau 2 : après 20 s. Niveau 3 : après 10 s,
              puis rappels répétés. Le niveau 0 désactive les bulles automatiques.
            </p>
            <p>Les échanges des deux frères sont générés localement, sans appel IA.</p>
            {preferenceStatus && (
              <p className={styles.preferenceStatus} role="status" aria-live="polite">
                {preferenceStatus}
              </p>
            )}
          </div>
        </details>
      </div>
    </aside>
  );
}
