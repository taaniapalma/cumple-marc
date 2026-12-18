/**
 * Sintetizador retro ligero con Web Audio API (sin archivos MP3/WAV externos).
 * Incluye efectos de diálogo, puertas, objetos, maullidos de gato y fanfarria final.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastBlipAt = 0;

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
  }

  /** Debe llamarse en una interacción del usuario para desbloquear el contexto de audio. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  /** Sonido suave de tecleo en los diálogos (con límite de frecuencia). */
  playTypeBlip(pitchHz = 520): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBlipAt < 48) return;
    this.lastBlipAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitchHz + (Math.random() * 40 - 20), now);

    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Sonido de transición al cruzar una puerta / warp. */
  playDoorWarp(): void {
    this.playNotes([
      { freq: 330, start: 0, duration: 0.07, type: 'triangle', vol: 0.08 },
      { freq: 440, start: 0.06, duration: 0.08, type: 'triangle', vol: 0.07 },
      { freq: 587, start: 0.13, duration: 0.11, type: 'triangle', vol: 0.06 },
    ]);
  }

  /** Sonido alegre al recoger un objeto o pista. */
  playPickup(): void {
    this.playNotes([
      { freq: 587.33, start: 0, duration: 0.08, type: 'square', vol: 0.06 },
      { freq: 880, start: 0.08, duration: 0.14, type: 'square', vol: 0.06 },
    ]);
  }

  /** Sonido de acierto / misión completada. */
  playSuccess(): void {
    this.playNotes([
      { freq: 523.25, start: 0, duration: 0.09, type: 'square', vol: 0.065 },
      { freq: 659.25, start: 0.09, duration: 0.09, type: 'square', vol: 0.065 },
      { freq: 783.99, start: 0.18, duration: 0.1, type: 'square', vol: 0.065 },
      { freq: 1046.5, start: 0.28, duration: 0.22, type: 'square', vol: 0.07 },
    ]);
  }

  /** Sonido suave de error o acción bloqueada. */
  playError(): void {
    this.playNotes([
      { freq: 210, start: 0, duration: 0.1, type: 'sawtooth', vol: 0.055 },
      { freq: 165, start: 0.1, duration: 0.14, type: 'sawtooth', vol: 0.055 },
    ]);
  }

  /** Pequeño toque al pulsar botones de puzle o abrir mochila. */
  playClick(): void {
    this.playNotes([{ freq: 640, start: 0, duration: 0.04, type: 'triangle', vol: 0.05 }]);
  }

  /** Maullido retro adorable para Mel, Mató y Bonic. */
  playMeow(variant = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = variant === 0 ? 680 : variant === 1 ? 760 : 840;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /** Melodía corta de victoria para el gran final del regalo. */
  playVictoryMelody(): void {
    this.playNotes([
      { freq: 523.25, start: 0.0, duration: 0.11, type: 'square', vol: 0.065 },
      { freq: 659.25, start: 0.12, duration: 0.11, type: 'square', vol: 0.065 },
      { freq: 783.99, start: 0.24, duration: 0.11, type: 'square', vol: 0.065 },
      { freq: 1046.5, start: 0.36, duration: 0.18, type: 'square', vol: 0.075 },
      { freq: 880.0, start: 0.56, duration: 0.11, type: 'square', vol: 0.065 },
      { freq: 1046.5, start: 0.68, duration: 0.36, type: 'square', vol: 0.08 },
      // Acompañamiento suave en graves
      { freq: 261.63, start: 0.0, duration: 0.34, type: 'triangle', vol: 0.06 },
      { freq: 329.63, start: 0.36, duration: 0.3, type: 'triangle', vol: 0.06 },
      { freq: 523.25, start: 0.68, duration: 0.36, type: 'triangle', vol: 0.065 },
    ]);
  }

  private playNotes(
    notes: Array<{
      freq: number;
      start: number;
      duration: number;
      type: OscillatorType;
      vol: number;
    }>,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.linearRampToValueAtTime(n.vol, now + n.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.duration + 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }
}
