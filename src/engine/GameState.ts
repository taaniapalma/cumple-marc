import type { Direction, PatrolSegment } from './types';

export type MissionId = 'casa' | 'abuela' | 'saf' | 'enginyeria';

export interface MissionProgress {
  casa: boolean;
  abuela: boolean;
  saf: boolean;
  enginyeria: boolean;
  completedCount: number;
  totalCount: number;
  allCompleted: boolean;
}

export type InventoryCategory = 'item' | 'clue' | 'badge';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  description: string;
  icon: string;
}

export interface DynamicNpcPlacement {
  mapId: string;
  x: number;
  y: number;
  facing: Direction;
  patrol: PatrolSegment[];
}

/**
 * Estado global persistente del juego (se conserva intacto al cambiar de mapa).
 * Almacena banderas de misiones, inventario/pistas, cofres/objetos recogidos
 * y la ubicación dinámica de personajes que cambian de mapa (como Mató).
 */
export class GameState {
  private readonly flags = new Set<string>();
  private readonly openedChests = new Set<string>();
  private readonly collectedProps = new Set<string>();
  private readonly inventory = new Map<string, InventoryItem>();
  private readonly npcPlacements = new Map<string, DynamicNpcPlacement>();
  private playerSkin = 'marc1';

  constructor() {
    this.initDefaultPlacements();
  }

  getPlayerSkin(): string {
    return this.playerSkin;
  }

  setPlayerSkin(skinKey: string): void {
    this.playerSkin = skinKey;
  }

  reset(): void {
    this.flags.clear();
    this.openedChests.clear();
    this.collectedProps.clear();
    this.inventory.clear();
    this.npcPlacements.clear();
    this.initDefaultPlacements();
  }

  private initDefaultPlacements(): void {
    // Mató empieza escapado en el mapa exterior (overworld)
    this.npcPlacements.set('cat_mato', {
      mapId: 'overworld',
      x: 24,
      y: 16,
      facing: 'right',
      patrol: [
        { direction: 'right', steps: 3, pause: 2.2 },
        { direction: 'down', steps: 2, pause: 2.6 },
        { direction: 'left', steps: 3, pause: 2.2 },
        { direction: 'up', steps: 2, pause: 2.8 },
      ],
    });
  }

  hasFlag(flag: string): boolean {
    return this.flags.has(flag);
  }

  setFlag(flag: string, value = true): void {
    if (value) {
      this.flags.add(flag);
    } else {
      this.flags.delete(flag);
    }
  }

  isChestOpened(chestId: string): boolean {
    return this.openedChests.has(chestId);
  }

  markChestOpened(chestId: string): void {
    this.openedChests.add(chestId);
  }

  isPropCollected(propId: string): boolean {
    return this.collectedProps.has(propId);
  }

  markPropCollected(propId: string): void {
    this.collectedProps.add(propId);
  }

  addItem(item: InventoryItem): void {
    this.inventory.set(item.id, item);
  }

  removeItem(itemId: string): void {
    this.inventory.delete(itemId);
  }

  hasItem(itemId: string): boolean {
    return this.inventory.has(itemId);
  }

  getInventory(): InventoryItem[] {
    return Array.from(this.inventory.values());
  }

  getNpcPlacement(npcId: string): DynamicNpcPlacement | undefined {
    return this.npcPlacements.get(npcId);
  }

  setNpcPlacement(npcId: string, placement: DynamicNpcPlacement): void {
    this.npcPlacements.set(npcId, placement);
  }

  /**
   * Mueve a Mató de `overworld` a `casa_interior` (sin borrarlo)
   * para que vuelva a estar en casa junto a Mel.
   */
  returnMatoHome(): void {
    this.setNpcPlacement('cat_mato', {
      mapId: 'casa_interior',
      x: 3,
      y: 7,
      facing: 'right',
      patrol: [
        { direction: 'right', steps: 3, pause: 2.4 },
        { direction: 'down', steps: 2, pause: 2.8 },
        { direction: 'left', steps: 3, pause: 2.4 },
        { direction: 'up', steps: 2, pause: 2.6 },
      ],
    });
  }

  getMissionProgress(): MissionProgress {
    const casa = this.hasFlag('mission_casa_done');
    const abuela = this.hasFlag('mission_abuela_done');
    const saf = this.hasFlag('mission_saf_done');
    const enginyeria = this.hasFlag('mission_enginyeria_done');
    const completedCount = Number(casa) + Number(abuela) + Number(saf) + Number(enginyeria);

    return {
      casa,
      abuela,
      saf,
      enginyeria,
      completedCount,
      totalCount: 4,
      allCompleted: completedCount === 4,
    };
  }
}
