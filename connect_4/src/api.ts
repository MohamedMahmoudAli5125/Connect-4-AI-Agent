import type { AIMoveResponse, Board } from './types.ts';
import { mockAIMove } from './mockAI.ts';

/*
 * ─────────────────────────────────────────────────────────────
 *  BACKEND CONNECTION (placeholder)
 * ─────────────────────────────────────────────────────────────
 *  .env:
 *    VITE_API_URL=http://localhost:8000
 *    VITE_USE_MOCK=false      # set to false when the backend is ready
 *
 *  Endpoint the UI expects:
 *
 *    POST {VITE_API_URL}/api/ai-move
 *    body:     { "board": number[][], "k": number }
 *              board[row][col], row 0 = top, 0 empty / 1 human / 2 AI
 *    response: {
 *                "column": number,            // 0-based column the AI plays
 *                "tree": TreeNode | null,     // see src/types.ts
 *                "nodes_expanded": number,
 *                "time_ms": number
 *              }
 *
 *  FastAPI sketch for the backend:
 *
 *    class MoveRequest(BaseModel):
 *        board: list[list[int]]
 *        k: int
 *
 *    @app.post("/api/ai-move")
 *    def ai_move(req: MoveRequest): ...
 *
 *  Don't forget CORS in FastAPI:
 *    app.add_middleware(CORSMiddleware,
 *        allow_origins=["http://localhost:5173"],
 *        allow_methods=["*"], allow_headers=["*"])
 *
 *  JSON can't encode Infinity, so send alpha/beta = null for ±inf.
 */

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export async function requestAIMove(board: Board, k: number): Promise<AIMoveResponse> {
  if (USE_MOCK) return mockAIMove(board, k);

  const res = await fetch(`${API_URL}/api/ai-move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ board, k }),
  });
  if (!res.ok) {
    throw new Error(`Backend responded with ${res.status}`);
  }
  return (await res.json()) as AIMoveResponse;
}
