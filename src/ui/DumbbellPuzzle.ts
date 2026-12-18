import type { AudioManager } from '../engine/AudioManager';

interface WeightPlate {
  weight: number;
  label: string;
  color: string;
  height: number;
}

interface GymRound {
  name: string;
  targetKg: number;
  maxPlatesPerSide: number;
}

const BAR_WEIGHT = 20;

const PLATES: readonly WeightPlate[] = [
  { weight: 20, label: '20', color: '#e84855', height: 42 },
  { weight: 15, label: '15', color: '#ffd166', height: 36 },
  { weight: 10, label: '10', color: '#52e5a5', height: 30 },
  { weight: 5, label: '5', color: '#4ea8de', height: 24 },
  { weight: 2.5, label: '2.5', color: '#4a5263', height: 18 },
  { weight: 1.25, label: '1.25', color: '#cfd6e3', height: 14 },
];

const ROUNDS: readonly GymRound[] = [
  { name: 'Serie 1 · Calentamiento', targetKg: 65, maxPlatesPerSide: 3 },
  { name: 'Serie 2 · Press Banca', targetKg: 92.5, maxPlatesPerSide: 3 },
  { name: 'Serie 3 · Récord Cumple', targetKg: 107.5, maxPlatesPerSide: 4 },
];

/**
 * Reto de barra olímpica del SAF (Misión de Aitana).
 * La barra pesa 20 kg y cada disco elegido se añade de forma simétrica a AMBOS lados.
 * Marc debe calcular mentalmente los 3 pesos objetivo respetando el máximo de discos por lado.
 */
export class DumbbellPuzzle {
  private readonly panel: HTMLDivElement;
  private readonly roundLabelEl: HTMLSpanElement;
  private readonly targetEl: HTMLSpanElement;
  private readonly limitEl: HTMLSpanElement;
  private readonly barCanvas: HTMLCanvasElement;
  private readonly barCtx: CanvasRenderingContext2D;
  private readonly poolEl: HTMLDivElement;
  private readonly statusEl: HTMLParagraphElement;

  private roundIndex = 0;
  private platesPerSide: WeightPlate[] = [];
  private active = false;
  private locked = false;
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
    title.textContent = 'SAF · RETO DE LA BARRA';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'retro-mini-btn';
    closeBtn.textContent = 'SALIR (ESC)';
    closeBtn.addEventListener('click', () => this.close());

    header.append(title, closeBtn);

    const instructions = document.createElement('p');
    instructions.className = 'puzzle-instructions';
    instructions.textContent =
      'La barra olímpica pesa 20 kg. Cada disco se coloca a AMBOS lados (x2). ¡Calcula el peso exacto y pulsa LEVANTAR!';

    const meta = document.createElement('div');
    meta.className = 'barbell-meta';
    this.roundLabelEl = document.createElement('span');
    this.targetEl = document.createElement('span');
    this.targetEl.className = 'barbell-target';
    this.limitEl = document.createElement('span');
    meta.append(this.roundLabelEl, this.targetEl, this.limitEl);

    this.barCanvas = document.createElement('canvas');
    this.barCanvas.className = 'barbell-canvas';
    this.barCanvas.width = 280;
    this.barCanvas.height = 72;
    this.barCtx = this.barCanvas.getContext('2d')!;
    this.barCtx.imageSmoothingEnabled = false;

    this.poolEl = document.createElement('div');
    this.poolEl.className = 'plates-pool';

    this.statusEl = document.createElement('p');
    this.statusEl.className = 'puzzle-status';

    const actions = document.createElement('div');
    actions.className = 'puzzle-actions';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'retro-mini-btn';
    undoBtn.textContent = 'QUITAR ÚLTIMO';
    undoBtn.addEventListener('click', () => this.removeLastPlate());

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'retro-mini-btn';
    clearBtn.textContent = 'VACIAR';
    clearBtn.addEventListener('click', () => this.clearBar());

    const liftBtn = document.createElement('button');
    liftBtn.type = 'button';
    liftBtn.className = 'retro-btn';
    liftBtn.textContent = '¡LEVANTAR!';
    liftBtn.addEventListener('click', () => this.tryLift());

    actions.append(undoBtn, clearBtn, liftBtn);
    card.append(header, instructions, meta, this.barCanvas, this.poolEl, this.statusEl, actions);
    this.panel.appendChild(card);
    container.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.active;
  }

  open(onSolved: () => void, onClose: () => void): void {
    this.onSolvedCb = onSolved;
    this.onCloseCb = onClose;
    this.active = true;
    this.locked = false;
    this.roundIndex = 0;
    this.platesPerSide = [];
    this.statusEl.textContent = 'Añade discos por lado y calcula: 20 kg + 2 × (tus discos).';
    this.statusEl.className = 'puzzle-status';
    this.render();
    this.panel.classList.remove('hidden');
  }

  close(): void {
    if (!this.active) return;
    this.active = false;
    this.panel.classList.add('hidden');
    const cb = this.onCloseCb;
    this.onCloseCb = null;
    this.onSolvedCb = null;
    cb?.();
  }

  private addPlate(plate: WeightPlate): void {
    if (!this.active || this.locked) return;
    const round = ROUNDS[this.roundIndex];
    if (this.platesPerSide.length >= round.maxPlatesPerSide) {
      this.audio.playError();
      this.statusEl.textContent = `Máximo ${round.maxPlatesPerSide} discos por lado en esta serie.`;
      this.statusEl.className = 'puzzle-status error';
      return;
    }

    this.platesPerSide.push(plate);
    this.audio.playClick();
    this.statusEl.textContent = `Cargado: ${this.platesPerSide.map((p) => `${p.label}kg`).join(' + ')} en cada lado.`;
    this.statusEl.className = 'puzzle-status';
    this.render();
  }

  private removeLastPlate(): void {
    if (!this.active || this.locked || this.platesPerSide.length === 0) return;
    this.platesPerSide.pop();
    this.audio.playClick();
    this.statusEl.textContent =
      this.platesPerSide.length > 0
        ? `Cargado: ${this.platesPerSide.map((p) => `${p.label}kg`).join(' + ')} por lado.`
        : 'Barra vacía (20 kg).';
    this.statusEl.className = 'puzzle-status';
    this.render();
  }

  private clearBar(): void {
    if (!this.active || this.locked) return;
    this.platesPerSide = [];
    this.audio.playClick();
    this.statusEl.textContent = 'Barra vacía (20 kg).';
    this.statusEl.className = 'puzzle-status';
    this.render();
  }

  private tryLift(): void {
    if (!this.active || this.locked) return;
    const round = ROUNDS[this.roundIndex];
    const sideSum = this.platesPerSide.reduce((acc, p) => acc + p.weight, 0);
    const totalKg = BAR_WEIGHT + sideSum * 2;

    if (Math.abs(totalKg - round.targetKg) < 0.001) {
      this.audio.playSuccess();
      this.locked = true;

      if (this.roundIndex + 1 < ROUNDS.length) {
        this.statusEl.textContent = `¡CLAVADO! ${totalKg} kg exactos. Pasando a la siguiente serie...`;
        this.statusEl.className = 'puzzle-status success';
        window.setTimeout(() => {
          if (!this.active) return;
          this.roundIndex += 1;
          this.platesPerSide = [];
          this.locked = false;
          this.statusEl.textContent = '¡Nueva serie! Recuerda: barra de 20 kg + discos a ambos lados.';
          this.statusEl.className = 'puzzle-status';
          this.render();
        }, 850);
      } else {
        this.statusEl.textContent = `¡RÉCORD SUPERADO! ${totalKg} kg exactos. ¡Entreno completado!`;
        this.statusEl.className = 'puzzle-status success';
        const solvedCb = this.onSolvedCb;
        this.onSolvedCb = null;
        this.onCloseCb = null;
        window.setTimeout(() => {
          this.active = false;
          this.panel.classList.add('hidden');
          solvedCb?.();
        }, 850);
      }
    } else {
      this.audio.playError();
      const diff = totalKg - round.targetKg;
      if (diff > 0) {
        this.statusEl.textContent = `¡Demasiado peso! Llevas ${totalKg} kg (te pasas por +${diff} kg).`;
      } else {
        this.statusEl.textContent = `¡Muy ligero! Llevas ${totalKg} kg (te faltan ${Math.abs(diff)} kg).`;
      }
      this.statusEl.className = 'puzzle-status error';
    }
  }

  private render(): void {
    const round = ROUNDS[this.roundIndex];
    this.roundLabelEl.textContent = `${round.name} (${this.roundIndex + 1}/${ROUNDS.length})`;
    this.targetEl.textContent = `OBJETIVO: ${round.targetKg} kg`;
    this.limitEl.textContent = `Discos/lado: ${this.platesPerSide.length}/${round.maxPlatesPerSide}`;

    this.drawBarbell();

    const full = this.platesPerSide.length >= round.maxPlatesPerSide;
    this.poolEl.innerHTML = '';
    for (const plate of PLATES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plate-btn';
      btn.disabled = full || this.locked;
      btn.innerHTML = `<span class="plate-dot" style="background:${plate.color}"></span><span>+${plate.label}kg</span>`;
      btn.addEventListener('click', () => this.addPlate(plate));
      this.poolEl.appendChild(btn);
    }
  }

  private drawBarbell(): void {
    const ctx = this.barCtx;
    const w = this.barCanvas.width;
    const h = this.barCanvas.height;
    const midY = Math.floor(h / 2);

    ctx.fillStyle = '#141a29';
    ctx.fillRect(0, 0, w, h);

    // Barra olímpica central (20 kg)
    ctx.fillStyle = '#8d96a8';
    ctx.fillRect(20, midY - 2, w - 40, 4);
    ctx.fillStyle = '#cfd6e3';
    ctx.fillRect(20, midY - 2, w - 40, 1);

    // Topes interiores de la barra
    ctx.fillStyle = '#596173';
    ctx.fillRect(72, midY - 6, 4, 12);
    ctx.fillRect(w - 76, midY - 6, 4, 12);

    // Discos simétricos a izquierda y derecha
    let offset = 0;
    for (const plate of this.platesPerSide) {
      const pw = 8;
      const ph = plate.height;
      const py = Math.round(midY - ph / 2);

      // Izquierda
      const lx = 70 - offset - pw;
      ctx.fillStyle = '#0c0f17';
      ctx.fillRect(lx - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plate.color;
      ctx.fillRect(lx, py, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(lx + 1, py + 2, 2, ph - 4);

      // Derecha
      const rx = w - 70 + offset;
      ctx.fillStyle = '#0c0f17';
      ctx.fillRect(rx - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plate.color;
      ctx.fillRect(rx, py, pw, ph);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(rx + 1, py + 2, 2, ph - 4);

      offset += pw + 2;
    }

    // Etiqueta discreta "20kg" en el centro de la barra
    ctx.fillStyle = '#b8c1ec';
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BARRA 20kg', w / 2, h - 7);
  }
}
