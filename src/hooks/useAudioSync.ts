import { useEffect } from 'react';
import { soundEngine } from '../services/audio';
import { useSettingsStore } from '../store/useSettingsStore';

export function useAudioSync(playMusic = false) {
  const musicVolume = useSettingsStore((s) => s.musicVolume);
  const sfxVolume = useSettingsStore((s) => s.sfxVolume);
  const muted = useSettingsStore((s) => s.muted);

  useEffect(() => {
    soundEngine.setVolumes(musicVolume, sfxVolume, muted);
  }, [musicVolume, sfxVolume, muted]);

  useEffect(() => {
    if (!playMusic) return;

    const startOnGesture = () => {
      soundEngine.unlock();
      soundEngine.startAmbientMusic();
    };

    window.addEventListener('pointerdown', startOnGesture, { once: true });
    window.addEventListener('keydown', startOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', startOnGesture);
      window.removeEventListener('keydown', startOnGesture);
    };
  }, [playMusic]);
}
