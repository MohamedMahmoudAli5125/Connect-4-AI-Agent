import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Board as BoardType } from '../types';
import { HUMAN } from '../types';
import { cellKey } from '../game';

interface Props {
  board: BoardType;
  disabled: boolean;
  winning: Set<string>;
  lastMove: { row: number; col: number } | null;
  onColumnClick: (col: number) => void;
}

export function Board({ board, disabled, winning, lastMove, onColumnClick }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const cols = board[0].length;

  // Keyboard shortcut: press 1..cols to drop a disc.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= cols && !disabled) onColumnClick(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cols, disabled, onColumnClick]);

  return (
    <div className="board-wrap" style={{ '--cols': cols } as CSSProperties}>
      <div className="preview" aria-hidden="true">
        {Array.from({ length: cols }, (_, c) => (
          <div key={c} className="preview-slot">
            {!disabled && hover === c && board[0][c] === 0 && <div className="disc human ghost" />}
          </div>
        ))}
      </div>

      <div className="board" role="group" aria-label="Connect 4 board">
        {Array.from({ length: cols }, (_, c) => (
          <button
            key={c}
            type="button"
            className="col"
            disabled={disabled || board[0][c] !== 0}
            aria-label={`Drop a disc in column ${c + 1}`}
            onMouseEnter={() => setHover(c)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(c)}
            onBlur={() => setHover(null)}
            onClick={() => onColumnClick(c)}
          >
            {board.map((row, r) => {
              const v = row[c];
              const isLast = lastMove?.row === r && lastMove.col === c;
              return (
                <div key={r} className="cell">
                  {v !== 0 && (
                    <div
                      className={`disc ${v === HUMAN ? 'human' : 'ai'}${
                        winning.has(cellKey(r, c)) ? ' win' : ''
                      }${isLast ? ' last' : ''}`}
                      style={{ '--row': r } as CSSProperties}
                    />
                  )}
                </div>
              );
            })}
          </button>
        ))}
      </div>
      <div className="board-foot" aria-hidden="true">
        Press 1–{cols} to drop a disc
      </div>
    </div>
  );
}
