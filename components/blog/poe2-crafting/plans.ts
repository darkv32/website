import results from './plan-results.json';
import sides from './side-results.json';

/* The third post's simulated crafts, from scripts/poe2-crafting-plans.ts. Everything the post says about them is worked out from here. */

export type Level = 'good' | 'top';
export const LEVELS: Level[] = ['good', 'top'];

interface KeyMod { mod: string; side: 'prefix' | 'suffix'; oneIn: number }
interface Rest { need: number; of: string[] }

export type Change = 'otherLock' | 'neverStrip' | 'prefixesFirst' | 'suffixesFirst' | 'boneFirst' | 'noGreater' | 'noPerfect' | 'noSideExalts' | 'noBone' | 'noRemovalOmens' | 'ignoreEarly';
export type CheapWay = 'alchemy' | 'plain' | 'greater' | 'essence' | 'boneFirst' | 'boneLast';

export interface Result {
  lockMod: KeyMod;
  secondMod: KeyMod;
  /** Whether an Essence of Hysteria gives the second key mod. */
  essence: boolean;
  prefixes: Rest;
  suffixes: Rest;
  average: number;
  median: number;
  unlucky: number;
  changes: Record<Change, number | null>;
  lock: number;
  never: number;
  chaos: Array<{ oneIn: number; cost: number }>;
  cheap?: Partial<Record<CheapWay, number>>;
  used: Array<[name: string, count: number]>;
}

export interface Plan extends Record<Level, Result> {
  id: string;
  label: string;
  /** The gear in the middle of a sentence. */
  one: string;
  group: string;
}

export const PLANS = results as unknown as Plan[];
export const planFor = (id: string) => PLANS.find((p) => p.id === id)!;

/** Every simulated craft: each type of gear, at both levels. */
export const CRAFTS = PLANS.flatMap((plan) => LEVELS.map((level) => ({ plan, level, result: plan[level] })));

/** Every craft with its key mods on opposite sides (`split`) and again on the same side, and what always finishing one side first costs. */
export const SIDES = sides as Array<{ gear: string; level: Level; split: boolean; cost: number; prefixes: number; suffixes: number }>;

/** Changes to the plan, in the order the steps come. */
export const CHANGES: Array<[id: Change, label: string]> = [
  ['otherLock', 'Lock the second key mod instead'],
  ['neverStrip', 'Don’t strip it before the Chaos Orbs'],
  ['prefixesFirst', 'Always finish the prefixes first'],
  ['suffixesFirst', 'Always finish the suffixes first'],
  ['noSideExalts', 'No side omens on Exalted Orbs'],
  ['noGreater', 'No Greater orbs'],
  ['noPerfect', 'No Perfect orbs'],
  ['boneFirst', 'Use the bone first, not last'],
  ['noBone', 'Never use a bone'],
  ['noRemovalOmens', 'No Whittling, Light, Erasure or Annulment omens'],
];

/* ---------- summaries for the tables ---------- */

const average = (list: number[]) => list.reduce((sum, n) => sum + n, 0) / list.length;

/** The kinds of gear the tables show. Armour comes in several versions, which are averaged. */
export const KINDS = ([
  ['Amulet', 'amulets'], ['Ring', 'rings'], ['Helmet', 'helmets'], ['Body armour', 'body-armours'], ['Gloves', 'gloves'], ['Boots', 'boots'], ['Buckler', 'bucklers'], ['Dagger', 'daggers'],
] as const).map(([name, start]) => {
  const plans = PLANS.filter((p) => p.id.startsWith(start));
  return { name, of: (level: Level, value: (r: Result) => number) => average(plans.map((p) => value(p[level]))) };
});

export const costRange = (level: Level) => {
  const all = KINDS.map((k) => Math.round(k.of(level, (r) => r.average)));
  return [Math.min(...all), Math.max(...all)];
};

/** What always finishing one side first adds to the cost in percent, on average and at worst, over every item at both levels. */
export const sideExtra = (split: boolean, side: 'prefixes' | 'suffixes') => {
  const all = SIDES.filter((s) => s.split === split).map((s) => (s[side] - 1) * 100);
  return { average: Math.round(average(all)), worst: Math.round(Math.max(...all)) };
};
