import { AlertTriangle, ChevronLeft, ChevronRight, Crown, Medal, Trophy } from 'lucide-react';
import { SHIPS } from '../../assets/ships';
import type { LeaderboardEntryDTO } from '../../types/api';
import { SpaceButton } from '../common/SpaceButton';

interface LeaderboardTableProps {
  entries: LeaderboardEntryDTO[];
  loading: boolean;
  error: string | null;
  page: number;
  total: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
}

export function LeaderboardTable({
  entries,
  loading,
  error,
  page,
  total,
  pageSize,
  onPageChange,
  onRetry,
}: LeaderboardTableProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center">
        <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-cyan-400/25 border-t-cyan-400 animate-spin" />
        <p className="text-sm text-cyan-200">Loading galactic rankings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center border-rose-500/35">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-400" />
        <p className="text-sm font-semibold text-rose-200 mb-2">Unable to load leaderboard</p>
        <p className="text-xs text-slate-400 mb-4">{error}</p>
        <SpaceButton variant="secondary" onClick={onRetry}>
          Retry Connection
        </SpaceButton>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center">
        <Trophy className="mx-auto mb-3 h-10 w-10 text-slate-500" />
        <p className="font-display text-base font-bold text-slate-200">No Records Yet</p>
        <p className="text-xs text-slate-400 mt-1">
          Complete a Survival or Boss Rush mission while signed in to claim the #1 spot!
        </p>
      </div>
    );
  }

  const topThree = page === 1 ? entries.slice(0, 3) : [];

  return (
    <div className="space-y-6">
      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => (
            <div
              key={entry.id}
              className={`glass-panel rounded-2xl p-5 border ${
                idx === 0
                  ? 'border-amber-400/60 bg-amber-500/10'
                  : idx === 1
                    ? 'border-slate-300/40'
                    : 'border-orange-500/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-amber-300">
                  {idx === 0 ? <Crown className="h-5 w-5" /> : <Medal className="h-5 w-5" />}
                  RANK #{entry.rank}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(entry.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-white truncate">{entry.username}</p>
              <p className="text-xs text-cyan-300 mb-3">
                {SHIPS[entry.ship_id]?.name ?? entry.ship_id} • Wave {entry.wave}
              </p>
              <p className="font-display text-2xl font-black text-white">
                {entry.score.toLocaleString()} <span className="text-xs text-slate-400">PTS</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Full Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-space-900/90 text-xs uppercase text-cyan-300 border-b border-cyan-500/20">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Pilot</th>
                <th className="px-4 py-3">Ship</th>
                <th className="px-4 py-3">Wave</th>
                <th className="px-4 py-3">Kills</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-white/5 transition">
                  <td className="px-4 py-3 font-display font-bold text-cyan-300">#{e.rank}</td>
                  <td className="px-4 py-3 font-semibold text-white">{e.username}</td>
                  <td className="px-4 py-3 text-slate-300">{SHIPS[e.ship_id]?.name ?? e.ship_id}</td>
                  <td className="px-4 py-3 text-slate-300">{e.wave}</td>
                  <td className="px-4 py-3 text-slate-300">{e.enemies_destroyed}</td>
                  <td className="px-4 py-3 text-right font-display font-bold text-white">
                    {e.score.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-slate-400">
                    {new Date(e.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-slate-300">
          <span>
            Page {page} of {totalPages} ({total} total runs)
          </span>
          <div className="flex items-center gap-2">
            <SpaceButton
              variant="ghost"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </SpaceButton>
            <SpaceButton
              variant="ghost"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </SpaceButton>
          </div>
        </div>
      </div>
    </div>
  );
}
