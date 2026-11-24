import { useState } from 'react';
import type { CSSProperties } from 'react';

interface Props {
  onStart: (k: number) => void;
}

function level(k: number) {
  if (k <= 2) return { name: 'Rookie', text: 'Looks a couple of moves ahead. Great for warming up.' };
  if (k <= 4) return { name: 'Challenger', text: 'Plans ahead and punishes obvious mistakes.' };
  if (k <= 6) return { name: 'Expert', text: 'Sees deep tactics. Expect to be outmaneuvered.' };
  return { name: 'Grandmaster', text: 'Very deep search. Moves may take a while to compute.' };
}

export function StartScreen({ onStart }: Props) {
  const [k, setK] = useState(4);
  const lv = level(k);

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
          <span className="k-badge">{k}</span>
        </div>
        <input
          id="k"
          type="range"
          min={1}
          max={8}
          step={1}
          value={k}
          onChange={(e) => setK(Number(e.target.value))}
        />
        <div className="k-ticks" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <div className="k-level">
          <strong>{lv.name}</strong>
          <span>{lv.text}</span>
        </div>
      </div>

      <button type="button" className="btn primary big" onClick={() => onStart(k)}>
        Start game
      </button>
      <p className="hint">You play first as the gold discs.</p>
    </div>
  );
}
