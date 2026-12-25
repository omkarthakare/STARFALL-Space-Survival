import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gift, Target } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_MISSIONS } from '../assets/missions';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { usePlayerStore } from '../store/usePlayerStore';
import type { DailyMissionType } from '../types/game';

export function MissionsPage() {
  const missions = usePlayerStore((s) => s.missions);
  const unlockedAchievements = usePlayerStore((s) => s.unlockedAchievements);
  const claimMission = usePlayerStore((s) => s.claimMission);
  const resetDailyMissionsIfNeeded = usePlayerStore((s) => s.resetDailyMissionsIfNeeded);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    resetDailyMissionsIfNeeded();
  }, [resetDailyMissionsIfNeeded]);

  const handleClaim = async (type: DailyMissionType, title: string) => {
    const res = await claimMission(type);
    setFeedback(res.ok ? `Claimed reward for ${title}!` : (res.error ?? 'Claim failed'));
  };

  return (
    <PageLayout title="MISSIONS & ACHIEVEMENTS" subtitle="Complete daily directives and career milestones for bonus credits & XP">
      {feedback && (
        <div className="mb-5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Daily Missions */}
      <section className="mb-8">
        <h2 className="font-display text-lg font-bold text-cyan-300 mb-4 flex items-center gap-2">
          <Target className="h-5 w-5" /> DAILY MISSIONS
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DAILY_MISSIONS.map((def) => {
            const prog = missions[def.type];
            const progress = prog?.progress ?? 0;
            const completed = prog?.completed ?? false;
            const claimed = prog?.claimed ?? false;
            const pct = Math.min(100, (progress / def.target) * 100);

            return (
              <div key={def.type} className="glass-panel rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-display font-bold text-white">{def.title}</h3>
                    <p className="text-xs text-slate-300 mt-0.5">{def.description}</p>
                  </div>
                  <span className="text-xs font-bold text-amber-300 whitespace-nowrap">
                    +{def.rewardCredits} CR • +{def.rewardXp} XP
                  </span>
                </div>

                <div className="mt-3 mb-4">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Progress</span>
                    <span>
                      {Math.min(progress, def.target)} / {def.target}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> REWARD CLAIMED
                    </span>
                  ) : (
                    <SpaceButton
                      variant={completed ? 'primary' : 'ghost'}
                      disabled={!completed}
                      onClick={() => handleClaim(def.type, def.title)}
                    >
                      <Gift className="h-4 w-4" /> {completed ? 'Claim Reward' : 'In Progress'}
                    </SpaceButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Career Achievements */}
      <section>
        <h2 className="font-display text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
          <Award className="h-5 w-5" /> ACHIEVEMENTS ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`glass-panel rounded-2xl p-5 border ${
                  unlocked ? 'border-amber-400/50 bg-amber-500/10' : 'border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-white">{ach.title}</h3>
                  {unlocked ? (
                    <CheckCircle2 className="h-5 w-5 text-amber-300" />
                  ) : (
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">Locked</span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mb-3">{ach.description}</p>
                <p className="text-xs font-semibold text-amber-300">
                  Reward: +{ach.rewardCredits} CR • +{ach.rewardXp} XP
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </PageLayout>
  );
}
