import { useState } from 'react';
import { Check, Lock, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { SHIP_LIST } from '../assets/ships';
import { ABILITIES, ABILITY_LIST } from '../assets/weapons';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { ShipPreview3D } from '../components/hangar/ShipPreview3D';
import { usePlayerStore } from '../store/usePlayerStore';
import type { ShipId } from '../types/game';

export function HangarPage() {
  const unlockedShips = usePlayerStore((s) => s.unlockedShips);
  const selectedShip = usePlayerStore((s) => s.selectedShip);
  const selectedAbility = usePlayerStore((s) => s.selectedAbility);
  const credits = usePlayerStore((s) => s.credits);
  const purchaseShip = usePlayerStore((s) => s.purchaseShip);
  const selectShip = usePlayerStore((s) => s.selectShip);
  const selectAbility = usePlayerStore((s) => s.selectAbility);

  const [inspectedShipId, setInspectedShipId] = useState<ShipId>(selectedShip);
  const [feedback, setFeedback] = useState<string | null>(null);

  const inspectedShip = SHIP_LIST.find((s) => s.id === inspectedShipId) ?? SHIP_LIST[0];
  const isUnlocked = unlockedShips.includes(inspectedShip.id);
  const isEquipped = selectedShip === inspectedShip.id;

  const handleAction = async () => {
    setFeedback(null);
    if (isUnlocked) {
      const res = await selectShip(inspectedShip.id);
      setFeedback(res.ok ? `${inspectedShip.name} equipped for deployment.` : (res.error ?? 'Failed'));
    } else {
      const res = await purchaseShip(inspectedShip.id);
      setFeedback(
        res.ok
          ? `${inspectedShip.name} unlocked and equipped!`
          : (res.error ?? 'Purchase failed')
      );
    }
  };

  return (
    <PageLayout title="STARSHIP HANGAR" subtitle="Inspect, unlock, and equip your combat fleet">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ship Selector List */}
        <div className="lg:col-span-4 space-y-3">
          {SHIP_LIST.map((ship) => {
            const owned = unlockedShips.includes(ship.id);
            const active = selectedShip === ship.id;
            const inspected = inspectedShipId === ship.id;

            return (
              <button
                key={ship.id}
                type="button"
                onClick={() => {
                  setInspectedShipId(ship.id);
                  setFeedback(null);
                }}
                className={`w-full rounded-xl p-4 text-left border transition ${
                  inspected
                    ? 'glass-panel border-cyan-400 glow-border-cyan'
                    : 'bg-space-900/60 border-white/10 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-white">{ship.name}</p>
                    <p className="text-xs text-slate-400">{ship.tagline}</p>
                  </div>
                  {active ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                      <Check className="h-3.5 w-3.5" /> EQUIPPED
                    </span>
                  ) : owned ? (
                    <span className="text-xs font-semibold text-emerald-300">OWNED</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                      <Lock className="h-3.5 w-3.5" /> {ship.cost.toLocaleString()} CR
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 3D Preview & Specs */}
        <div className="lg:col-span-8 space-y-5">
          <ShipPreview3D shipId={inspectedShip.id} />

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  {inspectedShip.name}
                </h2>
                <p className="text-sm text-cyan-300">{inspectedShip.tagline}</p>
                <p className="text-sm text-slate-300 mt-2 max-w-xl">{inspectedShip.description}</p>
              </div>

              <SpaceButton
                variant={isEquipped ? 'ghost' : 'primary'}
                disabled={isEquipped || (!isUnlocked && credits < inspectedShip.cost)}
                onClick={handleAction}
              >
                {isEquipped
                  ? 'EQUIPPED'
                  : isUnlocked
                    ? 'EQUIP SHIP'
                    : `UNLOCK (${inspectedShip.cost.toLocaleString()} CR)`}
              </SpaceButton>
            </div>

            {feedback && <p className="mb-4 text-sm font-medium text-cyan-300">{feedback}</p>}

            {/* Stat Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="rounded-xl bg-space-900/70 p-3 border border-white/10">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-emerald-400" /> Hull Integrity
                  </span>
                  <span className="font-bold text-white">{inspectedShip.baseHealth}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.min(100, (inspectedShip.baseHealth / 220) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-space-900/70 p-3 border border-white/10">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-cyan-400" /> Shield Matrix
                  </span>
                  <span className="font-bold text-white">{inspectedShip.baseShield}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400"
                    style={{ width: `${Math.min(100, (inspectedShip.baseShield / 160) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-space-900/70 p-3 border border-white/10">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-amber-400" /> Thruster Speed
                  </span>
                  <span className="font-bold text-white">{inspectedShip.baseSpeed}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${Math.min(100, (inspectedShip.baseSpeed / 40) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-space-900/70 p-3 border border-white/10">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Sword className="h-3.5 w-3.5 text-rose-400" /> Weapon Output
                  </span>
                  <span className="font-bold text-white">
                    {Math.round(inspectedShip.damageMultiplier * 100)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-400"
                    style={{
                      width: `${Math.min(100, (inspectedShip.damageMultiplier / 1.5) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Active Special Ability Loadout */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" /> Signature Ability:{' '}
                {ABILITIES[inspectedShip.signatureAbility].name} (Equipped: {ABILITIES[selectedAbility].name})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ABILITY_LIST.map((ab) => (
                  <button
                    key={ab.id}
                    type="button"
                    onClick={() => selectAbility(ab.id)}
                    className={`rounded-xl p-2.5 text-left border text-xs transition ${
                      selectedAbility === ab.id
                        ? 'border-purple-400 bg-purple-500/20 text-white'
                        : 'border-white/10 bg-space-900/60 text-slate-300 hover:border-purple-400/50'
                    }`}
                  >
                    <p className="font-bold">{ab.name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{ab.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
