import { useState } from 'react';
import {
  Award,
  Coins,
  Crosshair,
  Play,
  Rocket,
  Settings,
  Shield,
  Target,
  Trophy,
  User,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SHIPS } from '../assets/ships';
import { SpaceButton } from '../components/common/SpaceButton';
import { MainMenuScene } from '../components/menu/MainMenuScene';
import { useAudioSync } from '../hooks/useAudioSync';
import { soundEngine } from '../services/audio';
import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import type { GameMode } from '../types/game';
import { calculateLevelFromXp } from '../utils/progression';

const MODES: { id: GameMode; label: string; desc: string }[] = [
  { id: 'survival', label: 'SURVIVAL', desc: 'Endless escalating waves & bosses' },
  { id: 'boss_rush', label: 'BOSS RUSH', desc: 'Consecutive sector boss gauntlet' },
  { id: 'time_attack', label: 'TIME ATTACK', desc: '3-minute max score blitz' },
  { id: 'training', label: 'TRAINING', desc: 'Practice weapons & flight safely' },
];

export function HomePage() {
  const navigate = useNavigate();
  const [selectedMode, setSelectedMode] = useState<GameMode>('survival');

  useAudioSync(true);

  const username = usePlayerStore((s) => s.username);
  const totalXp = usePlayerStore((s) => s.totalXp);
  const credits = usePlayerStore((s) => s.credits);
  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const user = useAuthStore((s) => s.user);

  const lvlInfo = calculateLevelFromXp(totalXp);
  const ship = SHIPS[selectedShip];

  const handlePlay = () => {
    soundEngine.unlock();
    soundEngine.startAmbientMusic();
    navigate(`/play?mode=${selectedMode}`);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <MainMenuScene />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col justify-between px-4 py-6 sm:px-8 sm:py-10">
        {/* Top Pilot Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="glass-panel rounded-2xl px-4 py-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
                <User className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-white">{username}</span>
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[11px] font-bold text-cyan-300">
                    LVL {lvlInfo.level}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 w-28 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-purple-400"
                      style={{ width: `${lvlInfo.progressPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {lvlInfo.currentLevelXp}/{lvlInfo.nextLevelXp} XP
                  </span>
                </div>
              </div>
            </div>

            <div className="h-8 w-px bg-white/10 hidden sm:block" />

            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Coins className="h-4 w-4" />
              <span>{credits.toLocaleString()} CR</span>
            </div>

            <div className="h-8 w-px bg-white/10 hidden sm:block" />

            <div className="flex items-center gap-2 text-xs text-cyan-200">
              <Shield className="h-4 w-4 text-cyan-400" />
              <span>{ship.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                user
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-500/40 bg-slate-800/60 text-slate-300'
              }`}
            >
              {user ? 'ONLINE PILOT' : 'LOCAL GUEST'}
            </span>
          </div>
        </div>

        {/* Main Hero & Menu Navigation */}
        <div className="my-auto py-8 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-xs font-semibold tracking-widest text-cyan-300 mb-4">
            <Crosshair className="h-3.5 w-3.5" /> DEEP SECTOR COMBAT SIMULATOR
          </div>

          <h1 className="font-display text-5xl sm:text-7xl font-black tracking-wider text-white glow-text-cyan leading-none">
            STARFALL
          </h1>
          <p className="font-display text-lg sm:text-2xl font-bold tracking-[0.35em] text-cyan-300 mt-2 mb-6">
            SPACE SURVIVAL
          </p>

          {/* Game Mode Selector */}
          <div className="glass-panel rounded-2xl p-4 mb-6">
            <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300 mb-2.5">
              Select Mission Protocol
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-xl p-2.5 text-left border transition ${
                    selectedMode === m.id
                      ? 'border-cyan-400 bg-cyan-500/20 text-white glow-border-cyan'
                      : 'border-white/10 bg-space-950/60 text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  <p className="font-display text-xs font-bold">{m.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Primary 7 Menu Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <SpaceButton
              variant="primary"
              className="sm:col-span-2 py-4 text-base font-display tracking-widest"
              onClick={handlePlay}
            >
              <Play className="h-5 w-5 fill-current" /> PLAY
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/hangar')}>
              <Rocket className="h-4 w-4 text-cyan-300" /> HANGAR
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/upgrades')}>
              <Wrench className="h-4 w-4 text-purple-300" /> UPGRADES
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/missions')}>
              <Target className="h-4 w-4 text-amber-300" /> MISSIONS
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/leaderboard')}>
              <Trophy className="h-4 w-4 text-yellow-300" /> LEADERBOARD
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/profile')}>
              <Award className="h-4 w-4 text-emerald-300" /> PROFILE
            </SpaceButton>

            <SpaceButton variant="secondary" onClick={() => navigate('/settings')}>
              <Settings className="h-4 w-4 text-slate-300" /> SETTINGS
            </SpaceButton>
          </div>
        </div>

        {/* Footer Controls Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>Controls: WASD / Arrows Move • Mouse Aim • Click Shoot • Shift Boost • Space Special</p>
          <p>v1.0 • Three.js + React Three Fiber</p>
        </div>
      </div>
    </div>
  );
}
