import { Monitor, Volume2, VolumeX } from 'lucide-react';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { useSettingsStore } from '../store/useSettingsStore';
import type { GraphicsQuality } from '../types/game';

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'LOW', desc: 'Reduced particles, no shadows, lower DPR for max FPS' },
  { id: 'medium', label: 'MEDIUM', desc: 'Balanced lighting, shadows, and starfield density' },
  { id: 'high', label: 'HIGH', desc: 'Maximum starfield density, high DPR, full effects' },
];

export function SettingsPage() {
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const musicVolume = useSettingsStore((s) => s.musicVolume);
  const sfxVolume = useSettingsStore((s) => s.sfxVolume);
  const muted = useSettingsStore((s) => s.muted);
  const cameraShakeEnabled = useSettingsStore((s) => s.cameraShakeEnabled);

  const setGraphicsQuality = useSettingsStore((s) => s.setGraphicsQuality);
  const setMusicVolume = useSettingsStore((s) => s.setMusicVolume);
  const setSfxVolume = useSettingsStore((s) => s.setSfxVolume);
  const toggleMute = useSettingsStore((s) => s.toggleMute);
  const setCameraShakeEnabled = useSettingsStore((s) => s.setCameraShakeEnabled);

  return (
    <PageLayout title="SYSTEM SETTINGS" subtitle="Configure graphics quality, audio levels, and flight preferences">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Graphics */}
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-cyan-300 flex items-center gap-2">
            <Monitor className="h-5 w-5" /> GRAPHICS QUALITY
          </h2>
          <div className="space-y-2.5">
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setGraphicsQuality(q.id)}
                className={`w-full rounded-xl p-3 text-left border transition ${
                  graphicsQuality === q.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-white/10 bg-space-900/60 text-slate-300 hover:border-cyan-400/40'
                }`}
              >
                <p className="font-display text-sm font-bold">{q.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{q.desc}</p>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <span className="text-sm text-slate-200">Camera Shake Effects</span>
            <SpaceButton
              variant={cameraShakeEnabled ? 'primary' : 'ghost'}
              onClick={() => setCameraShakeEnabled(!cameraShakeEnabled)}
            >
              {cameraShakeEnabled ? 'ENABLED' : 'DISABLED'}
            </SpaceButton>
          </div>
        </div>

        {/* Audio */}
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-purple-300 flex items-center gap-2">
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} AUDIO MIXER
            </h2>
            <SpaceButton variant={muted ? 'danger' : 'secondary'} onClick={toggleMute}>
              {muted ? 'MUTED' : 'MUTE ALL'}
            </SpaceButton>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Ambient Space Music</span>
              <span>{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => setMusicVolume(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1.5">
              <span>Combat Sound Effects</span>
              <span>{Math.round(sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sfxVolume}
              onChange={(e) => setSfxVolume(Number(e.target.value))}
              className="w-full accent-purple-400"
            />
          </div>

          <div className="rounded-xl bg-space-900/70 border border-white/10 p-4 text-xs text-slate-300 space-y-1">
            <p className="font-bold text-cyan-300 mb-1">DESKTOP CONTROLS</p>
            <p>W / A / S / D or Arrow Keys — Thruster Movement</p>
            <p>Mouse — Aim Turrets • Left Click — Fire</p>
            <p>1–5 — Switch Weapons • Shift — Boost • Space — Special Ability • ESC — Pause</p>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
