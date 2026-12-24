import { addRandom, chanceOf, openSlots, SIDE_NAME, type Candidate, type Item, type Limits, type RolledMod } from './engine';
import type { Side } from './pool';

/* The five basic orbs: what each one needs, what it does, its odds, and which omens go with it. The other tools are in tools.ts. */

export interface Omen {
  id: string;
  name: string;
  /** What it changes, in a few words. */
  does: string;
  side?: Side;
}

export const sided = (what: string, verb: string): Omen[] => [
  { id: 'sin', name: `Omen of Sinistral ${what}`, does: `${verb} a prefix`, side: 'P' },
  { id: 'dex', name: `Omen of Dextral ${what}`, does: `${verb} a suffix`, side: 'S' },
];

export interface Options {
  /** 0 is the plain orb, 1 Greater, 2 Perfect. For essences: Lesser, normal, Greater. */
  grade: number;
  omen?: Omen;
  /** Which essence, as an index into the item's list. */
  essence: number;
}

export interface Orb {
  id: string;
  name: string;
  does: string;
  /** Names of the grades and the lowest modifier level each one allows. */
  grades?: Array<{ label: string; min: number }>;
  omens?: Omen[];
  essences?: 'upgrade' | 'swap';
  /** Why it can't be used right now, or null when it can. */
  blocked: (item: Item, o: Options) => string | null;
  use: (item: Item, o: Options) => Item;
  /** For orbs that remove a mod: the ones it could take, each as likely as the next. */
  takes?: (item: Item, o: Options) => RolledMod[];
  /** The exact chance that the mod it adds is one of the wanted ones, where that can be worked out. */
  chance?: (item: Item, o: Options, wanted: (c: Candidate) => boolean) => number;
}

const LOW = [{ label: 'Normal', min: 0 }, { label: 'Greater', min: 44 }, { label: 'Perfect', min: 70 }];
export const HIGH = [{ label: 'Normal', min: 0 }, { label: 'Greater', min: 35 }, { label: 'Perfect', min: 50 }];

/** What the post calls the game's normal, magic and rare. */
const COLOUR = { normal: 'white', magic: 'blue', rare: 'yellow' } as const;

export const as = (item: Item, rarity: Item['rarity']): Item => ({ ...item, rarity });
export const needs = (item: Item, rarity: Item['rarity']) => (item.rarity === rarity ? null : `Needs a ${COLOUR[rarity]} item`);
const limits = (grades: typeof LOW, { grade, omen }: Options): Limits => ({ min: grades[grade].min, side: omen?.side });
export const noRoom = (item: Item, side?: Side) => {
  if (side) return openSlots(item, side) ? null : `No open ${SIDE_NAME[side]}`;
  return openSlots(item, 'P') + openSlots(item, 'S') ? null : 'No open slots';
};
export const ORBS: Orb[] = [
  {
    id: 'transmute', name: 'Orb of Transmutation', grades: LOW,
    does: 'Turns a white item blue and adds one random mod.',
    blocked: (item) => needs(item, 'normal'),
    use: (item, o) => addRandom(as(item, 'magic'), limits(LOW, o)),
    chance: (item, o, wanted) => chanceOf(as(item, 'magic'), limits(LOW, o), wanted),
  },
  {
    id: 'augment', name: 'Orb of Augmentation', grades: LOW,
    does: 'Adds one random mod to a blue item. It always lands on the empty side.',
    blocked: (item) => needs(item, 'magic') ?? noRoom(item),
    use: (item, o) => addRandom(item, limits(LOW, o)),
    chance: (item, o, wanted) => chanceOf(item, limits(LOW, o), wanted),
  },
  {
    id: 'regal', name: 'Regal Orb', grades: HIGH, omens: sided('Coronation', 'adds'),
    does: 'Turns a blue item yellow, keeps its mods and adds one random mod.',
    blocked: (item) => needs(item, 'magic'),
    use: (item, o) => addRandom(as(item, 'rare'), limits(HIGH, o)),
    chance: (item, o, wanted) => chanceOf(as(item, 'rare'), limits(HIGH, o), wanted),
  },
  {
    id: 'exalt', name: 'Exalted Orb', grades: HIGH,
    omens: [...sided('Exaltation', 'adds'), { id: 'double', name: 'Omen of Greater Exaltation', does: 'adds two mods' }],
    does: 'Adds one random mod to a yellow item.',
    blocked: (item, { omen }) => needs(item, 'rare') ?? noRoom(item, omen?.side),
    use: (item, o) => {
      const once = addRandom(item, limits(HIGH, o));
      return o.omen?.id === 'double' ? addRandom(once, limits(HIGH, o)) : once;
    },
    chance: (item, o, wanted) => chanceOf(item, limits(HIGH, o), wanted),
  },
  {
    id: 'alchemy', name: 'Orb of Alchemy',
    omens: [
      { id: 'sin', name: 'Omen of Sinistral Alchemy', does: 'as many prefixes as possible', side: 'P' },
      { id: 'dex', name: 'Omen of Dextral Alchemy', does: 'as many suffixes as possible', side: 'S' },
    ],
    does: 'Turns a white or blue item yellow with four random mods. Any mods it had are lost.',
    blocked: (item) => (item.rarity === 'rare' ? 'Needs a white or blue item' : null),
    use: (item, { omen }) => {
      let next: Item = { ...item, rarity: 'rare', mods: [] };
      for (let i = 0; i < 4; i++) next = addRandom(next, { side: omen?.side && openSlots(next, omen.side) ? omen.side : undefined });
      return next;
    },
  },
];
