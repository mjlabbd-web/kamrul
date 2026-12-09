export type GameMode = '1m' | '30s';

export type WingoColor = 'Red' | 'Green' | 'Violet';

export type ColorRuleMode = 'standard' | 'parity';

export type MainTab = 'home' | 'analysis' | 'account';

export interface AuthUser {
  id: string;
  username: string;
  banned: boolean;
  createdAt: string;
  lastActiveAt: string;
  totalSyncs: number;
}

export interface AdminActivity {
  id: string;
  userId: string;
  username: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  users: AuthUser[];
  activities: AdminActivity[];
}

export interface WingoRound {
  id: string;
  period: string;
  mode: GameMode;
  number: number; // 0-9
  color: WingoColor;
  predictedColor?: WingoColor;
  predictedNumber?: number;
  predictedSize?: 'Big' | 'Small';
  timestamp: string; // ISO or formatted
  syncedAtLabel: string;
  size: 'Big' | 'Small';
}

export interface ColorProbabilities {
  Red: number;
  Green: number;
  Violet: number;
}

export interface PredictionOutput {
  color: WingoColor;
  number: number;
  size: 'Big' | 'Small';
  confidence: number;
  probabilities: ColorProbabilities;
  bigProbability: number;
  smallProbability: number;
  reasoning: string;
}

export interface UserSettings {
  playerName: string;
  playerId: string;
  autoSync: boolean;
  soundEnabled: boolean;
  colorRule: ColorRuleMode;
  liveMode: boolean;
}
