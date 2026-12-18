import { CollisionSystem, type SolidEntity } from '../engine/Collision';
import { TILE_SIZE, type Direction, type MapData } from '../engine/types';
import { BaseEntity, DIRECTION_TO_ROW } from './Entity';

/**
 * Jugador principal con movimiento fluido de casilla en casilla (estilo Pokémon)
 * y animación de caminata en 4 direcciones.
 */
export class Player extends BaseEntity {
  public facing: Direction;
  private isMoving = false;
  private startX = 0;
  private startY = 0;
  private targetX = 0;
  private targetY = 0;
  private moveProgress = 0;
  private stepToggle = false;

  /** Velocidad en tiles por segundo */
  private readonly tilesPerSecond = 4.6;

  constructor(
    tileX: number,
    tileY: number,
    facing: Direction = 'down',
    spriteKey = 'marc1',
  ) {
    super('player', spriteKey, tileX, tileY);
    this.facing = facing;
    this.frameRow = DIRECTION_TO_ROW[facing];
    this.frameCol = 1; // Idle
  }

  setSkin(spriteKey: string): void {
    this.spriteKey = spriteKey;
  }

  get centerX(): number {
    return this.pixelX + TILE_SIZE / 2;
  }

  get centerY(): number {
    return this.pixelY + TILE_SIZE / 2;
  }

  get moving(): boolean {
    return this.isMoving;
  }

  teleport(tileX: number, tileY: number, facing: Direction): void {
    this.tileX = tileX;
    this.tileY = tileY;
    this.pixelX = tileX * TILE_SIZE;
    this.pixelY = tileY * TILE_SIZE;
    this.facing = facing;
    this.isMoving = false;
    this.moveProgress = 0;
    this.frameRow = DIRECTION_TO_ROW[facing];
    this.frameCol = 1;
  }

  update(
    dt: number,
    desiredDirection: Direction | null,
    map: MapData,
    solidEntities: readonly SolidEntity[],
  ): boolean {
    let finishedStep = false;

    if (this.isMoving) {
      this.moveProgress += dt * this.tilesPerSecond;

      if (this.moveProgress >= 1) {
        this.pixelX = this.targetX;
        this.pixelY = this.targetY;
        this.isMoving = false;
        this.moveProgress = 0;
        finishedStep = true;
      } else {
        this.pixelX = this.startX + (this.targetX - this.startX) * this.moveProgress;
        this.pixelY = this.startY + (this.targetY - this.startY) * this.moveProgress;

        // Alterna pie izquierdo / derecho durante la primera y segunda mitad del paso
        this.frameCol = this.moveProgress < 0.55 ? (this.stepToggle ? 0 : 2) : 1;
      }
    }

    if (!this.isMoving) {
      if (desiredDirection) {
        this.facing = desiredDirection;
        this.frameRow = DIRECTION_TO_ROW[desiredDirection];

        const offset = CollisionSystem.getStepOffset(desiredDirection);
        const nextTileX = this.tileX + offset.x;
        const nextTileY = this.tileY + offset.y;

        if (!CollisionSystem.isTileBlocked(map, nextTileX, nextTileY, solidEntities)) {
          this.startX = this.tileX * TILE_SIZE;
          this.startY = this.tileY * TILE_SIZE;
          this.tileX = nextTileX;
          this.tileY = nextTileY;
          this.targetX = nextTileX * TILE_SIZE;
          this.targetY = nextTileY * TILE_SIZE;
          this.moveProgress = 0;
          this.isMoving = true;
          this.stepToggle = !this.stepToggle;
          this.frameCol = this.stepToggle ? 0 : 2;
        } else {
          this.frameCol = 1;
        }
      } else {
        this.frameCol = 1;
      }
    }

    return finishedStep;
  }
}
