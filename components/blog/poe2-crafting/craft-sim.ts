/* Plays crafts from the odds in the odds folder, which scripts/poe2-crafting-plans.ts writes. It's small enough to play thousands on the page. */

import type { Level } from './plans';

/** One use of an orb, bone or essence, with the omens turned on for it, and what that costs in Divine Orbs. */
export interface Move { orb: string; omens: string[]; cost: number }

/** What the plan does at one spot. `to` is the chance of ending up at each of the six spots after one move. */
export interface Spot {
  /** How many moves an average craft makes from here. */
  uses: number;
  /** What those cost, in Divine Orbs. */
  cost: number;
  to: number[];
  /** The moves that make up at least 3% of those, the most used first. */
  moves: Array<{ move: number; share: number; to: number[] }>;
}

export interface CraftOdds {
  average: { moves: number; cost: number };
  moves: Move[];
  /** Every situation, starting with the first: its spot, its move, then pairs of the next situation (-1 when it's finished) and the chance of it. */
  states: number[][];
  spots: Spot[];
}

/** How far along an item is. Spot 1 has the locked mod, spot 2 has both key mods, and each spot after that has one more useful mod. */
export const DONE = 6;

const loaded = new Map<string, Promise<CraftOdds>>();
/** Each craft's odds are a separate download, fetched when they're first needed. */
export function loadOdds(id: string, level: Level): Promise<CraftOdds> {
  const key = `${id}-${level}`;
  let odds = loaded.get(key);
  if (!odds) {
    odds = import(`./odds/${key}.json`).then((m) => m.default as CraftOdds);
    odds.catch(() => loaded.delete(key));
    loaded.set(key, odds);
  }
  return odds;
}

/** One craft from the locked base to the finished item. `onMove` hears about every move. */
export function playCraft({ states, moves }: CraftOdds, onMove?: (move: number, spot: number, cost: number) => void): { moves: number; cost: number } {
  let at = 0;
  let count = 0;
  let cost = 0;
  while (at >= 0) {
    const now = states[at];
    let roll = Math.random();
    let i = 2;
    /* Rounding can leave the chances a hair under 1, so the last one takes whatever is left. */
    while (i < now.length - 2 && (roll -= now[i + 1]) >= 0) i += 2;
    at = now[i];
    count++;
    cost += moves[now[1]].cost;
    onMove?.(now[1], at < 0 ? DONE : states[at][0], cost);
  }
  return { moves: count, cost };
}
