import type {
  LeaderboardCategory,
  LeaderboardResponse,
  LeaderboardTimeframe,
  PlayerStateResponse,
  StartSessionResponse,
  SubmitSessionRequest,
  SubmitSessionResponse,
} from '../types/api';
import type {
  AbilityId,
  DailyMissionType,
  GameMode,
  ShipId,
  UpgradeType,
} from '../types/game';
import { supabase } from './supabase';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';

export const isBackendConfigured = Boolean(API_BASE);

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error('Backend API URL is not configured.');
  }
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await res.text();
  const payload = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = payload?.error || payload?.message || `API error ${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export const apiClient = {
  health: () => apiFetch<{ status: string; service: string }>('/api/health'),

  getPlayerState: () => apiFetch<PlayerStateResponse>('/api/player/me'),

  updateProfile: (data: { username?: string; avatar?: string }) =>
    apiFetch<PlayerStateResponse['profile']>('/api/player/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  purchaseShip: (shipId: ShipId) =>
    apiFetch<PlayerStateResponse>('/api/progression/ships/purchase', {
      method: 'POST',
      body: JSON.stringify({ shipId }),
    }),

  selectShip: (shipId: ShipId) =>
    apiFetch<PlayerStateResponse>('/api/progression/ships/select', {
      method: 'POST',
      body: JSON.stringify({ shipId }),
    }),

  purchaseUpgrade: (upgradeType: UpgradeType) =>
    apiFetch<PlayerStateResponse>('/api/progression/upgrades/purchase', {
      method: 'POST',
      body: JSON.stringify({ upgradeType }),
    }),

  claimMission: (missionType: DailyMissionType) =>
    apiFetch<PlayerStateResponse>('/api/progression/missions/claim', {
      method: 'POST',
      body: JSON.stringify({ missionType }),
    }),

  syncMissions: (updates: Partial<Record<DailyMissionType, number>>) =>
    apiFetch<PlayerStateResponse>('/api/progression/missions/sync', {
      method: 'POST',
      body: JSON.stringify({ updates }),
    }),

  startSession: (gameMode: GameMode, shipId: ShipId, abilityId?: AbilityId) =>
    apiFetch<StartSessionResponse>('/api/sessions/start', {
      method: 'POST',
      body: JSON.stringify({ gameMode, shipId, abilityId }),
    }),

  submitSession: (body: SubmitSessionRequest) =>
    apiFetch<SubmitSessionResponse>('/api/sessions/submit', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getLeaderboard: (params: {
    category: LeaderboardCategory;
    timeframe: LeaderboardTimeframe;
    page?: number;
    pageSize?: number;
  }) => {
    const query = new URLSearchParams({
      category: params.category,
      timeframe: params.timeframe,
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 10),
    });
    return apiFetch<LeaderboardResponse>(`/api/leaderboard?${query.toString()}`);
  },
};
