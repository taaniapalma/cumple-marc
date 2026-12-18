import type { GameState } from '../engine/GameState';
import type { ChestSpawn } from '../engine/types';
import { BaseEntity, type InteractionResult } from './Entity';

/**
 * Cofre interactuable con persistencia en `GameState`.
 * Si `requiresAllMissions` está activo, permanece cerrado hasta completar
 * los objetivos de los 3 edificios (Casa, Escola d'Enginyeria y SAF).
 */
export class Chest extends BaseEntity {
  public opened = false;
  private readonly spawn: ChestSpawn;

  constructor(spawn: ChestSpawn, gameState: GameState) {
    super(spawn.id, spawn.spriteKey, spawn.x, spawn.y);
    this.spawn = spawn;
    this.hoverName = 'Cofre';
    this.opened = gameState.isChestOpened(spawn.id);
    this.frameRow = 0;
    this.frameCol = this.opened ? 1 : 0;
  }

  interact(gameState: GameState): InteractionResult {
    if (this.spawn.requiresAllMissions && !gameState.getMissionProgress().allCompleted) {
      return {
        dialogueId: this.spawn.lockedDialogueId ?? 'gift_chest_locked',
      };
    }

    if (!this.opened) {
      this.opened = true;
      this.frameCol = 1;
      gameState.markChestOpened(this.id);
      if (this.spawn.triggersEnding) {
        gameState.setFlag('gift_found', true);
      }
      return {
        dialogueId: this.spawn.dialogueId,
        triggersEnding: Boolean(this.spawn.triggersEnding),
        marksGiftFound: Boolean(this.spawn.triggersEnding),
      };
    }

    return {
      dialogueId: this.spawn.alreadyOpenedDialogueId ?? this.spawn.dialogueId,
      triggersEnding: Boolean(this.spawn.triggersEnding),
    };
  }
}
