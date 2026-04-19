import type { SolveMessage, SolvedMessage } from '../wfc/worker';

export function solveInWorker(
  dims: [number, number, number],
  seed: number,
): Promise<SolvedMessage> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../wfc/worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<SolvedMessage>) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(new Error(`Worker error: ${event.message}`));
      worker.terminate();
    };
    const msg: SolveMessage = { type: 'solve', dims, seed };
    worker.postMessage(msg);
  });
}
