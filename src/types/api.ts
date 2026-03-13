export interface User {
  id: number;
  username: string;
  name: string;
  balance: number;
  wins?: number;
}

export interface CartelaNumbers {
  B: (number | null)[];
  I: (number | null)[];
  N: (number | null)[];
  G: (number | null)[];
  O: (number | null)[];
}

export interface Cartela {
  id: number;
  numbers: CartelaNumbers;
}

export interface GameState {
  id: number;
  status: 'waiting' | 'countdown' | 'playing' | 'ended' | 'finished';
  phase?: string;
  countdown?: number | null;
  totalPool: number;
  playerCount: number;
  calledNumbers: number[];
  drawnNumbers?: number[];
  winnerId: number | null;
  winnerAmount: number | null;
  winnerName?: string | null;
  winnerCartela?: CartelaNumbers | null;
  winnerCartelaId?: number | null;
  winners?: string[];
  message?: string | null;
  derash?: number;
  createdAt?: string;
  selectionEndsAt?: number | null;
  takenCartelaIds?: number[];
}

export interface GameData {
  game: GameState;
  myPlayer: { cartelaId: number; cartela: Cartela } | null;
}
