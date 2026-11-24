interface Props {
  name: string;
  role: 'human' | 'ai';
  score: number;
  active: boolean;
  thinking?: boolean;
}

export function ScoreCard({ name, role, score, active, thinking = false }: Props) {
  return (
    <div className={`score-card ${role}${active ? ' active' : ''}`}>
      <div className="avatar">
        <span className={`disc ${role}`} />
      </div>
      <div className="score-info">
        <div className="score-name">{name}</div>
        <div className="score-sub">
          {thinking ? (
            <span className="dots" aria-label="thinking">
              <i />
              <i />
              <i />
            </span>
          ) : (
            'connected fours'
          )}
        </div>
      </div>
      {/* key forces the bump animation to replay whenever the score changes */}
      <div key={score} className="score-value">
        {score}
      </div>
    </div>
  );
}
