import { io, Socket } from 'socket.io-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL as string;

function getInitData(): string | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Telegram?: { WebApp?: { initData?: string } } };
  return w.Telegram?.WebApp?.initData ?? null;
}

export type SharedGameState = {
  phase: string;
  countdown: number | null;
  drawnNumbers: number[];
  playerCount: number;
  winners: string[];
  message: string | null;
  gameId: number;
  totalPool: number;
  winnerAmount: number | null;
  winnerId: number | null;
  derash: number;
  takenCartelaIds: number[];
};

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket {
  if (socket?.connected) return socket;
  const initData = getInitData();
  const url = API_BASE?.replace(/\/$/, '') ?? '';
  socket = io(url, {
    path: '/ws',
    auth: { initData },
    query: initData ? { initData } : undefined,
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
