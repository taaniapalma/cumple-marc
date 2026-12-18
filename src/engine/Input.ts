import type { Direction } from './types';

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

const CONFIRM_KEYS = new Set(['Space', 'Enter', 'KeyZ', 'KeyE']);

/**
 * Gestiona el teclado en PC:
 * - Flechas / WASD: movimiento y navegación de menús
 * - Espacio / Enter / Z / E: interactuar y confirmar
 * - I: abrir / cerrar Mochila (inventario)
 * - M: silenciar / activar audio
 * - Escape: cerrar paneles abiertos
 */
export class Input {
  private readonly activeDirections: Direction[] = [];
  private confirmQueued = false;
  private menuDelta: -1 | 0 | 1 = 0;
  private inventoryQueued = false;
  private cancelQueued = false;
  private muteQueued = false;
  private skinCycleQueued = false;
  private onAnyInteract?: () => void;

  constructor(onAnyInteract?: () => void) {
    this.onAnyInteract = onAnyInteract;
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  getDirection(): Direction | null {
    if (this.activeDirections.length === 0) return null;
    return this.activeDirections[this.activeDirections.length - 1];
  }

  consumeConfirm(): boolean {
    if (!this.confirmQueued) return false;
    this.confirmQueued = false;
    return true;
  }

  consumeMenuMove(): -1 | 0 | 1 {
    const d = this.menuDelta;
    this.menuDelta = 0;
    return d;
  }

  consumeInventoryToggle(): boolean {
    if (!this.inventoryQueued) return false;
    this.inventoryQueued = false;
    return true;
  }

  consumeCancel(): boolean {
    if (!this.cancelQueued) return false;
    this.cancelQueued = false;
    return true;
  }

  consumeMuteToggle(): boolean {
    if (!this.muteQueued) return false;
    this.muteQueued = false;
    return true;
  }

  consumeSkinCycle(): boolean {
    if (!this.skinCycleQueued) return false;
    this.skinCycleQueued = false;
    return true;
  }

  clear(): void {
    this.activeDirections.length = 0;
    this.confirmQueued = false;
    this.menuDelta = 0;
    this.inventoryQueued = false;
    this.cancelQueued = false;
    this.skinCycleQueued = false;
  }

  private pushDirection(dir: Direction): void {
    const idx = this.activeDirections.indexOf(dir);
    if (idx !== -1) {
      this.activeDirections.splice(idx, 1);
    }
    this.activeDirections.push(dir);
  }

  private removeDirection(dir: Direction): void {
    const idx = this.activeDirections.indexOf(dir);
    if (idx !== -1) {
      this.activeDirections.splice(idx, 1);
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    this.onAnyInteract?.();

    const dir = KEY_TO_DIRECTION[event.code];
    if (dir) {
      event.preventDefault();
      if (!event.repeat) {
        this.pushDirection(dir);
        if (dir === 'up') this.menuDelta = -1;
        if (dir === 'down') this.menuDelta = 1;
      }
      return;
    }

    if (CONFIRM_KEYS.has(event.code)) {
      event.preventDefault();
      if (!event.repeat) {
        this.confirmQueued = true;
      }
      return;
    }

    if (event.code === 'KeyI' && !event.repeat) {
      event.preventDefault();
      this.inventoryQueued = true;
      return;
    }

    if (event.code === 'Escape' && !event.repeat) {
      event.preventDefault();
      this.cancelQueued = true;
      return;
    }

    if (event.code === 'KeyM' && !event.repeat) {
      event.preventDefault();
      this.muteQueued = true;
      return;
    }

    if (event.code === 'KeyC' && !event.repeat) {
      event.preventDefault();
      this.skinCycleQueued = true;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const dir = KEY_TO_DIRECTION[event.code];
    if (dir) {
      this.removeDirection(dir);
    }
  };

  private readonly handleBlur = (): void => {
    this.clear();
  };
}
