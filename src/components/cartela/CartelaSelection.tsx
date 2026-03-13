'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { User, Cartela, GameData } from '@/types/api';

interface CartelaSelectionProps {
  user: User;
  gameData: GameData | null;
  onGameUpdate: (data: GameData) => void;
  onDeposit: () => void;
}

export function CartelaSelection({
  user,
  gameData,
  onGameUpdate,
  onDeposit,
}: CartelaSelectionProps) {
  const [cartelas, setCartelas] = useState<Cartela[]>([]);
  const [cartelasLoading, setCartelasLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getCartelas()
      .then((res) => {
        setCartelas(res);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setCartelasLoading(false));
  }, []);

  const takenCartelaIds = new Set(gameData?.game?.takenCartelaIds ?? []);
  const myCartelaId = gameData?.myPlayer?.cartelaId ?? null;
  const countdown = gameData?.game?.countdown ?? null;
  const isSelectionPhase =
    gameData?.game?.status === 'waiting' || gameData?.game?.status === 'countdown';
  const showCountdown = isSelectionPhase && countdown !== null;
  const gameId = gameData?.game?.id ?? 0;

  const handleSelect = async (cartelaId: number) => {
    if (
      joining ||
      user.balance < 10 ||
      takenCartelaIds.has(cartelaId) ||
      myCartelaId
    )
      return;
    setJoining(true);
    setError(null);
    try {
      const current = await api.getCurrentGame();
      const data = await api.joinGame(current.game.id, cartelaId);
      onGameUpdate(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to join');
    } finally {
      setJoining(false);
    }
  };

  const loading = cartelasLoading || !gameData;
  if (loading) {
    return (
      <div className="flex h-screen flex-col bg-[#D8BFEF] p-3 pb-14">
        <div className="flex min-h-[50vh] items-center justify-center font-semibold text-gray-600">
          Loading...
        </div>
      </div>
    );
  }

  const canPlay = user.balance >= 10;

  return (
    <div className="flex h-screen max-h-dvh flex-col overflow-hidden bg-[#D8BFEF] p-3 pb-14">
      <div className="mb-2.5 flex flex-nowrap gap-1.5 shrink-0 [&>*]:min-w-0 [&>*]:flex-1">
        <div
          className="flex min-h-[34px] flex-col items-center justify-center rounded-md border border-[#8b7aa8] bg-white px-1 py-1 text-[0.95rem] font-bold text-orange-500"
          aria-live="polite"
        >
          {showCountdown ? countdown : '-'}
        </div>
        <button
          type="button"
          className="flex min-h-[34px] flex-col items-center justify-center rounded-md border border-[#8b7aa8] bg-white px-1 py-1 transition-colors hover:bg-[#f8f4fc]"
          onClick={onDeposit}
        >
          <span className="mb-0.5 text-[0.55rem] font-bold text-purple-700">
            Wallet
          </span>
          <span className="text-[0.7rem] font-bold text-purple-700">
            {user.balance}
          </span>
        </button>
        <div className="flex min-h-[34px] flex-col items-center justify-center rounded-md border border-[#8b7aa8] bg-white px-1 py-1">
          <span className="mb-0.5 text-[0.55rem] font-bold text-purple-700">
            Stake
          </span>
          <span className="text-[0.7rem] font-bold text-purple-700">10</span>
        </div>
        <div className="flex min-h-[34px] flex-col items-center justify-center rounded-md border border-[#8b7aa8] bg-white px-1 py-1">
          <span className="mb-0.5 text-[0.55rem] font-bold text-purple-700">
            Game Nº
          </span>
          <span className="text-[0.7rem] font-bold text-purple-700">
            {gameId}
          </span>
        </div>
      </div>

      {!canPlay && (
        <div className="mb-2.5 rounded-lg border border-[#e8d48a] bg-[#fff3cd] p-2.5 text-[0.85rem] text-[#5a4a20]">
          You need at least 10 birr to play. Tap Wallet to deposit.
        </div>
      )}
      {error && (
        <div className="mb-2.5 rounded-lg border border-[#f5c6cb] bg-[#f8d7da] p-2.5 text-[0.85rem] text-[#721c24]">
          {error}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-3 border-t-4 border-orangered pt-3">
        <div className="grid w-full grid-cols-9 gap-1.5 pb-3">
          {cartelas.map((c) => {
            const taken = takenCartelaIds.has(c.id);
            const isMine = myCartelaId === c.id;
            const canSelect = canPlay && !joining && !taken && !myCartelaId;
            return (
              <button
                key={c.id}
                type="button"
                disabled={!canSelect}
                title={
                  taken
                    ? isMine
                      ? 'Your cartela'
                      : 'Taken'
                    : 'Select cartela'
                }
                onClick={() => handleSelect(c.id)}
                className={`
                  relative flex aspect-square min-w-0 items-center justify-center rounded-md border
                  font-inherit transition-colors
                  ${
                    taken
                      ? 'cursor-not-allowed border-[#ff4500] bg-[#ff4500]'
                      : 'cursor-pointer border-[#8b7aa8] bg-[#e8dcf5] hover:border-[#7c5cbf] hover:bg-[#ddd0f0] disabled:cursor-not-allowed'
                  }
                `}
              >
                <span
                  className={`text-[0.6rem] font-bold leading-none ${
                    taken ? 'text-black' : 'text-[#4a3a6a]'
                  }`}
                >
                  {c.id}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
