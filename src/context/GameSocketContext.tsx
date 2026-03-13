'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { connectSocket } from '@/lib/socket';
import type { SharedGameState } from '@/lib/socket';
import type { GameData, CartelaNumbers } from '@/types/api';

interface GameSocketContextValue {
  gameData: GameData | null;
  setGameData: React.Dispatch<React.SetStateAction<GameData | null>>;
  mergeFromSocket: (state: SharedGameState) => void;
  emitClaim: (gameId: number) => Promise<{ ok: boolean; error?: string }>;
  connected: boolean;
  winnerCountdown: number | null;
}

const GameSocketContext = createContext<GameSocketContextValue | null>(null);

export function GameSocketProvider({
  children,
  userReady,
}: {
  children: React.ReactNode;
  userReady: boolean;
}) {
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [connected, setConnected] = useState(false);
  const [winnerCountdown, setWinnerCountdown] = useState<number | null>(null);

  const mergeFromSocket = useCallback((state: SharedGameState & { winnerName?: string; winnerCartela?: CartelaNumbers; winnerCartelaId?: number }) => {
    if (state.phase === 'waiting' || state.phase === 'countdown') {
      setWinnerCountdown(null);
    }
    setGameData((prev) => {
      const game = {
        id: state.gameId,
        status: state.phase as GameData['game']['status'],
        phase: state.phase,
        countdown: state.countdown,
        totalPool: state.totalPool,
        playerCount: state.playerCount,
        calledNumbers: state.drawnNumbers,
        drawnNumbers: state.drawnNumbers,
        winnerId: state.winnerId,
        winnerAmount: state.winnerAmount,
        winnerName: state.winnerName ?? prev?.game?.winnerName,
        winnerCartela: (state.winnerCartela ?? prev?.game?.winnerCartela) as CartelaNumbers | null | undefined,
        winnerCartelaId: state.winnerCartelaId ?? prev?.game?.winnerCartelaId,
        winners: state.winners,
        message: state.message,
        derash: state.derash,
        takenCartelaIds: state.takenCartelaIds,
      };
      const myPlayer =
        prev && prev.game.id === state.gameId ? prev.myPlayer : null;
      return { game, myPlayer };
    });
  }, []);

  const emitClaim = useCallback((gameId: number): Promise<{ ok: boolean; error?: string }> => {
    return new Promise((resolve) => {
      let settled = false;
      const socket = connectSocket();
      socket.emit('claim', { gameId }, (ack: { ok?: boolean; error?: string } | void) => {
        if (settled) return;
        settled = true;
        resolve(
          ack && typeof ack === 'object'
            ? { ok: ack.ok ?? false, error: ack.error }
            : { ok: false }
        );
      });
      setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: 'Timeout' });
        }
      }, 5000);
    });
  }, []);

  useEffect(() => {
    if (!userReady) return;
    const socket = connectSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) setConnected(true);

    socket.on('game-state-update', mergeFromSocket);
    socket.on('countdown-tick', (payload: { gameId: number; countdown: number }) => {
      setGameData((prev) =>
        prev && prev.game.id === payload.gameId
          ? { ...prev, game: { ...prev.game, countdown: payload.countdown } }
          : prev
      );
    });
    socket.on('number-drawn', (payload: { gameId: number; number: number; drawnNumbers: number[] }) => {
      setGameData((prev) =>
        prev && prev.game.id === payload.gameId
          ? {
              ...prev,
              game: {
                ...prev.game,
                calledNumbers: payload.drawnNumbers,
                drawnNumbers: payload.drawnNumbers,
              },
            }
          : prev
      );
    });
    socket.on(
      'game-end',
      (        payload: {
        state?: SharedGameState;
        winnerName?: string;
        winnerCountdown?: number;
        winnerCartela?: CartelaNumbers;
        winnerCartelaId?: number;
      }) => {
        if (payload.state) {
          mergeFromSocket(payload.state);
          setGameData((prev) => {
            if (!prev) return prev;
            const updates: Partial<typeof prev.game> = {};
            if (payload.winnerName != null) updates.winnerName = payload.winnerName;
            if (payload.winnerCartela != null) updates.winnerCartela = payload.winnerCartela;
            if (payload.winnerCartelaId != null) updates.winnerCartelaId = payload.winnerCartelaId;
            return { ...prev, game: { ...prev.game, ...updates } };
          });
          if (payload.winnerCountdown != null) {
            setWinnerCountdown(payload.winnerCountdown);
          }
        }
      }
    );
    socket.on(
      'winner-countdown-tick',
      (payload: { gameId: number; countdown: number }) => {
        setWinnerCountdown(payload.countdown);
      }
    );

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('game-state-update', mergeFromSocket);
      socket.off('countdown-tick');
      socket.off('number-drawn');
      socket.off('game-end');
      socket.off('winner-countdown-tick');
    };
  }, [userReady, mergeFromSocket]);

  const value = useMemo(
    () => ({
      gameData,
      setGameData,
      mergeFromSocket,
      emitClaim,
      connected,
      winnerCountdown,
    }),
    [gameData, mergeFromSocket, emitClaim, connected, winnerCountdown]
  );

  return (
    <GameSocketContext.Provider value={value}>
      {children}
    </GameSocketContext.Provider>
  );
}

export function useGameSocket() {
  const ctx = useContext(GameSocketContext);
  if (!ctx) throw new Error('useGameSocket must be used within GameSocketProvider');
  return ctx;
}
