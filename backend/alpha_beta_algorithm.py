
from backend.heuristic import get_heuristic_value
from backend.tree_node import TreeNode

def alpha_beta_search(node, k, alpha, beta):
    tree = TreeNode()   # root of this turn's tree, filled in by max_value / min_value
    if node.player == 1:
        value, move = max_value(node, k, alpha, beta)
    else:
        value, move = min_value(node, k, alpha, beta)
    return move, tree

def max_value(node, k, alpha, beta, tree):    
    if k == 0 or node.is_terminal():
        value = get_heuristic_value(node)
        tree.finish("leaf", value)
        return value, None
    v  = float('-inf')
    best_move = None
    moves = node.get_children()
    for i, move in enumerate(move):
        child = node.make_move(move)
        child_value, _ = min_value(child, k - 1, alpha, beta, tree.add_child(move))
        if child_value > v:
            v = child_value
            best_move = move
        if v >= beta: #prune
            tree.add_pruned(moves[i+1:])
            tree.finish("max", v, alpha, beta)
            return v, best_move
        alpha = max(alpha, v)
    tree.finish("max", v, alpha, beta)
    return v, best_move

def min_value(node, k, alpha, beta, tree):
    if k == 0 or node.is_terminal():
        value = get_heuristic_value(node)
        tree.finish("leaf", value)
        return value, None
    v = float('inf')
    best_move = None
    moves = node.get_children
    for i, move in enumerate(moves):
        child = node.make_move(move)
        child_value, _ = max_value(child, k - 1, alpha, beta)
        if child_value < v:
            v = child_value
            best_move = move
        if v <= alpha:
            tree.add_pruned(moves[i+1:])
            tree.finish("min", v, alpha, beta)
            return v, best_move
        beta = min(beta, v)
    tree.finish("min", v, alpha, beta)
    return v, best_move
