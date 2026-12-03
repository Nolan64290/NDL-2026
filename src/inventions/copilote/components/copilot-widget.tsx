"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import museumData from "../musee_data.json";
import styles from "../styles.module.css";
import { VintageMascot } from "./vintage-mascot";

const OFFLINE_REPLY =
  "Le gardien est en pause archives (mode hors-ligne activé). Voici 3 œuvres phares à découvrir :";
const FEATURED_WORK_NAMES = new Set([
  "T-Max",
  "Pancréas artificiel",
  "Désassembleur atomique",
]);
const featuredWorks = museumData.salles
  .flatMap((room) => room.oeuvres)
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
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dialogWasOpened = useRef(false);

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
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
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
      setQuestion("");
    } catch (error) {
      console.error("Chat request failed; showing offline museum highlights.", error);
      setReply(OFFLINE_REPLY);
      setOfflineMode(true);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }

  return (
    <aside className={styles.widget} aria-label="Mascotte du musée">
      <section
        id="copilot-panel"
        className={styles.panel}
        role="dialog"
        aria-label="Assistant Gardien du musée"
        hidden={!isOpen}
      >
        <div className={styles.guide}>
          <VintageMascot className={styles.mascot} />
          <div
            className={styles.speechBubble}
            aria-busy={isLoading}
          >
            <h2 className={styles.title}>Le gardien du musée</h2>
            <p role="status" aria-live="polite" aria-atomic="true">
              {isLoading ? "Le gardien feuillette ses archives..." : reply}
            </p>
            {offlineMode && (
              <ul className={styles.offlineWorks} aria-label="Œuvres phares du musée">
                {featuredWorks.map((work) => (
                  <li className={styles.offlineWork} key={work.nom}>
                    <details>
                      <summary aria-label={`Afficher les détails de ${work.nom}, ${work.annee}`}>
                        {work.nom} · {work.annee}
                      </summary>
                      <p className={styles.offlineDescription}>{work.description}</p>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <form className={styles.form} onSubmit={submitQuestion}>
          <label className={styles.label} htmlFor="copilot-question">Écris-lui un message</label>
          <div className={styles.inputRow}>
            <input
              id="copilot-question"
              ref={inputRef}
              className={styles.input}
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Une question sur le musée…"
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
          <p className={styles.note}>
            {offlineMode
              ? "Mode hors-ligne : consulte les œuvres proposées ci-dessus."
              : "Pose une question sur les œuvres du musée."}
          </p>
          <Link className={styles.documentationLink} href="/a-propos-copilote">
            Comment marche ce guide ?
          </Link>
        </form>
      </section>

      <button
        className={styles.toggle}
        type="button"
        ref={toggleRef}
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls="copilot-panel"
        aria-haspopup="dialog"
        aria-label={isOpen ? "Masquer le guide" : "Afficher le guide"}
      >
        <span className={styles.togglePortrait} aria-hidden="true">
          <VintageMascot className={styles.launcherMascot} aria-hidden="true" focusable="false" />
        </span>
        <span className={styles.toggleBadge} aria-hidden="true">
          {isOpen ? <X size={15} /> : <MessageCircle size={15} />}
        </span>
        <span className={styles.toggleTooltip} aria-hidden="true">
          {isOpen ? "Masquer le guide" : "Parler au guide"}
        </span>
      </button>
    </aside>
  );
}
