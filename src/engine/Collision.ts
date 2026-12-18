import { SOLID_TILES, type Direction, type MapData, type TileCoord } from './types';

export interface SolidEntity {
  tileX: number;
  tileY: number;
  solid: boolean;
}

/**
 * Sistema de colisiones basado en cuadrícula (tiles + entidades sólidas).
 */
export class CollisionSystem {
  static getStepOffset(direction: Direction): TileCoord {
    switch (direction) {
      case 'up':
        return { x: 0, y: -1 };
      case 'down':
        return { x: 0, y: 1 };
      case 'left':
        return { x: -1, y: 0 };
      case 'right':
        return { x: 1, y: 0 };
    }
  }

  static getFacingTile(tileX: number, tileY: number, direction: Direction): TileCoord {
    const offset = CollisionSystem.getStepOffset(direction);
    return {
      x: tileX + offset.x,
      y: tileY + offset.y,
    };
  }

  static isInsideMap(map: MapData, tileX: number, tileY: number): boolean {
    return tileX >= 0 && tileY >= 0 && tileX < map.width && tileY < map.height;
  }

  static isTileBlocked(
    map: MapData,
    tileX: number,
    tileY: number,
    entities: readonly SolidEntity[],
  ): boolean {
    if (!CollisionSystem.isInsideMap(map, tileX, tileY)) {
      return true;
    }

    // Si hay un warp (por ejemplo, una puerta conectada a otro mapa), permitimos pisarlo
    if (map.warps?.some((w) => w.x === tileX && w.y === tileY)) {
      return false;
    }

    const groundTile = map.ground[tileY]?.[tileX];
    if (groundTile !== undefined && SOLID_TILES.has(groundTile)) {
      return true;
    }

    const objectTile = map.objects[tileY]?.[tileX];
    if (objectTile !== undefined && objectTile >= 0 && SOLID_TILES.has(objectTile)) {
      return true;
    }

    for (const entity of entities) {
      if (entity.solid && entity.tileX === tileX && entity.tileY === tileY) {
        return true;
      }
    }

    return false;
  }
}
