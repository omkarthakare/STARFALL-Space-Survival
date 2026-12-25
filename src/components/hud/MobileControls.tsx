import { useRef, useState } from 'react';
import { Crosshair, Sparkles, Zap } from 'lucide-react';

interface MobileControlsProps {
  onMove: (x: number, y: number) => void;
  onFireChange: (firing: boolean) => void;
  onBoostChange: (boosting: boolean) => void;
  onSpecial: () => void;
}

export function MobileControls({
  onMove,
  onFireChange,
  onBoostChange,
  onSpecial,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 flex items-end justify-between px-4 pointer-events-none lg:hidden">
      {/* Virtual Joystick */}
      <div
        ref={padRef}
        className="pointer-events-auto relative h-28 w-28 rounded-full border-2 border-cyan-400/40 bg-space-900/60 backdrop-blur-sm touch-none"
        onTouchStart={(e) => updateStick(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchMove={(e) => updateStick(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
      >
        <div
          className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/75 shadow-[0_0_16px_rgba(34,211,238,0.6)]"
          style={{
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          }}
        />
      </div>

      {/* Action Buttons */}
      <div className="pointer-events-auto flex items-center gap-3 touch-none">
        <button
          type="button"
          onTouchStart={() => onBoostChange(true)}
          onTouchEnd={() => onBoostChange(false)}
          onTouchCancel={() => onBoostChange(false)}
          className="flex h-14 w-14 flex-col items-center justify-center rounded-full border border-amber-400/60 bg-amber-500/25 text-amber-200 active:scale-95"
          aria-label="Boost"
        >
          <Zap className="h-5 w-5" />
          <span className="text-[10px] font-bold">BOOST</span>
        </button>

        <button
          type="button"
          onClick={onSpecial}
          className="flex h-14 w-14 flex-col items-center justify-center rounded-full border border-purple-400/60 bg-purple-500/25 text-purple-200 active:scale-95"
          aria-label="Special Ability"
        >
          <Sparkles className="h-5 w-5" />
          <span className="text-[10px] font-bold">SPEC</span>
        </button>

        <button
          type="button"
          onTouchStart={() => onFireChange(true)}
          onTouchEnd={() => onFireChange(false)}
          onTouchCancel={() => onFireChange(false)}
          className="flex h-18 w-18 p-4 flex-col items-center justify-center rounded-full border-2 border-rose-400/70 bg-rose-500/35 text-rose-100 active:scale-95"
          aria-label="Fire Weapon"
        >
          <Crosshair className="h-6 w-6" />
          <span className="text-[10px] font-bold">FIRE</span>
        </button>
      </div>
    </div>
  );
}
