import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GameHUD } from '../components/hud/GameHUD';
import { GameOverModal } from '../components/hud/GameOverModal';
import { MobileControls } from '../components/hud/MobileControls';
import { PauseModal } from '../components/hud/PauseModal';
import type { GameSimulation } from '../game/core/GameSimulation';
import { SpaceArena } from '../game/levels/SpaceArena';
import { useAudioSync } from '../hooks/useAudioSync';
import { useInput } from '../hooks/useInput';
import { useVisibilityPause } from '../hooks/useVisibilityPause';
import { apiClient, isBackendConfigured } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useGameStore } from '../store/useGameStore';
import { usePlayerStore } from '../store/usePlayerStore';
import type { AchievementId, GameMode, WeaponId } from '../types/game';
import { computeShipStats } from '../utils/progression';

const VALID_MODES: GameMode[] = ['survival', 'boss_rush', 'time_attack', 'training'];

export function PlayPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawMode = searchParams.get('mode') as GameMode | null;
  const mode: GameMode = rawMode && VALID_MODES.includes(rawMode) ? rawMode : 'survival';

  useAudioSync(true);
  useVisibilityPause();

  const simRef = useRef<GameSimulation | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [newAchievements, setNewAchievements] = useState<AchievementId[]>([]);
  const [submittingLeaderboard, setSubmittingLeaderboard] = useState(false);
  const [leaderboardStatus, setLeaderboardStatus] = useState<string | null>(null);

  const status = useGameStore((s) => s.status);
  const score = useGameStore((s) => s.score);
  const wave = useGameStore((s) => s.wave);
  const enemiesDestroyed = useGameStore((s) => s.enemiesDestroyed);
  const creditsRun = useGameStore((s) => s.creditsRun);
  const xpRun = useGameStore((s) => s.xpRun);
  const elapsedSeconds = useGameStore((s) => s.elapsedSeconds);
  const setStatus = useGameStore((s) => s.setStatus);
  const initRun = useGameStore((s) => s.initRun);

  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const selectedAbility = usePlayerStore((s) => s.selectedAbility);
  const upgrades = usePlayerStore((s) => s.upgrades);
  const applyLocalSessionRewards = usePlayerStore((s) => s.applyLocalSessionRewards);
  const user = useAuthStore((s) => s.user);

  const startNewRun = useCallback(async () => {
    const stats = computeShipStats(selectedShip, upgrades);
    setNewAchievements([]);
    setLeaderboardStatus(null);
    initRun(mode, stats.maxHealth, stats.maxShield, stats.maxBoostEnergy, selectedAbility, null);

    if (user && isBackendConfigured && mode !== 'training') {
      try {
        const res = await apiClient.startSession(mode, selectedShip, selectedAbility);
        useGameStore.getState().syncHudSnapshot({ sessionId: res.sessionId });
      } catch {
        // Continue locally if backend session request fails
      }
    }
  }, [mode, selectedShip, selectedAbility, upgrades, initRun, user]);

  useEffect(() => {
    void startNewRun();
    return () => {
      useGameStore.getState().resetHud();
    };
  }, [runKey, startNewRun]);

  const handlePauseToggle = useCallback(() => {
    const current = useGameStore.getState().status;
    if (current === 'playing') setStatus('paused');
    else if (current === 'paused') setStatus('playing');
  }, [setStatus]);

  const {
    pollInput,
    setMobileMove,
    setMobileFire,
    setMobileBoost,
    triggerMobileSpecial,
  } = useInput(handlePauseToggle);

  const handleFinish = useCallback(
    async (victory: boolean) => {
      const sim = simRef.current;
      if (!sim) return;

      // Sync final numbers immediately
      useGameStore.getState().syncHudSnapshot({
        status: victory ? 'victory' : 'gameover',
        score: sim.score,
        wave: sim.wave,
        enemiesDestroyed: sim.enemiesDestroyed,
        elitesDestroyed: sim.elitesDestroyed,
        bossesDefeated: sim.bossesDefeated,
        asteroidsDestroyed: sim.asteroidsDestroyed,
        creditsRun: sim.creditsRun,
        xpRun: sim.xpRun,
        elapsedSeconds: sim.elapsedSeconds,
      });

      const unlocked = applyLocalSessionRewards({
        score: sim.score,
        wave: sim.wave,
        enemiesDestroyed: sim.enemiesDestroyed,
        elitesDestroyed: sim.elitesDestroyed,
        bossesDefeated: sim.bossesDefeated,
        asteroidsDestroyed: sim.asteroidsDestroyed,
        creditsEarned: sim.creditsRun,
        xpEarned: sim.xpRun,
        isTraining: mode === 'training',
      });
      setNewAchievements(unlocked);

      const sessionId = useGameStore.getState().sessionId;
      if (user && isBackendConfigured && sessionId && mode !== 'training') {
        setSubmittingLeaderboard(true);
        try {
          const result = await apiClient.submitSession({
            sessionId,
            score: Math.round(sim.score),
            wave: sim.wave,
            enemiesDestroyed: sim.enemiesDestroyed,
            elitesDestroyed: sim.elitesDestroyed,
            bossesDefeated: sim.bossesDefeated,
            asteroidsDestroyed: sim.asteroidsDestroyed,
            durationSeconds: Math.max(1, Math.round(sim.elapsedSeconds)),
            creditsCollected: sim.creditsRun,
          });
          setLeaderboardStatus(
            result.accepted
              ? `Verified & ranked on global leaderboard (+${result.creditsAwarded} CR, +${result.xpAwarded} XP)`
              : 'Session completed locally.'
          );
          void usePlayerStore.getState().syncFromBackend();
        } catch (err) {
          setLeaderboardStatus(
            `Saved locally (online sync failed: ${err instanceof Error ? err.message : 'unknown error'})`
          );
        } finally {
          setSubmittingLeaderboard(false);
        }
      } else if (mode !== 'training') {
        setLeaderboardStatus(
          user
            ? 'Progress saved locally.'
            : 'Playing as Guest — Sign in via Profile to post runs to the global leaderboard.'
        );
      }
    },
    [applyLocalSessionRewards, mode, user]
  );

  const handleSelectWeapon = (weapon: WeaponId) => {
    useGameStore.getState().setActiveWeapon(weapon);
    simRef.current?.setWeapon(weapon);
  };

  const handleTriggerAbility = () => {
    simRef.current?.triggerAbility();
  };

  const handleRestart = () => {
    setRunKey((k) => k + 1);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-space-950">
      <SpaceArena
        key={runKey}
        mode={mode}
        pollInput={pollInput}
        simRef={simRef}
        onFinish={handleFinish}
      />

      <GameHUD
        onPause={handlePauseToggle}
        onSelectWeapon={handleSelectWeapon}
        onTriggerAbility={handleTriggerAbility}
      />

      {status === 'playing' && (
        <MobileControls
          onMove={setMobileMove}
          onFireChange={setMobileFire}
          onBoostChange={setMobileBoost}
          onSpecial={triggerMobileSpecial}
        />
      )}

      {status === 'paused' && (
        <PauseModal
          onResume={() => setStatus('playing')}
          onRestart={handleRestart}
          onSettings={() => navigate('/settings')}
          onQuit={() => navigate('/')}
        />
      )}

      {(status === 'gameover' || status === 'victory') && (
        <GameOverModal
          victory={status === 'victory'}
          mode={mode}
          score={score}
          wave={wave}
          enemiesDestroyed={enemiesDestroyed}
          creditsEarned={creditsRun}
          xpEarned={xpRun}
          durationSeconds={elapsedSeconds}
          newlyUnlockedAchievements={newAchievements}
          submittingLeaderboard={submittingLeaderboard}
          leaderboardStatus={leaderboardStatus}
          onRestart={handleRestart}
          onLeaderboard={() => navigate('/leaderboard')}
          onMenu={() => navigate('/')}
        />
      )}
    </div>
  );
}
