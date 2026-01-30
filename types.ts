
export type Role = {
  name: string;
  description: string;
  count: number;
  abilities?: string[];
};

export type GameAction = {
  id: string;
  name: string;
  description: string;
};

export type GameConfig = {
  name: string;
  roles: Role[];
  initialAssets: { [key: string]: number };
  phases: string[];
  victoryConditions: string;
  actions: GameAction[];
};

export type CardState = 'Identity' | 'Hidden' | 'Discarded';

export type CardData = {
  id: string;
  title: string;
  description: string;
  state: CardState;
  ownerId: string;
};

export type PlayerData = {
  id: string;
  slotIndex: number;
  name: string;
  privateCards: CardData[];
  publicStats: { [key: string]: number };
  isAlive: boolean;
  role?: string;
};

export type InteractionType = 'Button' | 'List' | 'Slider';

export type InteractionRequest = {
  playerId: string;
  component: InteractionType;
  label: string;
  options: { id: string; label: string; value: any }[];
  context: string;
};

export type GameState = {
  roomCode: string;
  currentPhase: string;
  activePlayerId: string;
  turnCount: number;
  players: PlayerData[];
  config: GameConfig | null;
  logs: string[];
  lastNarration?: string;
  pendingInteractions: InteractionRequest[];
};

export enum GameStage {
  Lobby = 'LOBBY',
  Setup = 'SETUP',
  InProgress = 'IN_PROGRESS',
  Conclusion = 'CONCLUSION'
}
