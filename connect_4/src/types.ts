// Shared types between the UI and the FastAPI backend.
//
// Board encoding (must match the backend):
//   board[row][col], row 0 is the TOP row, row (rows-1) is the BOTTOM row.
//   0 = empty, 1 = human, 2 = AI (computer)

export const HUMAN = 1 as const;
export const AI = 2 as const;

export type Player = typeof HUMAN | typeof AI;
export type Cell = 0 | Player;
export type Board = Cell[][];

export interface GameConfig {
  rows: number;
  cols: number;
  /** Search depth K: the minimax tree is truncated after K levels. */
  k: number;
}

/** One node of the minimax tree sent back by the backend. */
export interface TreeNode {
  id: string;
  /** 'max' = AI to move, 'min' = human to move, 'leaf' = heuristic/terminal evaluation. */
  type: 'max' | 'min' | 'leaf';
  /** Column (0-based) of the move that led to this node. null for the root. */
  column: number | null;
  /** Minimax value (or heuristic value for leaves). null if the node was pruned before evaluation. */
  value: number | null;
  /** Alpha/Beta at the time the node was finished. null = infinity / not applicable. */
  alpha: number | null;
  beta: number | null;
  /** true if this branch was cut off by alpha-beta pruning. */
  pruned: boolean;
  children: TreeNode[];
}

/** Response of POST /api/ai-move */
export interface AIMoveResponse {
  /** Column (0-based) the AI chose. */
  column: number;
  /** Full minimax tree for this turn (can be null if the backend skips it). */
  tree: TreeNode | null;
  nodes_expanded: number;
  time_ms: number;
}

/** Stats shown under the board after each AI move. */
export interface AIStats {
  nodes: number;
  timeMs: number;
  column: number;
}

/** One AI turn kept in history so any turn's minimax tree can be inspected later. */
export interface TreeEntry {
  turn: number;
  /** Column the human played right before this AI turn (root of this tree = board after that move). */
  humanColumn: number;
  tree: TreeNode;
  stats: AIStats;
}
