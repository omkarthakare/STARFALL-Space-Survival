import { useState } from 'react';
import { ArrowUpCircle, Shield, Sparkles, Sword } from 'lucide-react';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { usePlayerStore } from '../store/usePlayerStore';
import type { UpgradeCategory, UpgradeType } from '../types/game';
import { UPGRADE_DEFINITIONS } from '../utils/constants';
import { computeShipStats, getUpgradeCost } from '../utils/progression';

const CATEGORY_META: { id: UpgradeCategory; label: string; icon: typeof Shield }[] = [
  { id: 'ship', label: 'SHIP SYSTEMS', icon: Shield },
  { id: 'weapons', label: 'WEAPON SYSTEMS', icon: Sword },
  { id: 'abilities', label: 'ABILITY CORES', icon: Sparkles },
];

export function UpgradesPage() {
  const [category, setCategory] = useState<UpgradeCategory>('ship');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const upgrades = usePlayerStore((s) => s.upgrades);
  const credits = usePlayerStore((s) => s.credits);
  const purchaseUpgrade = usePlayerStore((s) => s.purchaseUpgrade);

  const computed = computeShipStats(selectedShip, upgrades);
  const items = UPGRADE_DEFINITIONS.filter((u) => u.category === category);

  const handleUpgrade = async (type: UpgradeType, name: string) => {
    const res = await purchaseUpgrade(type);
    setFeedback(res.ok ? `${name} upgraded!` : (res.error ?? 'Upgrade failed'));
  };

  return (
    <PageLayout title="SHIP UPGRADES" subtitle="Enhance your combat performance with permanent engineering upgrades">
      {/* Effective Ship Stats Summary */}
      <div className="glass-panel rounded-2xl p-4 mb-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-center">
        <div>
          <p className="text-[11px] text-slate-400">MAX HULL</p>
          <p className="font-display text-lg font-bold text-emerald-300">{Math.round(computed.maxHealth)}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">MAX SHIELD</p>
          <p className="font-display text-lg font-bold text-cyan-300">{Math.round(computed.maxShield)}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">SPEED</p>
          <p className="font-display text-lg font-bold text-amber-300">{computed.moveSpeed.toFixed(1)}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">DAMAGE MULT</p>
          <p className="font-display text-lg font-bold text-rose-300">
            {Math.round(computed.damageMultiplier * 100)}%
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">FIRE RATE</p>
          <p className="font-display text-lg font-bold text-purple-300">
            {Math.round(computed.fireRateMultiplier * 100)}%
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">CRIT CHANCE</p>
          <p className="font-display text-lg font-bold text-yellow-300">
            {Math.round(computed.critChance * 100)}%
          </p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <SpaceButton
              key={cat.id}
              variant={active ? 'primary' : 'secondary'}
              onClick={() => {
                setCategory(cat.id);
                setFeedback(null);
              }}
            >
              <Icon className="h-4 w-4" /> {cat.label}
            </SpaceButton>
          );
        })}
      </div>

      {feedback && (
        <div className="mb-4 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-200">
          {feedback}
        </div>
      )}

      {/* Upgrade Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((def) => {
          const currentLevel = upgrades[def.type] ?? 0;
          const isMax = currentLevel >= def.maxLevel;
          const cost = getUpgradeCost(def.type, currentLevel);
          const canAfford = credits >= cost;

          return (
            <div key={def.type} className="glass-panel rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-display text-lg font-bold text-white">{def.name}</h3>
                  <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                    LVL {currentLevel} / {def.maxLevel}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mb-3">{def.description}</p>
                <p className="text-xs font-semibold text-emerald-300 mb-3">{def.bonusPerLevelLabel}</p>

                {/* Level pips */}
                <div className="flex gap-1.5 mb-4">
                  {Array.from({ length: def.maxLevel }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-2 flex-1 rounded-full ${
                        i < currentLevel ? 'bg-cyan-400' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <span className="text-sm font-bold text-amber-300">
                  {isMax ? 'MAXED OUT' : `${cost.toLocaleString()} CR`}
                </span>
                <SpaceButton
                  variant={isMax ? 'ghost' : 'primary'}
                  disabled={isMax || !canAfford}
                  onClick={() => handleUpgrade(def.type, def.name)}
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  {isMax ? 'MAX' : 'UPGRADE'}
                </SpaceButton>
              </div>
            </div>
          );
        })}
      </div>
    </PageLayout>
  );
}
