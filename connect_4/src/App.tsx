import { useState } from 'react';
import './App.css';
import type { AIStats, Board as BoardType, GameConfig, Player, TreeEntry } from './types';
import { AI, HUMAN } from './types';
import { computeScores, createBoard, dropDisc, isFull } from './game';
import { requestAIMove } from './api';
import { Board } from './components/Board';
import { ScoreCard } from './components/ScoreCard';
import { StartScreen } from './components/StartScreen';
import { TreeViewer } from './components/TreeViewer';

const ROWS = 6;
const COLS = 7;

function fmtTime(ms: number): string {
  if (ms < 1) {
    return `${ms.toFixed(2)} ms`;
  }
  if (ms < 1000) {
    return `${Math.round(ms)} ms`;
  }
  return `${(ms / 1000).toFixed(2)} s`;
}
export default function App() {
  const [config, setConfig] = useState<GameConfig | null>(null);
  const [board, setBoard] = useState<BoardType>([]);
  const [turn, setTurn] = useState<Player>(HUMAN);
  const [busy, setBusy] = useState(false);
  const [lastMove, setLastMove] = useState<{ row: number; col: number } | null>(null);
  const [stats, setStats] = useState<AIStats | null>(null);
  const [history, setHistory] = useState<TreeEntry[]>([]);
  const [treeOpen, setTreeOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalDismissed, setModalDismissed] = useState(false);

  const { human, ai, winning } = computeScores(board);
  const over = isFull(board);
  const hasTree = history.length > 0;

  function startGame(k: number) {
    setConfig({ rows: ROWS, cols: COLS, k });
    setBoard(createBoard(ROWS, COLS));
    setTurn(HUMAN);
    setBusy(false);
    setLastMove(null);
    setStats(null);
    setHistory([]);
    setTreeOpen(false);
    setError(null);
    setModalDismissed(false);
  }

  async function runAI(current: BoardType, k: number, humanColumn: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await requestAIMove(current, k);
      console.log('AI move response:', res);
      const placed = dropDisc(current, res.column, AI);
      if (!placed) throw new Error(`Backend returned an invalid column (${res.column})`);
      setBoard(placed.board);
      setLastMove({ row: placed.row, col: res.column });
      const aiStats = { nodes: res.nodes_expanded, timeMs: res.time_ms, column: res.column };
      setStats(aiStats);
      console.log('AI stats:', aiStats);
      const aiTree = res.tree;
      if (aiTree) setHistory((h) => [...h, { turn: h.length + 1, humanColumn, tree: aiTree, stats: aiStats }]);
      setTurn(HUMAN);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the AI.');
    } finally {
      setBusy(false);
    }
  }

  function handleHumanMove(col: number) {
    if (!config || busy || turn !== HUMAN || over || error) return;
    console.log(`Human drops disc in column ${col}`);
    const placed = dropDisc(board, col, HUMAN);
    if (!placed) return;
    setBoard(placed.board);
    setLastMove({ row: placed.row, col });
    if (isFull(placed.board)) return; // human made the last move: game over
    setTurn(AI);
    void runAI(placed.board, config.k, col);
  }

  if (!config) return <StartScreen onStart={startGame} />;

  const boardDisabled = busy || turn !== HUMAN || over || error !== null || treeOpen;
  const status = over
    ? 'Game over'
    : busy
      ? 'AI is thinking…'
      : error
        ? 'Connection problem'
        : 'Your turn — pick a column';

  const result = human > ai ? 'win' : ai > human ? 'lose' : 'draw';

  return (
    <div className="app">
      <div className="bg-orbs" aria-hidden="true" />

      <header className="topbar">
        <div className="logo">
          Connect<span>4</span>
        </div>
        <div className="topbar-right">
          <span className="chip">Depth K = {config.k}</span>
          <button
            type="button"
            className="btn ghost"
            disabled={!hasTree}
            onClick={() => setTreeOpen(true)}
          >
            Minimax tree
          </button>
          <button type="button" className="btn ghost" onClick={() => setConfig(null)}>
            New game
          </button>
        </div>
      </header>

      <main className="stage">
        <section className="scoreboard">
          <ScoreCard name="You" role="human" score={human} active={turn === HUMAN && !over} />
          <div className={`turn-badge${busy ? ' busy' : ''}${over ? ' done' : ''}`} aria-live="polite">
            <span className={`pip ${over ? '' : turn === HUMAN ? 'human' : 'ai'}`} />
            {status}
          </div>
          <ScoreCard
            name="AI"
            role="ai"
            score={ai}
            active={turn === AI && !over}
            thinking={busy}
          />
        </section>

        <Board
          board={board}
          disabled={boardDisabled}
          winning={winning}
          lastMove={lastMove}
          onColumnClick={handleHumanMove}
        />

        <section className="stats" aria-label="AI statistics">
          <div className="stat">
            <span>Nodes expanded</span>
            <strong>{stats ? stats.nodes.toLocaleString() : '—'}</strong>
          </div>
          <div className="stat">
            <span>Think time</span>
            <strong>{stats ? fmtTime(stats.timeMs) : '—'}</strong>
          </div>
          <div className="stat">
            <span>AI's last move</span>
            <strong>{stats ? `Column ${stats.column + 1}` : '—'}</strong>
          </div>
        </section>

        <button
          type="button"
          className="btn tree-btn"
          disabled={!hasTree}
          onClick={() => setTreeOpen(!treeOpen)}
        >
          {hasTree
            ? treeOpen
              ? 'Hide minimax tree'
              : '🌳 Show full minimax tree'
            : 'Minimax tree appears after the AI moves'}
        </button>

        {error && (
          <div className="toast" role="alert">
            <span>{error}</span>
            <button type="button" className="btn small" onClick={() => void runAI(board, config.k, lastMove?.col ?? 0)}>
              Retry
            </button>
          </div>
        )}
      </main>

      {treeOpen && hasTree && <TreeViewer history={history} onClose={() => setTreeOpen(false)} />}

      {over && !modalDismissed && (
        <div className="modal-backdrop">
          <div className={`modal ${result}`} role="dialog" aria-modal="true">
            <div className="modal-emoji">{result === 'win' ? '🏆' : result === 'lose' ? '🤖' : '🤝'}</div>
            <h2>{result === 'win' ? 'You win!' : result === 'lose' ? 'AI wins' : "It's a draw"}</h2>
            <div className="modal-score">
              <span className="human">You {human}</span>
              <span className="sep">:</span>
              <span className="ai">{ai} AI</span>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn primary" onClick={() => startGame(config.k)}>
                Play again
              </button>
              <button type="button" className="btn ghost" onClick={() => setConfig(null)}>
                Change K
              </button>
              <button type="button" className="btn ghost" onClick={() => setModalDismissed(true)}>
                View board
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
