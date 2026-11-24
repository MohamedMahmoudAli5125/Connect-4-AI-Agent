import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.models import Node
from backend.alpha_beta_algorithm import alpha_beta_search
from backend.heuristic import get_all_windows, get_heuristic_value

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SolveRequest(BaseModel):
    board: list[list[int]]  # 6x7 grid (0: empty, 1: AI, 2: Human)
    k: int = 4              
    player: int = 1         # 1 = AI


def calculate_scores(board: list[list[int]]) -> dict:
    windows = get_all_windows(board)
    ai_score = sum(1 for w in windows if w.count(1) == 4)
    human_score = sum(1 for w in windows if w.count(2) == 4)
    return {"ai": ai_score, "human": human_score}

@app.post("/solve")
def solve(request: SolveRequest):
    if request.k < 1:
        raise HTTPException(status_code=400, detail="Depth k must be at least 1")

    root_node = Node(request.board, request.player)

    if root_node.is_terminal():
        return {
            "move": None,
            "board": root_node.board,
            "scores": calculate_scores(root_node.board),
            "heuristic_value": get_heuristic_value(root_node),
            "is_terminal": True,
            "time_taken": 0.0,
        }

    start_time = time.perf_counter()
    best_move = alpha_beta_search(root_node, request.k, float("-inf"), float("inf"))
    time_taken = round(time.perf_counter() - start_time, 4)

    next_node = root_node.make_move(best_move)

    return {
        "move": best_move,
        "board": next_node.board,
        "scores": calculate_scores(next_node.board),
        "heuristic_value": get_heuristic_value(next_node),
        "is_terminal": next_node.is_terminal(),
        "time_taken": time_taken,
    }