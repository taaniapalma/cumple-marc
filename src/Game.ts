import { DIALOGUES } from './data/dialogues';
import { INITIAL_MAP_ID, MAPS } from './data/maps';
import { PLAYER_SKINS, SPRITE_DEFINITIONS } from './data/sprites';
import { AssetManager } from './engine/AssetManager';
import { AudioManager } from './engine/AudioManager';
import { Camera } from './engine/Camera';
import { CollisionSystem, type SolidEntity } from './engine/Collision';
import { GameLoop } from './engine/GameLoop';
import { GameState } from './engine/GameState';
import { Input } from './engine/Input';
import { Renderer } from './engine/Renderer';
import {
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  type DialogueLine,
  type Direction,
  type GameMode,
  type MapData,
  type SpecialDialogueAction,
  type WarpZone,
} from './engine/types';
import { Chest } from './entities/Chest';
import { Npc } from './entities/Npc';
import { Player } from './entities/Player';
import { WorldProp } from './entities/Prop';
import { DialogueBox } from './ui/DialogueBox';
import { DumbbellPuzzle } from './ui/DumbbellPuzzle';
import { GiftReveal } from './ui/GiftReveal';
import { InventoryModal } from './ui/InventoryModal';
import { SkinModal } from './ui/SkinModal';
import { TelecomPuzzle } from './ui/TelecomPuzzle';
import { TitleScreen } from './ui/TitleScreen';

interface PendingTransition {
  warp: WarpZone;
  phase: 'out' | 'in';
  alpha: number;
}

/**
 * Orquestador principal del minijuego RPG 16-bit.
 */
export class Game {
  private readonly assets = new AssetManager();
  private readonly audio = new AudioManager();
  private readonly input: Input;
  private readonly gameState = new GameState();
  private readonly camera = new Camera(VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
  private readonly renderer: Renderer;
  private readonly loop: GameLoop;

  private readonly dialogueBox: DialogueBox;
  private readonly titleScreen: TitleScreen;
  private readonly inventoryModal: InventoryModal;
  private readonly skinModal: SkinModal;
  private readonly dumbbellPuzzle: DumbbellPuzzle;
  private readonly telecomPuzzle: TelecomPuzzle;
  private readonly giftReveal: GiftReveal;

  private readonly skinBtn: HTMLButtonElement | null;
  private readonly muteBtn: HTMLButtonElement | null;

  private mode: GameMode = 'title';
  private returnModeFromSkins: 'title' | 'playing' = 'playing';
  private currentMap!: MapData;
  private player!: Player;
  private npcs: Npc[] = [];
  private chests: Chest[] = [];
  private props: WorldProp[] = [];

  private transition: PendingTransition | null = null;
  private readonly fadeSpeed = 4.8;

  private elapsedTime = 0;
  private mapBannerTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    uiOverlay: HTMLElement,
    skinBtn: HTMLButtonElement | null,
    muteBtn: HTMLButtonElement | null,
  ) {
    canvas.width = VIEWPORT_WIDTH;
    canvas.height = VIEWPORT_HEIGHT;

    this.skinBtn = skinBtn;
    this.muteBtn = muteBtn;

    this.input = new Input(() => this.audio.unlock());
    this.renderer = new Renderer(canvas, this.assets);
    this.dialogueBox = new DialogueBox(uiOverlay, this.assets, this.audio);
    this.titleScreen = new TitleScreen(
      uiOverlay,
      () => this.startGame(),
      () => this.openSkinMenu(),
    );
    this.inventoryModal = new InventoryModal(uiOverlay, () => this.closeInventory());
    this.skinModal = new SkinModal(uiOverlay, this.assets, this.audio);
    this.dumbbellPuzzle = new DumbbellPuzzle(uiOverlay, this.audio);
    this.telecomPuzzle = new TelecomPuzzle(uiOverlay, this.audio);
    this.giftReveal = new GiftReveal(
      uiOverlay,
      this.audio,
      () => this.restartGame(),
      () => this.resumeFromEnding(),
    );

    this.bindFooterControls();

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render(),
    );
  }

  async init(): Promise<void> {
    await this.assets.loadAll(SPRITE_DEFINITIONS);
    this.loadMap(INITIAL_MAP_ID);
    this.updateSkinButtonLabel();
    this.loop.start();
  }

  /** Atajo de pruebas: abre directamente la escena final con confeti y paquete de regalo */
  debugShowFinale(): void {
    this.audio.unlock();
    this.titleScreen.hide();
    this.inventoryModal.hide();
    this.skinModal.close();
    this.dumbbellPuzzle.close();
    this.telecomPuzzle.close();
    this.dialogueBox.close();
    this.showFinale();
  }

  /** Atajo de pruebas: marca las 4/4 misiones como completadas y dispara la celebración final */
  debugCompleteAllMissions(): void {
    this.audio.unlock();
    this.titleScreen.hide();
    this.inventoryModal.hide();
    this.skinModal.close();
    this.dumbbellPuzzle.close();
    this.telecomPuzzle.close();
    this.dialogueBox.close();

    this.gameState.setFlag('mission_casa_done', true);
    this.gameState.setFlag('mission_abuela_done', true);
    this.gameState.setFlag('mission_saf_done', true);
    this.gameState.setFlag('saf_puzzle_solved', true);
    this.gameState.setFlag('mission_enginyeria_done', true);
    this.gameState.setFlag('telecom_signal_fixed', true);
    this.gameState.returnMatoHome();
    this.rebuildMapEntities();
    this.mode = 'playing';
    this.checkAutoFinale();
  }

  loadMap(mapId: string, spawnOverride?: { x: number; y: number; facing?: Direction }): void {
    const map = MAPS[mapId];
    if (!map) {
      throw new Error(`Mapa no encontrado: "${mapId}"`);
    }

    this.currentMap = map;
    this.rebuildMapEntities();

    const startX = spawnOverride?.x ?? map.playerStart.x;
    const startY = spawnOverride?.y ?? map.playerStart.y;
    const facing = spawnOverride?.facing ?? map.playerStart.facing;

    if (!this.player) {
      this.player = new Player(startX, startY, facing, this.gameState.getPlayerSkin());
    } else {
      this.player.setSkin(this.gameState.getPlayerSkin());
      this.player.teleport(startX, startY, facing);
    }

    this.camera.follow(this.player.centerX, this.player.centerY, map.width, map.height);
    this.mapBannerTimer = 3.0;
  }

  private rebuildMapEntities(): void {
    const activeNpcs: Npc[] = [];
    this.currentMap.npcs.forEach((spawn, idx) => {
      if (spawn.dynamicLocation) {
        const placement = this.gameState.getNpcPlacement(spawn.id);
        if (!placement || placement.mapId !== this.currentMap.id) {
          return;
        }
        activeNpcs.push(new Npc(spawn, 0.4 + (idx % 4) * 0.35, placement));
      } else {
        activeNpcs.push(new Npc(spawn, 0.4 + (idx % 4) * 0.35));
      }
    });

    this.npcs = activeNpcs;
    this.chests = this.currentMap.chests.map((spawn) => new Chest(spawn, this.gameState));
    this.props = (this.currentMap.props ?? []).map((spawn) => new WorldProp(spawn, this.gameState));
    this.refreshQuestMarkers();
  }

  private bindFooterControls(): void {
    this.skinBtn?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.mode === 'playing' || this.mode === 'title') {
        this.openSkinMenu();
      } else if (this.mode === 'skins') {
        this.skinModal.close();
      }
    });

    this.muteBtn?.addEventListener('click', () => {
      this.audio.unlock();
      this.toggleMute();
    });
  }

  private openSkinMenu(): void {
    if (this.mode !== 'playing' && this.mode !== 'title') return;
    this.returnModeFromSkins = this.mode;
    this.mode = 'skins';
    this.input.clear();
    this.audio.playClick();

    this.skinModal.open(
      this.gameState.getPlayerSkin(),
      (chosenSkin) => {
        this.gameState.setPlayerSkin(chosenSkin);
        if (this.player) {
          this.player.setSkin(chosenSkin);
        }
        this.updateSkinButtonLabel();
        this.mode = this.returnModeFromSkins;
        this.input.clear();
      },
      () => {
        this.mode = this.returnModeFromSkins;
        this.input.clear();
      },
    );
  }

  private updateSkinButtonLabel(): void {
    if (!this.skinBtn) return;
    const active = PLAYER_SKINS.find((s) => s.key === this.gameState.getPlayerSkin());
    this.skinBtn.textContent = `Skin: ${active?.label ?? 'Marc 1'}`;
  }

  private toggleMute(): void {
    const muted = this.audio.toggleMute();
    if (this.muteBtn) {
      this.muteBtn.textContent = muted ? '🔇' : '🔊';
      this.muteBtn.classList.toggle('muted', muted);
    }
  }

  private startGame(): void {
    if (this.mode !== 'title') return;
    this.audio.unlock();
    this.audio.playPickup();
    this.titleScreen.hide();
    this.input.clear();
    this.mode = 'playing';
    this.mapBannerTimer = 3.2;
  }

  private restartGame(): void {
    this.giftReveal.hide();
    this.inventoryModal.hide();
    this.skinModal.close();
    this.dumbbellPuzzle.close();
    this.telecomPuzzle.close();
    const keepSkin = this.gameState.getPlayerSkin();
    this.gameState.reset();
    this.gameState.setPlayerSkin(keepSkin);
    this.input.clear();
    this.loadMap(INITIAL_MAP_ID);
    this.mode = 'playing';
    this.audio.playPickup();
  }

  private resumeFromEnding(): void {
    if (this.mode !== 'ending') return;
    this.giftReveal.hide();
    this.input.clear();
    this.mode = 'playing';
  }

  private openInventory(): void {
    if (this.mode !== 'playing') return;
    this.audio.playClick();
    this.input.clear();
    this.mode = 'inventory';
    this.inventoryModal.show(this.gameState);
  }

  private closeInventory(): void {
    if (this.mode !== 'inventory') return;
    this.audio.playClick();
    this.inventoryModal.hide();
    this.input.clear();
    this.mode = 'playing';
  }

  private startWarpTransition(warp: WarpZone): void {
    if (this.mode === 'transition') return;
    this.audio.playDoorWarp();
    this.mode = 'transition';
    this.input.clear();
    this.transition = {
      warp,
      phase: 'out',
      alpha: 0,
    };
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    if (this.input.consumeMuteToggle()) {
      this.toggleMute();
    }

    if (this.mapBannerTimer > 0 && this.mode === 'playing') {
      this.mapBannerTimer = Math.max(0, this.mapBannerTimer - dt);
    }

    if (this.mode === 'title') {
      if (this.input.consumeSkinCycle()) {
        this.openSkinMenu();
        return;
      }
      if (this.input.consumeConfirm()) {
        this.startGame();
      }
      return;
    }

    if (this.mode === 'skins') {
      if (this.input.consumeCancel() || this.input.consumeSkinCycle()) {
        this.skinModal.close();
      }
      return;
    }

    if (this.mode === 'ending') {
      if (this.input.consumeConfirm()) {
        this.giftReveal.handleConfirm();
      }
      return;
    }

    if (this.mode === 'inventory') {
      if (this.input.consumeInventoryToggle() || this.input.consumeCancel()) {
        this.closeInventory();
      }
      return;
    }

    if (this.mode === 'puzzle') {
      if (this.input.consumeCancel()) {
        this.dumbbellPuzzle.close();
        this.telecomPuzzle.close();
      }
      return;
    }

    if (this.mode === 'transition') {
      this.updateTransition(dt);
      return;
    }

    if (this.mode === 'dialogue') {
      this.dialogueBox.update(dt);
      const menuMove = this.input.consumeMenuMove();
      if (menuMove !== 0) {
        this.dialogueBox.moveSelection(menuMove);
        this.audio.playClick();
      }
      if (this.input.consumeConfirm()) {
        this.dialogueBox.advance();
      }
      return;
    }

    // Modo 'playing'
    if (this.input.consumeSkinCycle()) {
      this.openSkinMenu();
      return;
    }

    if (this.input.consumeInventoryToggle()) {
      this.openInventory();
      return;
    }

    const visibleProps = this.getVisibleProps();
    const solidForPlayer: SolidEntity[] = [...this.npcs, ...this.chests, ...visibleProps];
    const finishedStep = this.player.update(
      dt,
      this.input.getDirection(),
      this.currentMap,
      solidForPlayer,
    );

    for (const npc of this.npcs) {
      const blockersForNpc: SolidEntity[] = [
        this.player,
        ...this.chests,
        ...visibleProps,
        ...this.npcs.filter((other) => other !== npc),
      ];
      npc.update(dt, this.currentMap, blockersForNpc);
    }

    this.camera.follow(
      this.player.centerX,
      this.player.centerY,
      this.currentMap.width,
      this.currentMap.height,
    );

    if (finishedStep && this.checkStepWarp()) {
      return;
    }

    this.updateInteractHints(visibleProps);

    if (!this.player.moving && this.input.consumeConfirm()) {
      this.tryInteract(visibleProps);
    }
  }

  private updateTransition(dt: number): void {
    if (!this.transition) {
      this.mode = 'playing';
      return;
    }

    if (this.transition.phase === 'out') {
      this.transition.alpha = Math.min(1, this.transition.alpha + dt * this.fadeSpeed);
      if (this.transition.alpha >= 1) {
        const w = this.transition.warp;
        this.loadMap(w.targetMapId, {
          x: w.targetX,
          y: w.targetY,
          facing: w.targetFacing ?? this.player.facing,
        });
        this.transition.phase = 'in';
      }
    } else {
      this.transition.alpha = Math.max(0, this.transition.alpha - dt * this.fadeSpeed);
      if (this.transition.alpha <= 0) {
        this.transition = null;
        this.mode = 'playing';
        this.input.clear();
      }
    }
  }

  private checkStepWarp(): boolean {
    const warps = this.currentMap.warps;
    if (!warps || warps.length === 0) return false;

    const warp = warps.find((w) => w.x === this.player.tileX && w.y === this.player.tileY);
    if (warp) {
      this.startWarpTransition(warp);
      return true;
    }
    return false;
  }

  private getVisibleProps(): WorldProp[] {
    return this.props.filter((p) => p.isVisible(this.gameState));
  }

  private refreshQuestMarkers(): void {
    for (const npc of this.npcs) {
      npc.refreshQuestMarker(this.gameState);
    }
    for (const prop of this.props) {
      prop.refreshQuestMarker(this.gameState);
    }
  }

  private updateInteractHints(visibleProps: readonly WorldProp[]): void {
    const facingTile = CollisionSystem.getFacingTile(
      this.player.tileX,
      this.player.tileY,
      this.player.facing,
    );

    for (const npc of this.npcs) {
      npc.showInteractHint =
        !this.player.moving && npc.tileX === facingTile.x && npc.tileY === facingTile.y;
      npc.updateProximityBubble(this.player.tileX, this.player.tileY);
    }

    for (const chest of this.chests) {
      chest.showInteractHint =
        !this.player.moving && chest.tileX === facingTile.x && chest.tileY === facingTile.y;
    }

    for (const prop of visibleProps) {
      prop.showInteractHint =
        !this.player.moving && prop.tileX === facingTile.x && prop.tileY === facingTile.y;
    }
  }

  private tryInteract(visibleProps: readonly WorldProp[]): void {
    const target = CollisionSystem.getFacingTile(
      this.player.tileX,
      this.player.tileY,
      this.player.facing,
    );

    const facingWarp = this.currentMap.warps?.find(
      (w) => w.x === target.x && w.y === target.y,
    );
    if (facingWarp) {
      this.startWarpTransition(facingWarp);
      return;
    }

    const npc = this.npcs.find((n) => n.tileX === target.x && n.tileY === target.y);
    if (npc) {
      if (npc.isCat) {
        this.audio.playMeow(npc.catVoiceVariant);
      } else {
        this.audio.playClick();
      }
      const result = npc.interact(this.player.facing, this.gameState);
      this.openDialogueById(result.dialogueId, undefined, npc.portraitKey);
      return;
    }

    const prop = visibleProps.find((p) => p.tileX === target.x && p.tileY === target.y);
    if (prop) {
      const result = prop.interact(this.gameState);
      if (result.pickedUpItem) {
        this.audio.playPickup();
      } else {
        this.audio.playClick();
      }
      this.refreshQuestMarkers();
      this.openDialogueById(result.dialogueId);
      return;
    }

    const chest = this.chests.find((c) => c.tileX === target.x && c.tileY === target.y);
    if (chest) {
      const result = chest.interact(this.gameState);
      if (result.dialogueId === 'gift_chest_locked') {
        this.audio.playError();
        this.openLockedChestDialogue();
        return;
      }
      this.audio.playSuccess();
      this.openDialogueById(result.dialogueId, () => {
        if (result.triggersEnding) {
          this.showFinale();
        }
      });
      return;
    }

    const sign = this.currentMap.signs?.find((s) => s.x === target.x && s.y === target.y);
    if (sign) {
      this.audio.playClick();
      this.openDialogueById(sign.dialogueId);
    }
  }

  private openLockedChestDialogue(): void {
    const progress = this.gameState.getMissionProgress();
    const missing: string[] = [];
    if (!progress.casa) missing.push('Su Casa (Mató)');
    if (!progress.abuela) missing.push('Casa de la Iaia');
    if (!progress.saf) missing.push('SAF (Barra)');
    if (!progress.enginyeria) missing.push("Escola d'Enginyeria");

    const lines: DialogueLine[] = [
      {
        speaker: 'COFRE DORADO',
        text: `Aún faltan misiones por completar (${progress.completedCount}/${progress.totalCount}).`,
      },
      {
        speaker: 'PENDIENTE',
        text: `Explora: ${missing.join(' · ')}.`,
      },
    ];

    this.mode = 'dialogue';
    this.input.clear();
    this.dialogueBox.open(lines, () => {
      this.mode = 'playing';
      this.input.clear();
    });
  }

  private openDialogueById(
    dialogueId: string,
    onAfterClose?: () => void,
    defaultPortraitKey?: string,
  ): void {
    const script = DIALOGUES[dialogueId];
    if (!script) {
      onAfterClose?.();
      return;
    }

    this.mode = 'dialogue';
    this.input.clear();
    this.dialogueBox.open(
      script.lines,
      (completion) => {
        if (script.setFlagsOnComplete) {
          for (const flag of script.setFlagsOnComplete) {
            this.gameState.setFlag(flag, true);
          }
        }

        if (completion.selectedChoice?.setFlags) {
          for (const flag of completion.selectedChoice.setFlags) {
            this.gameState.setFlag(flag, true);
          }
        }

        const choiceAction = completion.selectedChoice?.action;
        if (choiceAction) {
          this.executeAction(choiceAction);
        }

        this.refreshQuestMarkers();

        if (completion.selectedChoice?.nextDialogueId) {
          this.openDialogueById(
            completion.selectedChoice.nextDialogueId,
            onAfterClose,
            defaultPortraitKey,
          );
          return;
        }

        if (script.actionOnComplete) {
          const handledMode = this.executeAction(script.actionOnComplete);
          if (handledMode) {
            return;
          }
        }

        this.mode = 'playing';
        this.input.clear();
        this.refreshQuestMarkers();
        onAfterClose?.();

        this.checkAutoFinale();
      },
      { defaultPortraitKey },
    );
  }

  private executeAction(action: SpecialDialogueAction): boolean {
    switch (action) {
      case 'give_mato_treats': {
        this.audio.playPickup();
        this.gameState.addItem({
          id: 'mato_treats',
          name: 'Premios de Mató',
          category: 'item',
          description: 'Chuches de Laia para rescatar a Mató en la nieve.',
          icon: '🐟',
        });
        return false;
      }

      case 'rescue_mato': {
        this.audio.playSuccess();
        this.gameState.removeItem('mato_treats');
        this.gameState.setFlag('mission_casa_done', true);
        this.gameState.addItem({
          id: 'badge_casa',
          name: 'Sello de Casa',
          category: 'badge',
          description: 'Mató ha vuelto a casa junto a Mel y Laia.',
          icon: '🏠',
        });
        this.gameState.returnMatoHome();
        this.rebuildMapEntities();
        return false;
      }

      case 'deliver_abuela_flowers': {
        this.audio.playSuccess();
        this.gameState.removeItem('abuela_flowers');
        this.gameState.setFlag('mission_abuela_done', true);
        this.gameState.addItem({
          id: 'badge_abuela',
          name: 'Segell de la Iaia',
          category: 'badge',
          description: 'Ram entregat a la Iaia al costat d\'en Bonic.',
          icon: '💐',
        });
        this.refreshQuestMarkers();
        return false;
      }

      case 'add_clue_eng_a': {
        this.audio.playPickup();
        this.gameState.addItem({
          id: 'clue_eng_a',
          name: 'Fórmula Wi-Fi (Antoni Morell)',
          category: 'clue',
          description: '802.11 (2.4 GHz): Canal 1 = 2412 MHz, +5 MHz por cada canal.',
          icon: '📡',
        });
        return false;
      }

      case 'add_clue_eng_b': {
        this.audio.playPickup();
        this.gameState.addItem({
          id: 'clue_eng_b',
          name: 'Consejo de Tommi',
          category: 'clue',
          description: 'Revisa el canal en binario en la pizarra y el offset en el ordenador.',
          icon: '📟',
        });
        return false;
      }

      case 'open_dumbbell_puzzle': {
        this.mode = 'puzzle';
        this.input.clear();
        this.dumbbellPuzzle.open(
          () => {
            this.gameState.setFlag('saf_puzzle_solved', true);
            this.gameState.setFlag('mission_saf_done', true);
            this.gameState.addItem({
              id: 'badge_saf',
              name: 'Sello del SAF',
              category: 'badge',
              description: 'Superadas las 3 series de barra olímpica con Aitana.',
              icon: '🏋️',
            });
            this.refreshQuestMarkers();
            // Sin retrato: Aitana habla en bafarada
            this.openDialogueById('aitana_saf_validate');
          },
          () => {
            this.mode = 'playing';
            this.input.clear();
          },
        );
        return true;
      }

      case 'open_telecom_puzzle': {
        this.mode = 'puzzle';
        this.input.clear();
        const hasA = this.gameState.hasFlag('clue_eng_a');
        const hasB = this.gameState.hasFlag('clue_eng_b');
        const clueText =
          hasA && hasB
            ? 'Apuntes: Canal 1 = 2412 MHz (+5 MHz/canal). Revisa el binario de la pizarra y el PC.'
            : hasA
              ? 'Apunte de Antoni Morell: Canal 1 = 2412 MHz (+5 MHz/canal). Busca el canal en la pizarra y el PC.'
              : hasB
                ? 'Consejo de Tommi: busca el canal en binario en la pizarra y habla con Antoni Morell.'
                : 'Habla con Antoni Morell e inspecciona la pizarra y el ordenador del laboratorio.';

        this.telecomPuzzle.open(
          clueText,
          () => {
            this.gameState.setFlag('telecom_signal_fixed', true);
            this.gameState.setFlag('mission_enginyeria_done', true);
            this.gameState.addItem({
              id: 'badge_enginyeria',
              name: "Sello d'Enginyeria",
              category: 'badge',
              description: 'Enlace de Antoni Morell sincronizado en Canal 6 (2437 MHz).',
              icon: '📶',
            });
            this.refreshQuestMarkers();
            this.openDialogueById('antoni_telecom_validate', undefined, 'portrait_antoni');
          },
          () => {
            this.mode = 'playing';
            this.input.clear();
          },
        );
        return true;
      }

      case 'trigger_finale': {
        this.showFinale();
        return true;
      }
    }
  }

  private checkAutoFinale(): void {
    const progress = this.gameState.getMissionProgress();
    if (progress.allCompleted && !this.gameState.hasFlag('finale_seen')) {
      this.gameState.setFlag('finale_seen', true);
      this.openDialogueById('all_missions_celebration');
    }
  }

  private showFinale(): void {
    this.mode = 'ending';
    this.input.clear();
    this.giftReveal.show();
  }

  private render(): void {
    const renderables = [this.player, ...this.npcs, ...this.chests, ...this.getVisibleProps()];
    const bannerAlpha =
      this.mode === 'playing' && this.mapBannerTimer > 0
        ? Math.min(1, this.mapBannerTimer)
        : 0;

    this.renderer.renderWorld(this.currentMap, this.camera, renderables, this.elapsedTime, {
      mapBannerText: this.currentMap.name,
      mapBannerAlpha: bannerAlpha,
      missions: this.mode === 'title' ? undefined : this.gameState.getMissionProgress(),
      fadeAlpha: this.transition?.alpha ?? 0,
      snowing: this.currentMap.id === 'overworld',
    });
  }
}
