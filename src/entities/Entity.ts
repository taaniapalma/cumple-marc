import { TILE_SIZE, type Direction, type SpecialDialogueAction } from '../engine/types';
import type { RenderableEntity } from '../engine/Renderer';
import type { SolidEntity } from '../engine/Collision';

export const DIRECTION_TO_ROW: Record<Direction, number> = {
  down: 0,
  up: 1,
  left: 2,
  right: 3,
};

export function oppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case 'up':
      return 'down';
    case 'down':
      return 'up';
    case 'left':
      return 'right';
    case 'right':
      return 'left';
  }
}

export interface InteractionResult {
  dialogueId: string;
  triggersEnding?: boolean;
  marksGiftFound?: boolean;
  specialAction?: SpecialDialogueAction;
  pickedUpItem?: boolean;
}

export abstract class BaseEntity implements SolidEntity, RenderableEntity {
  public tileX: number;
  public tileY: number;
  public pixelX: number;
  public pixelY: number;
  public solid = true;
  public frameCol = 1;
  public frameRow = 0;
  public showInteractHint = false;
  public showQuestMarker = false;
  public proximityBubble?: string;
  public hoverName?: string;

  constructor(
    public readonly id: string,
    public spriteKey: string,
    tileX: number,
    tileY: number,
  ) {
    this.tileX = tileX;
    this.tileY = tileY;
    this.pixelX = tileX * TILE_SIZE;
    this.pixelY = tileY * TILE_SIZE;
  }
}
