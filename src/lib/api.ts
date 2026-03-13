import type { User, Cartela, GameData } from '@/types/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL as string;

function getInitData(): string | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Telegram?: { WebApp?: { initData?: string } } };
  return w.Telegram?.WebApp?.initData ?? null;
}

async function fetchWithAuth<T>(path: string, options?: RequestInit): Promise<T> {
  const initData = getInitData();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options?.headers ?? {}),
  };
  if (initData) {
    (headers as Record<string, string>)['X-Telegram-Init-Data'] = initData;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getMe: () => fetchWithAuth<User>('/api/me'),
  getBalance: () => fetchWithAuth<{ balance: number }>('/api/balance'),
  deposit: (amount = 100) =>
    fetchWithAuth<{ balance: number; deposited: number }>('/api/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),
  getCartelas: () => fetchWithAuth<Cartela[]>('/api/cartelas'),
  getCurrentGame: () => fetchWithAuth<GameData>('/api/game/current'),
  getGame: (id: number) => fetchWithAuth<GameData>(`/api/game/${id}`),
  joinGame: (gameId: number, cartelaId: number) =>
    fetchWithAuth<GameData>('/api/game/join', {
      method: 'POST',
      body: JSON.stringify({ gameId, cartelaId }),
    }),
  canPlay: () => fetchWithAuth<{ canPlay: boolean }>('/api/can-play'),
};
