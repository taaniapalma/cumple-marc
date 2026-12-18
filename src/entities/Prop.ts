import type { GameState } from '../engine/GameState';
import type { PropSpawn } from '../engine/types';
import { BaseEntity, type InteractionResult } from './Entity';

/**
 * Objeto interactuable de misión (flores para la Abuela, rack de mancuernas del SAF,
 * consola de telecomunicaciones en Enginyeria, etc.).
 */
export class WorldProp extends BaseEntity {
  public readonly name: string;
  public readonly collectible: boolean;
  private readonly spawn: PropSpawn;
  public collected = false;

  constructor(spawn: PropSpawn, gameState: GameState) {
    super(spawn.id, spawn.spriteKey, spawn.x, spawn.y);
    this.spawn = spawn;
    this.name = spawn.name;
    this.hoverName = spawn.name;
    this.collectible = Boolean(spawn.collectible);
    this.frameRow = 0;
    this.frameCol = 0;
    this.collected = gameState.isPropCollected(spawn.id);
    this.solid = !this.collected && (spawn.solid ?? true);
  }

  isVisible(gameState: GameState): boolean {
    if (this.collectible && this.collected) {
      return false;
    }
    if (this.spawn.requireFlags?.some((f) => !gameState.hasFlag(f))) {
      return false;
    }
    return true;
  }

  refreshQuestMarker(gameState: GameState): void {
    if (!this.isVisible(gameState) || !this.spawn.questIndicator) {
      this.showQuestMarker = false;
      return;
    }
    const reqOk = (this.spawn.questIndicator.requireFlags ?? []).every((f) => gameState.hasFlag(f));
    const forbidOk = (this.spawn.questIndicator.forbidFlags ?? []).every((f) => !gameState.hasFlag(f));
    this.showQuestMarker = reqOk && forbidOk;
  }

  interact(gameState: GameState): InteractionResult {
    if (this.spawn.afterFlag && gameState.hasFlag(this.spawn.afterFlag) && this.spawn.afterDialogueId) {
      return { dialogueId: this.spawn.afterDialogueId };
    }

    if (this.spawn.specialAction) {
      return {
        dialogueId: this.spawn.dialogueId,
        specialAction: this.spawn.specialAction,
      };
    }

    if (this.spawn.setsFlags) {
      for (const flag of this.spawn.setsFlags) {
        gameState.setFlag(flag, true);
      }
    }

    let pickedUpItem = false;
    if (this.spawn.grantItem) {
      gameState.addItem(this.spawn.grantItem);
      pickedUpItem = true;
    }

    if (this.collectible) {
      this.collected = true;
      this.solid = false;
      gameState.markPropCollected(this.id);
      pickedUpItem = true;
    }

    return {
      dialogueId: this.spawn.dialogueId,
      pickedUpItem,
    };
  }
}
