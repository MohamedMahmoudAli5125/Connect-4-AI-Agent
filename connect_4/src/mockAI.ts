import type { AIMoveResponse, Board, TreeNode } from './types';
import { validColumns } from './game';

/**
 * PLACEHOLDER AI — delete this file once the FastAPI backend is ready.
 * It just prefers central columns with a bit of noise and returns a tiny
 * fake tree so the tree drawer can be tested.
 */
export async function mockAIMove(board: Board, _k: number): Promise<AIMoveResponse> {
  const start = performance.now();
  await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));

  const mid = (board[0].length - 1) / 2;
  const children: TreeNode[] = validColumns(board).map((c) => ({
    id: `root-${c}`,
    type: 'leaf',
    column: c,
    value: Math.round(10 - Math.abs(c - mid) * 3 + Math.random() * 4),
    alpha: null,
    beta: null,
    pruned: false,
    children: [],
  }));
  const best = children.reduce((a, b) => ((b.value ?? 0) > (a.value ?? 0) ? b : a));

  return {
    column: best.column as number,
    tree: {
      id: 'root',
      type: 'max',
      column: null,
      value: best.value,
      alpha: null,
      beta: null,
      pruned: false,
      children,
    },
    nodes_expanded: children.length + 1,
    time_ms: performance.now() - start,
  };
}

//[a, b, c, d] -> [e, f]
//[b, c, d, g, h] -> [e, f, a]