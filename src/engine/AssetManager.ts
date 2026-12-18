import { TILE_SIZE, TileId, type PortraitHairStyle, type SpriteDefinition } from './types';

export interface LoadedSprite {
  image: HTMLImageElement | HTMLCanvasElement;
  frameWidth: number;
  frameHeight: number;
  isFallback: boolean;
}

/**
 * Carga sprites y tilesets PNG desde `public/assets/`.
 * Si un archivo aún no existe, genera automáticamente un spritesheet
 * pixel-art 16-bit temporal para que el juego sea 100% jugable desde el minuto 1.
 */
export class AssetManager {
  private readonly sprites = new Map<string, LoadedSprite>();

  async loadAll(definitions: readonly SpriteDefinition[]): Promise<void> {
    await Promise.all(definitions.map((def) => this.loadSprite(def)));
  }

  get(key: string): LoadedSprite | undefined {
    return this.sprites.get(key);
  }

  private async loadSprite(def: SpriteDefinition): Promise<void> {
    const candidates = [def.src];
    if (def.fallbackSrc) candidates.push(def.fallbackSrc);
    if (def.fallbackSrcs) candidates.push(...def.fallbackSrcs);

    let image: HTMLImageElement | null = null;
    for (const candidate of candidates) {
      image = await this.tryLoadImage(candidate);
      if (image) break;
    }

    if (image) {
      const processed: HTMLImageElement | HTMLCanvasElement = def.stripChromaGreen
        ? this.removeChromaGreenBorder(image)
        : image;
      this.sprites.set(def.key, {
        image: processed,
        frameWidth: def.frameWidth,
        frameHeight: def.frameHeight,
        isFallback: false,
      });
      return;
    }

    const fallbackCanvas = this.createFallbackCanvas(def);
    this.sprites.set(def.key, {
      image: fallbackCanvas,
      frameWidth: def.frameWidth,
      frameHeight: def.frameHeight,
      isFallback: true,
    });
  }

  /**
   * Elimina el verde croma puro (#00FF00 / #00FE00) conectado a los bordes del PNG
   * mediante flood-fill, preservando los verdes de la ropa (ej. blusa de Laia o camiseta de la Iaia).
   */
  private removeChromaGreenBorder(img: HTMLImageElement): HTMLCanvasElement {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const { canvas, ctx } = this.createPixelCanvas(w, h);
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const isChromaGreen = (idx: number): boolean => {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a === 0) return true;
      return g > 175 && g - r > 75 && g - b > 75;
    };

    const visited = new Uint8Array(w * h);
    const queue: number[] = [];

    const trySeed = (x: number, y: number): void => {
      const pos = y * w + x;
      if (visited[pos]) return;
      if (isChromaGreen(pos * 4)) {
        visited[pos] = 1;
        queue.push(pos);
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    let head = 0;
    while (head < queue.length) {
      const pos = queue[head++];
      data[pos * 4 + 3] = 0;

      const x = pos % w;
      const y = (pos - x) / w;

      if (x > 0) trySeed(x - 1, y);
      if (x + 1 < w) trySeed(x + 1, y);
      if (y > 0) trySeed(x, y - 1);
      if (y + 1 < h) trySeed(x, y + 1);
    }

    // Limpieza suave de 1px de halo verde neón adyacente a píxeles eliminados
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const pos = y * w + x;
        if (visited[pos]) continue;
        const idx = pos * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const hasRemovedNeighbor =
          (x > 0 && visited[pos - 1]) ||
          (x + 1 < w && visited[pos + 1]) ||
          (y > 0 && visited[pos - w]) ||
          (y + 1 < h && visited[pos + w]);

        if (hasRemovedNeighbor && g > 140 && g - r > 50 && g - b > 50) {
          data[idx + 3] = 0;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  private tryLoadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve(img);
        } else {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  private createFallbackCanvas(def: SpriteDefinition): HTMLCanvasElement {
    switch (def.fallbackKind) {
      case 'tileset':
        return this.buildFallbackTileset();
      case 'player':
        return this.buildFallbackCharacter(
          def.fallbackAccent ?? '#e84855',
          def.fallbackHair ?? '#2c3556',
          true,
        );
      case 'npc':
        return this.buildFallbackCharacter(
          def.fallbackAccent ?? '#ff8fab',
          def.fallbackHair ?? '#4a3228',
          false,
        );
      case 'cat':
        return this.buildFallbackCat(
          def.fallbackCatStyle ?? 'siamese',
          def.fallbackAccent ?? '#e84855',
        );
      case 'chest':
        return this.buildFallbackChest();
      case 'prop_flowers':
        return this.buildFallbackFlowersProp();
      case 'prop_dumbbells':
        return this.buildFallbackDumbbellsProp();
      case 'prop_telecom':
        return this.buildFallbackTelecomProp();
      case 'portrait_human':
        return this.buildFallbackHumanPortrait(
          def.fallbackAccent ?? '#ff8fab',
          def.fallbackHair ?? '#4a3228',
          def.fallbackHairStyle ?? 'long',
          def.fallbackPortraitBg ?? '#f2e8cf',
        );
      case 'portrait_cat':
        return this.buildFallbackCatPortrait(
          def.fallbackCatStyle ?? 'siamese',
          def.fallbackAccent ?? '#e84855',
          def.fallbackPortraitBg ?? '#fff1d6',
        );
    }
  }

  private createPixelCanvas(width: number, height: number): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
  } {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  /** Genera un tileset de 64 tiles (1024x16) con exteriores invernales e interiores 16-bit */
  private buildFallbackTileset(): HTMLCanvasElement {
    const tileCount = 64;
    const { canvas, ctx } = this.createPixelCanvas(tileCount * TILE_SIZE, TILE_SIZE);

    const drawTile = (id: TileId, fn: (ox: number) => void): void => {
      fn(id * TILE_SIZE);
    };

    const px = (ox: number, x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, y, w, h);
    };

    // 0: Suelo nevadito (exterior invernal)
    drawTile(TileId.Grass, (ox) => {
      px(ox, 0, 0, 16, 16, '#e9f2fc');
      px(ox, 0, 0, 16, 2, '#f6faff');
      px(ox, 2, 4, 3, 1, '#cde0f5');
      px(ox, 3, 3, 2, 1, '#ffffff');
      px(ox, 10, 11, 3, 1, '#cde0f5');
      px(ox, 11, 10, 2, 1, '#ffffff');
      px(ox, 6, 8, 2, 1, '#d8e8f8');
      px(ox, 13, 4, 1, 1, '#ffffff');
    });

    // 1: Nieve con acebo y florecitas de invierno
    drawTile(TileId.Flowers, (ox) => {
      ctx.drawImage(canvas, 0, 0, 16, 16, ox, 0, 16, 16);
      // Hojitas de acebo y bayas rojas
      px(ox, 3, 5, 4, 2, '#2d6a4f');
      px(ox, 4, 4, 2, 1, '#40916c');
      px(ox, 4, 5, 2, 2, '#e84855');
      px(ox, 5, 5, 1, 1, '#ff8fab');
      // Florecita invernal azul/blanca
      px(ox, 10, 9, 3, 3, '#7cc6fe');
      px(ox, 11, 10, 1, 1, '#fff8e7');
      px(ox, 11, 12, 1, 2, '#2d6a4f');
      // Destello de nieve
      px(ox, 11, 3, 2, 1, '#ffffff');
    });

    // 2: Camino con bordes nevaditos
    drawTile(TileId.Path, (ox) => {
      px(ox, 0, 0, 16, 16, '#d9c6ad');
      px(ox, 0, 0, 16, 2, '#eef5fc');
      px(ox, 0, 14, 16, 2, '#dceaf7');
      px(ox, 2, 4, 3, 1, '#c4ae91');
      px(ox, 9, 6, 3, 1, '#eef5fc');
      px(ox, 5, 10, 2, 2, '#c4ae91');
      px(ox, 12, 11, 3, 1, '#f4f9ff');
    });

    // 3: Piedra de plaza con escarcha y nieve
    drawTile(TileId.PlazaStone, (ox) => {
      px(ox, 0, 0, 16, 16, '#cfd9e8');
      px(ox, 0, 0, 16, 2, '#f0f6ff');
      px(ox, 0, 8, 16, 1, '#a3b3c9');
      px(ox, 0, 15, 16, 1, '#a3b3c9');
      px(ox, 8, 0, 1, 8, '#a3b3c9');
      px(ox, 4, 8, 1, 8, '#a3b3c9');
      px(ox, 12, 8, 1, 8, '#a3b3c9');
      px(ox, 2, 2, 4, 1, '#ffffff');
      px(ox, 9, 10, 3, 1, '#eef5ff');
    });

    // 4: Árbol nevado (abeto/copa invernal con nieve)
    drawTile(TileId.Tree, (ox) => {
      px(ox, 3, 13, 10, 3, 'rgba(30, 50, 75, 0.25)');
      px(ox, 6, 10, 4, 5, '#6b3e32');
      px(ox, 7, 10, 1, 5, '#8c5643');
      // Copa verde invernal
      px(ox, 3, 1, 10, 10, '#1f4e3d');
      px(ox, 1, 4, 14, 7, '#1f4e3d');
      px(ox, 2, 3, 12, 7, '#2d6a4f');
      // Nieve mullida sobre las ramas
      px(ox, 4, 1, 8, 3, '#f5faff');
      px(ox, 2, 3, 12, 2, '#e3effc');
      px(ox, 5, 1, 6, 1, '#ffffff');
      px(ox, 3, 6, 4, 2, '#e9f3fc');
      px(ox, 9, 7, 4, 2, '#e9f3fc');
    });

    // 5: Arbusto nevado con bayas rojas
    drawTile(TileId.Bush, (ox) => {
      px(ox, 2, 12, 12, 3, 'rgba(30, 50, 75, 0.22)');
      px(ox, 2, 5, 12, 9, '#1f4e3d');
      px(ox, 1, 7, 14, 6, '#1f4e3d');
      px(ox, 3, 7, 10, 5, '#2d6a4f');
      // Capa de nieve arriba
      px(ox, 3, 5, 10, 3, '#eff6ff');
      px(ox, 5, 4, 6, 2, '#ffffff');
      // Bayas festivas
      px(ox, 5, 9, 1, 1, '#e84855');
      px(ox, 10, 9, 1, 1, '#e84855');
      px(ox, 8, 11, 1, 1, '#ffd166');
    });

    // 6: Estanque invernal con brillo helado
    drawTile(TileId.Water, (ox) => {
      px(ox, 0, 0, 16, 16, '#4c8ec9');
      px(ox, 2, 4, 5, 1, '#a9ddff');
      px(ox, 9, 10, 5, 1, '#a9ddff');
      px(ox, 4, 12, 4, 1, '#346ea3');
      px(ox, 10, 3, 4, 1, '#e8f7ff');
    });

    // 7: Valla de madera con nieve encima
    drawTile(TileId.Fence, (ox) => {
      px(ox, 0, 6, 16, 2, '#b86f50');
      px(ox, 0, 11, 16, 2, '#8f563b');
      px(ox, 2, 4, 3, 11, '#b86f50');
      px(ox, 11, 4, 3, 11, '#b86f50');
      // Copete de nieve sobre los postes
      px(ox, 2, 3, 3, 2, '#f5faff');
      px(ox, 11, 3, 3, 2, '#f5faff');
      px(ox, 0, 5, 16, 1, '#e4effc');
    });

    // 8: Tejado rojo con nieve (Su Casa)
    drawTile(TileId.Roof, (ox) => {
      px(ox, 0, 0, 16, 16, '#c84b4b');
      px(ox, 0, 3, 16, 2, '#a3333d');
      px(ox, 0, 9, 16, 2, '#a3333d');
      px(ox, 0, 14, 16, 2, '#e8f2fc');
      px(ox, 4, 0, 1, 14, '#82232f');
      px(ox, 12, 0, 1, 14, '#82232f');
      px(ox, 0, 0, 16, 3, '#f0f6ff');
      px(ox, 2, 6, 5, 2, '#e4effc');
    });

    // 9: Borde superior de tejado nevado
    drawTile(TileId.RoofEdge, (ox) => {
      px(ox, 0, 0, 16, 16, '#a3333d');
      px(ox, 0, 3, 16, 11, '#f0f6ff');
      px(ox, 0, 3, 16, 3, '#ffffff');
      px(ox, 0, 12, 16, 2, '#cde0f5');
      px(ox, 0, 14, 16, 2, '#731f2a');
    });

    // 10: Pared de casa
    drawTile(TileId.HouseWall, (ox) => {
      px(ox, 0, 0, 16, 16, '#f4e7d3');
      px(ox, 0, 0, 16, 2, '#d5c1a5');
      px(ox, 0, 14, 16, 2, '#8f563b');
      px(ox, 0, 0, 2, 16, '#8f563b');
      px(ox, 14, 0, 2, 16, '#8f563b');
    });

    // 11: Ventana de casa
    drawTile(TileId.HouseWindow, (ox) => {
      px(ox, 0, 0, 16, 16, '#f4e7d3');
      px(ox, 0, 0, 16, 2, '#d5c1a5');
      px(ox, 0, 14, 16, 2, '#8f563b');
      px(ox, 3, 3, 10, 9, '#5c3c2e');
      px(ox, 4, 4, 8, 7, '#ffe699');
      px(ox, 5, 5, 2, 2, '#fffef0');
      px(ox, 7, 4, 2, 7, '#5c3c2e');
      px(ox, 4, 7, 8, 1, '#5c3c2e');
    });

    // 12: Puerta de casa
    drawTile(TileId.HouseDoor, (ox) => {
      px(ox, 0, 0, 16, 16, '#f4e7d3');
      px(ox, 3, 2, 10, 14, '#5c3c2e');
      px(ox, 4, 3, 8, 13, '#8f563b');
      px(ox, 5, 4, 6, 5, '#a86b4c');
      px(ox, 10, 9, 2, 2, '#ffd166');
    });

    // 13: Cartel de madera con nieve encima
    drawTile(TileId.Signpost, (ox) => {
      px(ox, 5, 13, 6, 2, 'rgba(30, 50, 75, 0.25)');
      px(ox, 7, 9, 2, 6, '#733e39');
      px(ox, 2, 3, 12, 7, '#8f563b');
      px(ox, 3, 4, 10, 5, '#d9a773');
      px(ox, 2, 2, 12, 2, '#f5faff');
      px(ox, 4, 5, 8, 1, '#733e39');
      px(ox, 4, 7, 6, 1, '#733e39');
    });

    // 14: Puente de madera con escarcha
    drawTile(TileId.Bridge, (ox) => {
      px(ox, 0, 0, 16, 16, '#a86b4c');
      px(ox, 0, 0, 16, 2, '#e8f2fc');
      px(ox, 0, 14, 16, 2, '#e8f2fc');
      for (let x = 0; x < 16; x += 4) {
        px(ox, x, 2, 1, 12, '#733e39');
        px(ox, x + 1, 3, 2, 10, '#c48660');
      }
    });

    // 15: Banco de parque con nieve
    drawTile(TileId.Bench, (ox) => {
      px(ox, 2, 12, 12, 3, 'rgba(30, 50, 75, 0.25)');
      px(ox, 2, 5, 12, 3, '#b86f50');
      px(ox, 2, 4, 12, 2, '#f4f9ff');
      px(ox, 2, 9, 12, 2, '#d99b6c');
      px(ox, 3, 5, 1, 9, '#4a3228');
      px(ox, 12, 5, 1, 9, '#4a3228');
    });

    // 16: Tejado gris plano nevado (Escola d'Enginyeria)
    drawTile(TileId.BrickRoof, (ox) => {
      px(ox, 0, 0, 16, 16, '#dce8f7');
      px(ox, 0, 0, 16, 4, '#ffffff');
      px(ox, 0, 12, 16, 4, '#6d7587');
      px(ox, 3, 6, 4, 3, '#c4d6ed');
      px(ox, 11, 7, 3, 3, '#f0f7ff');
    });

    const drawBrickBase = (ox: number): void => {
      px(ox, 0, 0, 16, 16, '#a64d3c');
      px(ox, 0, 3, 16, 1, '#d4b8a1');
      px(ox, 0, 7, 16, 1, '#d4b8a1');
      px(ox, 0, 11, 16, 1, '#d4b8a1');
      px(ox, 0, 15, 16, 1, '#8c3b2d');
      px(ox, 4, 0, 1, 3, '#d4b8a1');
      px(ox, 12, 0, 1, 3, '#d4b8a1');
      px(ox, 0, 4, 1, 3, '#d4b8a1');
      px(ox, 8, 4, 1, 3, '#d4b8a1');
      px(ox, 4, 8, 1, 3, '#d4b8a1');
      px(ox, 12, 8, 1, 3, '#d4b8a1');
      px(ox, 8, 12, 1, 3, '#d4b8a1');
      px(ox, 1, 1, 2, 1, '#bf5f4b');
      px(ox, 9, 5, 3, 1, '#8c3b2d');
      px(ox, 5, 9, 3, 1, '#bf5f4b');
    };

    // 17: Pared de ladrillo
    drawTile(TileId.BrickWall, drawBrickBase);

    // 18: Ventana universitaria en ladrillo
    drawTile(TileId.BrickWindow, (ox) => {
      drawBrickBase(ox);
      px(ox, 2, 3, 12, 10, '#4a5263');
      px(ox, 3, 4, 10, 8, '#7cc6fe');
      px(ox, 4, 5, 3, 2, '#d8f3ff');
      px(ox, 7, 4, 2, 8, '#4a5263');
      px(ox, 2, 12, 12, 2, '#8d96a8');
    });

    // 19: Puerta de facultad en ladrillo
    drawTile(TileId.BrickDoor, (ox) => {
      drawBrickBase(ox);
      px(ox, 1, 1, 14, 15, '#596173');
      px(ox, 2, 2, 5, 14, '#7cc6fe');
      px(ox, 9, 2, 5, 14, '#7cc6fe');
      px(ox, 3, 3, 2, 4, '#d8f3ff');
      px(ox, 10, 3, 2, 4, '#d8f3ff');
      px(ox, 6, 8, 1, 3, '#cfd6e3');
      px(ox, 9, 8, 1, 3, '#cfd6e3');
    });

    // 20: Cartel gris metálico sobre ladrillo
    drawTile(TileId.GreySign, (ox) => {
      drawBrickBase(ox);
      px(ox, 0, 2, 16, 12, '#4a505e');
      px(ox, 0, 3, 16, 10, '#9aa3b2');
      px(ox, 0, 3, 16, 2, '#c5ccd9');
      px(ox, 0, 12, 16, 1, '#6f7787');
      px(ox, 2, 6, 12, 1, '#2d3340');
      px(ox, 4, 9, 8, 1, '#4a505e');
    });

    // 21: Tejado deportivo nevado (SAF)
    drawTile(TileId.GymRoof, (ox) => {
      px(ox, 0, 0, 16, 16, '#1f6f8b');
      px(ox, 0, 0, 16, 5, '#eef6ff');
      px(ox, 0, 0, 16, 2, '#ffffff');
      px(ox, 0, 13, 16, 3, '#14495e');
      px(ox, 2, 6, 12, 5, '#2886a8');
      px(ox, 3, 7, 10, 2, '#cde8ff');
    });

    // 22: Fachada SAF
    drawTile(TileId.GymWall, (ox) => {
      px(ox, 0, 0, 16, 16, '#e8eef5');
      px(ox, 0, 0, 16, 2, '#c5d3e3');
      px(ox, 0, 11, 16, 3, '#219ebc');
      px(ox, 0, 14, 16, 2, '#126782');
      px(ox, 0, 2, 1, 9, '#d0dbe8');
      px(ox, 15, 2, 1, 9, '#d0dbe8');
    });

    // 23: Cristalera SAF
    drawTile(TileId.GymGlass, (ox) => {
      px(ox, 0, 0, 16, 16, '#e8eef5');
      px(ox, 1, 2, 14, 11, '#126782');
      px(ox, 2, 3, 12, 9, '#56cfe1');
      px(ox, 3, 4, 3, 7, '#a8f0fa');
      px(ox, 8, 3, 1, 9, '#126782');
      px(ox, 0, 14, 16, 2, '#126782');
    });

    // 24: Puerta SAF
    drawTile(TileId.GymDoor, (ox) => {
      px(ox, 0, 0, 16, 16, '#e8eef5');
      px(ox, 1, 1, 14, 15, '#126782');
      px(ox, 2, 2, 5, 14, '#90e0ef');
      px(ox, 9, 2, 5, 14, '#90e0ef');
      px(ox, 3, 4, 2, 5, '#e0fbff');
      px(ox, 10, 4, 2, 5, '#e0fbff');
      px(ox, 7, 1, 2, 15, '#0b4557');
    });

    // 25: Cartel SAF
    drawTile(TileId.GymSign, (ox) => {
      px(ox, 0, 0, 16, 16, '#e8eef5');
      px(ox, 0, 2, 16, 12, '#0b4557');
      px(ox, 0, 3, 16, 10, '#219ebc');
      px(ox, 0, 11, 16, 2, '#ffb703');
      px(ox, 3, 6, 10, 2, '#ffffff');
    });

    // 26: Pista deportiva exterior SAF con escarcha en bordes
    drawTile(TileId.SportCourt, (ox) => {
      px(ox, 0, 0, 16, 16, '#d97b4a');
      px(ox, 0, 0, 16, 1, '#f0f6ff');
      px(ox, 0, 15, 16, 1, '#c97144');
      px(ox, 3, 4, 3, 1, '#eef5fc');
      px(ox, 11, 10, 2, 1, '#e89668');
    });

    // 27: Jardinera decorativa nevada
    drawTile(TileId.HedgeFlower, (ox) => {
      px(ox, 1, 11, 14, 4, '#8d96a8');
      px(ox, 2, 12, 12, 2, '#b8c0d0');
      px(ox, 2, 5, 12, 7, '#1f4e3d');
      px(ox, 3, 4, 10, 4, '#eff6ff');
      px(ox, 4, 6, 2, 2, '#e84855');
      px(ox, 9, 7, 2, 2, '#ffd166');
    });

    // ---------- INTERIORES ----------

    // 28: Suelo de madera cálido (Su Casa)
    drawTile(TileId.WoodFloor, (ox) => {
      px(ox, 0, 0, 16, 16, '#d9a066');
      px(ox, 0, 4, 16, 1, '#b87d4b');
      px(ox, 0, 9, 16, 1, '#b87d4b');
      px(ox, 0, 14, 16, 1, '#b87d4b');
      px(ox, 6, 0, 1, 4, '#b87d4b');
      px(ox, 12, 5, 1, 4, '#b87d4b');
      px(ox, 3, 10, 1, 4, '#b87d4b');
      px(ox, 2, 2, 3, 1, '#e8b982');
      px(ox, 9, 11, 3, 1, '#e8b982');
    });

    // 29: Pared interior acogedora (Su Casa)
    drawTile(TileId.InteriorWall, (ox) => {
      px(ox, 0, 0, 16, 16, '#efe2cc');
      px(ox, 0, 0, 16, 3, '#c9b18f');
      px(ox, 0, 12, 16, 4, '#8f563b');
      px(ox, 0, 12, 16, 1, '#a86b4c');
    });

    // 30: Alfombra roja de salida (Warp interior -> exterior)
    drawTile(TileId.ExitMat, (ox) => {
      px(ox, 0, 0, 16, 16, '#4a3228');
      px(ox, 1, 2, 14, 12, '#c83e4d');
      px(ox, 2, 3, 12, 10, '#e85d6c');
      px(ox, 3, 4, 10, 8, '#c83e4d');
      // Flechita dorada hacia abajo indicando salida
      px(ox, 7, 6, 2, 3, '#ffd166');
      px(ox, 6, 8, 4, 1, '#ffd166');
      px(ox, 7, 9, 2, 1, '#ffd166');
    });

    // 31: Alfombra acogedora de salón
    drawTile(TileId.Rug, (ox) => {
      px(ox, 0, 0, 16, 16, '#e7b8c6');
      px(ox, 1, 1, 14, 14, '#f5d5df');
      px(ox, 3, 3, 10, 10, '#e7b8c6');
      px(ox, 6, 6, 4, 4, '#fff8e7');
    });

    // 32: Cama (cabecero y almohada)
    drawTile(TileId.BedTop, (ox) => {
      px(ox, 1, 1, 14, 15, '#5c3c2e');
      px(ox, 2, 2, 12, 3, '#8f563b');
      px(ox, 2, 5, 12, 11, '#fff8e7');
      px(ox, 3, 6, 10, 5, '#e8eef7');
      px(ox, 2, 12, 12, 4, '#e86a7a');
    });

    // 33: Cama (parte inferior con manta)
    drawTile(TileId.BedBottom, (ox) => {
      px(ox, 1, 0, 14, 15, '#5c3c2e');
      px(ox, 2, 0, 12, 12, '#e86a7a');
      px(ox, 2, 4, 12, 2, '#f497a4');
      px(ox, 2, 12, 12, 2, '#8f563b');
    });

    // 34: Sofá acogedor
    drawTile(TileId.Sofa, (ox) => {
      px(ox, 1, 13, 14, 2, 'rgba(20, 20, 30, 0.25)');
      px(ox, 1, 3, 14, 10, '#4f6d9a');
      px(ox, 2, 4, 12, 4, '#6d92c4');
      px(ox, 2, 8, 12, 4, '#88ade0');
      px(ox, 1, 6, 2, 7, '#3a5275');
      px(ox, 13, 6, 2, 7, '#3a5275');
    });

    // 35: Mesa de madera
    drawTile(TileId.WoodTable, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(20, 20, 30, 0.25)');
      px(ox, 1, 3, 14, 8, '#733e39');
      px(ox, 2, 4, 12, 6, '#b86f50');
      px(ox, 3, 5, 10, 4, '#d18b62');
      px(ox, 2, 11, 2, 4, '#733e39');
      px(ox, 12, 11, 2, 4, '#733e39');
    });

    // 36: Estantería con libros
    drawTile(TileId.Bookshelf, (ox) => {
      px(ox, 1, 1, 14, 15, '#5c3c2e');
      px(ox, 2, 2, 12, 12, '#8f563b');
      // Balda 1
      px(ox, 3, 3, 2, 4, '#e84855');
      px(ox, 5, 3, 2, 4, '#ffd166');
      px(ox, 7, 3, 2, 4, '#4ea8de');
      px(ox, 10, 3, 3, 4, '#63c74d');
      px(ox, 2, 7, 12, 1, '#5c3c2e');
      // Balda 2
      px(ox, 3, 8, 3, 4, '#9b5de5');
      px(ox, 7, 8, 2, 4, '#f4a261');
      px(ox, 10, 8, 3, 4, '#e84855');
      px(ox, 2, 12, 12, 2, '#5c3c2e');
    });

    // 37: Suelo deportivo interior (SAF)
    drawTile(TileId.GymFloor, (ox) => {
      px(ox, 0, 0, 16, 16, '#cfdbe8');
      px(ox, 0, 0, 16, 1, '#e3ecf5');
      px(ox, 0, 15, 16, 1, '#b4c5d8');
      px(ox, 15, 0, 1, 16, '#b4c5d8');
      px(ox, 4, 6, 2, 1, '#b4c5d8');
      px(ox, 10, 11, 2, 1, '#e3ecf5');
    });

    // 38: Pared interior del gimnasio (SAF)
    drawTile(TileId.GymWallInterior, (ox) => {
      px(ox, 0, 0, 16, 16, '#eef4fa');
      px(ox, 0, 0, 16, 3, '#1f6f8b');
      px(ox, 0, 10, 16, 2, '#219ebc');
      px(ox, 0, 12, 16, 4, '#36495c');
    });

    // 39: Colchoneta deportiva (caminable)
    drawTile(TileId.GymMat, (ox) => {
      px(ox, 0, 0, 16, 16, '#cfdbe8');
      px(ox, 1, 2, 14, 12, '#146c94');
      px(ox, 2, 3, 12, 10, '#2ec4b6');
      px(ox, 3, 4, 10, 2, '#72efdd');
    });

    // 40: Soporte de mancuernas
    drawTile(TileId.Dumbbells, (ox) => {
      px(ox, 1, 13, 14, 2, 'rgba(15, 25, 40, 0.25)');
      px(ox, 2, 4, 12, 10, '#3a4459');
      px(ox, 3, 5, 10, 2, '#626f8a');
      // Mancuernas fila superior
      px(ox, 3, 5, 2, 3, '#1d2030');
      px(ox, 5, 6, 2, 1, '#cfd6e3');
      px(ox, 7, 5, 2, 3, '#1d2030');
      px(ox, 10, 5, 2, 3, '#1d2030');
      // Mancuernas fila inferior
      px(ox, 3, 10, 2, 3, '#1d2030');
      px(ox, 5, 11, 2, 1, '#cfd6e3');
      px(ox, 7, 10, 2, 3, '#1d2030');
      px(ox, 10, 10, 3, 3, '#e84855');
    });

    // 41: Banco de pesas
    drawTile(TileId.WeightBench, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(15, 25, 40, 0.25)');
      px(ox, 2, 6, 12, 5, '#1d2030');
      px(ox, 3, 7, 10, 3, '#e84855');
      px(ox, 3, 11, 2, 3, '#626f8a');
      px(ox, 11, 11, 2, 3, '#626f8a');
      // Barra metálica
      px(ox, 1, 3, 14, 2, '#cfd6e3');
      px(ox, 1, 2, 2, 4, '#1d2030');
      px(ox, 13, 2, 2, 4, '#1d2030');
    });

    // 42: Mostrador de recepción del SAF
    drawTile(TileId.ReceptionDesk, (ox) => {
      px(ox, 0, 2, 16, 13, '#126782');
      px(ox, 0, 2, 16, 4, '#e8eef5');
      px(ox, 1, 3, 14, 2, '#ffffff');
      px(ox, 2, 8, 12, 5, '#219ebc');
      px(ox, 5, 9, 6, 2, '#ffb703');
    });

    // 43: Suelo de baldosa universitaria (Escola d'Enginyeria)
    drawTile(TileId.UniTileFloor, (ox) => {
      px(ox, 0, 0, 16, 16, '#dce1ea');
      px(ox, 0, 0, 8, 8, '#e8ecf4');
      px(ox, 8, 8, 8, 8, '#e8ecf4');
      px(ox, 0, 7, 16, 1, '#c2cad9');
      px(ox, 7, 0, 1, 16, '#c2cad9');
    });

    // 44: Pared interior de ladrillo / gris universitario
    drawTile(TileId.UniBrickInterior, (ox) => {
      px(ox, 0, 0, 16, 10, '#a64d3c');
      px(ox, 0, 3, 16, 1, '#d4b8a1');
      px(ox, 0, 7, 16, 1, '#d4b8a1');
      px(ox, 5, 0, 1, 3, '#d4b8a1');
      px(ox, 11, 4, 1, 3, '#d4b8a1');
      // Zócalo gris institucional
      px(ox, 0, 10, 16, 6, '#6d7587');
      px(ox, 0, 10, 16, 1, '#9aa3b2');
    });

    // 45: Pizarra universitaria con fórmulas
    drawTile(TileId.Blackboard, (ox) => {
      px(ox, 0, 0, 16, 16, '#6d7587');
      px(ox, 0, 2, 16, 11, '#8f563b');
      px(ox, 1, 3, 14, 9, '#1f4d3a');
      // Tiza blanca (fórmulas / código)
      px(ox, 3, 5, 5, 1, '#e8f5ee');
      px(ox, 10, 5, 3, 1, '#ffd166');
      px(ox, 3, 8, 8, 1, '#e8f5ee');
      px(ox, 4, 11, 4, 1, '#ffffff');
    });

    // 46: Mesa con ordenador retro (aula informática)
    drawTile(TileId.ComputerDesk, (ox) => {
      px(ox, 1, 13, 14, 2, 'rgba(15, 20, 35, 0.25)');
      // Mesa gris clara
      px(ox, 1, 7, 14, 7, '#7c869c');
      px(ox, 2, 8, 12, 4, '#aeb7c9');
      // Monitor retro encendido
      px(ox, 4, 2, 8, 6, '#2d3340');
      px(ox, 5, 3, 6, 4, '#52e5a5');
      px(ox, 6, 4, 3, 1, '#d8fff0');
      // Teclado
      px(ox, 4, 9, 8, 2, '#eef2f9');
    });

    // 47: Pupitre universitario
    drawTile(TileId.StudentDesk, (ox) => {
      px(ox, 1, 13, 14, 2, 'rgba(15, 20, 35, 0.25)');
      px(ox, 1, 5, 14, 7, '#8f563b');
      px(ox, 2, 6, 12, 5, '#d4a373');
      // Libreta encima
      px(ox, 4, 7, 4, 3, '#fff8e7');
      px(ox, 5, 8, 2, 1, '#4ea8de');
      // Patas metálicas
      px(ox, 2, 12, 2, 3, '#4a5263');
      px(ox, 12, 12, 2, 3, '#4a5263');
    });

    // ---------- CASA DE LA ABUELA Y TELECOS ----------

    // 48: Tejado acogedor color ciruela nevado (Casa Abuela)
    drawTile(TileId.AbuelaRoof, (ox) => {
      px(ox, 0, 0, 16, 16, '#8e5a82');
      px(ox, 0, 0, 16, 3, '#f0f6ff');
      px(ox, 0, 9, 16, 2, '#6f4266');
      px(ox, 0, 14, 16, 2, '#e8f2fc');
      px(ox, 4, 3, 1, 11, '#542f4d');
      px(ox, 12, 3, 1, 11, '#542f4d');
      px(ox, 8, 5, 4, 2, '#e4effc');
    });

    // 49: Borde tejado nevado Casa Abuela
    drawTile(TileId.AbuelaRoofEdge, (ox) => {
      px(ox, 0, 0, 16, 16, '#6f4266');
      px(ox, 0, 3, 16, 11, '#f0f6ff');
      px(ox, 0, 3, 16, 3, '#ffffff');
      px(ox, 0, 12, 16, 2, '#cde0f5');
      px(ox, 0, 14, 16, 2, '#542f4d');
    });

    // 50: Suelo acogedor vintage de Casa Abuela
    drawTile(TileId.AbuelaFloor, (ox) => {
      px(ox, 0, 0, 16, 16, '#e6cca7');
      px(ox, 0, 0, 8, 8, '#f0dbb9');
      px(ox, 8, 8, 8, 8, '#f0dbb9');
      px(ox, 0, 7, 16, 1, '#cfa97e');
      px(ox, 7, 0, 1, 16, '#cfa97e');
    });

    // 51: Alfombra bordada de Casa Abuela
    drawTile(TileId.AbuelaRug, (ox) => {
      px(ox, 0, 0, 16, 16, '#9c6b94');
      px(ox, 1, 1, 14, 14, '#c89bc0');
      px(ox, 3, 3, 10, 10, '#f4e1ee');
      px(ox, 6, 6, 4, 4, '#ffd166');
    });

    // 52: Sillón orejero de la abuela
    drawTile(TileId.Armchair, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(20, 20, 30, 0.25)');
      px(ox, 2, 2, 12, 11, '#5a324d');
      px(ox, 3, 3, 10, 5, '#9c5a82');
      px(ox, 3, 8, 10, 4, '#bd7ca3');
      px(ox, 2, 6, 2, 7, '#6f3e5e');
      px(ox, 12, 6, 2, 7, '#6f3e5e');
    });

    // 53: Mesita con té y galletas de la abuela
    drawTile(TileId.TeaTable, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(20, 20, 30, 0.25)');
      px(ox, 1, 4, 14, 8, '#733e39');
      px(ox, 2, 5, 12, 6, '#c48660');
      // Mantelito y plato de galletas + taza
      px(ox, 4, 6, 8, 4, '#fff8e7');
      px(ox, 5, 7, 2, 2, '#d48c46');
      px(ox, 9, 7, 2, 2, '#7cc6fe');
      px(ox, 2, 12, 2, 3, '#733e39');
      px(ox, 12, 12, 2, 3, '#733e39');
    });

    // 54: Maceta con planta de interior
    drawTile(TileId.PottedPlant, (ox) => {
      px(ox, 4, 13, 8, 2, 'rgba(20, 20, 30, 0.25)');
      px(ox, 5, 9, 6, 5, '#b85c38');
      px(ox, 4, 8, 8, 2, '#d6784f');
      px(ox, 3, 3, 10, 6, '#265c42');
      px(ox, 4, 2, 8, 5, '#3e8948');
      px(ox, 6, 3, 4, 2, '#63c74d');
      px(ox, 5, 4, 1, 1, '#ff8fab');
      px(ox, 10, 5, 1, 1, '#ffd166');
    });

    // 55: Panel / Consola de Telecomunicaciones (decorativo base)
    drawTile(TileId.TelecomPanel, (ox) => {
      px(ox, 1, 2, 14, 13, '#2d3340');
      px(ox, 2, 3, 12, 11, '#4a5263');
      // Pantalla osciloscopio
      px(ox, 3, 4, 10, 5, '#0f2922');
      px(ox, 4, 6, 2, 1, '#52e5a5');
      px(ox, 6, 5, 2, 1, '#52e5a5');
      px(ox, 8, 7, 2, 1, '#52e5a5');
      px(ox, 10, 6, 2, 1, '#52e5a5');
      // LEDs y diales
      px(ox, 3, 11, 2, 2, '#e84855');
      px(ox, 6, 11, 2, 2, '#ffd166');
      px(ox, 9, 11, 4, 2, '#7cc6fe');
    });

    // ---------- DECORACIÓN EXTERIOR INVERNAL ----------

    // 56: Farola cálida de invierno
    drawTile(TileId.LampPost, (ox) => {
      px(ox, 5, 14, 6, 2, 'rgba(30, 50, 75, 0.25)');
      // Halo cálido sutil
      px(ox, 3, 1, 10, 7, 'rgba(255, 218, 117, 0.26)');
      // Poste metálico
      px(ox, 7, 6, 2, 9, '#2b3248');
      px(ox, 6, 13, 4, 2, '#1d2030');
      // Farol iluminado
      px(ox, 5, 2, 6, 5, '#1d2030');
      px(ox, 6, 3, 4, 3, '#ffe66d');
      px(ox, 7, 3, 2, 2, '#fffef0');
      // Nieve en el sombrerete
      px(ox, 5, 1, 6, 1, '#ffffff');
    });

    // 57: Muñeco de nieve simpático
    drawTile(TileId.Snowman, (ox) => {
      px(ox, 3, 14, 10, 2, 'rgba(30, 50, 75, 0.25)');
      // Base redonda
      px(ox, 3, 9, 10, 6, '#b8cfe8');
      px(ox, 4, 9, 8, 5, '#ffffff');
      px(ox, 7, 11, 2, 1, '#1d2030');
      px(ox, 7, 13, 2, 1, '#1d2030');
      // Bufanda roja
      px(ox, 4, 8, 8, 2, '#e84855');
      px(ox, 10, 9, 2, 3, '#c83e4d');
      // Cabeza
      px(ox, 5, 4, 6, 4, '#ffffff');
      px(ox, 6, 5, 1, 1, '#1d2030');
      px(ox, 9, 5, 1, 1, '#1d2030');
      // Nariz zanahoria
      px(ox, 7, 6, 3, 1, '#f48c06');
      // Sombrero de copa
      px(ox, 4, 3, 8, 1, '#1d2030');
      px(ox, 5, 1, 6, 2, '#2d3340');
    });

    // 58: Pino navideño nevado con lucecitas de colores
    drawTile(TileId.PineTree, (ox) => {
      px(ox, 3, 14, 10, 2, 'rgba(30, 50, 75, 0.25)');
      px(ox, 6, 12, 4, 3, '#6b3e32');
      // Capas triangulares de abeto
      px(ox, 2, 9, 12, 4, '#1b4d3e');
      px(ox, 3, 5, 10, 5, '#256651');
      px(ox, 5, 2, 6, 4, '#2d7a60');
      px(ox, 7, 1, 2, 1, '#ffd166'); // Estrellita dorada
      // Nieve en puntas
      px(ox, 5, 2, 6, 1, '#eef6ff');
      px(ox, 3, 5, 10, 1, '#eef6ff');
      px(ox, 2, 9, 12, 1, '#eef6ff');
      // Lucecitas
      px(ox, 6, 4, 1, 1, '#e84855');
      px(ox, 9, 6, 1, 1, '#ffd166');
      px(ox, 5, 8, 1, 1, '#7cc6fe');
      px(ox, 10, 10, 1, 1, '#ff8fab');
      px(ox, 4, 11, 1, 1, '#ffd166');
    });

    // 59: Buzón nevado
    drawTile(TileId.Mailbox, (ox) => {
      px(ox, 5, 14, 6, 2, 'rgba(30, 50, 75, 0.22)');
      px(ox, 7, 9, 2, 6, '#5c3c2e');
      px(ox, 4, 4, 8, 6, '#c83e4d');
      px(ox, 5, 5, 6, 4, '#e84855');
      px(ox, 4, 3, 8, 2, '#f5faff');
      px(ox, 5, 7, 4, 1, '#fff8e7');
      px(ox, 11, 5, 2, 2, '#ffd166');
    });

    // 60: Rocas decorativas con nieve
    drawTile(TileId.SnowRock, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(30, 50, 75, 0.22)');
      px(ox, 2, 7, 9, 7, '#6d7587');
      px(ox, 3, 7, 7, 4, '#9aa3b2');
      px(ox, 3, 6, 7, 2, '#f4f9ff');
      px(ox, 9, 9, 5, 5, '#596173');
      px(ox, 10, 8, 4, 2, '#eef6ff');
    });

    // 61: Fuente invernal de la plaza
    drawTile(TileId.CampusFountain, (ox) => {
      px(ox, 1, 13, 14, 3, 'rgba(30, 50, 75, 0.28)');
      px(ox, 1, 6, 14, 8, '#7c869c');
      px(ox, 2, 7, 12, 6, '#b8c4d9');
      px(ox, 3, 8, 10, 4, '#5fa8e8');
      px(ox, 4, 9, 8, 2, '#a9ddff');
      // Surtidor central helado
      px(ox, 7, 2, 2, 8, '#9aa3b2');
      px(ox, 5, 2, 6, 2, '#e8f6ff');
      px(ox, 6, 1, 4, 2, '#ffffff');
    });

    // 62: Pila de leña nevada
    drawTile(TileId.Firewood, (ox) => {
      px(ox, 2, 13, 12, 2, 'rgba(30, 50, 75, 0.22)');
      px(ox, 2, 9, 12, 5, '#5c3324');
      px(ox, 3, 10, 3, 3, '#a86b4c');
      px(ox, 7, 10, 3, 3, '#c48660');
      px(ox, 11, 10, 2, 3, '#a86b4c');
      px(ox, 4, 6, 8, 4, '#733e39');
      px(ox, 5, 7, 3, 2, '#c48660');
      px(ox, 9, 7, 2, 2, '#a86b4c');
      px(ox, 3, 5, 10, 2, '#f4f9ff');
    });

    // 63: Aparcabicis del campus (entre Enginyeria y SAF)
    drawTile(TileId.BikeRack, (ox) => {
      px(ox, 1, 13, 14, 2, 'rgba(30, 50, 75, 0.22)');
      // Barra metálica del aparcabicis
      px(ox, 1, 11, 14, 2, '#6d7587');
      px(ox, 3, 7, 2, 5, '#9aa3b2');
      px(ox, 11, 7, 2, 5, '#9aa3b2');
      // Bici pixel-art aparcada
      px(ox, 3, 9, 4, 4, '#1d2030');
      px(ox, 4, 10, 2, 2, '#cfd6e3');
      px(ox, 9, 9, 4, 4, '#1d2030');
      px(ox, 10, 10, 2, 2, '#cfd6e3');
      px(ox, 5, 7, 6, 2, '#e84855');
      px(ox, 9, 5, 2, 3, '#2d3340');
    });

    return canvas;
  }

  /**
   * Genera un spritesheet de personaje 3 columnas x 4 filas (48x64 px):
   * Fila 0: Abajo | Fila 1: Arriba | Fila 2: Izquierda | Fila 3: Derecha
   */
  private buildFallbackCharacter(
    shirtColor: string,
    hairColor: string,
    hasCap: boolean,
  ): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(3 * TILE_SIZE, 4 * TILE_SIZE);
    const directions = ['down', 'up', 'left', 'right'] as const;

    directions.forEach((dir, row) => {
      for (let col = 0; col < 3; col++) {
        const ox = col * TILE_SIZE;
        const oy = row * TILE_SIZE;
        const step = col === 0 ? -1 : col === 2 ? 1 : 0;
        const bob = step !== 0 ? -1 : 0;

        const r = (x: number, y: number, w: number, h: number, c: string): void => {
          ctx.fillStyle = c;
          ctx.fillRect(ox + x, oy + y, w, h);
        };

        r(4, 14, 8, 2, 'rgba(15, 20, 35, 0.35)');

        const leftFootY = 12 + (step === -1 ? -1 : 0);
        const rightFootY = 12 + (step === 1 ? -1 : 0);
        if (dir === 'left' || dir === 'right') {
          r(6 + step, 12, 4, 3, '#2d3748');
          r(6 - step, 12, 3, 3, '#1a202c');
        } else {
          r(5, leftFootY, 2, 3, '#2d3748');
          r(9, rightFootY, 2, 3, '#2d3748');
        }

        r(4, 8 + bob, 8, 5, shirtColor);
        if (dir === 'down' || dir === 'up') {
          r(3, 8 + bob + (step === -1 ? 1 : 0), 1, 4, '#ffd6b5');
          r(12, 8 + bob + (step === 1 ? 1 : 0), 1, 4, '#ffd6b5');
        }

        r(4, 2 + bob, 8, 6, '#ffd6b5');

        if (hasCap) {
          r(3, 1 + bob, 10, 3, shirtColor);
          r(5, 2 + bob, 6, 1, '#fff8e7');
          if (dir === 'up') {
            r(4, 4 + bob, 8, 3, hairColor);
          } else {
            r(4, 3 + bob, 1, 2, hairColor);
            r(11, 3 + bob, 1, 2, hairColor);
          }
        } else {
          r(3, 1 + bob, 10, 3, hairColor);
          if (dir === 'up') {
            r(3, 3 + bob, 10, 5, hairColor);
          } else {
            r(3, 3 + bob, 2, 4, hairColor);
            r(11, 3 + bob, 2, 4, hairColor);
          }
        }

        if (dir === 'down') {
          r(5, 5 + bob, 1, 2, '#1d2030');
          r(10, 5 + bob, 1, 2, '#1d2030');
        } else if (dir === 'left') {
          r(5, 5 + bob, 1, 2, '#1d2030');
        } else if (dir === 'right') {
          r(10, 5 + bob, 1, 2, '#1d2030');
        }
      }
    });

    return canvas;
  }

  /** Genera un spritesheet de gatito 3 columnas x 4 filas (48x64 px) */
  private buildFallbackCat(style: 'siamese' | 'white' | 'tuxedo', collarColor: string): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(3 * TILE_SIZE, 4 * TILE_SIZE);
    const directions = ['down', 'up', 'left', 'right'] as const;

    const fur = style === 'siamese' ? '#f5e4c8' : style === 'tuxedo' ? '#7b828a' : '#ffffff';
    const shade = style === 'siamese' ? '#dfc6a0' : style === 'tuxedo' ? '#585f66' : '#d8e2ef';
    const points = style === 'siamese' ? '#4f3529' : style === 'tuxedo' ? '#f7f4ec' : '#f2f5fa';
    const earInner = style === 'siamese' ? '#3a251c' : '#ff9ebb';
    const eyeColor = style === 'siamese' ? '#38a3f1' : style === 'tuxedo' ? '#80ed99' : '#252b40';

    directions.forEach((dir, row) => {
      for (let col = 0; col < 3; col++) {
        const ox = col * TILE_SIZE;
        const oy = row * TILE_SIZE;
        const step = col === 0 ? -1 : col === 2 ? 1 : 0;
        const bob = step !== 0 ? -1 : 0;

        const r = (x: number, y: number, w: number, h: number, c: string): void => {
          ctx.fillStyle = c;
          ctx.fillRect(ox + x, oy + y, w, h);
        };

        r(3, 14, 10, 2, 'rgba(15, 20, 35, 0.3)');

        if (dir === 'down' || dir === 'up') {
          r(7 + step, 6 + bob, 2, 4, points);
          r(4, 9 + bob, 8, 5, fur);
          r(5, 13 + bob, 6, 1, shade);
          r(5, 13 + (step === -1 ? -1 : 0), 2, 2, points);
          r(9, 13 + (step === 1 ? -1 : 0), 2, 2, points);
          r(5, 9 + bob, 6, 1, collarColor);
          r(4, 4 + bob, 8, 5, fur);
          r(4, 2 + bob, 2, 2, points);
          r(10, 2 + bob, 2, 2, points);
          r(5, 3 + bob, 1, 1, earInner);
          r(10, 3 + bob, 1, 1, earInner);

          if (dir === 'down') {
            if (style === 'siamese') {
              r(5, 5 + bob, 6, 4, points);
            }
            r(5, 6 + bob, 1, 1, eyeColor);
            r(10, 6 + bob, 1, 1, eyeColor);
            r(7, 7 + bob, 2, 1, style === 'siamese' ? '#2c1c15' : '#ff8fab');
          }
        } else {
          const facingRight = dir === 'right';
          const headX = facingRight ? 8 : 2;
          const bodyX = facingRight ? 3 : 5;
          const tailX = facingRight ? 1 : 13;

          r(tailX, 6 + bob, 2, 4, points);
          r(tailX + (facingRight ? 1 : -1), 9 + bob, 2, 2, points);
          r(bodyX, 9 + bob, 8, 4, fur);
          r(bodyX + 1, 12 + bob, 6, 1, shade);
          r(bodyX + 1 + step, 13, 2, 2, points);
          r(bodyX + 5 - step, 13, 2, 2, points);
          r(facingRight ? 8 : 6, 9 + bob, 2, 3, collarColor);
          r(headX, 5 + bob, 6, 5, fur);
          r(headX + 1, 3 + bob, 2, 2, points);
          r(headX + 4, 3 + bob, 2, 2, points);
          r(headX + 2, 4 + bob, 1, 1, earInner);

          const faceX = facingRight ? headX + 3 : headX;
          if (style === 'siamese') {
            r(faceX, 6 + bob, 3, 4, points);
          }
          r(facingRight ? headX + 4 : headX + 1, 7 + bob, 1, 1, eyeColor);
          r(
            facingRight ? headX + 5 : headX,
            8 + bob,
            1,
            1,
            style === 'siamese' ? '#2c1c15' : '#ff8fab',
          );
        }
      }
    });

    return canvas;
  }

  /** Cofre 2x1 (32x16 px): cerrado y abierto */
  private buildFallbackChest(): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(2 * TILE_SIZE, TILE_SIZE);

    const r = (ox: number, x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, y, w, h);
    };

    r(0, 2, 13, 12, 2, 'rgba(15, 20, 35, 0.35)');
    r(0, 2, 4, 12, 10, '#5c3324');
    r(0, 3, 5, 10, 8, '#a85a32');
    r(0, 3, 5, 10, 3, '#c97440');
    r(0, 2, 8, 12, 1, '#ffd166');
    r(0, 4, 4, 1, 10, '#ffd166');
    r(0, 11, 4, 1, 10, '#ffd166');
    r(0, 7, 7, 2, 3, '#ffd166');
    r(0, 7, 8, 2, 1, '#8f563b');

    const ox = TILE_SIZE;
    r(ox, 2, 13, 12, 2, 'rgba(15, 20, 35, 0.35)');
    r(ox, 2, 2, 12, 4, '#5c3324');
    r(ox, 3, 3, 10, 2, '#c97440');
    r(ox, 2, 2, 12, 1, '#ffd166');
    r(ox, 2, 6, 12, 8, '#5c3324');
    r(ox, 3, 6, 10, 3, '#ffe66d');
    r(ox, 3, 9, 10, 4, '#a85a32');
    r(ox, 4, 9, 1, 5, '#ffd166');
    r(ox, 11, 9, 1, 5, '#ffd166');
    r(ox, 6, 4, 2, 2, '#e84855');
    r(ox, 8, 4, 2, 2, '#e84855');
    r(ox, 7, 6, 2, 1, '#e84855');

    return canvas;
  }

  /** Objeto interactuable del recado de la Abuela: ramo de flores frescas (16x16 px) */
  private buildFallbackFlowersProp(): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };

    r(4, 13, 8, 2, 'rgba(15, 20, 35, 0.25)');
    // Envoltorio crema y lazo
    r(5, 8, 6, 6, '#e8c08d');
    r(6, 9, 4, 4, '#fff8e7');
    r(5, 10, 6, 1, '#e84855');
    // Tallos y hojas
    r(4, 6, 8, 3, '#3e8948');
    // Flores coloridas
    r(3, 3, 3, 3, '#ff8fab');
    r(4, 4, 1, 1, '#ffd166');
    r(7, 2, 3, 3, '#c77dff');
    r(8, 3, 1, 1, '#fff8e7');
    r(10, 4, 3, 3, '#ffd166');
    r(11, 5, 1, 1, '#e84855');
    // Destello
    r(13, 1, 2, 2, '#fff8e7');

    return canvas;
  }

  /** Estación interactuable del puzle de mancuernas del SAF (16x16 px) */
  private buildFallbackDumbbellsProp(): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };

    r(1, 13, 14, 2, 'rgba(15, 25, 40, 0.3)');
    r(1, 4, 14, 10, '#126782');
    r(2, 5, 12, 8, '#219ebc');
    // Mancuernas doradas/oscuras destacadas
    r(3, 6, 2, 3, '#1d2030');
    r(5, 7, 2, 1, '#ffd166');
    r(7, 6, 2, 3, '#1d2030');
    r(10, 6, 3, 3, '#e84855');
    r(3, 10, 10, 2, '#ffb703');
    // Destello
    r(12, 2, 2, 2, '#ffd166');

    return canvas;
  }

  /** Consola interactuable de telecomunicaciones (16x16 px) */
  private buildFallbackTelecomProp(): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(TILE_SIZE, TILE_SIZE);
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };

    // Antena superior
    r(7, 0, 2, 3, '#9aa3b2');
    r(6, 0, 4, 1, '#52e5a5');
    // Consola
    r(1, 3, 14, 12, '#1d2030');
    r(2, 4, 12, 10, '#4a5263');
    r(3, 5, 10, 5, '#0b2b22');
    // Onda verde
    r(4, 7, 2, 1, '#52e5a5');
    r(6, 6, 2, 1, '#52e5a5');
    r(8, 8, 2, 1, '#52e5a5');
    r(10, 7, 2, 1, '#52e5a5');
    // Botones
    r(3, 11, 2, 2, '#e84855');
    r(6, 11, 2, 2, '#ffd166');
    r(9, 11, 4, 2, '#52e5a5');

    return canvas;
  }

  /**
   * Retrato pixel-art detallado 32x32 para personajes humanos (estilo Stardew Valley / GBA).
   */
  private buildFallbackHumanPortrait(
    shirtColor: string,
    hairColor: string,
    hairStyle: PortraitHairStyle,
    bgColor: string,
  ): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(32, 32);
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };

    const outline = '#1d2030';
    const skin = '#ffd6b5';
    const skinShade = '#e8b391';
    const blush = '#f497a4';

    // Fondo suave con ligero marco interior
    r(0, 0, 32, 32, bgColor);
    r(0, 26, 32, 6, 'rgba(29, 32, 48, 0.08)');

    // Capa trasera de pelo según estilo
    if (hairStyle === 'long' || hairStyle === 'wavy') {
      r(7, 8, 18, 17, outline);
      r(8, 9, 16, 15, hairColor);
      if (hairStyle === 'wavy') {
        r(6, 13, 2, 9, hairColor);
        r(24, 13, 2, 9, hairColor);
      }
    } else if (hairStyle === 'bob') {
      // Melena bob corta (Hermana)
      r(7, 8, 18, 13, outline);
      r(8, 9, 16, 11, hairColor);
    } else if (hairStyle === 'bun_grandma') {
      // Moño alto plateado (Abuela)
      r(11, 1, 10, 5, outline);
      r(12, 2, 8, 4, hairColor);
      r(13, 2, 4, 1, '#ffffff');
    } else if (hairStyle === 'ponytail') {
      // Coleta lateral deportiva (Aitana)
      r(22, 8, 5, 11, outline);
      r(23, 9, 3, 9, hairColor);
      r(22, 9, 2, 2, shirtColor);
    }

    // Hombros y prenda
    r(6, 23, 20, 9, outline);
    r(7, 24, 18, 8, shirtColor);
    r(8, 25, 16, 2, 'rgba(255, 255, 255, 0.25)');
    // Cuello de camiseta / sudadera
    r(12, 23, 8, 4, '#fff8e7');
    r(13, 23, 6, 3, skinShade);
    r(13, 21, 6, 3, skin);

    // Cabeza con contorno pixel-art limpio
    r(9, 6, 14, 16, outline);
    r(8, 8, 16, 12, outline);
    r(10, 7, 12, 14, skin);
    r(9, 9, 14, 10, skin);
    // Sombras suaves en mejillas y barbilla
    r(10, 19, 12, 2, skinShade);
    r(9, 17, 1, 2, skinShade);
    r(22, 17, 1, 2, skinShade);

    // Orejas
    r(8, 13, 1, 3, skin);
    r(23, 13, 1, 3, skin);

    // Pelo superior y flequillo
    r(8, 4, 16, 5, outline);
    r(9, 5, 14, 5, hairColor);
    r(8, 7, 16, 3, hairColor);
    // Brillo en el pelo
    r(11, 6, 4, 1, 'rgba(255, 255, 255, 0.28)');
    r(17, 6, 3, 1, 'rgba(255, 255, 255, 0.2)');

    if (hairStyle === 'short') {
      // Flequillo desenfadado (Tommi)
      r(10, 9, 3, 2, hairColor);
      r(14, 9, 2, 1, hairColor);
      r(18, 9, 4, 2, hairColor);
      r(8, 9, 2, 4, hairColor);
      r(22, 9, 2, 4, hairColor);
    } else if (hairStyle === 'ponytail') {
      // Cinta deportiva en la frente (Aitana)
      r(9, 8, 14, 2, shirtColor);
      r(10, 8, 12, 1, '#fff8e7');
      r(8, 10, 2, 3, hairColor);
      r(22, 10, 2, 3, hairColor);
    } else {
      // Mechones frontales enmarcando la cara
      r(9, 9, 3, 5, hairColor);
      r(20, 9, 3, 5, hairColor);
      r(12, 9, 4, 2, hairColor);
      if (hairStyle === 'long') {
        // Pequeño broche corazón
        r(20, 10, 2, 2, '#e84855');
      }
    }

    // Cejas
    r(11, 12, 3, 1, hairColor);
    r(18, 12, 3, 1, hairColor);

    // Ojos detallados con brillo blanco
    r(11, 14, 3, 3, outline);
    r(18, 14, 3, 3, outline);
    r(11, 14, 1, 1, '#ffffff');
    r(18, 14, 1, 1, '#ffffff');
    r(12, 16, 1, 1, '#4a5568');
    r(19, 16, 1, 1, '#4a5568');

    // Rubor suave
    r(10, 17, 2, 1, blush);
    r(20, 17, 2, 1, blush);

    // Gafitas redondas para la abuela
    if (hairStyle === 'bun_grandma') {
      r(10, 13, 5, 1, '#6d7587');
      r(10, 17, 5, 1, '#6d7587');
      r(17, 13, 5, 1, '#6d7587');
      r(17, 17, 5, 1, '#6d7587');
      r(15, 15, 2, 1, '#6d7587');
    }

    // Sonrisa amigable
    r(14, 18, 4, 1, '#a64d56');
    r(13, 17, 1, 1, '#a64d56');
    r(18, 17, 1, 1, '#a64d56');

    return canvas;
  }

  /**
   * Retrato pixel-art detallado 32x32 para gatitos (siameses Mel/Mató, blanco o gris-blanco Bonic).
   */
  private buildFallbackCatPortrait(
    style: 'siamese' | 'white' | 'tuxedo',
    collarColor: string,
    bgColor: string,
  ): HTMLCanvasElement {
    const { canvas, ctx } = this.createPixelCanvas(32, 32);
    const r = (x: number, y: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };

    const outline = '#1d2030';
    const fur = style === 'siamese' ? '#f5e4c8' : style === 'tuxedo' ? '#7b828a' : '#ffffff';
    const furShade = style === 'siamese' ? '#dfc6a0' : style === 'tuxedo' ? '#5c636b' : '#d8e2ef';
    const points = style === 'siamese' ? '#4f3529' : style === 'tuxedo' ? '#585f66' : '#edf2fa';
    const pointsDark = style === 'siamese' ? '#36221a' : '#c9d6e8';
    const earInner = style === 'siamese' ? '#6b4a3a' : '#ff9ebb';
    const eyeBg = style === 'siamese' ? '#38a3f1' : style === 'tuxedo' ? '#6ad65c' : '#3a4259';
    const nose = style === 'siamese' ? '#2c1c15' : '#ff8fab';

    // Fondo
    r(0, 0, 32, 32, bgColor);
    r(0, 26, 32, 6, 'rgba(29, 32, 48, 0.08)');

    // Pechito y cuerpo inferior
    r(8, 22, 16, 10, outline);
    r(9, 23, 14, 9, style === 'tuxedo' ? '#f7f4ec' : fur);
    r(11, 24, 10, 8, style === 'siamese' ? '#fff3de' : '#ffffff');
    r(9, 24, 2, 8, furShade);
    r(21, 24, 2, 8, furShade);

    // Collar y cascabel dorado
    r(9, 23, 14, 3, outline);
    r(10, 24, 12, 2, collarColor);
    r(15, 25, 2, 3, '#ffd166');
    r(15, 25, 1, 1, '#fff8e7');

    // Orejas puntiagudas grandes
    r(6, 4, 6, 7, outline);
    r(7, 5, 4, 6, points);
    r(8, 6, 2, 4, earInner);
    r(20, 4, 6, 7, outline);
    r(21, 5, 4, 6, points);
    r(22, 6, 2, 4, earInner);

    // Cabeza redondeada y esponjosa
    r(7, 9, 18, 14, outline);
    r(6, 11, 20, 10, outline);
    r(8, 10, 16, 12, fur);
    r(7, 12, 18, 8, fur);
    r(8, 20, 16, 2, furShade);

    if (style === 'siamese') {
      r(10, 13, 12, 7, points);
      r(12, 12, 8, 9, points);
      r(13, 14, 6, 5, pointsDark);
    } else if (style === 'tuxedo') {
      // Hocico y mejillas blancas de Bonic (coincide con su sprite gris y blanco)
      r(11, 17, 10, 5, '#ffffff');
      r(13, 16, 6, 6, '#ffffff');
    } else {
      r(14, 9, 4, 2, '#ffffff');
      r(15, 8, 2, 1, '#ffffff');
    }

    // Ojos grandes expresivos con brillo
    r(10, 14, 4, 4, outline);
    r(18, 14, 4, 4, outline);
    r(11, 15, 2, 2, eyeBg);
    r(19, 15, 2, 2, eyeBg);
    r(11, 15, 1, 1, '#ffffff');
    r(19, 15, 1, 1, '#ffffff');

    // Naricita y boquita ":3"
    r(15, 18, 2, 1, nose);
    r(14, 19, 1, 1, outline);
    r(17, 19, 1, 1, outline);
    r(15, 20, 2, 1, outline);

    // Bigotitos pixel-art
    r(4, 17, 3, 1, '#4a5263');
    r(4, 19, 3, 1, '#4a5263');
    r(25, 17, 3, 1, '#4a5263');
    r(25, 19, 3, 1, '#4a5263');

    return canvas;
  }
}
