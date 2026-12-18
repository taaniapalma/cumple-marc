import { TILE_SIZE } from './types';

/**
 * Cámara centrada en el jugador y limitada a los bordes del mapa.
 * Usa coordenadas redondeadas a píxeles enteros para evitar artefactos sub-pixel.
 */
export class Camera {
  public x = 0;
  public y = 0;

  constructor(
    private readonly viewportWidth: number,
    private readonly viewportHeight: number,
  ) {}

  follow(
    targetCenterX: number,
    targetCenterY: number,
    mapWidthTiles: number,
    mapHeightTiles: number,
  ): void {
    const worldWidth = mapWidthTiles * TILE_SIZE;
    const worldHeight = mapHeightTiles * TILE_SIZE;

    if (worldWidth <= this.viewportWidth) {
      this.x = Math.round((worldWidth - this.viewportWidth) / 2);
    } else {
      const desiredX = targetCenterX - this.viewportWidth / 2;
      this.x = Math.round(Math.max(0, Math.min(desiredX, worldWidth - this.viewportWidth)));
    }

    if (worldHeight <= this.viewportHeight) {
      this.y = Math.round((worldHeight - this.viewportHeight) / 2);
    } else {
      const desiredY = targetCenterY - this.viewportHeight / 2;
      this.y = Math.round(Math.max(0, Math.min(desiredY, worldHeight - this.viewportHeight)));
    }
  }
}
