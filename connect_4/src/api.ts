import type { AIMoveResponse, Board } from './types.ts';
import { mockAIMove } from './mockAI.ts';
 
 //  JSON can't encode Infinity, so send alpha/beta = null for ±inf.


const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/solve';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export async function requestAIMove(board: Board, k: number): Promise<AIMoveResponse> {
  if (USE_MOCK) return mockAIMove(board, k);

  const res = await fetch(`${API_URL}/solve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ board, k }),
  });
  if (!res.ok) {
    throw new Error(`Backend responded with ${res.status}`);
  }
  console.log(res);
  return (await res.json()) as AIMoveResponse;
}
