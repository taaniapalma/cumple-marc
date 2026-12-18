import { CollisionSystem, type SolidEntity } from '../engine/Collision';
import type { DynamicNpcPlacement, GameState } from '../engine/GameState';
import {
  TILE_SIZE,
  type ConditionalDialogue,
  type Direction,
  type MapData,
  type NpcSpawn,
  type PatrolSegment,
  type QuestIndicatorRule,
} from '../engine/types';
import {
  BaseEntity,
  DIRECTION_TO_ROW,
  oppositeDirection,
  type InteractionResult,
} from './Entity';

const LOOK_CYCLE: readonly Direction[] = ['down', 'left', 'right', 'up'];

/**
 * Personaje o mascota (NPC) interactuable con movimiento tipo Stardew Valley:
 * - Rutas cortas en bucle (2-4 tiles) con pausas de 2-4 segundos mirando alrededor.
 * - Si el jugador bloquea el camino, espera pacientemente sin empujarlo.
 * - Al hablar con él, pausa su ruta, gira hacia el jugador y la reanuda al cerrar.
 */
export class Npc extends BaseEntity {
  public readonly name: string;
  public readonly portraitKey?: string;
  public readonly isCat: boolean;
  public readonly catVoiceVariant: number;
  public facing: Direction;

  private readonly dialogueId: string;
  private readonly randomDialogueIds: readonly string[];
  private readonly proximityLines: readonly string[];
  private readonly conditionalDialogues: readonly ConditionalDialogue[];
  private readonly questIndicator?: QuestIndicatorRule;
  private readonly patrol: readonly PatrolSegment[];
  private readonly speed: number;
  private playerWasNear = false;

  private isMoving = false;
  private moveDirection: Direction;
  private startX = 0;
  private startY = 0;
  private targetX = 0;
  private targetY = 0;
  private moveProgress = 0;
  private stepToggle = false;

  private segmentIndex = 0;
  private stepsLeft = 0;
  private pauseTimer = 0;
  private glanceTimer = 0;
  private glanceIdx = 0;

  constructor(spawn: NpcSpawn, initialDelay = 0.5, placementOverride?: DynamicNpcPlacement) {
    const startTileX = placementOverride?.x ?? spawn.x;
    const startTileY = placementOverride?.y ?? spawn.y;
    const startFacing = placementOverride?.facing ?? spawn.facing;
    const activePatrol = placementOverride?.patrol ?? spawn.patrol ?? [];

    super(spawn.id, spawn.spriteKey, startTileX, startTileY);
    this.name = spawn.name;
    this.portraitKey = spawn.portraitKey;
    this.isCat = Boolean(spawn.isCat);
    this.catVoiceVariant = spawn.catVoiceVariant ?? 0;
    this.hoverName = spawn.name;
    this.facing = startFacing;
    this.moveDirection = startFacing;
    this.dialogueId = spawn.dialogueId;
    this.randomDialogueIds = spawn.randomDialogueIds ?? [];
    this.proximityLines = spawn.proximityLines ?? [];
    this.conditionalDialogues = spawn.conditionalDialogues ?? [];
    this.questIndicator = spawn.questIndicator;
    this.patrol = activePatrol;
    this.speed = spawn.speed ?? 1.65;
    this.frameRow = DIRECTION_TO_ROW[this.facing];
    this.frameCol = 1;

    if (this.patrol.length > 0) {
      this.stepsLeft = this.patrol[0].steps;
      this.pauseTimer = initialDelay;
      this.glanceTimer = 1.2;
    }
  }

  faceDirection(dir: Direction): void {
    this.facing = dir;
    this.frameRow = DIRECTION_TO_ROW[dir];
  }

  refreshQuestMarker(gameState: GameState): void {
    if (!this.questIndicator) {
      this.showQuestMarker = false;
      return;
    }
    const reqOk = (this.questIndicator.requireFlags ?? []).every((f) => gameState.hasFlag(f));
    const forbidOk = (this.questIndicator.forbidFlags ?? []).every((f) => !gameState.hasFlag(f));
    this.showQuestMarker = reqOk && forbidOk;
  }

  /** Muestra una bafarada aleatoria cuando el jugador se acerca a este NPC. */
  updateProximityBubble(playerTileX: number, playerTileY: number): void {
    if (this.proximityLines.length === 0) return;

    const dist = Math.abs(this.tileX - playerTileX) + Math.abs(this.tileY - playerTileY);
    if (dist <= 2) {
      if (!this.playerWasNear) {
        this.playerWasNear = true;
        const pick = Math.floor(Math.random() * this.proximityLines.length);
        this.proximityBubble = this.proximityLines[pick];
      }
    } else if (dist > 3) {
      this.playerWasNear = false;
      this.proximityBubble = undefined;
    }
  }

  update(dt: number, map: MapData, blockers: readonly SolidEntity[]): void {
    if (this.patrol.length === 0) return;

    if (this.isMoving) {
      this.frameRow = DIRECTION_TO_ROW[this.moveDirection];
      this.moveProgress += dt * this.speed;

      if (this.moveProgress >= 1) {
        this.pixelX = this.targetX;
        this.pixelY = this.targetY;
        this.isMoving = false;
        this.moveProgress = 0;
        this.frameCol = 1;

        this.stepsLeft -= 1;
        if (this.stepsLeft <= 0) {
          const finishedSeg = this.patrol[this.segmentIndex];
          this.pauseTimer = finishedSeg.pause ?? 2.6;
          this.glanceTimer = Math.max(0.9, this.pauseTimer * 0.45);
          this.segmentIndex = (this.segmentIndex + 1) % this.patrol.length;
          this.stepsLeft = this.patrol[this.segmentIndex].steps;
        }
      } else {
        this.pixelX = this.startX + (this.targetX - this.startX) * this.moveProgress;
        this.pixelY = this.startY + (this.targetY - this.startY) * this.moveProgress;
        this.frameCol = this.moveProgress < 0.55 ? (this.stepToggle ? 0 : 2) : 1;
      }
      return;
    }

    if (this.pauseTimer > 0) {
      this.pauseTimer = Math.max(0, this.pauseTimer - dt);
      this.frameCol = 1;

      // Durante la pausa, mira suavemente en distintas direcciones (estilo Stardew Valley)
      this.glanceTimer -= dt;
      if (this.glanceTimer <= 0 && this.pauseTimer > 0.4) {
        this.glanceIdx = (this.glanceIdx + 1) % LOOK_CYCLE.length;
        this.faceDirection(LOOK_CYCLE[this.glanceIdx]);
        this.glanceTimer = 1.4;
      }
      return;
    }

    const segment = this.patrol[this.segmentIndex];
    if (!segment || segment.steps <= 0) return;

    const dir = segment.direction;
    this.faceDirection(dir);

    const offset = CollisionSystem.getStepOffset(dir);
    const nextX = this.tileX + offset.x;
    const nextY = this.tileY + offset.y;

    // Si el jugador u otro NPC bloquea el paso, espera con paciencia sin empujar
    if (CollisionSystem.isTileBlocked(map, nextX, nextY, blockers)) {
      this.pauseTimer = 0.55;
      this.glanceTimer = 99;
      this.frameCol = 1;
      return;
    }

    this.startX = this.tileX * TILE_SIZE;
    this.startY = this.tileY * TILE_SIZE;
    this.tileX = nextX;
    this.tileY = nextY;
    this.targetX = nextX * TILE_SIZE;
    this.targetY = nextY * TILE_SIZE;
    this.moveDirection = dir;
    this.moveProgress = 0;
    this.isMoving = true;
    this.stepToggle = !this.stepToggle;
    this.frameCol = this.stepToggle ? 0 : 2;
  }

  interact(playerFacing: Direction, gameState: GameState): InteractionResult {
    this.faceDirection(oppositeDirection(playerFacing));
    this.frameCol = 1;
    if (!this.isMoving) {
      this.pauseTimer = Math.max(this.pauseTimer, 1.4);
      this.glanceTimer = 1.2;
    }

    for (const branch of this.conditionalDialogues) {
      const reqOk = (branch.requireFlags ?? []).every((f) => gameState.hasFlag(f));
      const forbidOk = (branch.forbidFlags ?? []).every((f) => !gameState.hasFlag(f));
      if (reqOk && forbidOk) {
        return { dialogueId: branch.dialogueId };
      }
    }

    if (this.randomDialogueIds.length > 0) {
      const idx = Math.floor(Math.random() * this.randomDialogueIds.length);
      return { dialogueId: this.randomDialogueIds[idx] };
    }

    return {
      dialogueId: this.dialogueId,
    };
  }
}
