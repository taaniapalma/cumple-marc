import { GAME_TEXTS } from '../data/dialogues';
import type { AudioManager } from '../engine/AudioManager';

/**
 * ============================================================================
 * ESCENA FINAL: ANIMACIÓN DEL PAQUETE DE REGALO PIXEL ART (FÁCIL DE SUSTITUIR)
 * ============================================================================
 *
 * Cómo reemplazar el paquete temporal por tu propio pixel art definitivo:
 * 1. Guarda tu imagen en: `public/assets/gift_box.png`
 *    - Puedes usar UNA sola imagen cuadrada (ej. 32x32 o 64x64 px), o
 *    - Un spritesheet horizontal de 2 frames (ej. 64x32 o 128x64 px):
 *      Frame 0 (izquierda) = paquete cerrado
 *      Frame 1 (derecha)   = paquete abierto
 * 2. Recarga el navegador: este módulo la detecta y la dibuja automáticamente
 *    con `imageSmoothingEnabled = false`. Si no existe todavía, usa el arte
 *    pixel-art temporal dibujado abajo en `drawFallbackGiftBox()`.
 */
const GIFT_BOX_ASSET_PATH = 'assets/gift_box.png';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
}

const CONFETTI_COLORS = ['#ffd166', '#e84855', '#52e5a5', '#7cc6fe', '#ff8fab', '#c77dff'];

export class GiftReveal {
  private readonly panel: HTMLDivElement;
  private readonly confettiCanvas: HTMLCanvasElement;
  private readonly confettiCtx: CanvasRenderingContext2D;
  private readonly giftCanvas: HTMLCanvasElement;
  private readonly giftCtx: CanvasRenderingContext2D;
  private readonly openPromptEl: HTMLParagraphElement;
  private readonly cardEl: HTMLDivElement;
  private readonly actionsEl: HTMLDivElement;

  private customImage: HTMLImageElement | null = null;
  private opened = false;
  private active = false;
  private rafId: number | null = null;
  private elapsed = 0;
  private confetti: ConfettiPiece[] = [];

  constructor(
    container: HTMLElement,
    private readonly audio: AudioManager,
    onReplay: () => void,
    onKeepExploring: () => void,
  ) {
    this.panel = document.createElement('div');
    this.panel.className = 'screen-panel gift-reveal-panel hidden';

    // Capa de confeti pixel-art en el fondo
    this.confettiCanvas = document.createElement('canvas');
    this.confettiCanvas.className = 'confetti-canvas';
    this.confettiCanvas.width = 320;
    this.confettiCanvas.height = 240;
    this.confettiCtx = this.confettiCanvas.getContext('2d')!;
    this.confettiCtx.imageSmoothingEnabled = false;

    const inner = document.createElement('div');
    inner.className = 'gift-reveal-inner';

    const badge = document.createElement('div');
    badge.className = 'pixel-badge';
    badge.textContent = GAME_TEXTS.endingBadge;

    const heading = document.createElement('h2');
    heading.className = 'screen-heading';
    heading.textContent = GAME_TEXTS.endingHeading;

    // Lienzo pixel-art del paquete de regalo (click o Espacio/Enter para abrir)
    this.giftCanvas = document.createElement('canvas');
    this.giftCanvas.className = 'gift-box-canvas';
    this.giftCanvas.width = 48;
    this.giftCanvas.height = 48;
    this.giftCanvas.title = 'Haz clic o pulsa Espacio para abrir el regalo';
    this.giftCtx = this.giftCanvas.getContext('2d')!;
    this.giftCtx.imageSmoothingEnabled = false;
    this.giftCanvas.addEventListener('click', () => this.openGift());

    this.openPromptEl = document.createElement('p');
    this.openPromptEl.className = 'screen-prompt';
    this.openPromptEl.textContent = 'Haz clic en el paquete o pulsa ESPACIO / ENTER para abrirlo';

    this.cardEl = document.createElement('div');
    this.cardEl.className = 'gift-card hidden';

    const cardTitle = document.createElement('h3');
    cardTitle.className = 'gift-card-title';
    cardTitle.textContent = GAME_TEXTS.giftCardTitle;

    const cardBody = document.createElement('p');
    cardBody.className = 'gift-card-body';
    cardBody.textContent = GAME_TEXTS.giftCardBody;

    this.cardEl.append(cardTitle, cardBody);

    this.actionsEl = document.createElement('div');
    this.actionsEl.className = 'gift-actions hidden';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'retro-btn';
    replayBtn.textContent = 'VOLVER A JUGAR';
    replayBtn.addEventListener('click', onReplay);

    const exploreBtn = document.createElement('button');
    exploreBtn.type = 'button';
    exploreBtn.className = 'retro-mini-btn';
    exploreBtn.textContent = 'SEGUIR EXPLORANDO';
    exploreBtn.addEventListener('click', onKeepExploring);

    this.actionsEl.append(replayBtn, exploreBtn);

    inner.append(badge, heading, this.giftCanvas, this.openPromptEl, this.cardEl, this.actionsEl);
    this.panel.append(this.confettiCanvas, inner);
    container.appendChild(this.panel);

    this.preloadCustomAsset();
  }

  get isOpen(): boolean {
    return this.active;
  }

  show(): void {
    this.active = true;
    this.opened = false;
    this.elapsed = 0;
    this.cardEl.classList.add('hidden');
    this.actionsEl.classList.add('hidden');
    this.openPromptEl.classList.remove('hidden');
    this.panel.classList.remove('hidden');
    this.spawnConfetti(55);
    this.audio.playVictoryMelody();
    this.startLoop();
  }

  hide(): void {
    this.active = false;
    this.stopLoop();
    this.panel.classList.add('hidden');
  }

  /** Llamado al pulsar Espacio/Enter durante la escena final */
  handleConfirm(): void {
    if (!this.active) return;
    if (!this.opened) {
      this.openGift();
    }
  }

  private openGift(): void {
    if (!this.active || this.opened) return;
    this.opened = true;
    this.audio.playSuccess();
    this.spawnConfetti(45);
    this.openPromptEl.classList.add('hidden');
    this.cardEl.classList.remove('hidden');
    this.actionsEl.classList.remove('hidden');
  }

  private preloadCustomAsset(): void {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        this.customImage = img;
      }
    };
    img.onerror = () => {
      this.customImage = null;
    };
    img.src = GIFT_BOX_ASSET_PATH;
  }

  private spawnConfetti(count: number): void {
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: Math.random() * 320,
        y: -Math.random() * 140,
        vx: (Math.random() - 0.5) * 28,
        vy: 30 + Math.random() * 48,
        size: Math.random() > 0.5 ? 3 : 2,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      });
    }
  }

  private startLoop(): void {
    this.stopLoop();
    let last = performance.now();
    const tick = (now: number): void => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.elapsed += dt;
      this.updateConfetti(dt);
      this.drawGiftBox();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private updateConfetti(dt: number): void {
    const ctx = this.confettiCtx;
    ctx.clearRect(0, 0, 320, 240);

    for (const p of this.confetti) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > 246) {
        p.y = -6;
        p.x = Math.random() * 320;
      }
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  private drawGiftBox(): void {
    const ctx = this.giftCtx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);

    const bounce = this.opened ? 0 : Math.round(Math.abs(Math.sin(this.elapsed * 4.5)) * -4);

    // Sombra debajo del paquete
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(12, 41, 24, 3);

    if (this.customImage) {
      const img = this.customImage;
      const isTwoFrame = img.naturalWidth === img.naturalHeight * 2;
      const frameW = isTwoFrame ? img.naturalWidth / 2 : img.naturalWidth;
      const frameH = img.naturalHeight;
      const sx = isTwoFrame && this.opened ? frameW : 0;
      ctx.drawImage(img, sx, 0, frameW, frameH, 8, 10 + bounce, 32, 32);
    } else {
      this.drawFallbackGiftBox(ctx, 8, 10 + bounce, this.opened);
    }

    // Destellos pixel art alrededor del paquete
    const blink = Math.floor(this.elapsed * 6) % 2 === 0;
    ctx.fillStyle = '#ffd166';
    if (blink) {
      ctx.fillRect(5, 8, 2, 2);
      ctx.fillRect(41, 14, 2, 2);
      ctx.fillRect(39, 34, 2, 2);
    } else {
      ctx.fillRect(8, 28, 2, 2);
      ctx.fillRect(37, 6, 2, 2);
      ctx.fillRect(10, 4, 2, 2);
    }
  }

  /**
   * Arte pixel-art temporal (32x32) del paquete de regalo.
   * Se usa automáticamente si aún no existe `public/assets/gift_box.png`.
   */
  private drawFallbackGiftBox(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    isOpen: boolean,
  ): void {
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, w, h);
    };

    if (!isOpen) {
      // Caja cerrada roja con lazo dorado
      r(4, 12, 24, 18, '#1d2030');
      r(5, 13, 22, 16, '#e84855');
      r(5, 25, 22, 4, '#b82e3b');
      // Tapa
      r(2, 9, 28, 6, '#1d2030');
      r(3, 10, 26, 4, '#ff6b78');
      // Cinta vertical y horizontal dorada
      r(14, 10, 4, 19, '#ffd166');
      r(15, 10, 2, 19, '#fff3b0');
      r(5, 19, 22, 3, '#ffd166');
      // Moño arriba
      r(9, 4, 6, 5, '#ffd166');
      r(17, 4, 6, 5, '#ffd166');
      r(14, 6, 4, 4, '#e0a82e');
      r(10, 5, 3, 2, '#fff3b0');
      r(19, 5, 3, 2, '#fff3b0');
    } else {
      // Caja abierta con resplandor y corazón pixel-art flotando
      r(4, 14, 24, 16, '#1d2030');
      r(5, 15, 22, 14, '#e84855');
      r(5, 25, 22, 4, '#b82e3b');
      r(14, 15, 4, 14, '#ffd166');
      // Interior iluminado
      r(6, 14, 20, 3, '#ffe66d');
      // Tapa inclinada detrás
      r(2, 5, 12, 4, '#ff6b78');
      r(18, 5, 12, 4, '#ff6b78');
      // Corazón flotando en el centro
      const floatY = Math.round(Math.sin(this.elapsed * 5) * 1.5);
      r(11, 4 + floatY, 4, 4, '#ff4d6d');
      r(17, 4 + floatY, 4, 4, '#ff4d6d');
      r(10, 6 + floatY, 12, 4, '#ff4d6d');
      r(12, 10 + floatY, 8, 2, '#ff4d6d');
      r(14, 12 + floatY, 4, 2, '#ff4d6d');
      r(12, 5 + floatY, 2, 2, '#ffc2d1');
    }
  }
}
