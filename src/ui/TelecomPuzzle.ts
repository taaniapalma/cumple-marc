import type { AudioManager } from '../engine/AudioManager';

const TARGET_DIGITS = [2, 4, 3, 7]; // 2437 MHz (Canal 6 Wi-Fi IEEE 802.11: 2412 + 5*(6-1))

/**
 * Consola interactiva de Telecomunicaciones (Escola d'Enginyeria).
 * Muestra un osciloscopio pixel-art en vivo y 4 selectores de frecuencia (MHz).
 */
export class TelecomPuzzle {
  private readonly panel: HTMLDivElement;
  private readonly scopeCanvas: HTMLCanvasElement;
  private readonly scopeCtx: CanvasRenderingContext2D;
  private readonly digitsRow: HTMLDivElement;
  private readonly statusEl: HTMLParagraphElement;
  private readonly hintsEl: HTMLParagraphElement;

  private digits = [1, 0, 0, 0];
  private active = false;
  private rafId: number | null = null;
  private phase = 0;
  private onSolvedCb: (() => void) | null = null;
  private onCloseCb: (() => void) | null = null;

  constructor(container: HTMLElement, private readonly audio: AudioManager) {
    this.panel = document.createElement('div');
    this.panel.className = 'modal-panel hidden';

    const card = document.createElement('div');
    card.className = 'retro-modal-card puzzle-card';

    const header = document.createElement('div');
    header.className = 'retro-modal-header';

    const title = document.createElement('h2');
    title.className = 'retro-modal-title';
    title.textContent = 'CONSOLA TELECOS · ENGINYERIA';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'retro-mini-btn';
    closeBtn.textContent = 'SALIR (ESC)';
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);

    const instructions = document.createElement('p');
    instructions.className = 'puzzle-instructions';
    instructions.textContent =
      'Calcula e introduce la frecuencia portadora exacta (MHz) del canal activo para restablecer el enlace.';

    this.scopeCanvas = document.createElement('canvas');
    this.scopeCanvas.className = 'telecom-scope';
    this.scopeCanvas.width = 240;
    this.scopeCanvas.height = 68;
    this.scopeCtx = this.scopeCanvas.getContext('2d')!;
    this.scopeCtx.imageSmoothingEnabled = false;

    this.digitsRow = document.createElement('div');
    this.digitsRow.className = 'telecom-digits';

    this.hintsEl = document.createElement('p');
    this.hintsEl.className = 'telecom-hints';

    this.statusEl = document.createElement('p');
    this.statusEl.className = 'puzzle-status';

    const actions = document.createElement('div');
    actions.className = 'puzzle-actions';

    const tuneBtn = document.createElement('button');
    tuneBtn.type = 'button';
    tuneBtn.className = 'retro-btn';
    tuneBtn.textContent = 'SINTONIZAR SEÑAL';
    tuneBtn.addEventListener('click', () => this.tryTune());

    actions.appendChild(tuneBtn);
    card.append(
      header,
      instructions,
      this.scopeCanvas,
      this.digitsRow,
      this.hintsEl,
      this.statusEl,
      actions,
    );
    this.panel.appendChild(card);
    container.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.active;
  }

  open(clueSummary: string, onSolved: () => void, onClose: () => void): void {
    this.onSolvedCb = onSolved;
    this.onCloseCb = onClose;
    this.active = true;
    this.digits = [2, 0, 0, 0];
    this.hintsEl.textContent = clueSummary;
    this.statusEl.textContent = 'Ajusta los 4 dígitos y pulsa SINTONIZAR SEÑAL.';
    this.statusEl.className = 'puzzle-status';
    this.renderDigits();
    this.panel.classList.remove('hidden');
    this.startScopeLoop();
  }

  close(): void {
    if (!this.active) return;
    this.active = false;
    this.stopScopeLoop();
    this.panel.classList.add('hidden');
    const cb = this.onCloseCb;
    this.onCloseCb = null;
    this.onSolvedCb = null;
    cb?.();
  }

  private changeDigit(index: number, delta: number): void {
    this.digits[index] = (this.digits[index] + delta + 10) % 10;
    this.audio.playClick();
    this.renderDigits();
  }

  private tryTune(): void {
    if (!this.active) return;
    const isMatch = this.digits.every((d, i) => d === TARGET_DIGITS[i]);
    if (isMatch) {
      this.audio.playSuccess();
      this.statusEl.textContent = '¡ENLACE ESTABLECIDO! Portadora fijada en 2437 MHz (Canal 6).';
      this.statusEl.className = 'puzzle-status success';
      const solvedCb = this.onSolvedCb;
      this.onSolvedCb = null;
      this.onCloseCb = null;
      window.setTimeout(() => {
        this.active = false;
        this.stopScopeLoop();
        this.panel.classList.add('hidden');
        solvedCb?.();
      }, 750);
    } else {
      this.audio.playError();
      const val = this.digits.join('');
      this.statusEl.textContent = `${val} MHz: interferencias detectadas. Revisa tus pistas (tecla I).`;
      this.statusEl.className = 'puzzle-status error';
    }
  }

  private renderDigits(): void {
    this.digitsRow.innerHTML = '';
    this.digits.forEach((digit, idx) => {
      const col = document.createElement('div');
      col.className = 'digit-col';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'digit-arrow';
      upBtn.textContent = '▲';
      upBtn.addEventListener('click', () => this.changeDigit(idx, 1));

      const readout = document.createElement('div');
      readout.className = 'digit-readout';
      readout.textContent = String(digit);

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'digit-arrow';
      downBtn.textContent = '▼';
      downBtn.addEventListener('click', () => this.changeDigit(idx, -1));

      col.append(upBtn, readout, downBtn);
      this.digitsRow.appendChild(col);
    });

    const unit = document.createElement('span');
    unit.className = 'telecom-unit';
    unit.textContent = 'MHz';
    this.digitsRow.appendChild(unit);
  }

  private startScopeLoop(): void {
    this.stopScopeLoop();
    const tick = (): void => {
      if (!this.active) return;
      this.phase += 0.1;
      this.drawScope();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopScopeLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private drawScope(): void {
    const ctx = this.scopeCtx;
    const w = this.scopeCanvas.width;
    const h = this.scopeCanvas.height;
    const mid = Math.floor(h / 2);

    ctx.fillStyle = '#091f1a';
    ctx.fillRect(0, 0, w, h);

    // Cuadrícula sutil de osciloscopio
    ctx.fillStyle = '#143d33';
    for (let x = 0; x < w; x += 20) ctx.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 17) ctx.fillRect(0, y, w, 1);

    const currentVal = Number(this.digits.join(''));
    const targetVal = Number(TARGET_DIGITS.join(''));
    const diffRatio = Math.min(1, Math.abs(currentVal - targetVal) / 800);

    // Onda objetivo (dorada discontinua)
    ctx.fillStyle = '#ffd166';
    for (let x = 0; x < w; x += 4) {
      const y = Math.round(mid + Math.sin(x * 0.08 + this.phase) * 18);
      ctx.fillRect(x, y, 2, 2);
    }

    // Onda sintonizada del jugador (se alinea al acercarse a 2450 MHz)
    const userFreq = 0.08 + diffRatio * 0.11;
    const noise = diffRatio * 9;
    ctx.fillStyle = diffRatio === 0 ? '#52e5a5' : '#7cc6fe';
    for (let x = 0; x < w; x += 2) {
      const jitter = noise > 0 ? Math.sin(x * 0.45 - this.phase * 2) * noise : 0;
      const y = Math.round(mid + Math.sin(x * userFreq + this.phase) * 18 + jitter);
      ctx.fillRect(x, y, 2, 2);
    }
  }
}
