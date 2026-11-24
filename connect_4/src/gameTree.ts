import type { TreeEntry, TreeNode } from './types';

/**
 * Connects every AI turn's minimax tree into ONE tree for the whole game.
 *
 * Turn i searches from root R_i (board after the human's move). The AI then plays
 * column a_i and the human answers with column h_{i+1}. In turn i's tree that
 * position is R_i → child(a_i) → child(h_{i+1}). Turn i+1's search starts from
 * exactly that position, so its (deeper) tree replaces that node.
 */
export function stitchGame(history: TreeEntry[]) {
  // Copy every tree so the originals stay untouched; prefix ids so turns never collide.
  const clone = (n: TreeNode, turn: number): TreeNode => ({
    ...n,
    id: `t${turn}-${n.id}`,
    children: n.children.map((c) => clone(c, turn)),
  });
  const roots = history.map((h) => clone(h.tree, h.turn));

  const played = new Set<string>(); // nodes on the path actually played in the game
  const turnRoots = new Map<string, number>(); // node id → turn whose search starts there

  const first = roots[0];
  played.add(first.id);
  turnRoots.set(first.id, history[0].turn);

  let cur = first;
  for (let i = 0; i < history.length; i++) {
    const aiChild = cur.children.find((c) => c.column === history[i].stats.column);
    if (!aiChild) break;
    played.add(aiChild.id);

    const next = roots[i + 1];
    if (!next) break;

    const humanCol = history[i + 1].humanColumn;
    const replacement: TreeNode = { ...next, column: humanCol };
    const at = aiChild.children.findIndex((c) => c.column === humanCol);
    if (at >= 0) {
      // Human reply was inside the earlier look-ahead (possibly pruned): swap in the deeper search.
      aiChild.children[at] = replacement;
    } else {
      // K was too small to see the human reply: hang the new tree under the AI's move.
      if (aiChild.type === 'leaf') aiChild.type = 'min';
      aiChild.children.push(replacement);
    }
    played.add(replacement.id);
    turnRoots.set(replacement.id, history[i + 1].turn);
    cur = replacement;
  }

  return { tree: first, played, turnRoots };
}
