import type { Board, Cell, Player } from './types';
import { HUMAN } from './types';

export const DEFAULT_ROWS = 6;
export const DEFAULT_COLS = 7;

export const cellKey = (r: number, c: number) => `${r}-${c}`;

export function createBoard(rows = DEFAULT_ROWS, cols = DEFAULT_COLS): Board {
  return Array.from({ length: rows }, () => new Array<Cell>(cols).fill(0));
}

export const isColumnOpen = (board: Board, col: number) =>
  board.length > 0 && board[0][col] === 0;

export const validColumns = (board: Board): number[] =>
  board.length === 0
    ? []
    : board[0].map((_, c) => c).filter((c) => board[0][c] === 0);

/** The game ends when the board is full (assignment rule), not at the first connect-four. */
export const isFull = (board: Board) =>
  board.length > 0 && board[0].every((cell) => cell !== 0);

/** Immutably drops a disc into a column. Returns null if the column is full. */
export function dropDisc(
  board: Board,
  col: number,
  player: Player,
): { board: Board; row: number } | null {
  if (!isColumnOpen(board, col)) return null;
  for (let r = board.length - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      const next = board.map((row) => [...row]);
      next[r][col] = player;
      return { board: next, row: r };
    }
  }
  return null;
}

const DIRECTIONS = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal \
  [1, -1], // diagonal /
] as const;

/**
 * Scoring rule: every window of 4 consecutive same-colour discs is one
 * "connected-four" (so a run of 5 counts as 2). `winning` holds every cell that
 * belongs to at least one scored window, used for highlighting.
 */
export function computeScores(board: Board) {
  let human = 0;
  let ai = 0;
  const winning = new Set<string>();
  const rows = board.length;
  const cols = rows ? board[0].length : 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = board[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const er = r + 3 * dr;
        const ec = c + 3 * dc;
        if (er < 0 || er >= rows || ec < 0 || ec >= cols) continue;
        let ok = true;
        for (let k = 1; k < 4; k++) {
          if (board[r + k * dr][c + k * dc] !== p) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        if (p === HUMAN) human++;
        else ai++;
        for (let k = 0; k < 4; k++) winning.add(cellKey(r + k * dr, c + k * dc));
      }
    }
  }
  return { human, ai, winning };
}
