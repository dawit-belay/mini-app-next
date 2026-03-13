'use client';

import { useState, useEffect } from 'react';
import type { User, GameData, CartelaNumbers } from '@/types/api';
import { useGameSocket } from '@/context/GameSocketContext';
import { checkCartelaWinner } from '@/lib/bingo-winner';

interface GamePlayProps {
  user: User;
  gameData: GameData;
  onBack: () => void;
  onRefresh: () => void;
}

const STAKE = 10;
const BINGO_COLS = ['B', 'I', 'N', 'G', 'O'] as const;

function numToLetter(n: number): string {
  if (n <= 15) return 'B';
  if (n <= 30) return 'I';
  if (n <= 45) return 'N';
  if (n <= 60) return 'G';
  return 'O';
}

export function GamePlay({
  user: _user,
  gameData,
  onBack,
  onRefresh: _onRefresh,
}: GamePlayProps) {
  const [data, setData] = useState(gameData);
  const [markedNumbers, setMarkedNumbers] = useState<Set<number>>(() => new Set());
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const { gameData: liveData, emitClaim, winnerCountdown } = useGameSocket();
  const [muted, setMuted] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('bingo-voice-muted') === '1';
    } catch {
      return false;
    }
  });

  // Sync with live WS data
  useEffect(() => {
    if (liveData && liveData.game.id === data.game.id) {
      setData(liveData);
    }
  }, [liveData, data.game.id]);

  const { game, myPlayer } = data;

  const called = game.calledNumbers ?? game.drawnNumbers ?? [];
  const latestCall = called[called.length - 1] ?? null;
  const lastThree = called.slice(-4, -1).reverse();

  const isGameEnded =
    game.status === 'ended' ||
    (game.status as string) === 'finished'; // legacy status

  useEffect(() => {
    if (
      muted ||
      latestCall == null ||
      latestCall < 1 ||
      latestCall > 75 ||
      typeof window === 'undefined'
    )
      return;
    const audio = new Audio(`/voices/${latestCall}.mp3`);
    const p = audio.play().catch(() => {});
    return () => {
      p.then(() => audio.pause()).catch(() => {});
      audio.src = '';
    };
  }, [latestCall, muted]);

  const handleClaimBingo = async () => {
    if (claiming || !myPlayer) return;
    setClaimError(null);
    // Player must have clicked/marked numbers; only marked numbers count for the win check
    if (!checkCartelaWinner(myPlayer.cartela.numbers, markedNumbers)) {
      setClaimError('Not a valid bingo');
      return;
    }
    setClaiming(true);
    try {
      const result = await emitClaim(game.id);
      if (result.ok) {
        setData((prev) => prev ?? data);
      } else {
        setClaimError(result.error ?? 'Claim failed');
      }
    } catch {
      setClaimError('Claim failed');
    } finally {
      setClaiming(false);
    }
  };

  const toggleMark = (n: number) => {
    if (!myPlayer || !called.includes(n)) return;
    setMarkedNumbers((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };

  const cols = ['B', 'I', 'N', 'G', 'O'] as const;
  const nums: CartelaNumbers | null = myPlayer?.cartela?.numbers ?? null;
  const derash =
    game.derash ??
    game.winnerAmount ??
    (game.totalPool != null ? Math.floor((game.totalPool || 0) * 0.9) : 0);

  return (
    <div className="grid min-h-screen grid-cols-1 grid-rows-[auto_1fr] gap-0 overflow-x-hidden bg-[#e8e0f0] px-3 pb-14">
      <header className="flex w-full min-w-0 flex-wrap items-center gap-2 py-2">
        {/* <button
          type="button"
          className="shrink-0 cursor-pointer rounded-lg border-none bg-[#7c5cbf] px-3 py-1.5 text-sm font-semibold text-white"
          onClick={onBack}
        >
          ← Back
        </button> */}
        <div className="grid min-w-0 flex-1 grid-cols-5 gap-1.5">
          {[
            { label: 'Derash', val: `${derash} birr` },
            { label: 'Players', val: String(game.playerCount) },
            { label: 'Bet', val: String(STAKE) },
            { label: 'Call', val: String(called.length) },
            {
              label: 'Game N°',
              val: String(game.id).padStart(6, '0'),
            },
          ].map(({ label, val }) => (
            <div
              key={label}
              className="flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-[#c9b8e8] bg-white px-1 py-1.5"
            >
              <span className="max-w-full truncate text-[0.8rem] text-gray-600 font-bold">
                {label}
              </span>
              <span className="max-w-full truncate text-[0.6rem] font-bold">
                {val}
              </span>
            </div>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-[#e8e0f0] p-1">
          <div className="grid shrink-0 grid-cols-5 gap-0.5">
            {BINGO_COLS.map((letter) => (
              <div
                key={letter}
                className={`flex aspect-square items-center justify-center rounded text-xs font-extrabold text-white
                  ${letter === 'B' ? 'bg-[#f5c542]' : ''}
                  ${letter === 'I' ? 'bg-[#5cb85c]' : ''}
                  ${letter === 'N' ? 'bg-[#e91e63]' : ''}
                  ${letter === 'G' ? 'bg-[#e74c3c]' : ''}
                  ${letter === 'O' ? 'bg-[#7c5cbf]' : ''}
                `}
              >
                {letter}
              </div>
            ))}
          </div>
          <div className="grid min-h-0 min-w-0 flex-1 auto-rows-fr grid-cols-5 gap-0.5 overflow-auto">
            {Array.from({ length: 15 }, (_, row) =>
              BINGO_COLS.map((_, col) => {
                const n = col * 15 + row + 1;
                const isCalled = called.includes(n);
                const isLatest = n === latestCall;
                return (
                  <div
                    key={n}
                    className={`flex aspect-square min-h-[12px] items-center justify-center rounded border text-[0.5rem] font-semibold
                      ${!isCalled ? 'border-gray-300 bg-white' : ''}
                      ${isCalled && !isLatest ? 'border-[#ec971f] bg-[#f0ad4e] text-white' : ''}
                      ${isLatest ? 'border-[#4cae4c] bg-[#5cb85c] text-white' : ''}
                    `}
                  >
                    {n}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-auto">
          <div className="flex shrink-0 items-center gap-2 rounded-lg bg-[#5a4a7a] px-2.5 py-1.5 text-white">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
              onClick={() => {
                setMuted((m) => {
                  const next = !m;
                  try {
                    localStorage.setItem('bingo-voice-muted', next ? '1' : '0');
                  } catch {
                    /* ignore */
                  }
                  return next;
                });
              }}
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                </svg>
              )}
            </button>
          </div>
          <div className="grid min-h-[36px] shrink-0 grid-cols-[auto_1fr] items-center gap-1.5 rounded-lg bg-[#5a4a7a] px-2 py-1 text-white">
            <span className="text-[0.6rem]">Current Call</span>
            <span className="rounded bg-[#f0ad4e] px-2 py-1 text-center text-xs font-bold">
              {latestCall ? `${numToLetter(latestCall)}-${latestCall}` : '-'}
            </span>
          </div>
          <div className="flex min-h-[32px] shrink-0 flex-wrap gap-1">
            {lastThree.map((n) => (
              <div
                key={n}
                className="flex aspect-square min-w-[28px] items-center justify-center rounded-full bg-[#5cb85c] text-[0.55rem] font-bold text-white"
              >
                {numToLetter(n)}
                {n}
              </div>
            ))}
          </div>

          {!myPlayer ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-[#8b7aa8] bg-[#e8e0f0] p-3 text-center">
              <div className="text-2xl grayscale brightness-75">📹</div>
              <p className="m-0 text-base font-bold">Watch Only</p>
              <p className="m-0 text-sm leading-snug text-gray-600">
                ይህ የጨዋታው ዙር ጀምሯል። አዲስ ዙር እስኪጀምር ድረስ እዚህ ይጠብቁ።
              </p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto">
              <div className="shrink-0 overflow-hidden rounded-lg border border-[#c9b8e8] bg-white p-1">
                <div className="grid grid-cols-5 gap-0.5">
                  {cols.map((c) => {
                    const colors: Record<string, string> = {
                      B: 'bg-[#f5c542] text-white',
                      I: 'bg-[#5cb85c] text-white',
                      N: 'bg-[#5bc0de] text-white',
                      G: 'bg-[#e74c3c] text-white',
                      O: 'bg-[#e91e63] text-white',
                    };
                    return (
                      <div
                        key={c}
                        className={`text-center text-[0.6rem] font-extrabold ${colors[c]}`}
                      >
                        {c}
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-rows-5 gap-0.5">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div key={row} className="grid grid-cols-5 gap-0.5">
                      {cols.map((col) => {
                        const n = nums?.[col]?.[row];
                        const isFree = n == null;
                        const isCalled = isFree || called.includes(n);
                        const isMarked = isFree || markedNumbers.has(n);
                        return (
                          <button
                            key={`${col}-${row}`}
                            type="button"
                            disabled={!isCalled}
                            onClick={() => n != null && toggleMark(n)}
                            className={`
                              flex aspect-square min-h-0 min-w-0 items-center justify-center rounded border text-[0.55rem] font-semibold
                              ${isFree ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#f8f4fc] text-[#333]'}
                              ${isMarked ? 'border-green-600 bg-green-500 text-white' : 'border-[#d4c4f0]'}
                              disabled:cursor-pointer
                            `}
                          >
                            {isFree ? 'FREE' : n}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              {claimError && (
                <div className="shrink-0 rounded-lg bg-[#f8d7da] px-2.5 py-1.5 text-xs text-[#721c24]">
                  {claimError}
                </div>
              )}
              <button
                type="button"
                className="mt-1 shrink-0 rounded-lg border-none bg-[#7c5cbf] px-3 py-1.5 font-semibold text-white disabled:opacity-70"
                onClick={handleClaimBingo}
                disabled={claiming}
              >
                Bingo
              </button>
            </div>
          )}
        </div>
      </div>

      {isGameEnded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-xl bg-white p-8 shadow-xl sm:max-w-lg">
            <div className="absolute inset-0 -z-0 opacity-30" aria-hidden>
              {Array.from({ length: 40 }, (_, i) => (
                <span
                  key={i}
                  className="absolute h-2 w-2 animate-ping rounded-full"
                  style={{
                    left: `${(i * 7) % 100}%`,
                    top: `${(i * 11) % 100}%`,
                    background:
                      ['#ffd700', '#ff6b35', '#ff4757', '#fff', '#ffa502', '#7c5cbf'][
                        i % 6
                      ],
                  }}
                />
              ))}
            </div>
            <h3 className="mb-2 text-xl font-bold">
              {game.message ?? 'Winner'}
            </h3>
            <p className="text-sm text-gray-600">Player</p>
            <p className="mb-1 text-lg font-semibold text-[#5cb85c]">
              {game.winnerName ?? (game.winnerId && _user?.id === Number(game.winnerId) ? _user.name : null) ?? 'Winner'}
            </p>
            {(game.winnerCartelaId != null || (myPlayer && game.winnerId === Number(myPlayer.cartelaId))) && (
              <p className="text-sm text-gray-600">
                Cartela #{game.winnerCartelaId ?? myPlayer?.cartelaId ?? '-'}
              </p>
            )}
            {(game.winnerCartela ?? (myPlayer && game.winnerId && Number(game.winnerId) === _user?.id ? myPlayer.cartela?.numbers : null)) && (
              <div className="mt-4">
                <div className="grid grid-cols-5 gap-0.5 rounded-lg border border-[#c9b8e8] bg-white p-2">
                  {BINGO_COLS.map((c) => (
                    <div
                      key={c}
                      className={`text-center text-[0.6rem] font-extrabold ${
                        c === 'B' ? 'bg-[#f5c542]' : c === 'I' ? 'bg-[#5cb85c]' : c === 'N' ? 'bg-[#e91e63]' : c === 'G' ? 'bg-[#e74c3c]' : 'bg-[#7c5cbf]'
                      } text-white`}
                    >
                      {c}
                    </div>
                  ))}
                  {[0, 1, 2, 3, 4].map((row) =>
                    BINGO_COLS.map((col) => {
                      const nums = game.winnerCartela ?? myPlayer?.cartela?.numbers;
                      const n = nums?.[col]?.[row];
                      const isFree = n == null;
                      return (
                        <div
                          key={`${col}-${row}`}
                          className={`flex items-center justify-center rounded border text-[0.6rem] font-semibold ${
                            isFree ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-[#f8f4fc] text-[#333]'
                          }`}
                        >
                          {isFree ? 'FREE' : n}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            <p className="mt-4 text-lg font-bold">{game.winnerAmount ?? 0} birr</p>
            <p className="mt-2 text-sm text-gray-600">
              {winnerCountdown !== null
                ? `${winnerCountdown}s to next round`
                : 'Starting new round...'}
            </p>
          </div>
        </div>
      )}

      {game.status === 'waiting' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-[#7c5cbf] px-4 py-2 text-sm font-semibold text-white">
          Waiting for game to start...
        </div>
      )}

      {game.status === 'countdown' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-[#5cb85c] px-4 py-2 text-sm font-semibold text-white">
          Starting in {game.countdown ?? 0}s...
        </div>
      )}
    </div>
  );
}
