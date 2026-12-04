"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import Image from "next/image";
import museumData from "../musee_data.json";
import styles from "../styles.module.css";
import { CopilotGrimoire } from "./copilot-grimoire";
import { MascotteDuo } from "./MascotteDuo";
import { playSpeechSound } from "../speech-sound";

const OFFLINE_REPLY =
  "Le gardien est en pause archives (mode hors-ligne activé). Voici 3 œuvres phares à découvrir :";
const FEATURED_WORK_NAMES = new Set([
  "T-Max",
  "Pancréas artificiel",
  "Désassembleur atomique",
]);
const works = museumData.salles.flatMap((room) => room.oeuvres);
const featuredWorks = works
  .filter((work) => FEATURED_WORK_NAMES.has(work.nom))
  .slice(0, 3);

export function CopilotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState(
    "Bonjour ! Je suis le gardien du musée. Mon carnet de réponses se prépare.",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [mascotsVisible, setMascotsVisible] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dialogWasOpened = useRef(false);

  const [selectedWork, setSelectedWork] = useState<(typeof works)[number]>();
  useEffect(() => {
    function inspect(event: MessageEvent) {
      const gallery = document.querySelector<HTMLIFrameElement>(".museum-home > iframe");
      if (!gallery || event.source !== gallery.contentWindow || event.origin !== location.origin ||
          event.data?.type !== "museum-inspection") return;
      const work = works.find(item => item.id === event.data.id);
      setSelectedWork(work);
      if (work && mascotsVisible) playSpeechSound();
    }
    window.addEventListener("message", inspect);
    return () => window.removeEventListener("message", inspect);
  }, [mascotsVisible]);

  function openCopilot() {
    setSelectedWork(undefined);
    if (isOpen) {
      inputRef.current?.focus();
      return;
    }
    playSpeechSound();
    setIsOpen(true);
  }

  function toggleCopilot() {
    if (selectedWork) { setSelectedWork(undefined); setIsOpen(false); return; }
    if (!isOpen) playSpeechSound();
    setIsOpen((open) => !open);
  }

  const handleMascotVisibilityChange = useCallback((visible: boolean) => {
    setMascotsVisible(visible);
    if (!visible) { setIsOpen(false); setSelectedWork(undefined); }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (dialogWasOpened.current) {
        dialogWasOpened.current = false;
        toggleRef.current?.focus();
      }
      return;
    }

    dialogWasOpened.current = true;
    inputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = question.trim();
    if (!message || isLoading) return;

    const controller = new AbortController();
    let didTimeout = false;
    const timeoutId = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 10000);
    setIsLoading(true);
    setOfflineMode(false);
    setReply("Le gardien feuillette ses archives...");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Chat API returned HTTP ${response.status}`);
      }

      const data: unknown = await response.json();
      if (
        typeof data !== "object" ||
        data === null ||
        !("reply" in data) ||
        typeof data.reply !== "string" ||
        !data.reply.trim()
      ) {
        throw new Error("Chat API returned an invalid reply");
      }

      setReply(data.reply.trim());
      playSpeechSound();
      setQuestion("");
    } catch (error) {
      if (didTimeout) {
        console.warn("Chat request timed out; showing offline museum highlights.");
      } else {
        console.warn("Chat request failed; showing offline museum highlights.", error);
      }
      setReply(OFFLINE_REPLY);
      playSpeechSound();
      setOfflineMode(true);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }

  return (
    <>
      {(mascotsVisible || isOpen) && (
        <aside
          className={styles.widget}
          aria-label="Mascotte du musée"
        >
          <section
            id="copilot-panel"
            className={styles.panel}
            role="dialog"
            aria-label="Assistant Gardien du musée"
            hidden={!isOpen && !selectedWork}
          >
            {selectedWork ? (
              <div className={styles.replyBubble} role="status">
                <strong>{selectedWork.nom}</strong>
                <p>{selectedWork.description}</p>
              </div>
            ) : (
            <div className={styles.bubbles}>
              <div className={styles.replyBubble} aria-busy={isLoading}>
                <p role="status" aria-live="polite" aria-atomic="true">
                  {isLoading ? "Le gardien feuillette ses archives..." : reply}
                </p>
                {offlineMode && (
                  <ul className={styles.offlineWorks} aria-label="Œuvres phares du musée">
                    {featuredWorks.map((work) => (
                      <li className={styles.offlineWork} key={work.nom}>
                        <details>
                          <summary
                            aria-label={`Afficher les détails de ${work.nom}, ${work.annee}`}
                          >
                            {work.nom} · {work.annee}
                          </summary>
                          <p className={styles.offlineDescription}>{work.description}</p>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                <CopilotGrimoire />
              </div>

              <form
                className={styles.inputBubble}
                onSubmit={submitQuestion}
                aria-label="Question au Gardien du musée"
              >
                <div className={styles.inputRow}>
                  <input
                    id="copilot-question"
                    ref={inputRef}
                    className={styles.input}
                    type="text"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="Une question sur le musée…"
                    aria-label="Votre question au Gardien"
                    maxLength={300}
                    disabled={isLoading}
                  />
                  <button
                    className={styles.sendButton}
                    type="submit"
                    disabled={isLoading || !question.trim()}
                    aria-label="Envoyer le message"
                  >
                    {isLoading ? (
                      <span className={styles.loadingIndicator} aria-hidden="true" />
                    ) : (
                      <Send size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </form>
            </div>
            )}
          </section>

          {mascotsVisible && (
            <button
              className={`${styles.characterButton} ${isOpen ? styles.characterButtonOpen : ""}`}
              type="button"
              ref={toggleRef}
              onClick={toggleCopilot}
              aria-expanded={isOpen || Boolean(selectedWork)}
              aria-controls="copilot-panel"
              aria-haspopup="dialog"
              aria-label={
                isOpen || selectedWork ? "Fermer le dialogue du Gardien" : "Ouvrir le dialogue du Gardien"
              }
            >
              {(["corps", "tete"] as const).map((part) => (
                <Image
                  key={part}
                  className={part === "tete" ? styles.characterHead : styles.characterImage}
                  src={`/mascots/perso-cheveux-noirs-${part}.webp`}
                  alt=""
                  width={512}
                  height={512}
                  priority
                />
              ))}
            </button>
          )}
        </aside>
      )}
      <MascotteDuo
        copilotOpen={isOpen || Boolean(selectedWork)}
        offlineMode={offlineMode}
        onVisibilityChange={handleMascotVisibilityChange}
        onOpenCopilot={openCopilot}
      />
    </>
  );
}
