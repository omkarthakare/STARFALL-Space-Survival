import type { AchievementDefinition, DailyMissionDefinition } from '../types/game';

export const DAILY_MISSIONS: DailyMissionDefinition[] = [
  {
    type: 'destroy_20_enemies',
    title: 'Hostile Sweep',
    description: 'Destroy 20 enemy spacecraft across any mission.',
    target: 20,
    rewardCredits: 250,
    rewardXp: 150,
  },
  {
    type: 'survive_5_waves',
    title: 'Deep Space Holdout',
    description: 'Reach or survive 5 enemy waves.',
    target: 5,
    rewardCredits: 350,
    rewardXp: 220,
  },
  {
    type: 'destroy_3_elites',
    title: 'Apex Hunter',
    description: 'Destroy 3 Elite class hostile ships.',
    target: 3,
    rewardCredits: 400,
    rewardXp: 260,
  },
  {
    type: 'collect_500_credits',
    title: 'Salvage Operation',
    description: 'Collect 500 credits in combat.',
    target: 500,
    rewardCredits: 300,
    rewardXp: 180,
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_blood',
    title: 'First Blood',
    description: 'Destroy your first hostile spacecraft.',
    rewardCredits: 100,
    rewardXp: 100,
  },
  {
    id: 'asteroid_breaker',
    title: 'Asteroid Breaker',
    description: 'Shatter 25 asteroids in the field.',
    rewardCredits: 200,
    rewardXp: 150,
  },
  {
    id: 'survivor',
    title: 'Survivor',
    description: 'Reach Wave 5 in Survival mode.',
    rewardCredits: 350,
    rewardXp: 250,
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Defeat a Sector Boss.',
    rewardCredits: 500,
    rewardXp: 400,
  },
  {
    id: 'space_veteran',
    title: 'Space Veteran',
    description: 'Destroy 150 total enemy ships.',
    rewardCredits: 600,
    rewardXp: 500,
  },
  {
    id: 'legendary_pilot',
    title: 'Legendary Pilot',
    description: 'Reach Wave 10 or defeat all 3 Bosses.',
    rewardCredits: 1000,
    rewardXp: 800,
  },
];
