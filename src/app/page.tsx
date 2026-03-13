'use client';

import { useState, useEffect, useCallback } from 'react';
import { CartelaSelection } from '@/components/cartela/CartelaSelection';
import { GamePlay } from '../components/game/GamePlay';
import { GameSocketProvider, useGameSocket } from '@/context/GameSocketContext';
import { api } from '@/lib/api';
import type { User, GameData } from '@/types/api';

function MainContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { gameData, setGameData } = useGameSocket();

  const refreshUser = useCallback(() => {
    api
      .getMe()
      .then((u) => {
        setUser(u);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    api
      .getMe()
      .then((u) => {
        setUser(u);
        setError(null);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : 'Register via bot first')
      )
      .finally(() => setLoading(false));
  }, []);

  // Fetch initial game state (for myPlayer); WS pushes real-time updates
  useEffect(() => {
    if (!user) return;
    api
      .getCurrentGame()
      .then((data) => setGameData(data))
      .catch(() => {});
  }, [user, setGameData]);

  const handleDeposit = () => {
    api.deposit(100).then(refreshUser).catch(() => {});
  };

  const handleGameUpdate = useCallback(
    (data: GameData) => {
      setGameData(data);
    },
    [setGameData]
  );

  const showGame =
    gameData?.game?.status === 'playing' ||
    gameData?.game?.status === 'ended' ||
    (gameData?.game?.status as string) === 'finished';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="text-2xl font-bold text-blue-600">Loading...</span>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#e8e0f0] p-6 text-center">
        <h2 className="mb-4 text-xl font-bold">Register First</h2>
        <p className="mb-2 text-gray-700">{error}</p>
        <p className="text-sm text-gray-600">
          Send /start to @Fun_bingo_bot to create an account with 100 birr.
        </p>
      </div>
    );
  }

  if (showGame && gameData && user) {
    return (
      <GamePlay
        user={user}
        gameData={gameData}
        onBack={() => api.getCurrentGame().then(setGameData).catch(() => {})}
        onRefresh={refreshUser}
      />
    );
  }

  if (!user) return null;

  return (
    <CartelaSelection
      user={user}
      gameData={gameData}
      onGameUpdate={handleGameUpdate}
      onDeposit={handleDeposit}
    />
  );
}

export default function Home() {
  return (
    <GameSocketProvider userReady={true}>
      <MainContent />
    </GameSocketProvider>
  );
}
