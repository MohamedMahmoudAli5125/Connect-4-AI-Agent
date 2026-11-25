import { useState } from 'react';
import type { ChangeEvent, CSSProperties, KeyboardEvent } from 'react';

interface Props {
  onStart: (k: number) => void;
}

const K_MIN = 1;
const K_MAX = 42;

const clampK = (n: number) => Math.min(K_MAX, Math.max(K_MIN, n));

function level(k: number) {
  if (k <= 2) return { name: 'Rookie', text: 'Looks a couple of moves ahead. Great for warming up.' };
  if (k <= 4) return { name: 'Challenger', text: 'Plans ahead and punishes obvious mistakes.' };
  if (k <= 6) return { name: 'Expert', text: 'Sees deep tactics. Expect to be outmaneuvered.' };
  return { name: 'Grandmaster', text: 'Very deep search. Moves may take a while to compute.' };
}

export function StartScreen({ onStart }: Props) {
  const TICKS = [1, 7, 14, 21, 28, 35, 42];

  const [k, setK] = useState(4);
  const [text, setText] = useState('4');
  const lv = level(k);

  function setBoth(n: number) {
    setK(n);
    setText(String(n));
  }

  function onText(e: ChangeEvent<HTMLInputElement>) {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
    setText(digits);
    if (digits === '') return;
    const n = Number(digits);
    if (n > K_MAX) setBoth(K_MAX); 
    else if (n >= K_MIN) setK(n);
  }

  function commit() {
    setText(String(k));
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setBoth(clampK(k + 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setBoth(clampK(k - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault(); 
      commit();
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
            className="k-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            autoComplete="off"
            value={text}
            onChange={onText}
            onBlur={commit}
            onFocus={(e) => e.target.select()}
            onKeyDown={onKeyDown}
            aria-describedby="k-range"
          />
        </div>
        <input
          type="range"
          min={K_MIN}
          max={K_MAX}
          step={1}
          value={k}
          onChange={(e) => setBoth(Number(e.target.value))}
          aria-label="Search depth slider"
        />

        <div className="k-ticks" aria-hidden="true">
          {TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <span id="k-range" className="sr-only">
          Enter a number from {K_MIN} to {K_MAX}
        </span>
        <div className="k-level">
          <strong>{lv.name}</strong>
          <span>{lv.text}</span>
        </div>
      </div>

      <button type="button" className="btn primary big" onClick={() => onStart(clampK(k))}>
        Start game
      </button>
      <p className="hint">You play first as the gold discs.</p>
    </div>
  );
}