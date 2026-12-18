export type UpdateCallback = (dt: number) => void;
export type RenderCallback = () => void;

/**
 * Bucle principal con requestAnimationFrame y delta-time acotado
 * para evitar saltos bruscos al cambiar de pestaña.
 */
export class GameLoop {
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private running = false;

  constructor(
    private readonly onUpdate: UpdateCallback,
    private readonly onRender: RenderCallback,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (timestamp: number): void => {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    // Limitamos dt a 50ms máximo para estabilidad en móviles o tabs inactivas
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.onUpdate(dt);
    this.onRender();

    this.rafId = requestAnimationFrame(this.tick);
  };
}
