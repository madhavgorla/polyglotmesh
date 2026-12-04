export const PLAYER_PROFILE_STORAGE_KEY = 'polyglotmesh_player_profile_v1';

export interface PlayerProfile {
  userId: string;
  username: string;
}

export interface RankedLeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  coins: number;
  solvedCount: number;
  streakDays: number;
  updatedAt: string;
  isCurrentUser: boolean;
}

export interface LeaderboardPayload {
  success: boolean;
  top10: RankedLeaderboardEntry[];
  totalPlayers: number;
  currentUserEntry: RankedLeaderboardEntry | null;
}

function generatePlayerId(): string {
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function readPlayerProfile(): PlayerProfile {
  try {
    const raw = window.localStorage.getItem(PLAYER_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.userId === 'string' && parsed.userId.trim()) {
        return {
          userId: parsed.userId.trim(),
          username:
            typeof parsed.username === 'string' && parsed.username.trim()
              ? parsed.username.trim().slice(0, 28)
              : 'You',
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const fresh: PlayerProfile = {
    userId: generatePlayerId(),
    username: 'You',
  };
  savePlayerProfile(fresh);
  return fresh;
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(PLAYER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchLeaderboard(userId?: string): Promise<LeaderboardPayload> {
  const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  const res = await fetch(`/api/leaderboard${qs}`);
  if (!res.ok) {
    throw new Error(`Leaderboard request failed (${res.status})`);
  }
  return res.json();
}

export async function syncLeaderboardProfile(params: {
  userId: string;
  username: string;
  coins: number;
  solvedCount: number;
  streakDays: number;
}): Promise<LeaderboardPayload> {
  const res = await fetch('/api/leaderboard/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error(`Leaderboard sync failed (${res.status})`);
  }
  return res.json();
}
