import { solveInWorker } from './runtime/wfcClient';

(async () => {
  console.log('Infinity · booting...');
  const result = await solveInWorker([4, 4, 2], 42);
  console.log(`solved ${result.tiles.length} tiles. first 5:`, result.tiles.slice(0, 5));
})();
