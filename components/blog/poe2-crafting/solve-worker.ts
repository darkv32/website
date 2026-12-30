import type { Goal } from './goals';
import { oddsFor } from './solver';

/* Works out a goal the reader made. It takes a few seconds, so it runs in the background and the page stays usable. */

addEventListener('message', ({ data }: MessageEvent<Goal>) => {
  try {
    postMessage({ odds: oddsFor(data) });
  } catch {
    postMessage({ failed: true });
  }
});
