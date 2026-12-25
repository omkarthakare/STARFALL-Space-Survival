import { Flame, Pause, Shield, Sparkles, Zap } from 'lucide-react';
import { ABILITIES, WEAPON_LIST } from '../../assets/weapons';
import { useGameStore } from '../../store/useGameStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import { formatDuration } from '../../utils/math';
import type { WeaponId } from '../../types/game';

interface GameHUDProps {
  onPause: () => void;
  onSelectWeapon: (weapon: WeaponId) => void;
  onTriggerAbility: () => void;
}

export function GameHUD({ onPause, onSelectWeapon, onTriggerAbility }: GameHUDProps) {
  const health = useGameStore((s) => s.health);
  const maxHealth = useGameStore((s) => s.maxHealth);
  const shield = useGameStore((s) => s.shield);
  const maxShield = useGameStore((s) => s.maxShield);
  const boostEnergy = useGameStore((s) => s.boostEnergy);
  const maxBoostEnergy = useGameStore((s) => s.maxBoostEnergy);
  const score = useGameStore((s) => s.score);
  const creditsRun = useGameStore((s) => s.creditsRun);
  const wave = useGameStore((s) => s.wave);
  const enemiesRemaining = useGameStore((s) => s.enemiesRemaining);
  const combo = useGameStore((s) => s.combo);
  const elapsedSeconds = useGameStore((s) => s.elapsedSeconds);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const mode = useGameStore((s) => s.mode);
  const activeWeapon = useGameStore((s) => s.activeWeapon);
  const weaponCooldownProgress = useGameStore((s) => s.weaponCooldownProgress);
  const activeAbility = useGameStore((s) => s.activeAbility);
  const abilityCooldownRemaining = useGameStore((s) => s.abilityCooldownRemaining);
  const abilityActiveRemaining = useGameStore((s) => s.abilityActiveRemaining);
  const activeBoss = useGameStore((s) => s.activeBoss);
  const waveBanner = useGameStore((s) => s.waveBanner);
  const damageFlash = useGameStore((s) => s.damageFlash);
  const killFeed = useGameStore((s) => s.killFeed);
  const weaponLevelBonus = useGameStore((s) => s.weaponLevelBonus);

  const playerLevel = usePlayerStore((s) => s.playerLevel);

  const hpPct = Math.max(0, Math.min(100, (health / Math.max(1, maxHealth)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (shield / Math.max(1, maxShield)) * 100));
  const boostPct = Math.max(0, Math.min(100, (boostEnergy / Math.max(1, maxBoostEnergy)) * 100));
  const abilityDef = ABILITIES[activeAbility];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* Damage Vignette */}
      {damageFlash > 0.05 && (
        <div
          className="fixed inset-0 pointer-events-none bg-red-600/25 border-4 border-red-500/60 transition-opacity"
          style={{ opacity: Math.min(1, damageFlash) }}
        />
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP LEFT: Health, Shield, Level */}
        <div className="glass-panel rounded-xl p-2.5 sm:p-3 w-48 sm:w-64">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-display font-bold text-cyan-300">LVL {playerLevel}</span>
            <span className="text-slate-300 font-semibold">
              {Math.ceil(health)}/{Math.ceil(maxHealth)} HP
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden mb-2 border border-red-500/20">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] mb-1 text-cyan-200">
            <span className="flex items-center gap-1">
              <Shield className="h-3 w-3 text-cyan-400" /> SHIELD
            </span>
            <span>
              {Math.ceil(shield)}/{Math.ceil(maxShield)}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden border border-cyan-500/20">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-sky-300 transition-all duration-100"
              style={{ width: `${shieldPct}%` }}
            />
          </div>
        </div>

        {/* TOP CENTER: Wave & Remaining Enemies & Boss */}
        <div className="flex flex-col items-center gap-2">
          <div className="glass-panel rounded-xl px-4 py-2 text-center">
            <p className="font-display text-xs sm:text-sm font-bold tracking-widest text-cyan-300">
              {mode === 'boss_rush'
                ? `BOSS ${wave}/3`
                : mode === 'training'
                  ? 'TRAINING'
                  : `WAVE ${wave}`}
            </p>
            <p className="text-[11px] text-slate-300">
              Hostiles: <span className="font-bold text-rose-400">{enemiesRemaining}</span>
            </p>
          </div>

          {activeBoss && (
            <div className="glass-panel rounded-xl px-4 py-2 w-60 sm:w-80 border-red-500/40">
              <div className="flex items-center justify-between text-xs font-display font-bold text-rose-300 mb-1">
                <span>{activeBoss.name}</span>
                <span>PHASE {activeBoss.phase}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden border border-rose-500/40">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (activeBoss.health / activeBoss.maxHealth) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* TOP RIGHT: Score, Credits, Time, Pause */}
        <div className="flex items-start gap-2">
          <div className="glass-panel rounded-xl p-2.5 sm:p-3 text-right min-w-[130px] sm:min-w-[165px]">
            <p className="font-display text-base sm:text-lg font-extrabold text-white leading-none">
              {score.toLocaleString()}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-cyan-300 mt-0.5">Score</p>
            <div className="mt-1.5 flex items-center justify-end gap-3 text-xs">
              <span className="text-amber-300 font-semibold">+{creditsRun} CR</span>
              <span className="text-slate-300 font-mono">
                {mode === 'time_attack'
                  ? formatDuration(timeRemaining)
                  : formatDuration(elapsedSeconds)}
              </span>
            </div>
            {combo > 1 && (
              <div className="mt-1 inline-flex items-center gap-1 rounded bg-purple-500/25 px-2 py-0.5 text-[11px] font-bold text-purple-200">
                <Flame className="h-3 w-3 text-orange-400" /> {combo}x COMBO
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onPause}
            className="pointer-events-auto glass-panel rounded-xl p-2.5 text-slate-200 hover:text-cyan-300 hover:border-cyan-400/60 transition"
            aria-label="Pause Game"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* CENTER ANNOUNCEMENTS & KILL FEED */}
      <div className="relative flex-1 flex flex-col items-center justify-center pointer-events-none">
        {waveBanner && (
          <div className="glass-panel rounded-2xl px-8 py-4 border-cyan-400/50 animate-pulse">
            <p className="font-display text-xl sm:text-3xl font-black tracking-[0.2em] text-cyan-200 glow-text-cyan text-center">
              {waveBanner}
            </p>
          </div>
        )}

        {/* Kill / Pickup Feed */}
        <div className="absolute right-0 top-4 flex flex-col items-end gap-1.5">
          {killFeed.map((item) => (
            <div
              key={item.id}
              className="rounded-lg bg-space-950/75 border border-white/10 px-2.5 py-1 text-xs backdrop-blur-sm"
            >
              <span style={{ color: item.color }} className="font-semibold">
                {item.label}
              </span>
              {item.sublabel && <span className="ml-2 text-slate-300">{item.sublabel}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM BAR: Weapons, Ability, Boost */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Boost Energy */}
        <div className="glass-panel rounded-xl px-3 py-2 w-44 sm:w-52">
          <div className="flex items-center justify-between text-[11px] text-amber-200 mb-1">
            <span className="flex items-center gap-1 font-semibold">
              <Zap className="h-3.5 w-3.5 text-amber-400" /> BOOST (SHIFT)
            </span>
            <span>{Math.round(boostPct)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-75"
              style={{ width: `${boostPct}%` }}
            />
          </div>
        </div>

        {/* Weapons Hotbar */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 glass-panel rounded-xl p-1.5">
          {WEAPON_LIST.map((w, idx) => {
            const active = activeWeapon === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectWeapon(w.id)}
                className={`relative overflow-hidden rounded-lg px-2.5 py-1.5 text-left transition ${
                  active
                    ? 'bg-cyan-500/25 border border-cyan-400 text-white'
                    : 'bg-space-900/70 border border-white/10 text-slate-300 hover:border-cyan-400/40'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <span className="text-cyan-400">[{idx + 1}]</span>
                  <span className="hidden md:inline">{w.name}</span>
                  <span className="md:hidden">{w.name.split(' ')[0]}</span>
                </div>
                {active && weaponCooldownProgress > 0 && (
                  <div
                    className="absolute bottom-0 left-0 h-0.5 bg-cyan-300"
                    style={{ width: `${(1 - weaponCooldownProgress) * 100}%` }}
                  />
                )}
              </button>
            );
          })}
          {weaponLevelBonus > 0 && (
            <span className="px-2 text-[11px] font-bold text-orange-400">
              +{weaponLevelBonus} OC
            </span>
          )}
        </div>

        {/* Special Ability */}
        <button
          type="button"
          onClick={onTriggerAbility}
          className={`pointer-events-auto glass-panel rounded-xl px-4 py-2 flex items-center gap-2.5 transition ${
            abilityActiveRemaining > 0
              ? 'border-cyan-300 bg-cyan-500/25'
              : abilityCooldownRemaining <= 0
                ? 'border-purple-400/60 hover:border-cyan-300'
                : 'opacity-70'
          }`}
        >
          <Sparkles className="h-5 w-5 text-purple-300" />
          <div className="text-left">
            <p className="text-xs font-display font-bold text-white">
              {abilityDef.name} <span className="text-cyan-300">[SPACE]</span>
            </p>
            <p className="text-[11px] text-slate-300">
              {abilityActiveRemaining > 0
                ? `ACTIVE ${abilityActiveRemaining.toFixed(1)}s`
                : abilityCooldownRemaining > 0
                  ? `CD ${abilityCooldownRemaining.toFixed(1)}s`
                  : 'READY'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
