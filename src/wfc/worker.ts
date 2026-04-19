import { createRegistry } from '../components/registry';
import { placeholderComponents } from '../components/placeholders';
import { solve } from './solver';

export interface SolveMessage {
  type: 'solve';
  dims: [number, number, number];
  seed: number;
}

export interface SolvedMessage {
  type: 'solved';
  tiles: number[];
  voidTileIndex: number;
}

self.onmessage = (event: MessageEvent<SolveMessage>) => {
  const msg = event.data;
  if (msg.type === 'solve') {
    const reg = createRegistry(placeholderComponents);
    const result = solve({ reg, dims: msg.dims, seed: msg.seed });
    const response: SolvedMessage = {
      type: 'solved',
      tiles: result.tiles,
      voidTileIndex: result.voidTileIndex,
    };
    (self as unknown as Worker).postMessage(response);
  }
};
