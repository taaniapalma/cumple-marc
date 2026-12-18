import type { GameState } from '../engine/GameState';

/**
 * Panel retro de Mochila (tecla I) para ver el progreso de las 4 misiones,
 * los objetos recogidos y las pistas/claves acumuladas.
 */
export class InventoryModal {
  private readonly panel: HTMLDivElement;
  private readonly missionsList: HTMLUListElement;
  private readonly itemsGrid: HTMLDivElement;
  private readonly cluesList: HTMLUListElement;
  private openState = false;

  constructor(container: HTMLElement, private readonly onClose: () => void) {
    this.panel = document.createElement('div');
    this.panel.className = 'modal-panel hidden';

    const card = document.createElement('div');
    card.className = 'retro-modal-card';

    const header = document.createElement('div');
    header.className = 'retro-modal-header';

    const title = document.createElement('h2');
    title.className = 'retro-modal-title';
    title.textContent = 'MOCHILA · PROGRESO';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'retro-mini-btn';
    closeBtn.textContent = 'CERRAR (ESC)';
    closeBtn.addEventListener('click', () => this.onClose());

    header.append(title, closeBtn);

    const missionsSection = document.createElement('div');
    missionsSection.className = 'inventory-section';
    const mTitle = document.createElement('h3');
    mTitle.textContent = 'MISIONES PRINCIPALES';
    this.missionsList = document.createElement('ul');
    this.missionsList.className = 'mission-checklist';
    missionsSection.append(mTitle, this.missionsList);

    const itemsSection = document.createElement('div');
    itemsSection.className = 'inventory-section';
    const iTitle = document.createElement('h3');
    iTitle.textContent = 'OBJETOS Y SELLOS';
    this.itemsGrid = document.createElement('div');
    this.itemsGrid.className = 'inventory-items-grid';
    itemsSection.append(iTitle, this.itemsGrid);

    const cluesSection = document.createElement('div');
    cluesSection.className = 'inventory-section';
    const cTitle = document.createElement('h3');
    cTitle.textContent = 'PISTAS Y CLAVES';
    this.cluesList = document.createElement('ul');
    this.cluesList.className = 'clue-list';
    cluesSection.append(cTitle, this.cluesList);

    card.append(header, missionsSection, itemsSection, cluesSection);
    this.panel.appendChild(card);
    container.appendChild(this.panel);
  }

  get isOpen(): boolean {
    return this.openState;
  }

  show(gameState: GameState): void {
    this.render(gameState);
    this.openState = true;
    this.panel.classList.remove('hidden');
  }

  hide(): void {
    this.openState = false;
    this.panel.classList.add('hidden');
  }

  private render(gameState: GameState): void {
    const progress = gameState.getMissionProgress();
    const missions = [
      {
        done: progress.casa,
        label: 'Su Casa — Rescatar a Mató (Laia y Mel)',
      },
      {
        done: progress.abuela,
        label: 'Casa de la Iaia — Llevar las flores a la Iaia',
      },
      {
        done: progress.saf,
        label: 'SAF — Reto de barra olímpica con Aitana',
      },
      {
        done: progress.enginyeria,
        label: "Escola d'Enginyeria — Reto Telecos (Antoni Morell)",
      },
    ];

    this.missionsList.innerHTML = '';
    for (const m of missions) {
      const li = document.createElement('li');
      li.className = m.done ? 'done' : '';
      li.textContent = `${m.done ? '★' : '□'} ${m.label}`;
      this.missionsList.appendChild(li);
    }

    const allItems = gameState.getInventory();
    const regularItems = allItems.filter((it) => it.category !== 'clue');
    const clues = allItems.filter((it) => it.category === 'clue');

    this.itemsGrid.innerHTML = '';
    if (regularItems.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'inventory-empty';
      empty.textContent = 'Todavía no llevas objetos. ¡Explora los edificios!';
      this.itemsGrid.appendChild(empty);
    } else {
      for (const item of regularItems) {
        const chip = document.createElement('div');
        chip.className = 'inventory-chip';
        chip.innerHTML = `<span class="chip-icon">${item.icon}</span><div><div class="chip-name"></div><div class="chip-desc"></div></div>`;
        chip.querySelector('.chip-name')!.textContent = item.name;
        chip.querySelector('.chip-desc')!.textContent = item.description;
        this.itemsGrid.appendChild(chip);
      }
    }

    this.cluesList.innerHTML = '';
    if (clues.length === 0) {
      const li = document.createElement('li');
      li.className = 'inventory-empty';
      li.textContent = 'Habla con Alexandra, Tommi y examina el aula para anotar pistas.';
      this.cluesList.appendChild(li);
    } else {
      for (const clue of clues) {
        const li = document.createElement('li');
        li.textContent = `${clue.icon} ${clue.name}: ${clue.description}`;
        this.cluesList.appendChild(li);
      }
    }
  }
}
