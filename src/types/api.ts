import type {
  AchievementId,
  DailyMissionType,
  GameMode,
  ShipId,
  UpgradeType,
} from './game';

export interface PlayerProfileDTO {
  id: string;
  username: string;
  avatar: string;
  player_level: number;
  total_xp: number;
  credits: number;
  created_at: string;
}

export interface PlayerShipDTO {
  ship_id: ShipId;
  unlocked: boolean;
  selected: boolean;
  purchased_at: string | null;
}

export interface PlayerUpgradeDTO {
  upgrade_type: UpgradeType;
  upgrade_level: number;
}

export interface PlayerMissionDTO {
  mission_type: DailyMissionType;
  progress: number;
  completed: boolean;
  claimed: boolean;
  reset_date: string;
}

export interface PlayerAchievementDTO {
  achievement_id: AchievementId;
  unlocked_at: string;
}

export interface PlayerStateResponse {
  profile: PlayerProfileDTO;
  ships: PlayerShipDTO[];
  upgrades: PlayerUpgradeDTO[];
  missions: PlayerMissionDTO[];
  achievements: PlayerAchievementDTO[];
}

export interface StartSessionResponse {
  sessionId: string;
  gameMode: GameMode;
  shipId: ShipId;
  startedAt: string;
}

export interface SubmitSessionRequest {
  sessionId: string;
  score: number;
  wave: number;
  enemiesDestroyed: number;
  elitesDestroyed: number;
  bossesDefeated: number;
  asteroidsDestroyed: number;
  durationSeconds: number;
  creditsCollected: number;
}

export interface SubmitSessionResponse {
  accepted: boolean;
  sessionId: string;
  creditsAwarded: number;
  xpAwarded: number;
  newTotalXp: number;
  newLevel: number;
  newCredits: number;
  unlockedAchievements: AchievementId[];
}

export type LeaderboardCategory = 'score' | 'wave' | 'enemies' | 'boss_rush';
export type LeaderboardTimeframe = 'all_time' | 'weekly';

export interface LeaderboardEntryDTO {
  rank: number;
  id: string;
  player_id: string;
  username: string;
  avatar: string;
  game_mode: GameMode;
  ship_id: ShipId;
  score: number;
  wave: number;
  enemies_destroyed: number;
  created_at: string;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntryDTO[];
  total: number;
  page: number;
  pageSize: number;
}
