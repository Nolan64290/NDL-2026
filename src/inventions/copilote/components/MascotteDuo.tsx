"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import museumData from "../musee_data.json";
import spriteStyles from "../styles.module.css";
import styles from "../mascotte-duo.module.css";
import { playSpeechSound } from "../speech-sound";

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
type ClippyPopup = {
  id: number;
  message: string;
  x: number;
  y: number;
};

const clippyMessages = [
  "J'ai mis mon sandwich en vitrine. Le Gardien demande un prêt.",
  "Le T-Max ne démarre pas avec mon café. Pourtant, je lui ai parlé poliment.",
  "Le Pancréas artificiel a-t-il un bouton pour commander des frites ?",
  "J'ai demandé au Casino 2.0 de doubler mes chaussettes. Il a refusé.",
  "J'ai classé mes idées par ordre alphabétique. La première s'appelle « Aïe ».",
  "Le musée m'a demandé de ne pas toucher. J'ai touché l'air à côté.",
  "Je voulais faire une sieste dans une vitrine, mais j'ai oublié mon oreiller.",
  "Si je tourne très vite, est-ce que je deviens une machine à remonter le goûter ?",
  "J'ai essayé de scanner mon goûter pour l'ajouter aux archives.",
  "Mon plan pour sauver le monde tient sur un post-it. Il s'est envolé.",
  "J'ai demandé une carte du musée au mur. Il m'a indiqué une porte.",
  "Je collectionne les cailloux qui ressemblent à des patates.",
];

const levelLabels: Record<IntrusionLevel, string> = {
  0: "Silencieux",
  1: "Discret",
  2: "Bavard",
  3: "Mode Clippy",
};

const idleDialogues: DialogueLine[][] = [
  [
    { speaker: GUIDE_SPEAKER, text: "Le Pancréas artificiel est une projection de 2028." },
    { speaker: TWIN_SPEAKER, text: "En 2028, je pourrai commander une purée avec option pancréas ?" },
    { speaker: GUIDE_SPEAKER, text: "Ce n'est pas un menu." },
    { speaker: TWIN_SPEAKER, text: "Dommage, j'avais déjà mis la table pour mon estomac." },
  ],
  [
    { speaker: GUIDE_SPEAKER, text: "Le T-Max est une œuvre d'archive datée de 2006." },
    { speaker: TWIN_SPEAKER, text: "J'ai essayé de le démarrer avec un café, il manque une pédale." },
    { speaker: GUIDE_SPEAKER, text: "C'est une œuvre, pas une trottinette." },
    { speaker: TWIN_SPEAKER, text: "Ça explique pourquoi mon casque ne rentrait pas." },
  ],
  [
    { speaker: GUIDE_SPEAKER, text: "Le Casino 2.0 est une projection pour 2032." },
    { speaker: TWIN_SPEAKER, text: "J'ai parié mon sandwich contre une machine à remonter le temps." },
    { speaker: GUIDE_SPEAKER, text: "Tu n'as pas de sandwich." },
    { speaker: TWIN_SPEAKER, text: "C'est pour ça que j'ai perdu. Je le savais." },
  ],
  [
    { speaker: GUIDE_SPEAKER, text: "Les archives du musée s'arrêtent en 2046." },
    { speaker: TWIN_SPEAKER, text: "Et après, elles vont où ? À la retraite ?" },
    { speaker: GUIDE_SPEAKER, text: "Les archives ne prennent pas leur retraite." },
    { speaker: TWIN_SPEAKER, text: "Alors elles peuvent garder mes chaussettes ?" },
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

function getUniqueClippyMessage(usedMessages: string[], preferredMessage?: string) {
  if (preferredMessage && !usedMessages.includes(preferredMessage)) return preferredMessage;

  const availableMessages = clippyMessages.filter(
    (message) => !usedMessages.includes(message),
  );
  const randomIndex = Math.floor(Math.random() * availableMessages.length);
  return availableMessages[randomIndex] ?? "J'ai perdu le fil. Il était pourtant juste là.";
}

function getRandomPopupPosition(existingPopups: ClippyPopup[] = []) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const estimatedWidth = Math.min(512, Math.max(0, viewportWidth - 24));
  const estimatedHeight = Math.min(240, Math.max(0, viewportHeight * 0.42));
  const minX = Math.min(estimatedWidth / 2 + 12, viewportWidth / 2);
  const minY = Math.min(estimatedHeight / 2 + 12, viewportHeight / 2);
  let bestPosition = { x: viewportWidth / 2, y: viewportHeight / 2 };
  let leastOverlap = Number.POSITIVE_INFINITY;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const position = {
      x: Math.round(minX + Math.random() * Math.max(0, viewportWidth - minX * 2)),
      y: Math.round(minY + Math.random() * Math.max(0, viewportHeight - minY * 2)),
    };
    const overlap = existingPopups.reduce((total, popup) => {
      const overlapX = Math.max(0, estimatedWidth + 12 - Math.abs(position.x - popup.x));
      const overlapY = Math.max(0, estimatedHeight + 12 - Math.abs(position.y - popup.y));
      return total + overlapX * overlapY;
    }, 0);

    if (overlap < leastOverlap) {
      bestPosition = position;
      leastOverlap = overlap;
    }
    if (overlap === 0) break;
  }

  return bestPosition;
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
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [dialogue, setDialogue] = useState<DialogueLine[] | null>(null);
  const [dialogueVisible, setDialogueVisible] = useState(false);
  const [dialogueTurn, setDialogueTurn] = useState(0);
  const [dialogueRun, setDialogueRun] = useState(0);
  const [clippyPopups, setClippyPopups] = useState<ClippyPopup[]>([]);
  const [clippySpawnLimitReached, setClippySpawnLimitReached] = useState(false);
  const [showFeaturedShortcut, setShowFeaturedShortcut] = useState(false);
  const [bodyLoaded, setBodyLoaded] = useState(false);
  const [headLoaded, setHeadLoaded] = useState(false);
  const twinImageLoaded = bodyLoaded && headLoaded;
  const [twinImageUnavailable, setTwinImageUnavailable] = useState(false);
  const [twinReacting, setTwinReacting] = useState(false);
  const previousPath = useRef(pathname);
  const previousOfflineMode = useRef(offlineMode);
  const dialogueIndex = useRef(0);
  const clippyPopupIndex = useRef(0);

  const createClippyPopup = useCallback(
    (
      usedMessages: string[],
      preferredMessage?: string,
      existingPopups: ClippyPopup[] = [],
    ) => {
      const position = getRandomPopupPosition(existingPopups);
      clippyPopupIndex.current += 1;
      return {
        id: clippyPopupIndex.current,
        message: getUniqueClippyMessage(usedMessages, preferredMessage),
        ...position,
      };
    },
    [],
  );

  const showDialogue = useCallback(
    (lines: DialogueLine[], showFeatured = false) => {
      playSpeechSound();
      const displayedLines =
        intrusionLevel === 3
          ? lines.filter((line) => line.speaker === TWIN_SPEAKER)
          : lines;
      const nextDialogue =
        displayedLines.length > 0
          ? displayedLines
          : [{ speaker: TWIN_SPEAKER, text: "Je prends le relais, mais j'ai oublié pourquoi." }];
      setDialogue(nextDialogue);
      setDialogueTurn(0);
      setDialogueVisible(true);
      setShowFeaturedShortcut(showFeatured);
      setDialogueRun((run) => run + 1);

      if (intrusionLevel === 3) {
        const usedMessages: string[] = [];
        const nextPopups =
          clippyPopups.length === 0
            ? [createClippyPopup(usedMessages, nextDialogue[0]?.text)]
            : clippyPopups.map((popup, index) => {
                const message = getUniqueClippyMessage(
                  usedMessages,
                  nextDialogue[index]?.text,
                );
                usedMessages.push(message);
                return { ...popup, message };
              });
        setClippyPopups(nextPopups);
        if (clippyPopups.length === 0) setClippySpawnLimitReached(false);
      } else {
        setClippyPopups([]);
        setClippySpawnLimitReached(false);
      }
    },
    [clippyPopups, createClippyPopup, intrusionLevel],
  );

  useEffect(() => {
    setPortalRoot(document.body);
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
    if (!twinReacting) return;

    const timeoutId = window.setTimeout(() => setTwinReacting(false), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [twinReacting]);

  useEffect(() => {
    if (preferencesLoaded) onVisibilityChange(mascotsVisible);
  }, [mascotsVisible, onVisibilityChange, preferencesLoaded]);

  useEffect(() => {
    if (!preferencesLoaded || !mascotsVisible || intrusionLevel === 0 || copilotOpen) {
      return;
    }

    let timeoutId: number;
    const delay =
      intrusionLevel === 3 ? 2000 : intrusionLevel === 2 ? 5000 : 8000;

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

  function reactToTwin() {
    setTwinReacting(true);
    showDialogue([
      {
        speaker: TWIN_SPEAKER,
        text: "OUCHH ! Tu m'as fait mal ! Je vais porter plainte auprès du musée !",
      },
    ]);
  }

  function closeDialoguePopup(popupId: number | null) {
    if (popupId === null || clippySpawnLimitReached) {
      if (popupId !== null) {
        setClippyPopups((current) => current.filter((popup) => popup.id !== popupId));
      } else {
        setClippyPopups([]);
      }
      if (popupId === null || clippyPopups.length <= 1) {
        setDialogueVisible(false);
        setShowFeaturedShortcut(false);
      }
      return;
    }

    const remaining = clippyPopups.filter((popup) => popup.id !== popupId);
    const usedMessages = remaining.map((popup) => popup.message);
    const newPopups: ClippyPopup[] = [];
    const availableSlots = Math.max(0, 8 - remaining.length);
    const popupsToOpen = Math.min(2, availableSlots);

    for (let index = 0; index < popupsToOpen; index += 1) {
      const popup = createClippyPopup(usedMessages, undefined, [...remaining, ...newPopups]);
      usedMessages.push(popup.message);
      newPopups.push(popup);
    }

    const nextPopups = [...remaining, ...newPopups];
    if (newPopups.length > 0) playSpeechSound(newPopups.length);
    setClippyPopups(nextPopups);
    if (nextPopups.length >= 8) setClippySpawnLimitReached(true);
    if (nextPopups.length === 0) {
      setDialogueVisible(false);
      setShowFeaturedShortcut(false);
    }
  }

  function openGuideFromDialogue() {
    setDialogueVisible(false);
    setClippyPopups([]);
    setShowFeaturedShortcut(false);
    onOpenCopilot();
  }

  function updateIntrusionLevel(value: string) {
    const nextLevel = Number(value);
    if (!isIntrusionLevel(nextLevel)) return;
    setPreferenceStatus("");
    setIntrusionLevel(nextLevel);
    if (nextLevel !== 3) {
      setClippyPopups([]);
      setClippySpawnLimitReached(false);
    }
    if (nextLevel === 0) {
      setDialogueVisible(false);
      setShowFeaturedShortcut(false);
    }
  }

  function toggleMascots() {
    setPreferenceStatus("");
    setMascotsVisible((visible) => !visible);
    setDialogueVisible(false);
    setClippyPopups([]);
    setClippySpawnLimitReached(false);
    setShowFeaturedShortcut(false);
  }

  const canShowDialogue =
    mascotsVisible && (!copilotOpen || twinReacting) && dialogueVisible && dialogue;

  function renderDialogueBubble(popup: ClippyPopup | null, clippy = false, index = 0) {
    const currentLine = dialogue?.[dialogueTurn];
    const popupId = popup?.id ?? null;
    const statusAttributes =
      !clippy || index === 0
        ? { role: "status" as const, "aria-live": "polite" as const, "aria-atomic": true }
        : {};

    return (
      <div
        className={`${styles.dialogueBubble} ${clippy ? styles.dialogueBubbleClippy : ""}`}
        key={popupId ?? "local"}
        style={
          clippy && popup
            ? {
                left: `${popup.x}px`,
                top: `${popup.y}px`,
                zIndex: 1001 + index,
              }
            : undefined
        }
      >
        <button
          className={styles.closeDialogue}
          type="button"
          onClick={() => closeDialoguePopup(popupId)}
          aria-label={`Fermer le dialogue${clippy ? ` ${index + 1}` : ""}`}
        >
          ×
        </button>
        {clippy && (
          <p className={styles.clippyHeading}>
            Hé, toi ! Tu m&apos;écoutes ? (Mode Clippy activé)
          </p>
        )}
        {clippy ? (
          <div className={styles.clippySpeaker}>
            <Image
              className={styles.clippySpeakerImage}
              src={TWIN_IMAGE_PATH}
              alt="Pau'liakov-2, la mascotte qui parle"
              width={128}
              height={128}
            />
            <div className={styles.clippyMessage} {...statusAttributes}>
              {popup?.message && (
                <p className={styles.dialogueMessage}>
                  <strong>{TWIN_SPEAKER} :</strong> {popup.message}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div {...statusAttributes}>
            {currentLine && (
              <p
                className={`${styles.dialogueMessage} ${
                  dialogueTurn % 2 === 0 ? styles.firstBrother : styles.secondBrother
                }`}
                key={`${currentLine.speaker}-${currentLine.text}`}
              >
                <strong>{currentLine.speaker} :</strong> {currentLine.text}
              </p>
            )}
          </div>
        )}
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
        {(!clippy || index === 0) && (
          <button
            className={styles.openGuide}
            type="button"
            onClick={openGuideFromDialogue}
            aria-label={
              showFeaturedShortcut
                ? "Ouvrir le guide et consulter les œuvres phares hors ligne"
                : "Ouvrir le copilote et poser une question"
            }
          >
            {showFeaturedShortcut ? "Voir les œuvres phares" : "Ouvrir le copilote"}
          </button>
        )}
      </div>
    );
  }

  const dialogueBubble = canShowDialogue && intrusionLevel !== 3
    ? renderDialogueBubble(null)
    : null;

  const clippyDialogue =
    canShowDialogue && intrusionLevel === 3 && portalRoot
      ? createPortal(
          <div
            className={styles.clippyPopupLayer}
            role="group"
            aria-label="Fenêtres de dialogue du mode Clippy"
          >
            {clippyPopups.map((popup, index) =>
              renderDialogueBubble(popup, true, index),
            )}
          </div>,
          portalRoot,
        )
      : null;

  return (
    <aside className={styles.duoWidget} aria-label="Mascottes des frères Pau'liakov">
      {mascotsVisible && (
        <button
          className={`${styles.mascotPair} ${
            twinReacting ? styles.mascotPairReacting : ""
          }`}
          type="button"
          onClick={reactToTwin}
          aria-label="Cliquer sur Pau'liakov-2 pour le faire réagir"
        >
          <div className={styles.twinMascot}>
            {!twinImageUnavailable && (["corps", "tete"] as const).map((part) => (
              <Image
                key={part}
                className={part === "tete" ? `${styles.twinImage} ${spriteStyles.characterHead}` : styles.twinImage}
                src={`/mascots/perso-blond-${part}.webp`}
                alt=""
                width={512}
                height={512}
                onLoad={() => part === "tete" ? setHeadLoaded(true) : setBodyLoaded(true)}
                onError={() => setTwinImageUnavailable(true)}
                style={{ visibility: twinImageLoaded ? "visible" : "hidden" }}
              />
            ))}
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
        </button>
      )}

      {dialogueBubble}
      {clippyDialogue}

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
              Niveau 1 : après 8 s. Niveau 2 : après 5 s. Niveau 3 : après 2 s,
              avec des dialogues à des endroits aléatoires et des rappels répétés. Le
              niveau 0 désactive les bulles automatiques.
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
