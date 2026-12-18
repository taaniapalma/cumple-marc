import { GAME_TEXTS } from '../data/dialogues';

/**
 * Pantalla de título limpia y minimalista, con botón para empezar y para elegir skin.
 */
export class TitleScreen {
  private readonly panel: HTMLDivElement;

  constructor(
    container: HTMLElement,
    onStart: () => void,
    onOpenSkins: () => void,
  ) {
    this.panel = document.createElement('div');
    this.panel.className = 'screen-panel';

    const heading = document.createElement('h1');
    heading.className = 'screen-heading';
    heading.textContent = GAME_TEXTS.titleHeading;

    const subtitle = document.createElement('p');
    subtitle.className = 'screen-subtitle';
    subtitle.textContent = GAME_TEXTS.titleSubtitle;

    const btnRow = document.createElement('div');
    btnRow.className = 'title-btn-row';

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'retro-btn';
    startBtn.textContent = GAME_TEXTS.titleButton;
    startBtn.addEventListener('click', onStart);

    const skinBtn = document.createElement('button');
    skinBtn.type = 'button';
    skinBtn.className = 'retro-mini-btn';
    skinBtn.textContent = 'CAMBIAR SKIN';
    skinBtn.addEventListener('click', onOpenSkins);

    btnRow.append(startBtn, skinBtn);

    const prompt = document.createElement('div');
    prompt.className = 'screen-prompt';
    prompt.textContent = GAME_TEXTS.titlePrompt;

    this.panel.append(heading, subtitle, btnRow, prompt);
    container.appendChild(this.panel);
  }

  show(): void {
    this.panel.classList.remove('hidden');
  }

  hide(): void {
    this.panel.classList.add('hidden');
  }
}
