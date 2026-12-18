import type { AssetManager } from '../engine/AssetManager';
import type { AudioManager } from '../engine/AudioManager';
import type { DialogueChoice, DialogueLine } from '../engine/types';

export interface DialogueCompletion {
  selectedChoice?: DialogueChoice;
}

export interface DialogueOpenOptions {
  /** Retrato por defecto para las líneas con hablante de esta conversación */
  defaultPortraitKey?: string;
}

/**
 * Cuadro de diálogo retro estilo Pokémon / Stardew Valley con:
 * - Efecto máquina de escribir
 * - Retrato pixel-art detallado del personaje o gatito
 * - Opciones interactivas (trivias) navegables con teclado
 */
export class DialogueBox {
  private readonly root: HTMLDivElement;
  private readonly speakerEl: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly portraitFrameEl: HTMLDivElement;
  private readonly portraitCanvas: HTMLCanvasElement;
  private readonly portraitCtx: CanvasRenderingContext2D;
  private readonly contentEl: HTMLDivElement;
  private readonly textEl: HTMLParagraphElement;
  private readonly choicesEl: HTMLDivElement;
  private readonly nextEl: HTMLSpanElement;

  private lines: DialogueLine[] = [];
  private lineIndex = 0;
  private visibleChars = 0;
  private charTimer = 0;
  private active = false;
  private selectedChoiceIndex = 0;
  private showingChoices = false;
  private defaultPortraitKey?: string;
  private onCompleteCallback: ((result: DialogueCompletion) => void) | null = null;

  private readonly charsPerSecond = 42;

  constructor(
    container: HTMLElement,
    private readonly assets: AssetManager,
    private readonly audio: AudioManager,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'dialogue-box hidden';

    this.speakerEl = document.createElement('div');
    this.speakerEl.className = 'dialogue-speaker hidden';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'dialogue-body';

    this.portraitFrameEl = document.createElement('div');
    this.portraitFrameEl.className = 'dialogue-portrait-frame hidden';

    this.portraitCanvas = document.createElement('canvas');
    this.portraitCanvas.className = 'dialogue-portrait-canvas';
    this.portraitCanvas.width = 32;
    this.portraitCanvas.height = 32;
    this.portraitCtx = this.portraitCanvas.getContext('2d')!;
    this.portraitCtx.imageSmoothingEnabled = false;
    this.portraitFrameEl.appendChild(this.portraitCanvas);

    this.contentEl = document.createElement('div');
    this.contentEl.className = 'dialogue-content';

    this.textEl = document.createElement('p');
    this.textEl.className = 'dialogue-text';

    this.choicesEl = document.createElement('div');
    this.choicesEl.className = 'dialogue-choices hidden';

    this.nextEl = document.createElement('span');
    this.nextEl.className = 'dialogue-next';
    this.nextEl.textContent = '▼';

    this.contentEl.append(this.textEl, this.choicesEl, this.nextEl);
    this.bodyEl.append(this.portraitFrameEl, this.contentEl);
    this.root.append(this.speakerEl, this.bodyEl);
    container.appendChild(this.root);

    this.root.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.dialogue-choice-btn')) return;
      e.preventDefault();
      if (this.active && !this.showingChoices) {
        this.advance();
      }
    });
  }

  get isOpen(): boolean {
    return this.active;
  }

  open(
    lines: DialogueLine[],
    onComplete?: (result: DialogueCompletion) => void,
    options?: DialogueOpenOptions,
  ): void {
    if (lines.length === 0) {
      onComplete?.({});
      return;
    }

    this.lines = lines;
    this.lineIndex = 0;
    this.active = true;
    this.defaultPortraitKey = options?.defaultPortraitKey;
    this.onCompleteCallback = onComplete ?? null;
    this.root.classList.remove('hidden');
    this.prepareCurrentLine();
  }

  update(dt: number): void {
    if (!this.active) return;

    const currentLine = this.lines[this.lineIndex];
    if (!currentLine) return;

    if (this.visibleChars < currentLine.text.length) {
      this.charTimer += dt * this.charsPerSecond;
      const step = Math.floor(this.charTimer);
      if (step > 0) {
        this.charTimer -= step;
        this.visibleChars = Math.min(currentLine.text.length, this.visibleChars + step);
        this.textEl.textContent = currentLine.text.slice(0, this.visibleChars);
        this.audio.playTypeBlip();

        if (this.visibleChars >= currentLine.text.length) {
          this.onLineFinishedTyping(currentLine);
        }
      }
    }
  }

  moveSelection(delta: -1 | 0 | 1): void {
    if (!this.active || !this.showingChoices || delta === 0) return;
    const choices = this.lines[this.lineIndex]?.choices;
    if (!choices || choices.length === 0) return;

    this.selectedChoiceIndex = (this.selectedChoiceIndex + delta + choices.length) % choices.length;
    this.renderChoicesHighlight();
  }

  advance(): void {
    if (!this.active) return;

    const currentLine = this.lines[this.lineIndex];
    if (!currentLine) {
      this.close({});
      return;
    }

    if (this.visibleChars < currentLine.text.length) {
      this.visibleChars = currentLine.text.length;
      this.textEl.textContent = currentLine.text;
      this.onLineFinishedTyping(currentLine);
      return;
    }

    if (this.showingChoices && currentLine.choices && currentLine.choices.length > 0) {
      const chosen = currentLine.choices[this.selectedChoiceIndex];
      this.close({ selectedChoice: chosen });
      return;
    }

    this.lineIndex += 1;
    if (this.lineIndex < this.lines.length) {
      this.prepareCurrentLine();
    } else {
      this.close({});
    }
  }

  close(result: DialogueCompletion = {}): void {
    this.active = false;
    this.showingChoices = false;
    this.defaultPortraitKey = undefined;
    this.root.classList.add('hidden');
    this.root.classList.remove('speech-bubble');
    this.portraitFrameEl.classList.add('hidden');
    this.choicesEl.classList.add('hidden');
    this.choicesEl.innerHTML = '';
    this.nextEl.classList.remove('visible');
    const cb = this.onCompleteCallback;
    this.onCompleteCallback = null;
    cb?.(result);
  }

  private prepareCurrentLine(): void {
    const line = this.lines[this.lineIndex];
    this.visibleChars = 0;
    this.charTimer = 0;
    this.showingChoices = false;
    this.selectedChoiceIndex = 0;
    this.textEl.textContent = '';
    this.choicesEl.classList.add('hidden');
    this.choicesEl.innerHTML = '';
    this.nextEl.classList.remove('visible');

    if (line.speaker) {
      this.speakerEl.textContent = line.speaker;
      this.speakerEl.classList.remove('hidden');
    } else {
      this.speakerEl.classList.add('hidden');
    }

    this.updatePortrait(line);
  }

  private updatePortrait(line: DialogueLine): void {
    // Si la línea explícitamente pasa portraitKey: null, o es texto de narrador sin hablante, ocultamos el retrato
    let key: string | undefined;
    if (line.portraitKey === null) {
      key = undefined;
    } else if (line.portraitKey) {
      key = line.portraitKey;
    } else if (line.speaker) {
      key = this.defaultPortraitKey;
    }

    if (!key) {
      this.portraitFrameEl.classList.add('hidden');
      // Si hay hablante sin retrato (Tommi, Alexandra, Aitana), mostramos estilo bafarada
      this.root.classList.toggle('speech-bubble', Boolean(line.speaker));
      return;
    }

    const loaded = this.assets.get(key);
    if (!loaded) {
      this.portraitFrameEl.classList.add('hidden');
      this.root.classList.toggle('speech-bubble', Boolean(line.speaker));
      return;
    }

    this.root.classList.remove('speech-bubble');

    const img = loaded.image;
    const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height;

    if (this.portraitCanvas.width !== w || this.portraitCanvas.height !== h) {
      this.portraitCanvas.width = w;
      this.portraitCanvas.height = h;
    }

    this.portraitCtx.imageSmoothingEnabled = false;
    this.portraitCtx.clearRect(0, 0, w, h);
    this.portraitCtx.drawImage(img, 0, 0, w, h);
    this.portraitFrameEl.classList.remove('hidden');
  }

  private onLineFinishedTyping(line: DialogueLine): void {
    if (line.choices && line.choices.length > 0) {
      this.showingChoices = true;
      this.selectedChoiceIndex = 0;
      this.renderChoices(line.choices);
    } else {
      this.nextEl.classList.add('visible');
    }
  }

  private renderChoices(choices: DialogueChoice[]): void {
    this.choicesEl.innerHTML = '';
    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dialogue-choice-btn';
      btn.dataset.index = String(idx);
      btn.textContent = choice.label;
      btn.addEventListener('pointerenter', () => {
        this.selectedChoiceIndex = idx;
        this.renderChoicesHighlight();
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.close({ selectedChoice: choice });
      });
      this.choicesEl.appendChild(btn);
    });
    this.choicesEl.classList.remove('hidden');
    this.renderChoicesHighlight();
  }

  private renderChoicesHighlight(): void {
    const buttons = this.choicesEl.querySelectorAll<HTMLButtonElement>('.dialogue-choice-btn');
    buttons.forEach((btn, idx) => {
      btn.classList.toggle('selected', idx === this.selectedChoiceIndex);
    });
  }
}
