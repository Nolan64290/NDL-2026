// components/casino/sound.ts
type SoundEffect = "chip" | "click" | "spin" | "win";

class ChiptuneCasinoSound {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  play(effect: SoundEffect, isMuted: boolean) {
    if (isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (effect === "chip") {
      // Double bip métallique 8-bit de pièce d'arcade
      this.tone(ctx, 987.77, now, 0.05, "square", 0.08);
      this.tone(ctx, 1318.51, now + 0.05, 0.09, "square", 0.08);
    } else if (effect === "click") {
      this.tone(ctx, 520, now, 0.04, "square", 0.06);
    } else if (effect === "spin") {
      // Arpège descendant façon mécanisme d'arcade
      const notes = [440, 392, 349, 330, 294, 262];
      notes.forEach((freq, idx) => {
        this.tone(ctx, freq, now + idx * 0.06, 0.055, "triangle", 0.08);
      });
    } else if (effect === "win") {
      // Fanfare de victoire 8-bit (Do - Mi - Sol - Do aigu)
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, idx) => {
        this.tone(ctx, freq, now + idx * 0.09, 0.14, "square", 0.09);
      });
    }
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    start: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }
}

export const casinoSound = new ChiptuneCasinoSound();