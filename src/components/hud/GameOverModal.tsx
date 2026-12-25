import { Award, CheckCircle2, Home, RotateCcw, Trophy } from 'lucide-react';
import { ACHIEVEMENTS } from '../../assets/missions';
import type { AchievementId, GameMode } from '../../types/game';
import { formatDuration } from '../../utils/math';
import { SpaceButton } from '../common/SpaceButton';

interface GameOverModalProps {
  victory: boolean;
  mode: GameMode;
  score: number;
  wave: number;
  enemiesDestroyed: number;
  creditsEarned: number;
  xpEarned: number;
  durationSeconds: number;
  newlyUnlockedAchievements: AchievementId[];
  submittingLeaderboard: boolean;
  leaderboardStatus: string | null;
  onRestart: () => void;
  onLeaderboard: () => void;
  onMenu: () => void;
}

export function GameOverModal({
  victory,
  mode,
  score,
  wave,
  enemiesDestroyed,
  creditsEarned,
  xpEarned,
  durationSeconds,
  newlyUnlockedAchievements,
  submittingLeaderboard,
  leaderboardStatus,
  onRestart,
  onLeaderboard,
  onMenu,
}: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-space-950/85 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-lg rounded-2xl p-6 sm:p-8 text-center">
        <h2
          className={`font-display text-3xl font-black tracking-widest mb-1 ${
            victory ? 'text-emerald-300 glow-text-cyan' : 'text-rose-400'
          }`}
        >
          {victory ? 'SECTOR SECURED' : 'HULL DESTROYED'}
        </h2>
        <p className="text-xs uppercase tracking-widest text-slate-400 mb-6">
          Mode: {mode.replace('_', ' ')}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl bg-space-900/80 border border-white/10 p-3">
            <p className="text-[11px] text-slate-400">FINAL SCORE</p>
            <p className="font-display text-xl font-bold text-white">{score.toLocaleString()}</p>
          </div>
          <div className="rounded-xl bg-space-900/80 border border-white/10 p-3">
            <p className="text-[11px] text-slate-400">WAVE REACHED</p>
            <p className="font-display text-xl font-bold text-cyan-300">{wave}</p>
          </div>
          <div className="rounded-xl bg-space-900/80 border border-white/10 p-3">
            <p className="text-[11px] text-slate-400">HOSTILES</p>
            <p className="font-display text-xl font-bold text-rose-300">{enemiesDestroyed}</p>
          </div>
          <div className="rounded-xl bg-space-900/80 border border-amber-400/20 p-3">
            <p className="text-[11px] text-slate-400">CREDITS</p>
            <p className="font-display text-lg font-bold text-amber-300">+{creditsEarned}</p>
          </div>
          <div className="rounded-xl bg-space-900/80 border border-purple-400/20 p-3">
            <p className="text-[11px] text-slate-400">XP GAINED</p>
            <p className="font-display text-lg font-bold text-purple-300">+{xpEarned}</p>
          </div>
          <div className="rounded-xl bg-space-900/80 border border-white/10 p-3">
            <p className="text-[11px] text-slate-400">TIME</p>
            <p className="font-display text-lg font-bold text-slate-200">
              {formatDuration(durationSeconds)}
            </p>
          </div>
        </div>

        {newlyUnlockedAchievements.length > 0 && (
          <div className="mb-5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-left">
            <p className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-1.5">
              <Award className="h-4 w-4" /> ACHIEVEMENTS UNLOCKED
            </p>
            <div className="flex flex-wrap gap-2">
              {newlyUnlockedAchievements.map((id) => {
                const def = ACHIEVEMENTS.find((a) => a.id === id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-2 py-0.5 text-xs text-amber-100"
                  >
                    <CheckCircle2 className="h-3 w-3" /> {def?.title ?? id}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {leaderboardStatus && (
          <p className="mb-4 text-xs text-cyan-200">
            {submittingLeaderboard ? 'Uploading verified run to leaderboard...' : leaderboardStatus}
          </p>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <SpaceButton variant="primary" onClick={onRestart}>
            <RotateCcw className="h-4 w-4" /> Play Again
          </SpaceButton>
          <SpaceButton variant="secondary" onClick={onLeaderboard}>
            <Trophy className="h-4 w-4" /> Leaderboard
          </SpaceButton>
          <SpaceButton variant="ghost" onClick={onMenu}>
            <Home className="h-4 w-4" /> Main Menu
          </SpaceButton>
        </div>
      </div>
    </div>
  );
}
