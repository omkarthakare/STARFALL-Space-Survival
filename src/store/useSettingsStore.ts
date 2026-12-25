import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GraphicsQuality } from '../types/game';
import { soundEngine } from '../services/audio';

interface SettingsState {
  graphicsQuality: GraphicsQuality;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraShakeEnabled: boolean;
  showDamageNumbers: boolean;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setMusicVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  toggleMute: () => void;
  setCameraShakeEnabled: (enabled: boolean) => void;
  setShowDamageNumbers: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      graphicsQuality: 'medium',
      musicVolume: 0.4,
      sfxVolume: 0.7,
      muted: false,
      cameraShakeEnabled: true,
      showDamageNumbers: true,

      setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),

      setMusicVolume: (musicVolume) => {
        const clamped = Math.max(0, Math.min(1, musicVolume));
        set({ musicVolume: clamped });
        soundEngine.setVolumes(clamped, get().sfxVolume, get().muted);
      },

      setSfxVolume: (sfxVolume) => {
        const clamped = Math.max(0, Math.min(1, sfxVolume));
        set({ sfxVolume: clamped });
        soundEngine.setVolumes(get().musicVolume, clamped, get().muted);
      },

      toggleMute: () => {
        const next = !get().muted;
        set({ muted: next });
        soundEngine.setVolumes(get().musicVolume, get().sfxVolume, next);
      },

      setCameraShakeEnabled: (cameraShakeEnabled) => set({ cameraShakeEnabled }),
      setShowDamageNumbers: (showDamageNumbers) => set({ showDamageNumbers }),
    }),
    {
      name: 'starfall-settings-v1',
    }
  )
);
