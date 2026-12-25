import { useState, type FormEvent } from 'react';
import { LogIn, LogOut, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { isSupabaseConfigured } from '../services/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { calculateLevelFromXp } from '../utils/progression';

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const authError = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signOut = useAuthStore((s) => s.signOut);
  const clearError = useAuthStore((s) => s.clearError);

  const username = usePlayerStore((s) => s.username);
  const totalXp = usePlayerStore((s) => s.totalXp);
  const credits = usePlayerStore((s) => s.credits);
  const highScore = usePlayerStore((s) => s.highScore);
  const bestWave = usePlayerStore((s) => s.bestWave);
  const lifetimeKills = usePlayerStore((s) => s.lifetimeKills);
  const lifetimeBosses = usePlayerStore((s) => s.lifetimeBosses);
  const setUsername = usePlayerStore((s) => s.setUsername);
  const syncFromBackend = usePlayerStore((s) => s.syncFromBackend);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [editName, setEditName] = useState(username);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const lvl = calculateLevelFromXp(totalXp);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setStatusMsg(null);
    if (mode === 'login') {
      const ok = await signIn(email, password);
      if (ok) {
        await syncFromBackend();
        setStatusMsg('Signed in and synced pilot profile.');
      }
    } else {
      const ok = await signUp(email, password, regUsername || 'Pilot');
      if (ok) {
        await syncFromBackend();
        setStatusMsg('Account registered! Check email if confirmation is enabled.');
      }
    }
  };

  const handleUsernameSave = async (e: FormEvent) => {
    e.preventDefault();
    await setUsername(editName);
    setStatusMsg('Callsign updated.');
  };

  return (
    <PageLayout title="PILOT PROFILE" subtitle="Account authentication, callsign customization, and career telemetry">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Auth Panel */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-cyan-300 mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" /> SUPABASE PILOT ACCOUNT
          </h2>

          {!isSupabaseConfigured ? (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-2">
              <p className="font-bold">Supabase Environment Not Configured</p>
              <p>
                Set <code className="text-white">VITE_SUPABASE_URL</code> and{' '}
                <code className="text-white">VITE_SUPABASE_ANON_KEY</code> to enable online
                registration, login, cloud progression, and verified global leaderboards.
              </p>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-space-900/80 border border-emerald-400/30 p-4">
                <p className="text-xs text-emerald-300 font-semibold">AUTHENTICATED</p>
                <p className="text-sm font-bold text-white mt-1">{user.email}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">ID: {user.id.slice(0, 12)}...</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <SpaceButton variant="secondary" onClick={() => void syncFromBackend()}>
                  <RefreshCw className="h-4 w-4" /> Sync Cloud Save
                </SpaceButton>
                <SpaceButton variant="danger" onClick={() => void signOut()}>
                  <LogOut className="h-4 w-4" /> Logout
                </SpaceButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div className="flex gap-2 mb-2">
                <SpaceButton
                  type="button"
                  variant={mode === 'login' ? 'primary' : 'ghost'}
                  onClick={() => setMode('login')}
                  className="flex-1"
                >
                  <LogIn className="h-4 w-4" /> Login
                </SpaceButton>
                <SpaceButton
                  type="button"
                  variant={mode === 'register' ? 'primary' : 'ghost'}
                  onClick={() => setMode('register')}
                  className="flex-1"
                >
                  <UserPlus className="h-4 w-4" /> Register
                </SpaceButton>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Pilot Callsign</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="CommanderNova"
                    className="w-full rounded-lg border border-white/15 bg-space-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pilot@starfall.space"
                  className="w-full rounded-lg border border-white/15 bg-space-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-white/15 bg-space-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {authError && <p className="text-xs text-rose-400">{authError}</p>}

              <SpaceButton type="submit" variant="primary" disabled={authLoading} className="w-full">
                {authLoading
                  ? 'AUTHENTICATING...'
                  : mode === 'login'
                    ? 'SIGN IN'
                    : 'CREATE PILOT ACCOUNT'}
              </SpaceButton>
            </form>
          )}

          {statusMsg && <p className="mt-3 text-xs text-cyan-300">{statusMsg}</p>}
        </div>

        {/* Career Telemetry & Callsign */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-white mb-4">CALLSIGN & RANK</h2>
            <form onSubmit={handleUsernameSave} className="flex flex-wrap gap-3 mb-5">
              <input
                type="text"
                minLength={2}
                maxLength={24}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="flex-1 min-w-[180px] rounded-lg border border-white/15 bg-space-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
              <SpaceButton type="submit" variant="secondary">
                Save Callsign
              </SpaceButton>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">PILOT LEVEL</p>
                <p className="font-display text-2xl font-bold text-cyan-300">{lvl.level}</p>
              </div>
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">TOTAL XP</p>
                <p className="font-display text-2xl font-bold text-purple-300">{totalXp.toLocaleString()}</p>
              </div>
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">CREDITS</p>
                <p className="font-display text-2xl font-bold text-amber-300">{credits.toLocaleString()}</p>
              </div>
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">HIGH SCORE</p>
                <p className="font-display text-xl font-bold text-white">{highScore.toLocaleString()}</p>
              </div>
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">BEST WAVE</p>
                <p className="font-display text-xl font-bold text-cyan-200">{bestWave}</p>
              </div>
              <div className="rounded-xl bg-space-900/70 border border-white/10 p-3">
                <p className="text-[11px] text-slate-400">TOTAL KILLS / BOSSES</p>
                <p className="font-display text-xl font-bold text-rose-300">
                  {lifetimeKills} / {lifetimeBosses}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
