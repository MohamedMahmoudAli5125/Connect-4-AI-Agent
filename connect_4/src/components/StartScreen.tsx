import { useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';

interface Props {
  onStart: (k: number) => void;
}

const K_MIN = 1;
const BOARD_CELLS = 42; 
const SLIDER_MAX = BOARD_CELLS;
const SLOW_K = 8;
const TICKS = [1, 7, 14, 21, 28, 35, 42];

function level(k: number) {
  if (k <= 2) return { name: 'Rookie', text: 'Looks a couple of moves ahead. Great for warming up.' };
  if (k <= 4) return { name: 'Challenger', text: 'Plans ahead and punishes obvious mistakes.' };
  if (k <= 6) return { name: 'Expert', text: 'Sees deep tactics. Expect to be outmaneuvered.' };
  return { name: 'Grandmaster', text: 'Very deep search. Moves may take a while to compute.' };
}

type Warning = { message: string; note?: string };
type Check =
  | { ok: true; value: number; warning?: Warning }
  | { ok: false; message: string };

function check(raw: string): Check {
  const t = raw.trim();
  if (t === '') return { ok: false, message: `Enter a number from ${K_MIN} to ${SLIDER_MAX}.` };
  if (!/^-?\d+$/.test(t)) return { ok: false, message: 'Use a whole number, like 6.' };
  const n = Number(t);
  if (n < K_MIN) return { ok: false, message: `K must be at least ${K_MIN}.` };
  if (n > SLOW_K) {
    return {
      ok: true,
      value: n,
      warning: {
        message: 'Higher values may take too long.',
        note:
          n > BOARD_CELLS
            ? `The board has only ${BOARD_CELLS} cells, so the search can't go deeper than that anyway.`
            : undefined,
      },
    };
  }
  return { ok: true, value: n };
}

export function StartScreen({ onStart }: Props) {
  const [text, setText] = useState('4'); 
  const [lastK, setLastK] = useState(4);
  const [focused, setFocused] = useState(false);

  const result = check(text);
  const lv = level(lastK);
  const sliderValue = Math.min(lastK, SLIDER_MAX);
  const showError = !result.ok && !(focused && text.trim() === '');

  function pick(n: number) {
    setText(String(n));
    setLastK(n);
  }

  function onText(value: string) {
    setText(value);
    const c = check(value);
    if (c.ok) setLastK(c.value);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      pick(Math.min(SLIDER_MAX, sliderValue + 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      pick(Math.max(K_MIN, sliderValue - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault(); 
    }
  }

  return (
    <div className="start">
      <div className="hero-discs" aria-hidden="true">
        <span className="disc human" style={{ '--d': '0s' } as CSSProperties} />
        <span className="disc ai" style={{ '--d': '.35s' } as CSSProperties} />
        <span className="disc human" style={{ '--d': '.7s' } as CSSProperties} />
        <span className="disc ai" style={{ '--d': '1.05s' } as CSSProperties} />
      </div>

      <h1 className="title">
        Connect<span>4</span>
      </h1>
      <p className="tagline">
        Outsmart a minimax AI. The board fills up, and whoever scores the most connected fours wins.
      </p>

      <div className="panel k-panel">
        <div className="k-head">
          <label htmlFor="k">Search depth (K)</label>
          <input
            id="k"
            className={`k-input${showError ? ' invalid' : ''}`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            onChange={(e) => onText(e.target.value)}
            onFocus={(e) => {
              setFocused(true);
              e.target.select();
            }}
            onBlur={() => setFocused(false)}
            onKeyDown={onKeyDown}
            aria-invalid={showError}
            aria-describedby={showError ? 'k-error' : undefined}
          />
        </div>
        <input
          type="range"
          min={K_MIN}
          max={SLIDER_MAX}
          step={1}
          value={sliderValue}
          onChange={(e) => pick(Number(e.target.value))}
          aria-label="Search depth slider"
        />

        <div className="k-ticks" aria-hidden="true">
          {TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        {showError && !result.ok ? (
          <div id="k-error" className="k-error" role="alert">
            {result.message}
          </div>
        ) : (
          <>
            <div className="k-level">
              <strong>{lv.name}</strong>
              <span>{lv.text}</span>
            </div>
            {result.ok && result.warning && (
              <div className="k-warn" role="status">
                {result.warning.message}
                {result.warning.note && <span>{result.warning.note}</span>}
              </div>
            )}
          </>
        )}
      </div>

      <button
        type="button"
        className="btn primary big"
        disabled={!result.ok}
        onClick={() => result.ok && onStart(result.value)}
      >
        Start game
      </button>
      <p className="hint">You play first as the gold discs.</p>
    </div>
  );
}