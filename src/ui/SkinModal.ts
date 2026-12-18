import { PLAYER_SKINS } from '../data/sprites';
import type { AssetManager, LoadedSprite } from '../engine/AssetManager';
import type { AudioManager } from '../engine/AudioManager';

const WALK_FRAMES = [0, 1, 2, 1] as const;
// Orden de giro 360°: Frente (0) -> Derecha (3) -> Espalda (1) -> Izquierda (2)
const TURN_ORDER: ReadonlyArray<{ row: number; label: string }> = [
  { row: 0, label: 'Frente' },
  { row: 3, label: 'Derecha' },
  { row: 1, label: 'Espalda' },
  { row: 2, label: 'Izquierda' },
];

/**
 * Menú selector de skins para Marc (marc1, marc2, marc3).
 * Usa los spritesheets de alta resolución (`888x1184` px = 3x4 frames de `296x296` px)
 * en `public/assets/skins/marc*_preview.png` para animar a Marc caminando en vivo
 * en las 4 direcciones antes de confirmar.
 */
export class SkinModal {
  private readonly panel: HTMLDivElement;
  private readonly previewCanvas: HTMLCanvasElement;
  private readonly previewCtx: CanvasRenderingContext2D;
  private readonly previewNameEl: HTMLDivElement;
  private readonly dirLabelEl: HTMLSpanElement;
  private readonly optionsEl: HTMLDivElement;

  private active = false;
  private pendingSkin: string = PLAYER_SKINS[0].key;
  private onConfirmCb: ((skinKey: string) => void) | null = null;
  private onCloseCb: (() => void) | null = null;

  private rafId: number | null = null;
  private walkTimer = 0;
  private walkIdx = 0;
  private turnTimer = 0;
  private turnIdx = 0;
  private autoRotate = true;

  constructor(
    container: HTMLElement,
    private readonly assets: AssetManager,
    private readonly audio: AudioManager,
  ) {
    this.panel = document.createElement('div');
    this.panel.className = 'modal-panel hidden';

    const card = document.createElement('div');
    card.className = 'retro-modal-card skin-modal-card';

    const header = document.createElement('div');
    header.className = 'retro-modal-header';

    const title = document.createElement('h2');
    title.className = 'retro-modal-title';
    title.textContent = 'ELEGIR SKIN DE MARC';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'retro-mini-btn';
    closeBtn.textContent = 'CERRAR (ESC)';
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);

    const layout = document.createElement('div');
    layout.className = 'skin-modal-layout';

    // Columna izquierda: vista previa animada 296x296 + controles de giro
    const previewCol = document.createElement('div');
    previewCol.className = 'skin-preview-col';

    const previewFrame = document.createElement('div');
    previewFrame.className = 'skin-hires-frame';

    this.previewCanvas = document.createElement('canvas');
    this.previewCanvas.className = 'skin-hires-canvas';
    this.previewCanvas.width = 296;
    this.previewCanvas.height = 296;
    this.previewCtx = this.previewCanvas.getContext('2d')!;
    this.previewCtx.imageSmoothingEnabled = false;
    previewFrame.appendChild(this.previewCanvas);

    const turnControls = document.createElement('div');
    turnControls.className = 'skin-turn-controls';

    const prevDirBtn = document.createElement('button');
    prevDirBtn.type = 'button';
    prevDirBtn.className = 'skin-turn-btn';
    prevDirBtn.textContent = '◀';
    prevDirBtn.title = 'Girar vista';
    prevDirBtn.addEventListener('click', () => this.stepDirection(-1));

    this.dirLabelEl = document.createElement('span');
    this.dirLabelEl.className = 'skin-dir-label';
    this.dirLabelEl.textContent = 'Frente';

    const nextDirBtn = document.createElement('button');
    nextDirBtn.type = 'button';
    nextDirBtn.className = 'skin-turn-btn';
    nextDirBtn.textContent = '▶';
    nextDirBtn.title = 'Girar vista';
    nextDirBtn.addEventListener('click', () => this.stepDirection(1));

    turnControls.append(prevDirBtn, this.dirLabelEl, nextDirBtn);

    this.previewNameEl = document.createElement('div');
    this.previewNameEl.className = 'skin-preview-caption';

    previewCol.append(previewFrame, turnControls, this.previewNameEl);

    // Columna derecha: las 3 opciones + botón confirmar
    const rightCol = document.createElement('div');
    rightCol.className = 'skin-options-col';

    this.optionsEl = document.createElement('div');
    this.optionsEl.className = 'skin-options-list';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'retro-btn skin-confirm-btn';
    confirmBtn.textContent = 'CONFIRMAR SKIN';
    confirmBtn.addEventListener('click', () => this.confirm());

    rightCol.append(this.optionsEl, confirmBtn);
    layout.append(previewCol, rightCol);

    card.append(header, layout);
    this.panel.appendChild(card);
    container.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.active;
  }

  open(
    currentSkinKey: string,
    onConfirm: (skinKey: string) => void,
    onClose: () => void,
  ): void {
    this.pendingSkin = currentSkinKey;
    this.onConfirmCb = onConfirm;
    this.onCloseCb = onClose;
    this.active = true;
    this.walkTimer = 0;
    this.walkIdx = 0;
    this.turnTimer = 0;
    this.turnIdx = 0;
    this.autoRotate = true;
    this.dirLabelEl.textContent = TURN_ORDER[0].label;

    this.renderOptions();
    this.drawPreviewFrame();
    this.panel.classList.remove('hidden');
    this.startLoop();
  }

  close(): void {
    if (!this.active) return;
    this.active = false;
    this.stopLoop();
    this.panel.classList.add('hidden');
    const cb = this.onCloseCb;
    this.onCloseCb = null;
    this.onConfirmCb = null;
    cb?.();
  }

  private confirm(): void {
    if (!this.active) return;
    this.audio.playPickup();
    const chosen = this.pendingSkin;
    const cb = this.onConfirmCb;
    this.active = false;
    this.stopLoop();
    this.panel.classList.add('hidden');
    this.onConfirmCb = null;
    this.onCloseCb = null;
    cb?.(chosen);
  }

  private selectPreview(skinKey: string): void {
    this.pendingSkin = skinKey;
    this.walkIdx = 0;
    this.walkTimer = 0;
    this.turnIdx = 0;
    this.turnTimer = 0;
    this.autoRotate = true;
    this.dirLabelEl.textContent = TURN_ORDER[0].label;
    this.audio.playClick();
    this.renderOptions();
    this.drawPreviewFrame();
  }

  private stepDirection(delta: number): void {
    this.autoRotate = false;
    this.turnIdx = (this.turnIdx + delta + TURN_ORDER.length) % TURN_ORDER.length;
    this.dirLabelEl.textContent = TURN_ORDER[this.turnIdx].label;
    this.audio.playClick();
    this.drawPreviewFrame();
  }

  private startLoop(): void {
    this.stopLoop();
    let last = performance.now();
    const tick = (now: number): void => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      this.walkTimer += dt;
      if (this.walkTimer >= 0.21) {
        this.walkTimer -= 0.21;
        this.walkIdx = (this.walkIdx + 1) % WALK_FRAMES.length;
      }

      if (this.autoRotate) {
        this.turnTimer += dt;
        if (this.turnTimer >= 2.2) {
          this.turnTimer -= 2.2;
          this.turnIdx = (this.turnIdx + 1) % TURN_ORDER.length;
          this.dirLabelEl.textContent = TURN_ORDER[this.turnIdx].label;
        }
      }

      this.drawPreviewFrame();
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

  private getPreviewSprite(skinKey: string, previewKey: string): LoadedSprite | undefined {
    const hiRes = this.assets.get(previewKey);
    if (hiRes && !hiRes.isFallback) {
      return hiRes;
    }
    return this.assets.get(skinKey);
  }

  private renderOptions(): void {
    this.optionsEl.innerHTML = '';
    for (const skin of PLAYER_SKINS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-option-item';
      if (skin.key === this.pendingSkin) {
        btn.classList.add('selected');
      }

      const thumb = document.createElement('canvas');
      thumb.className = 'skin-option-thumb';
      thumb.width = 48;
      thumb.height = 48;
      const tctx = thumb.getContext('2d')!;
      tctx.imageSmoothingEnabled = false;

      const loaded = this.getPreviewSprite(skin.key, skin.previewKey);
      if (loaded) {
        const { fw, fh, isSheet } = this.resolveFrameMetrics(loaded);
        const sx = isSheet ? fw : 0; // Col 1 (idle frontal)
        tctx.drawImage(loaded.image, sx, 0, fw, fh, 0, 0, 48, 48);
      }

      const textWrap = document.createElement('div');
      textWrap.className = 'skin-option-meta';
      const title = document.createElement('div');
      title.className = 'skin-option-label';
      title.textContent = skin.label;
      const desc = document.createElement('div');
      desc.className = 'skin-option-sub';
      desc.textContent = skin.subtitle;
      textWrap.append(title, desc);

      btn.append(thumb, textWrap);
      btn.addEventListener('click', () => this.selectPreview(skin.key));
      this.optionsEl.appendChild(btn);
    }
  }

  private resolveFrameMetrics(sprite: LoadedSprite): { fw: number; fh: number; isSheet: boolean } {
    const img = sprite.image;
    const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height;

    // Detecta automáticamente spritesheets 3x4 (tanto 48x64 como 888x1184 = 296x296 por frame)
    if (w >= 3 && h >= 4 && Math.abs(w / 3 - h / 4) <= 2) {
      return {
        fw: Math.floor(w / 3),
        fh: Math.floor(h / 4),
        isSheet: true,
      };
    }

    return { fw: w, fh: h, isSheet: false };
  }

  private drawPreviewFrame(): void {
    const skin = PLAYER_SKINS.find((s) => s.key === this.pendingSkin) ?? PLAYER_SKINS[0];
    this.previewNameEl.textContent = `${skin.label} — ${skin.subtitle}`;

    const ctx = this.previewCtx;
    const size = 296;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);

    // Suelo nevadito limpio bajo Marc
    ctx.fillStyle = '#e7effa';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#d3e1f2';
    ctx.fillRect(0, size - 48, size, 48);
    ctx.fillStyle = 'rgba(29, 32, 48, 0.18)';
    ctx.fillRect(88, size - 36, size - 176, 14);

    const sprite = this.getPreviewSprite(skin.key, skin.previewKey);
    if (!sprite) return;

    const { fw, fh, isSheet } = this.resolveFrameMetrics(sprite);
    const col = isSheet ? WALK_FRAMES[this.walkIdx] : 0;
    const row = isSheet ? TURN_ORDER[this.turnIdx].row : 0;

    // Dibujamos con un ligero margen para que se vea entero y ultra nítido
    const pad = 10;
    const drawSize = size - pad * 2;
    ctx.drawImage(
      sprite.image,
      col * fw,
      row * fh,
      fw,
      fh,
      pad,
      pad - 4,
      drawSize,
      drawSize,
    );
  }
}
