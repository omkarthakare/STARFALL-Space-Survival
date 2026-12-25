import type { BossId, EnemyClass, GameMode } from '../../types/game';

export interface WavePlan {
  wave: number;
  enemies: EnemyClass[];
  bossId: BossId | null;
  bannerText: string;
}

export function buildWavePlan(wave: number, mode: GameMode): WavePlan {
  if (mode === 'training') {
    return {
      wave,
      enemies: ['scout', 'scout', 'fighter', 'tank'],
      bossId: null,
      bannerText: `TRAINING DRILL ${wave}`,
    };
  }

  if (mode === 'boss_rush') {
    const bossOrder: BossId[] = ['void_destroyer', 'nebula_reaper', 'star_eater'];
    const bossId = bossOrder[(wave - 1) % bossOrder.length];
    const escorts: EnemyClass[] = wave >= 2 ? ['scout', 'interceptor'] : ['scout'];
    return {
      wave,
      enemies: escorts,
      bossId,
      bannerText:
        bossId === 'void_destroyer'
          ? 'BOSS 1: VOID DESTROYER'
          : bossId === 'nebula_reaper'
            ? 'BOSS 2: NEBULA REAPER'
            : 'FINAL BOSS: STAR EATER',
    };
  }

  // Survival & Time Attack progressive waves
  const enemies: EnemyClass[] = [];
  const count = Math.min(26, 4 + wave * 2);

  for (let i = 0; i < count; i++) {
    if (wave === 1) {
      enemies.push(i % 3 === 0 ? 'fighter' : 'scout');
    } else if (wave === 2) {
      enemies.push(i % 4 === 0 ? 'interceptor' : i % 2 === 0 ? 'fighter' : 'scout');
    } else if (wave < 5) {
      const r = i % 5;
      enemies.push(r === 0 ? 'tank' : r === 1 ? 'interceptor' : r === 2 ? 'fighter' : 'scout');
    } else {
      const r = i % 6;
      if (r === 0) enemies.push('elite');
      else if (r === 1) enemies.push('tank');
      else if (r === 2) enemies.push('interceptor');
      else if (r === 3 || r === 4) enemies.push('fighter');
      else enemies.push('scout');
    }
  }

  let bossId: BossId | null = null;
  let bannerText = `WAVE ${wave}`;

  if (wave === 5) {
    bossId = 'void_destroyer';
    bannerText = 'WAVE 5 — MINI-BOSS: VOID DESTROYER';
  } else if (wave === 10) {
    bossId = 'nebula_reaper';
    bannerText = 'WAVE 10 — MAJOR BOSS: NEBULA REAPER';
  } else if (wave >= 15 && wave % 5 === 0) {
    bossId = 'star_eater';
    bannerText = `WAVE ${wave} — OMEGA BOSS: STAR EATER`;
  }

  return {
    wave,
    enemies,
    bossId,
    bannerText,
  };
}
