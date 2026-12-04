const SOUND_PATH = "/paroleFinal.mp3";
const MAX_QUEUED_SOUNDS = 8;

let speechAudio: HTMLAudioElement | null = null;
let queuedSounds = 0;
let isPlaying = false;
let warnedAboutAutoplay = false;

function playNextSound() {
  if (!speechAudio || isPlaying || queuedSounds === 0) return;

  queuedSounds -= 1;
  isPlaying = true;
  speechAudio.currentTime = 0;
  void speechAudio.play().catch((error: unknown) => {
    isPlaying = false;
    queuedSounds = 0;

    if (error instanceof DOMException && error.name === "NotAllowedError") {
      if (!warnedAboutAutoplay) {
        console.warn("The browser blocked automatic playback of paroleFinal.mp3.");
        warnedAboutAutoplay = true;
      }
      return;
    }

    console.error("Could not play the mascot speech sound.", error);
  });
}

export function playSpeechSound(count = 1) {
  if (typeof window === "undefined") return;

  if (!speechAudio) {
    speechAudio = new Audio(SOUND_PATH);
    speechAudio.preload = "auto";
    speechAudio.addEventListener("ended", () => {
      isPlaying = false;
      playNextSound();
    });
    speechAudio.addEventListener("error", () => {
      isPlaying = false;
      queuedSounds = 0;
      console.error(`Could not load the speech sound at ${SOUND_PATH}.`);
    });
  }

  queuedSounds = Math.min(
    MAX_QUEUED_SOUNDS,
    queuedSounds + Math.max(1, Math.floor(count)),
  );
  playNextSound();
}
