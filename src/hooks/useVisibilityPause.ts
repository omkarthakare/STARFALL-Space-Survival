import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

export function useVisibilityPause() {
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        const { status, setStatus } = useGameStore.getState();
        if (status === 'playing') {
          setStatus('paused');
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);
}
