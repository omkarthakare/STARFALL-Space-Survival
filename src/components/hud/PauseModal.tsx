import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import { SpaceButton } from '../common/SpaceButton';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onQuit: () => void;
}

export function PauseModal({ onResume, onRestart, onSettings, onQuit }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-space-950/75 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-sm rounded-2xl p-6 text-center">
        <h2 className="font-display text-2xl font-extrabold tracking-widest text-cyan-300 mb-2">
          MISSION PAUSED
        </h2>
        <p className="text-xs text-slate-400 mb-6">Press ESC or Resume to re-engage</p>

        <div className="flex flex-col gap-3">
          <SpaceButton variant="primary" onClick={onResume}>
            <Play className="h-4 w-4" /> Resume Mission
          </SpaceButton>
          <SpaceButton variant="secondary" onClick={onRestart}>
            <RotateCcw className="h-4 w-4" /> Restart Sector
          </SpaceButton>
          <SpaceButton variant="secondary" onClick={onSettings}>
            <Settings className="h-4 w-4" /> Settings
          </SpaceButton>
          <SpaceButton variant="danger" onClick={onQuit}>
            <Home className="h-4 w-4" /> Abort to Menu
          </SpaceButton>
        </div>
      </div>
    </div>
  );
}
