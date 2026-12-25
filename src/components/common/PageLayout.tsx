import { ArrowLeft, Coins, Shield, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { SHIPS } from '../../assets/ships';
import { usePlayerStore } from '../../store/usePlayerStore';
import { calculateLevelFromXp } from '../../utils/progression';
import { SpaceButton } from './SpaceButton';

interface PageLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function PageLayout({ title, subtitle, children }: PageLayoutProps) {
  const navigate = useNavigate();
  const username = usePlayerStore((s) => s.username);
  const credits = usePlayerStore((s) => s.credits);
  const totalXp = usePlayerStore((s) => s.totalXp);
  const selectedShip = usePlayerStore((s) => s.selectedShip);

  const lvlInfo = calculateLevelFromXp(totalXp);

  return (
    <div className="min-h-screen bg-gradient-to-b from-space-950 via-space-900 to-space-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-space-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <SpaceButton variant="ghost" onClick={() => navigate('/')} aria-label="Back to Main Menu">
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Menu</span>
            </SpaceButton>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-wider text-cyan-300 glow-text-cyan">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-space-800/70 px-3 py-1.5">
              <User className="h-4 w-4 text-cyan-400" />
              <span className="font-semibold text-white">{username}</span>
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-xs font-bold text-cyan-300">
                LVL {lvlInfo.level}
              </span>
            </div>

            <div className="hidden md:flex items-center gap-2 rounded-lg border border-purple-500/25 bg-space-800/70 px-3 py-1.5">
              <Shield className="h-4 w-4 text-purple-400" />
              <span className="text-purple-200">{SHIPS[selectedShip].name}</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 font-bold text-amber-300">
              <Coins className="h-4 w-4" />
              <span>{credits.toLocaleString()} CR</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
