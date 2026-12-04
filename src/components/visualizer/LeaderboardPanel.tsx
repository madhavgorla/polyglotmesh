import React, { useCallback, useEffect, useState } from 'react';
import { Check, Coins, Pencil, RefreshCw, Trophy, X } from 'lucide-react';
import {
  fetchLeaderboard,
  LeaderboardPayload,
  PlayerProfile,
  syncLeaderboardProfile,
} from '../../utils/leaderboardClient';

interface LeaderboardPanelProps {
  profile: PlayerProfile;
  coins: number;
  solvedCount: number;
  streakDays: number;
  onUpdateUsername: (username: string) => void;
  onRankLoaded?: (rank: number | null) => void;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  profile,
  coins,
  solvedCount,
  streakDays,
  onUpdateUsername,
  onRankLoaded,
}) => {
  const [data, setData] = useState<LeaderboardPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<boolean>(false);
  const [draftName, setDraftName] = useState<string>(profile.username);

  useEffect(() => {
    setDraftName(profile.username);
  }, [profile.username]);

  const loadAndSync = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading((prev) => prev && !data);
      }
      setError(null);
      try {
        const synced = await syncLeaderboardProfile({
          userId: profile.userId,
          username: profile.username,
          coins,
          solvedCount,
          streakDays,
        });
        setData(synced);
        onRankLoaded?.(synced.currentUserEntry?.rank ?? null);
      } catch (err) {
        try {
          const fallback = await fetchLeaderboard(profile.userId);
          setData(fallback);
          onRankLoaded?.(fallback.currentUserEntry?.rank ?? null);
        } catch {
          setError(err instanceof Error ? err.message : 'Unable to load leaderboard');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [profile.userId, profile.username, coins, solvedCount, streakDays, onRankLoaded]
  );

  useEffect(() => {
    loadAndSync(false);
  }, [loadAndSync]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 28);
    if (!cleaned) return;
    onUpdateUsername(cleaned);
    setEditingName(false);
  };

  const top10 = data?.top10 ?? [];
  const tenthCoins = top10.length >= 10 ? top10[9].coins : 0;
  const currentEntry = data?.currentUserEntry ?? null;
  const coinsToTop10 =
    currentEntry && currentEntry.rank > 10
      ? Math.max(1, tenthCoins - currentEntry.coins + 1)
      : 0;

  return (
    <section
      aria-label="Top 10 Coin Leaderboard"
      className="rounded-xl border border-neutral-800 bg-[#0d0d10] overflow-hidden"
    >
      {/* Header Strip */}
      <div className="px-5 py-4 border-b border-neutral-800/80 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight text-white">
              Coin Leaderboard
            </h2>
            <span className="text-xs font-mono text-neutral-500 tabular-nums">
              Top 10{data?.totalPlayers ? ` of ${data.totalPlayers}` : ''}
            </span>
          </div>
          <p className="text-xs text-neutral-400">
            Ranked by total coins earned from daily check-ins and solved problems.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={28}
                placeholder="Display name..."
                aria-label="Leaderboard display name"
                autoFocus
                className="w-36 bg-[#131318] border border-neutral-700 rounded-md px-2.5 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                aria-label="Save display name"
                className="p-1.5 rounded-md bg-emerald-400 hover:bg-emerald-300 text-neutral-950 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftName(profile.username);
                  setEditingName(false);
                }}
                aria-label="Cancel editing display name"
                className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-800 bg-[#121216] hover:border-neutral-700 text-xs text-neutral-300 hover:text-white transition-colors whitespace-nowrap"
              title="Edit your display name on the leaderboard"
            >
              <span className="text-neutral-500">Name:</span>
              <span className="font-medium text-white truncate max-w-[120px]">
                {profile.username}
              </span>
              <Pencil className="w-3 h-3 text-neutral-500 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => loadAndSync(true)}
            disabled={refreshing}
            aria-label="Refresh leaderboard"
            title="Refresh rankings"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-800 bg-[#121216] hover:border-neutral-700 text-xs text-neutral-300 hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Leaderboard Table */}
      {loading && !data ? (
        <div className="divide-y divide-neutral-800/60">
          {Array.from({ length: 10 }, (_, idx) => (
            <div key={idx} className="px-5 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-6 h-3.5 rounded bg-neutral-800 animate-pulse" />
                <div className="w-32 h-3.5 rounded bg-neutral-800 animate-pulse" />
              </div>
              <div className="flex items-center gap-6">
                <div className="w-12 h-3.5 rounded bg-neutral-800 animate-pulse hidden sm:block" />
                <div className="w-14 h-3.5 rounded bg-neutral-800 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : error && top10.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <p className="text-xs text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => loadAndSync(true)}
            className="px-4 py-2 rounded-lg border border-neutral-800 bg-[#131317] hover:bg-neutral-800 text-xs font-medium text-neutral-200 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : top10.length === 0 ? (
        <div className="p-8 text-center text-xs text-neutral-500">
          No leaderboard entries recorded yet. Solve a problem to claim rank #1.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-800/80 text-[11px] font-medium text-neutral-500">
                <th scope="col" className="py-2.5 pl-5 pr-3 w-16">
                  Rank
                </th>
                <th scope="col" className="py-2.5 px-3">
                  Solver
                </th>
                <th scope="col" className="py-2.5 px-3 text-right hidden sm:table-cell">
                  Streak
                </th>
                <th scope="col" className="py-2.5 px-3 text-right">
                  Solved
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                  Coins
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 text-xs">
              {top10.map((entry) => {
                const rankColor =
                  entry.rank === 1
                    ? 'text-amber-300 font-semibold'
                    : entry.rank === 2
                    ? 'text-neutral-200 font-semibold'
                    : entry.rank === 3
                    ? 'text-orange-400 font-semibold'
                    : 'text-neutral-500';

                return (
                  <tr
                    key={entry.id}
                    className={`h-10 transition-colors ${
                      entry.isCurrentUser
                        ? 'bg-emerald-500/[0.07] hover:bg-emerald-500/[0.11]'
                        : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    <td className={`py-2.5 pl-5 pr-3 font-mono tabular-nums whitespace-nowrap ${rankColor}`}>
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 px-3 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`truncate ${
                            entry.isCurrentUser
                              ? 'font-semibold text-white'
                              : 'font-medium text-neutral-200'
                          }`}
                        >
                          {entry.username}
                        </span>
                        {entry.isCurrentUser && (
                          <span className="text-[11px] text-emerald-400 font-medium whitespace-nowrap shrink-0">
                            · You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-400 hidden sm:table-cell whitespace-nowrap">
                      {entry.streakDays}d
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-neutral-300 whitespace-nowrap">
                      {entry.solvedCount}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center justify-end gap-1.5 font-semibold text-amber-300">
                        <Coins className="w-3.5 h-3.5 text-amber-400/90 shrink-0" aria-hidden="true" />
                        {entry.coins}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Current User Standing Footer when outside Top 10 */}
      {currentEntry && currentEntry.rank > 10 && (
        <div className="px-5 py-3 border-t border-neutral-800 bg-[#101015] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono tabular-nums font-semibold text-emerald-400">
              #{currentEntry.rank}
            </span>
            <span className="font-semibold text-white truncate">{currentEntry.username}</span>
            <span className="text-neutral-500">·</span>
            <span className="font-mono tabular-nums text-neutral-400">
              {currentEntry.solvedCount} solved
            </span>
            <span className="text-neutral-500">·</span>
            <span className="font-mono tabular-nums text-amber-300 font-semibold">
              {currentEntry.coins} coins
            </span>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-neutral-400">
            {coinsToTop10} more {coinsToTop10 === 1 ? 'coin' : 'coins'} to reach #10
          </span>
        </div>
      )}
    </section>
  );
};
