import type { AssetManager } from './AssetManager';
import type { Camera } from './Camera';
import type { MissionProgress } from './GameState';
import { TILE_SIZE, type BuildingLabel, type MapData } from './types';

export interface RenderableEntity {
  pixelX: number;
  pixelY: number;
  spriteKey: string;
  frameCol: number;
  frameRow: number;
  showInteractHint?: boolean;
  /** Muestra un indicador dorado "!" flotante si hay misión o pista pendiente */
  showQuestMarker?: boolean;
  /** Bafarada flotante que aparece al acercarse al personaje */
  proximityBubble?: string;
  hoverName?: string;
}

export interface WorldHudOptions {
  mapBannerText?: string;
  mapBannerAlpha?: number;
  missions?: MissionProgress;
  fadeAlpha?: number;
  /** Activa copos de nieve cayendo (solo en exteriores) */
  snowing?: boolean;
}

interface SnowFlake {
  baseX: number;
  baseY: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  size: number;
  color: string;
}

/**
 * Renderizador pixel-perfect sobre HTML5 Canvas 2D.
 * Siempre fuerza `imageSmoothingEnabled = false` y coordenadas enteras.
 */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly snowFlakes: SnowFlake[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly assets: AssetManager,
  ) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo inicializar el contexto 2D del Canvas.');
    }
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.initSnowFlakes();
  }

  private initSnowFlakes(): void {
    const count = 64;
    for (let i = 0; i < count; i++) {
      const foreground = i % 3 === 0;
      this.snowFlakes.push({
        baseX: Math.random() * 320,
        baseY: Math.random() * 240,
        speedY: foreground ? 24 + Math.random() * 14 : 13 + Math.random() * 10,
        swayAmp: foreground ? 7 + Math.random() * 5 : 4 + Math.random() * 4,
        swaySpeed: 0.9 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        size: foreground ? 2 : 1,
        color: foreground ? 'rgba(255, 255, 255, 0.92)' : 'rgba(218, 236, 255, 0.78)',
      });
    }
  }

  clear(): void {
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.fillStyle = '#0e131f';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  renderWorld(
    map: MapData,
    camera: Camera,
    entities: readonly RenderableEntity[],
    elapsedTime: number,
    hud: WorldHudOptions = {},
  ): void {
    this.clear();

    const tileset = this.assets.get(map.tilesetKey);
    if (tileset) {
      this.drawTileLayer(map.ground, tileset.image, tileset.frameWidth, tileset.frameHeight, camera);
      this.drawTileLayer(map.objects, tileset.image, tileset.frameWidth, tileset.frameHeight, camera);
    }

    if (map.labels) {
      for (const label of map.labels) {
        this.drawBuildingLabel(label, camera);
      }
    }

    const sorted = [...entities].sort((a, b) => a.pixelY - b.pixelY);
    for (const entity of sorted) {
      this.drawEntity(entity, camera, elapsedTime);
    }

    if (hud.snowing) {
      this.drawSnow(elapsedTime);
    }

    if (hud.mapBannerText && (hud.mapBannerAlpha ?? 0) > 0.01) {
      this.drawMapBanner(hud.mapBannerText, hud.mapBannerAlpha ?? 0);
    }

    if (hud.missions) {
      this.drawMissionHud(hud.missions);
    }

    if ((hud.fadeAlpha ?? 0) > 0.005) {
      this.drawFadeOverlay(hud.fadeAlpha ?? 0);
    }
  }

  private drawTileLayer(
    layer: number[][],
    tilesetImage: HTMLImageElement | HTMLCanvasElement,
    tileW: number,
    tileH: number,
    camera: Camera,
  ): void {
    const tilesPerRow = Math.max(1, Math.floor(tilesetImage.width / tileW));

    const startCol = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const endCol = Math.min(
      (layer[0]?.length ?? 0) - 1,
      Math.ceil((camera.x + this.canvas.width) / TILE_SIZE),
    );
    const startRow = Math.max(0, Math.floor(camera.y / TILE_SIZE));
    const endRow = Math.min(
      layer.length - 1,
      Math.ceil((camera.y + this.canvas.height) / TILE_SIZE),
    );

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const tileId = layer[row][col];
        if (tileId < 0) continue;

        const sx = (tileId % tilesPerRow) * tileW;
        const sy = Math.floor(tileId / tilesPerRow) * tileH;
        const dx = Math.round(col * TILE_SIZE - camera.x);
        const dy = Math.round(row * TILE_SIZE - camera.y);

        this.ctx.drawImage(
          tilesetImage,
          sx,
          sy,
          tileW,
          tileH,
          dx,
          dy,
          TILE_SIZE,
          TILE_SIZE,
        );
      }
    }
  }

  private drawBuildingLabel(label: BuildingLabel, camera: Camera): void {
    const cx = Math.round(label.tileX * TILE_SIZE - camera.x);
    const cy = Math.round(label.tileY * TILE_SIZE - camera.y);

    this.ctx.save();
    this.ctx.font = '6px "Press Start 2P", monospace';
    const textWidth = Math.ceil(this.ctx.measureText(label.text).width);
    const padX = 5;
    const boxW = textWidth + padX * 2;
    const boxH = 12;
    const x = Math.round(cx - boxW / 2);
    const y = Math.round(cy - boxH / 2);

    if (x + boxW < 0 || x > this.canvas.width || y + boxH < 0 || y > this.canvas.height) {
      this.ctx.restore();
      return;
    }

    let bg = '#9aa3b2';
    let border = '#3f4654';
    let topHighlight = '#cfd6e3';
    let fg = '#1d2030';

    if (label.style === 'gym') {
      bg = '#167d9c';
      border = '#0b3948';
      topHighlight = '#ffb703';
      fg = '#ffffff';
    } else if (label.style === 'home') {
      bg = '#f4e7d3';
      border = '#5c3c2e';
      topHighlight = '#e8c08d';
      fg = '#3b241a';
    } else if (label.style === 'abuela') {
      bg = '#f4e1ee';
      border = '#542f4d';
      topHighlight = '#cfa0c4';
      fg = '#3d1f37';
    }

    this.ctx.fillStyle = 'rgba(15, 20, 35, 0.4)';
    this.ctx.fillRect(x, y + boxH, boxW, 2);
    this.ctx.fillStyle = border;
    this.ctx.fillRect(x - 1, y - 1, boxW + 2, boxH + 2);
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(x, y, boxW, boxH);
    this.ctx.fillStyle = topHighlight;
    this.ctx.fillRect(x, y, boxW, 2);

    this.ctx.fillStyle = fg;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label.text, cx, y + boxH / 2 + 1);
    this.ctx.restore();
  }

  private drawEntity(entity: RenderableEntity, camera: Camera, elapsedTime: number): void {
    const sprite = this.assets.get(entity.spriteKey);
    const dx = Math.round(entity.pixelX - camera.x);
    const dy = Math.round(entity.pixelY - camera.y);

    if (sprite) {
      const sx = entity.frameCol * sprite.frameWidth;
      const sy = entity.frameRow * sprite.frameHeight;
      const yOffset = TILE_SIZE - sprite.frameHeight;

      this.ctx.drawImage(
        sprite.image,
        sx,
        sy,
        sprite.frameWidth,
        sprite.frameHeight,
        dx,
        dy + yOffset,
        sprite.frameWidth,
        sprite.frameHeight,
      );
    } else {
      this.ctx.fillStyle = '#ff4d6d';
      this.ctx.fillRect(dx + 2, dy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    if (entity.proximityBubble) {
      this.drawProximityBubble(dx, dy, entity.proximityBubble);
    } else if (entity.showInteractHint) {
      this.drawInteractBubble(dx, dy, elapsedTime, entity.hoverName);
    } else if (entity.showQuestMarker) {
      this.drawQuestMarker(dx, dy, elapsedTime);
    }
  }

  private drawProximityBubble(dx: number, dy: number, text: string): void {
    this.ctx.save();
    this.ctx.font = '5px "Press Start 2P", monospace';
    // Dividimos en dos líneas cortas si el texto es largo
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (this.ctx.measureText(test).width > 128 && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const maxW = Math.max(...lines.map((l) => Math.ceil(this.ctx.measureText(l).width)));
    const boxW = maxW + 10;
    const lineH = 8;
    const boxH = lines.length * lineH + 6;
    const cx = dx + TILE_SIZE / 2;
    const bx = Math.max(4, Math.min(this.canvas.width - boxW - 4, Math.round(cx - boxW / 2)));
    const by = Math.max(4, dy - boxH - 6);

    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx - 1, by - 1, boxW + 2, boxH + 2);
    this.ctx.fillStyle = '#fff8e7';
    this.ctx.fillRect(bx, by, boxW, boxH);
    // Piquito de la bafarada apuntando al personaje
    const tipX = Math.max(bx + 4, Math.min(bx + boxW - 6, Math.round(cx - 1)));
    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(tipX, by + boxH + 1, 3, 2);

    this.ctx.fillStyle = '#1d2030';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    lines.forEach((line, idx) => {
      this.ctx.fillText(line, bx + boxW / 2, by + 3 + idx * lineH);
    });
    this.ctx.restore();
  }

  private drawQuestMarker(dx: number, dy: number, elapsedTime: number): void {
    const bob = Math.round(Math.sin(elapsedTime * 5) * 2);
    const bx = dx + 3;
    const by = dy - 13 + bob;

    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx - 1, by - 1, 12, 11);
    this.ctx.fillStyle = '#ffd166';
    this.ctx.fillRect(bx, by, 10, 9);
    this.ctx.fillStyle = '#fff3b0';
    this.ctx.fillRect(bx, by, 10, 2);
    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx + 4, by + 10, 2, 1);
    // "!" oscuro nítido
    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx + 4, by + 2, 2, 3);
    this.ctx.fillRect(bx + 4, by + 6, 2, 1);
  }

  private drawInteractBubble(
    dx: number,
    dy: number,
    elapsedTime: number,
    hoverName?: string,
  ): void {
    const bob = Math.round(Math.sin(elapsedTime * 6) * 1.5);

    if (hoverName) {
      this.ctx.save();
      this.ctx.font = '6px "Press Start 2P", monospace';
      const label = `${hoverName} !`;
      const textW = Math.ceil(this.ctx.measureText(label).width);
      const boxW = textW + 8;
      const boxH = 11;
      const bx = Math.round(dx + TILE_SIZE / 2 - boxW / 2);
      const by = dy - 14 + bob;

      this.ctx.fillStyle = '#1d2030';
      this.ctx.fillRect(bx - 1, by - 1, boxW + 2, boxH + 2);
      this.ctx.fillStyle = '#fff8e7';
      this.ctx.fillRect(bx, by, boxW, boxH);
      this.ctx.fillStyle = '#1d2030';
      this.ctx.fillRect(dx + 7, by + boxH + 1, 2, 1);

      this.ctx.fillStyle = '#1d2030';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(label, dx + TILE_SIZE / 2, by + boxH / 2 + 1);
      this.ctx.restore();
      return;
    }

    const bx = dx + 3;
    const by = dy - 13 + bob;
    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx - 1, by - 1, 12, 11);
    this.ctx.fillStyle = '#fff8e7';
    this.ctx.fillRect(bx, by, 10, 9);
    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(bx + 4, by + 10, 2, 1);
    this.ctx.fillStyle = '#e84855';
    this.ctx.fillRect(bx + 4, by + 2, 2, 3);
    this.ctx.fillRect(bx + 4, by + 6, 2, 1);
  }

  private drawMapBanner(text: string, alpha: number): void {
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    this.ctx.font = '7px "Press Start 2P", monospace';
    const textWidth = this.ctx.measureText(text).width;
    const boxW = Math.ceil(textWidth + 14);
    const boxH = 18;
    const x = 8;
    const y = 8;

    this.ctx.fillStyle = '#1d2030';
    this.ctx.fillRect(x - 2, y - 2, boxW + 4, boxH + 4);
    this.ctx.fillStyle = '#fff8e7';
    this.ctx.fillRect(x, y, boxW, boxH);
    this.ctx.strokeStyle = '#8ea4d2';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x + 1.5, y + 1.5, boxW - 3, boxH - 3);

    this.ctx.fillStyle = '#1d2030';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(text, x + 7, y + boxH / 2 + 1);
    this.ctx.restore();
  }

  private drawMissionHud(missions: MissionProgress): void {
    this.ctx.save();
    const boxW = 78;
    const boxH = 18;
    const x = this.canvas.width - boxW - 8;
    const y = 8;

    this.ctx.fillStyle = 'rgba(17, 20, 34, 0.88)';
    this.ctx.fillRect(x - 1, y - 1, boxW + 2, boxH + 2);
    this.ctx.strokeStyle = missions.allCompleted ? '#ffd166' : '#8ea4d2';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x + 0.5, y + 0.5, boxW - 1, boxH - 1);

    // 4 indicadores: Casa, Abuela, SAF, Enginyeria
    const statuses = [missions.casa, missions.abuela, missions.saf, missions.enginyeria];
    statuses.forEach((done, idx) => {
      const ix = x + 6 + idx * 10;
      const iy = y + 5;
      this.ctx.fillStyle = done ? '#ffd166' : '#3a425e';
      this.ctx.fillRect(ix, iy, 7, 7);
      if (done) {
        this.ctx.fillStyle = '#fff8e7';
        this.ctx.fillRect(ix + 1, iy + 1, 2, 2);
      }
    });

    this.ctx.font = '7px "Press Start 2P", monospace';
    this.ctx.fillStyle = missions.allCompleted ? '#ffd166' : '#fff8e7';
    this.ctx.textAlign = 'right';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`${missions.completedCount}/${missions.totalCount}`, x + boxW - 5, y + boxH / 2 + 1);
    this.ctx.restore();
  }

  private drawSnow(elapsedTime: number): void {
    const w = this.canvas.width;
    const h = this.canvas.height;

    for (const f of this.snowFlakes) {
      const y = (f.baseY + elapsedTime * f.speedY) % (h + 4);
      const driftX = elapsedTime * 6 + Math.sin(elapsedTime * f.swaySpeed + f.phase) * f.swayAmp;
      const x = ((f.baseX + driftX) % (w + 4) + (w + 4)) % (w + 4) - 2;

      this.ctx.fillStyle = f.color;
      this.ctx.fillRect(Math.round(x), Math.round(y) - 2, f.size, f.size);
    }
  }

  private drawFadeOverlay(alpha: number): void {
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    this.ctx.fillStyle = '#090b12';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }
}
