import type { CartelaNumbers } from '@/types/api';

/** Check if a cartela has a winning line.
 * - Middle cell (N col, row 2) is null/free - always counts as marked.
 * - Win if: diagonal1, diagonal2, any row, or any column has all 5 marked.
 */
export function checkCartelaWinner(
  cartelaNumbers: CartelaNumbers,
  markedNumbers: Set<number>
): boolean {
  const cols = ['B', 'I', 'N', 'G', 'O'] as const;
  const isMarked = (val: number | null) => val == null || markedNumbers.has(val);
  const getCell = (row: number, col: number) => cartelaNumbers[cols[col]][row];
  const checkLine = (positions: [number, number][]) =>
    positions.every(([r, c]) => isMarked(getCell(r, c)));

  const diagonals: [number, number][][] = [
    [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
    ],
    [
      [0, 4],
      [1, 3],
      [2, 2],
      [3, 1],
      [4, 0],
    ],
  ];
  if (diagonals.some((d) => checkLine(d))) return true;

  for (let row = 0; row < 5; row++) {
    if (checkLine([[row, 0], [row, 1], [row, 2], [row, 3], [row, 4]])) return true;
  }
  for (let col = 0; col < 5; col++) {
    if (checkLine([[0, col], [1, col], [2, col], [3, col], [4, col]])) return true;
  }
  return false;
}
