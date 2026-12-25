import { useCallback, useEffect, useState } from 'react';
import { Calendar, Flame, Skull, Trophy, Waves } from 'lucide-react';
import { PageLayout } from '../components/common/PageLayout';
import { SpaceButton } from '../components/common/SpaceButton';
import { LeaderboardTable } from '../components/leaderboard/LeaderboardTable';
import { apiClient, isBackendConfigured } from '../services/api';
import type {
  LeaderboardCategory,
  LeaderboardEntryDTO,
  LeaderboardTimeframe,
} from '../types/api';

const CATEGORIES: { id: LeaderboardCategory; label: string; icon: typeof Trophy }[] = [
  { id: 'score', label: 'Highest Score', icon: Trophy },
  { id: 'wave', label: 'Highest Wave', icon: Waves },
  { id: 'enemies', label: 'Most Enemies', icon: Skull },
  { id: 'boss_rush', label: 'Best Boss Rush', icon: Flame },
];

export function LeaderboardPage() {
  const [category, setCategory] = useState<LeaderboardCategory>('score');
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('all_time');
  const [page, setPage] = useState(1);
  const [entries, setEntries] = useState<LeaderboardEntryDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  const fetchBoard = useCallback(async () => {
    if (!isBackendConfigured) {
      setError('Backend API URL (VITE_API_URL) is not configured in this environment.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getLeaderboard({ category, timeframe, page, pageSize });
      setEntries(data.entries);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch leaderboard');
    } finally {
      setLoading(false);
    }
  }, [category, timeframe, page]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  return (
    <PageLayout title="GLOBAL LEADERBOARD" subtitle="Verified galactic rankings across all combat sectors">
      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <SpaceButton
                key={cat.id}
                variant={category === cat.id ? 'primary' : 'secondary'}
                onClick={() => {
                  setCategory(cat.id);
                  setPage(1);
                }}
              >
                <Icon className="h-4 w-4" /> {cat.label}
              </SpaceButton>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <SpaceButton
            variant={timeframe === 'all_time' ? 'primary' : 'ghost'}
            onClick={() => {
              setTimeframe('all_time');
              setPage(1);
            }}
          >
            All-Time
          </SpaceButton>
          <SpaceButton
            variant={timeframe === 'weekly' ? 'primary' : 'ghost'}
            onClick={() => {
              setTimeframe('weekly');
              setPage(1);
            }}
          >
            <Calendar className="h-4 w-4" /> Weekly
          </SpaceButton>
        </div>
      </div>

      <LeaderboardTable
        entries={entries}
        loading={loading}
        error={error}
        page={page}
        total={total}
        pageSize={pageSize}
        onPageChange={setPage}
        onRetry={() => void fetchBoard()}
      />
    </PageLayout>
  );
}
