
from backend.heuristic import get_heuristic_value


def alpha_beta_search(node, k, alpha, beta):
    value , move = max_value(node, k, float('-inf'), float('inf'))
    return move

def max_value(node, k, alpha, beta):    
    if k == 0 or node.is_terminal():
        return get_heuristic_value(node), None
    v  = float('-inf')
    best_move = None
    for move in node.get_children():
        child = node.make_move(move)
        child_value, _ = min_value(child, k - 1, alpha, beta)
        if child_value > v:
            v = child_value
            best_move = move
        if v >= beta: #prune
            return v, best_move
        alpha = max(alpha, v)
def min_value(node, k, alpha, beta):
    if k == 0 or node.is_terminal():
        return get_heuristic_value(node), None
    v = float('inf')
    best_move = None
    for move in node.get_children():
        child = node.make_move(move)
        child_value, _ = max_value(child, k - 1, alpha, beta)
        if child_value < v:
            v = child_value
            best_move = move
        if v <= alpha:
            return v, best_move
        beta = min(beta, v)
    return v, best_move
