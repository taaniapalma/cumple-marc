export const TILE_SIZE = 16;
export const VIEWPORT_WIDTH = 320; // 20 tiles de 16px
export const VIEWPORT_HEIGHT = 240; // 15 tiles de 16px

export type Direction = 'down' | 'up' | 'left' | 'right';

export interface TileCoord {
  x: number;
  y: number;
}

export interface PixelCoord {
  x: number;
  y: number;
}

export enum TileId {
  Grass = 0,
  Flowers = 1,
  Path = 2,
  PlazaStone = 3,
  Tree = 4,
  Bush = 5,
  Water = 6,
  Fence = 7,
  Roof = 8,
  RoofEdge = 9,
  HouseWall = 10,
  HouseWindow = 11,
  HouseDoor = 12,
  Signpost = 13,
  Bridge = 14,
  Bench = 15,
  // Escola d'Enginyeria (exterior)
  BrickRoof = 16,
  BrickWall = 17,
  BrickWindow = 18,
  BrickDoor = 19,
  GreySign = 20,
  // SAF (exterior)
  GymRoof = 21,
  GymWall = 22,
  GymGlass = 23,
  GymDoor = 24,
  GymSign = 25,
  SportCourt = 26,
  HedgeFlower = 27,
  // Interiores comunes y Su Casa
  WoodFloor = 28,
  InteriorWall = 29,
  ExitMat = 30,
  Rug = 31,
  BedTop = 32,
  BedBottom = 33,
  Sofa = 34,
  WoodTable = 35,
  Bookshelf = 36,
  // SAF interior
  GymFloor = 37,
  GymWallInterior = 38,
  GymMat = 39,
  Dumbbells = 40,
  WeightBench = 41,
  ReceptionDesk = 42,
  // Escola d'Enginyeria interior
  UniTileFloor = 43,
  UniBrickInterior = 44,
  Blackboard = 45,
  ComputerDesk = 46,
  StudentDesk = 47,
  // Casa de la Abuela (exterior e interior) + consola telecos
  AbuelaRoof = 48,
  AbuelaRoofEdge = 49,
  AbuelaFloor = 50,
  AbuelaRug = 51,
  Armchair = 52,
  TeaTable = 53,
  PottedPlant = 54,
  TelecomPanel = 55,
  // Decoración exterior invernal
  LampPost = 56,
  Snowman = 57,
  PineTree = 58,
  Mailbox = 59,
  SnowRock = 60,
  CampusFountain = 61,
  Firewood = 62,
  BikeRack = 63,
}

export const SOLID_TILES: ReadonlySet<number> = new Set<number>([
  TileId.Tree,
  TileId.Bush,
  TileId.Water,
  TileId.Fence,
  TileId.Roof,
  TileId.RoofEdge,
  TileId.HouseWall,
  TileId.HouseWindow,
  TileId.HouseDoor,
  TileId.Signpost,
  TileId.Bench,
  TileId.BrickRoof,
  TileId.BrickWall,
  TileId.BrickWindow,
  TileId.BrickDoor,
  TileId.GreySign,
  TileId.GymRoof,
  TileId.GymWall,
  TileId.GymGlass,
  TileId.GymDoor,
  TileId.GymSign,
  TileId.HedgeFlower,
  // Interiores sólidos
  TileId.InteriorWall,
  TileId.BedTop,
  TileId.BedBottom,
  TileId.Sofa,
  TileId.WoodTable,
  TileId.Bookshelf,
  TileId.GymWallInterior,
  TileId.Dumbbells,
  TileId.WeightBench,
  TileId.ReceptionDesk,
  TileId.UniBrickInterior,
  TileId.Blackboard,
  TileId.ComputerDesk,
  TileId.StudentDesk,
  TileId.AbuelaRoof,
  TileId.AbuelaRoofEdge,
  TileId.Armchair,
  TileId.TeaTable,
  TileId.PottedPlant,
  TileId.TelecomPanel,
  TileId.LampPost,
  TileId.Snowman,
  TileId.PineTree,
  TileId.Mailbox,
  TileId.SnowRock,
  TileId.CampusFountain,
  TileId.Firewood,
  TileId.BikeRack,
]);

export type SpecialDialogueAction =
  | 'open_dumbbell_puzzle'
  | 'open_telecom_puzzle'
  | 'rescue_mato'
  | 'give_mato_treats'
  | 'deliver_abuela_flowers'
  | 'add_clue_eng_a'
  | 'add_clue_eng_b'
  | 'trigger_finale';

export interface DialogueChoice {
  label: string;
  nextDialogueId?: string;
  setFlags?: string[];
  action?: SpecialDialogueAction;
}

export interface DialogueLine {
  speaker?: string;
  text: string;
  portraitKey?: string | null;
  choices?: DialogueChoice[];
}

export interface DialogueScript {
  id: string;
  lines: DialogueLine[];
  setFlagsOnComplete?: string[];
  actionOnComplete?: SpecialDialogueAction;
}

export interface PatrolSegment {
  direction: Direction;
  steps: number;
  /** Pausa en segundos al terminar este tramo (estilo Stardew Valley: 2–4s) */
  pause?: number;
}

export interface ConditionalDialogue {
  requireFlags?: string[];
  forbidFlags?: string[];
  dialogueId: string;
}

export interface QuestIndicatorRule {
  requireFlags?: string[];
  forbidFlags?: string[];
}

export interface NpcSpawn {
  id: string;
  name: string;
  spriteKey: string;
  portraitKey?: string;
  /** Si es gatito, reproduce maullido al interactuar */
  isCat?: boolean;
  catVoiceVariant?: number;
  /** Si es true, su mapa/posición se consultan dinámicamente desde GameState */
  dynamicLocation?: boolean;
  x: number;
  y: number;
  facing: Direction;
  dialogueId: string;
  /** Lista opcional de diálogos elegidos al azar cada vez que hablas con este NPC */
  randomDialogueIds?: string[];
  /** Frases opcionales que salen en bafarada flotante al acercarte a este NPC */
  proximityLines?: string[];
  conditionalDialogues?: ConditionalDialogue[];
  /** Reglas para mostrar el indicador flotante "!" de misión pendiente o pista */
  questIndicator?: QuestIndicatorRule;
  speed?: number;
  patrol?: PatrolSegment[];
}

export interface ChestSpawn {
  id: string;
  spriteKey: string;
  x: number;
  y: number;
  dialogueId: string;
  alreadyOpenedDialogueId?: string;
  requiresAllMissions?: boolean;
  lockedDialogueId?: string;
  triggersEnding?: boolean;
}

export interface PropSpawn {
  id: string;
  name: string;
  spriteKey: string;
  x: number;
  y: number;
  dialogueId: string;
  solid?: boolean;
  collectible?: boolean;
  setsFlags?: string[];
  requireFlags?: string[];
  /** Regla opcional para mostrar "!" flotante sobre el objeto de misión */
  questIndicator?: QuestIndicatorRule;
  /** Item opcional que se añade a la Mochila al recogerlo */
  grantItem?: {
    id: string;
    name: string;
    category: 'item' | 'clue' | 'badge';
    description: string;
    icon: string;
  };
  /** Acción especial al interactuar (ej. abrir puzle de mancuernas o consola telecos) */
  specialAction?: SpecialDialogueAction;
  afterFlag?: string;
  afterDialogueId?: string;
}

export interface SignSpawn {
  id: string;
  x: number;
  y: number;
  dialogueId: string;
}

export interface WarpZone {
  x: number;
  y: number;
  targetMapId: string;
  targetX: number;
  targetY: number;
  targetFacing?: Direction;
}

export type BuildingLabelStyle = 'grey' | 'gym' | 'home' | 'abuela';

export interface BuildingLabel {
  text: string;
  tileX: number;
  tileY: number;
  style: BuildingLabelStyle;
}

export interface MapData {
  id: string;
  name: string;
  tilesetKey: string;
  width: number;
  height: number;
  playerStart: {
    x: number;
    y: number;
    facing: Direction;
  };
  ground: number[][];
  objects: number[][];
  npcs: NpcSpawn[];
  chests: ChestSpawn[];
  props?: PropSpawn[];
  signs?: SignSpawn[];
  warps?: WarpZone[];
  labels?: BuildingLabel[];
}

export type FallbackSpriteKind =
  | 'tileset'
  | 'player'
  | 'npc'
  | 'cat'
  | 'chest'
  | 'prop_flowers'
  | 'prop_dumbbells'
  | 'prop_telecom'
  | 'portrait_human'
  | 'portrait_cat';

export type PortraitHairStyle = 'long' | 'short' | 'ponytail' | 'wavy' | 'bun_grandma' | 'bob';

export interface SpriteDefinition {
  key: string;
  src: string;
  /** Rutas PNG alternativas si `src` aún no existe */
  fallbackSrc?: string;
  fallbackSrcs?: string[];
  /** Si es true, elimina automáticamente el fondo verde croma (#00FF00) pegado a los bordes */
  stripChromaGreen?: boolean;
  frameWidth: number;
  frameHeight: number;
  fallbackKind: FallbackSpriteKind;
  fallbackAccent?: string;
  fallbackHair?: string;
  fallbackCatStyle?: 'siamese' | 'white' | 'tuxedo';
  fallbackHairStyle?: PortraitHairStyle;
  fallbackPortraitBg?: string;
}

export type GameMode =
  | 'title'
  | 'playing'
  | 'dialogue'
  | 'transition'
  | 'inventory'
  | 'skins'
  | 'puzzle'
  | 'ending';
