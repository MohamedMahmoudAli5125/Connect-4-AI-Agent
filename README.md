# Connect 4: Alpha-Beta Agent

Play **Connect 4** against an AI that searches with **Minimax and Alpha-Beta pruning**, choose how deep it thinks, and open the **minimax tree** of every AI move to see which branches were evaluated and which were pruned.

> Assignment 2, Artificial Intelligence, Alexandria University, Faculty of Engineering (Computer and Systems Program).

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Vite-3178C6?logo=typescript&logoColor=white)

![Start screen](docs/images/start-screen.png)

---

## Table of contents

- [Features](#features)
- [Game rules](#game-rules)
- [Algorithm](#algorithm)
- [Heuristic function](#heuristic-function)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Using the app](#using-the-app)
- [REST API](#rest-api)
- [Results and comparison](#results-and-comparison)
- [Implementation notes](#implementation-notes)
- [Authors](#authors)

---

## Features

- **Minimax with Alpha-Beta pruning**, truncated after **K** levels and scored by a custom heuristic.
- **Adjustable difficulty:** pick K from 1 to 42 with a slider before the game starts.
- **Live scores:** connected-fours of the human and the AI, with every scoring window highlighted on the board.
- **Live stats:** nodes expanded, thinking time and the column the AI chose, after every AI move.
- **Minimax tree viewer:** zoomable and pannable tree of any AI turn, showing MAX/MIN nodes, values, alpha and beta, pruned branches and the chosen path.
- **Result screen** with the final score, rematch and change-K buttons.
- **Keyboard play:** press `1` to `7` to drop a disc.

| Game screen | Minimax tree |
|---|---|
| ![Game screen](docs/images/game-screen.png) | ![Minimax tree](docs/images/tree-run1.png) |

---

## Game rules

- The board is **6 rows × 7 columns**. A disc falls to the lowest empty cell of the chosen column.
- The **human plays first**, the **AI plays second**.
- The game ends only when the **board is full**, not at the first connected-four.
- **Scoring:** every window of four consecutive same-colour discs (horizontal, vertical or diagonal) is one connected-four, so a run of five counts as 2 and a run of six as 3.
- The player with more connected-fours wins. Equal scores are a draw.

---

## Algorithm

The AI is the **MAX** player and the human is **MIN**. Alpha-beta keeps two bounds: `alpha`, the best value MAX can already guarantee, and `beta`, the best value MIN can already guarantee. When a branch cannot change the result (`v >= beta` at MAX, `v <= alpha` at MIN), its remaining children are skipped and recorded as pruned.

```
ALPHA-BETA-SEARCH(state, K):
    return MAX-VALUE(state, K, -inf, +inf)

MAX-VALUE(state, k, alpha, beta):
    if k == 0 or terminal(state): return HEURISTIC(state)
    v = -inf
    for each valid column c:
        v = max(v, MIN-VALUE(RESULT(state, c), k-1, alpha, beta))
        if v >= beta: return v            # prune
        alpha = max(alpha, v)
    return v
```

`MIN-VALUE` is the mirror image.

| Property | Value |
|---|---|
| Complete | Yes, the tree is finite (b ≤ 7, depth capped at K) |
| Optimal | Only with respect to the heuristic at depth K |
| Time | O(b^K) worst case, O(b^(K/2)) with perfect move ordering |
| Space | O(bK) recursion stack, plus the recorded tree for the viewer |
| Move ordering | Columns tried left to right (0 to 6), first best move kept on ties |

The full tree has about 10^35 states, so the search is **depth-limited**: states at depth K are scored by the heuristic.

---

## Heuristic function

The heuristic scores a board from the AI's point of view (larger is better for the AI) and is the sum of three parts:

$$H(s) = H_{centre}(s) + H_{parity}(s) + H_{windows}(s)$$

| Part | Idea | Formula |
|---|---|---|
| **Centre column** | The middle column belongs to the most windows of four. | `5 × (AI discs − human discs)` in column 4 |
| **Row parity** | The board has 42 cells, so the first player (human) gets the odd rows and the second player (AI) gets the even rows, counted from the bottom. | `5 × (AI discs on even rows − human discs on odd rows)` |
| **Windows** | A window with discs of only one player can still become a connected-four. It is worth `10^(n-1)` for `n` discs, so 1, 10, 100 and 1000 for 1 to 4 discs. Mixed windows are ignored. | AI windows added, human windows subtracted |

There are **69 windows** on a 6×7 board (24 horizontal, 21 vertical, 12 per diagonal direction).

| Example | Centre | Parity | Windows | H(s) |
|---|---:|---:|---:|---:|
| Opening, H4 then A3 | −5 | −5 | −2 | **−12** |
| Human has 3 in the middle column | −15 | −10 | −126 | **−151** |
| AI has an open three on the bottom row | +5 | −15 | +101 | **+91** |
| AI has made a connected-four | +5 | −10 | +1063 | **+1058** |

---

## Project structure

```
Connect-4-AI-Agent/
├── main.py                     # Console version (AI vs human in the terminal)
├── backend/
│   ├── api.py                  # FastAPI app: POST /solve
│   ├── alpha_beta_algorithm.py # Minimax with alpha-beta, records the tree
│   ├── heuristic.py            # Window extraction and heuristic value
│   ├── models.py               # Node: board, player to move, children, make_move
│   └── tree_node.py            # TreeNode: one node of the recorded minimax tree
├── connect_4/                  # React + TypeScript + Vite frontend
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── App.tsx             # Game flow, scores, stats, result modal
│       ├── api.ts              # Calls POST /solve (or the mock AI)
│       ├── game.ts             # Board helpers and connected-four scoring
│       ├── types.ts            # Types shared with the backend
│       ├── mockAI.ts           # Placeholder AI used when the backend is off
│       └── components/
│           ├── StartScreen.tsx # K slider and difficulty label
│           ├── Board.tsx       # Board, drop animation, 1 to 7 shortcuts
│           ├── ScoreCard.tsx   # Live score of each player
│           └── TreeViewer.tsx  # Zoomable minimax tree viewer
└── docs/
    └── images/                 # Screenshots used in this README
```

```mermaid
flowchart LR
    A[React UI<br/>localhost:5173] -- "POST /solve {board, k}" --> B[FastAPI<br/>localhost:8000]
    B --> C[Alpha-Beta search<br/>depth K]
    C --> D[TreeNode recorder]
    D -- "column, tree, nodes_expanded, time" --> A
```

---

## Getting started

### Prerequisites

| Tool | Version |
|---|---|
| Python | 3.10 or newer |
| Node.js | 20 or newer |
| npm | comes with Node.js |

### 1. Clone

```bash
git clone https://github.com/MohamedMahmoudAli5125/Connect-4-AI-Agent.git
cd Connect-4-AI-Agent
```

### 2. Backend (FastAPI), port 8000

```bash
# optional but recommended: virtual environment
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate

pip install fastapi uvicorn

python -m uvicorn backend.api:app --reload --port 8000
```

Run this from the **project root** (the folder that contains `main.py`), because the modules import each other as `backend.*`.

| URL | What it is |
|---|---|
| http://localhost:8000/docs | Interactive Swagger UI, try `/solve` from the browser |
| http://localhost:8000/redoc | ReDoc documentation |

### 3. Frontend (React), port 5173

Open a **second terminal**:

```bash
cd connect_4
cp .env.example .env               # Windows: copy .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173**.

> **Important:** the frontend uses a **mock AI by default**, so the game works without the backend but the moves are fake. To use the real alpha-beta agent, add this line to `connect_4/.env` and restart `npm run dev`:
>
> ```
> VITE_USE_MOCK=false
> ```
>
> The backend only allows requests from `http://localhost:5173` (CORS). If you change a port, update `VITE_API_URL` in `.env` and `allow_origins` in `backend/api.py`.

### Console version

```bash
python main.py
```

Plays in the terminal with K = 3. In this mode the AI moves first.

---

## Using the app

### Start screen

Drag the slider to choose the search depth **K** (1 to 42). The difficulty label updates as you move it (Rookie, Challenger, ..., Grandmaster). Press **Start game** to play as the first player (gold discs).

### Playing

Click a column or press `1` to `7` to drop a disc. While the AI is thinking, a turn indicator shows **AI is thinking...**. Under the board you get the **nodes expanded**, **think time** and **AI's last move**. Cells that belong to a scored connected-four get a white highlight.

![Game screen](docs/images/game-screen.png)

### Minimax tree viewer

After the first AI move, press **Minimax tree** to open the tree of any turn (or the whole game).

| Action | How |
|---|---|
| Zoom | Mouse wheel or the + / − buttons |
| Pan | Drag |
| Inspect a node | Click it: column, value, alpha, beta, depth and path from the root |
| Expand or collapse | Double-click a node |
| Close | `Esc` |

Legend: **MAX** nodes are the AI, **MIN** nodes are the human, leaves show the heuristic value, **dashed** nodes were pruned, and the chosen path is highlighted.

### Result screen

When all 42 cells are filled, a dialog shows the winner and the final tally. Choose **Play again** (same K), **Change K**, or **View board** to inspect the final position and the trees.

![Result screen](docs/images/result-screen.png)

---

## REST API

### `POST /solve`

Request:

```json
{
  "board": [
    [0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0],
    [0,0,0,2,0,0,0]
  ],
  "k": 4
}
```

| Field | Values |
|---|---|
| `board` | 6×7 grid, **row 0 is the top row**. `0` empty, `1` AI, `2` human |
| `k` | Search depth, at least 1 (`400` is returned otherwise). Default 4 |

Response:

```json
{
  "column": 3,
  "tree": {
    "id": "0", "type": "max", "column": null, "value": -47,
    "alpha": null, "beta": null, "pruned": false,
    "children": [ { "id": "0-0", "type": "min", "column": 0, "...": "..." } ]
  },
  "nodes_expanded": 916,
  "time_ms": 0.0976
}
```

- `column` is the AI's move, **0-based**. The GUI shows it 1-based.
- `tree` is the minimax tree of this turn. Node ids are hierarchical paths (`"0-1-2"`), `type` is `max`, `min` or `leaf`, and `alpha` / `beta` are `null` when infinite (JSON cannot hold infinity). Pruned stubs have `pruned: true` and `value: null`.
- `nodes_expanded` counts every evaluated node in the tree, leaves included, and excludes pruned branches.

Quick test:

```bash
curl -X POST http://localhost:8000/solve \
  -H "Content-Type: application/json" \
  -d '{"board":[[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,2,0,0,0]],"k":4}'
```

---

## Results and comparison

### Sample run 1: K = 4

Human plays first. **Final score: Human 2 : 10 AI.**

| Turn | 1 | 3 | 7 | 12 | 16 | 19 | 21 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nodes expanded | 916 | 1,438 | 1,115 | 449 | 181 | 43 | 2 |

![Final board, run 1](docs/images/board-run1.png)

In turn 1 the AI evaluates all seven columns after the human opens in column 4 and picks **column 2** (minimax value −47). Alpha-beta cuts the remaining siblings as soon as a MIN node drops to `alpha`. Node counts peak in the mid-game and shrink as columns fill up.

### Sample run 2: K = 7

Human plays first. **Final score: Human 1 : 9 AI.**

| Turn | 1 | 5 | 10 | 13 | 16 | 19 | 21 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Nodes expanded | 60,910 | 33,383 | 17,298 | 14,583 | 1,981 | 46 | 2 |

![Final board, run 2](docs/images/board-run2.png)

Going from K = 4 to K = 7 multiplies the first-turn work by about 66, but the AI defends better and scores its first connected-four as early as turn 6. By turn 20 only three columns are open, so the tree has just 12 nodes.

![Minimax tree, run 2](docs/images/tree-run2.png)

### Nodes and time for different K

Empty board, AI to move, one run per depth.

| K | Nodes expanded | Time (ms) | Chosen column |
|---:|---:|---:|:---:|
| 4 | 889 | 61.6 | 4 |
| 6 | 17,281 | 1,419.8 | 4 |
| 7 | 66,771 | 4,164.2 | 4 |
| 8 | 274,650 | 18,911.7 | 4 |
| 9 | 1,026,449 | 54,416.9 | 4 |
| 10 | 4,082,125 | 321,091.0 | 4 |

| Nodes vs K | Time vs K |
|---|---|
| ![Nodes vs K](docs/images/nodes-vs-k.png) | ![Time vs K](docs/images/time-vs-k.png) |

### What the numbers say

- **Exponential growth:** both nodes and time grow exponentially with K (a straight line on the log plots). Each extra level multiplies the work by roughly 3.7 to 4.1, close to the O(b^(K/2)) bound that pruning gives (b = 7).
- **Centre control:** at every depth the AI opens in the middle column, which is what the centre-column bonus in the heuristic is meant to produce.
- **Depth vs strength:** a deeper search costs far more per move but plays noticeably better (2 : 10 at K = 4 and 1 : 9 at K = 7 in the sample runs).
- **Endgame is cheap:** the branching factor falls as columns fill, so the last turns expand only a handful of nodes.

---

## Implementation notes

- **State:** `Node` holds a 6×7 list of lists (`0` empty, `1` AI, `2` human) and the player to move. `make_move` copies the board, so parents are never modified.
- **Terminal test:** the board is full (top row has no empty cell).
- **Utility:** connected-fours of the AI minus those of the human, evaluated through the heuristic at depth K or at a terminal state.
- **Tree recording:** each call of `max_value` / `min_value` fills a `TreeNode` (type, column, value, alpha, beta, pruned flag, children). When a cutoff happens, the unvisited siblings are added as pruned stubs.
- **Time:** measured with `time.perf_counter()` around the search of one AI turn.
- **Encoding:** columns are 0-based in the code and 1-based in the GUI.

---
