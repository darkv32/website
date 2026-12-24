import {
  addRandom, chanceOf, countSide, desecrate, fractureRandom, lowestLevel, openSlots, removable, removeRandom, rerollValues,
  rollMod, SIDE_NAME, without, withMod, type Item, type RolledMod,
} from './engine';
import { as, HIGH, needs, noRoom, ORBS, sided, type Options, type Orb } from './orbs';
import type { Side } from './pool';

/* Everything on the full bench: the five basic orbs, then essences, bones, and the orbs that remove, lock or reroll. */

const nothingToTake = (item: Item, side?: Side) => (removable(item, side).length ? null : `No ${side ? SIDE_NAME[side] : 'mod'} it can remove`);
const crafted = (item: Item) => (item.mods.some((m) => m.crafted) ? 'Already has its one crafted mod' : null);

export const essenceMod = (item: Item, o: Options) => {
  const essence = item.base.essences[o.essence];
  const mod = item.base.mods.find((m) => m.id === essence.mod)!;
  return { essence, mod, tier: mod.tiers.findIndex((t) => t.level === essence.levels[o.grade]) };
};
export const swapMod = (item: Item, o: Options) => item.base.swaps[o.essence];

const chaosTakes = (item: Item, { omen }: Options): RolledMod[] => {
  if (omen?.id !== 'whittling') return removable(item, omen?.side);
  const lowest = lowestLevel(item);
  return lowest ? [lowest] : [];
};
/** Every item a Chaos Orb could leave behind before it adds its new mod. */
const afterChaos = (item: Item, o: Options): Item[] => chaosTakes(item, o).map((m) => without(item, m));

/** When the new mod's side is full, only a mod from that side can make room. */
const swapFrom = (item: Item, o: Options): Side | undefined => {
  const { side } = swapMod(item, o).mod;
  return o.omen?.side ?? (openSlots(item, side) ? undefined : side);
};

export const TOOLS: Orb[] = [
  ...ORBS,
  {
    id: 'essence', name: 'Essence', essences: 'upgrade',
    grades: [{ label: 'Lesser', min: 0 }, { label: 'Normal', min: 0 }, { label: 'Greater', min: 0 }],
    does: 'Turns a blue item yellow, keeps its mods and adds one mod you choose.',
    blocked: (item, o) => {
      const { mod, tier } = essenceMod(item, o);
      if (item.rarity !== 'magic') return 'Needs a blue item';
      if (tier < 0) return 'This version doesn’t work on this item';
      return item.mods.some((m) => m.mod.family === mod.family) ? 'The item already has this kind of mod' : null;
    },
    use: (item, o) => {
      const { mod, tier } = essenceMod(item, o);
      return withMod(as(item, 'rare'), rollMod(mod, tier, { crafted: true }));
    },
  },
  {
    id: 'bone', name: 'Abyssal bone', omens: sided('Necromancy', 'adds'),
    does: 'Adds a hidden desecrated mod to a yellow item. The Well of Souls then shows you three to pick from. On a full item, a random mod makes room.',
    blocked: (item, { omen }) =>
      needs(item, 'rare')
      ?? (item.mods.some((m) => m.desecrated) ? 'Already has a desecrated mod' : null)
      ?? (omen?.side && !openSlots(item, omen.side) ? nothingToTake(item, omen.side) : null),
    use: (item, { omen }) => desecrate(item, omen?.side),
  },
  {
    id: 'chaos', name: 'Chaos Orb', grades: HIGH,
    omens: [...sided('Erasure', 'removes'), { id: 'whittling', name: 'Omen of Whittling', does: 'removes the lowest-level mod' }],
    does: 'Removes one random mod from a yellow item, then adds a random one.',
    blocked: (item, { omen }) =>
      needs(item, 'rare') ?? nothingToTake(item, omen?.side) ?? (omen?.id === 'whittling' && !lowestLevel(item) ? 'No mod it can remove' : null),
    takes: chaosTakes,
    use: (item, o) => {
      const left = afterChaos(item, o);
      return addRandom(left[Math.floor(Math.random() * left.length)], { min: HIGH[o.grade].min });
    },
    chance: (item, o, wanted) => {
      const left = afterChaos(item, o);
      return left.reduce((sum, l) => sum + chanceOf(l, { min: HIGH[o.grade].min }, wanted), 0) / left.length;
    },
  },
  {
    id: 'annul', name: 'Orb of Annulment',
    omens: [
      ...sided('Annulment', 'removes'),
      { id: 'double', name: 'Omen of Greater Annulment', does: 'removes two mods' },
      { id: 'light', name: 'Omen of Light', does: 'removes the desecrated mod' },
    ],
    does: 'Removes one random mod and adds nothing.',
    blocked: (item, { omen }) => {
      if (item.rarity === 'normal') return 'Needs a blue or yellow item';
      if (omen?.id === 'light') return item.mods.some((m) => m.desecrated) ? null : 'No desecrated mod to remove';
      return nothingToTake(item, omen?.side);
    },
    takes: (item, { omen }) => (omen?.id === 'light' ? item.mods.filter((m) => m.desecrated) : removable(item, omen?.side)),
    use: (item, { omen }) => {
      if (omen?.id === 'light') return without(item, item.mods.find((m) => m.desecrated)!);
      const once = removeRandom(item, omen?.side);
      return omen?.id === 'double' ? removeRandom(once) : once;
    },
  },
  {
    id: 'swap', name: 'Perfect or corrupted essence', essences: 'swap', omens: sided('Crystallisation', 'removes'),
    does: 'Removes one random mod from a yellow item, then adds one mod you choose. Alloys work the same way.',
    blocked: (item, o) => {
      const { mod } = swapMod(item, o);
      const basic = needs(item, 'rare') ?? crafted(item);
      if (basic) return basic;
      if (item.mods.some((m) => m.mod.family === mod.family)) return 'The item already has this kind of mod';
      if (o.omen?.side && o.omen.side !== mod.side && !openSlots(item, mod.side)) return `The new mod needs a ${SIDE_NAME[mod.side]} slot`;
      return nothingToTake(item, swapFrom(item, o));
    },
    takes: (item, o) => removable(item, swapFrom(item, o)),
    use: (item, o) => {
      const { mod, tier = 0 } = swapMod(item, o);
      return withMod(removeRandom(item, swapFrom(item, o)), rollMod(mod, tier, { crafted: true }));
    },
  },
  {
    id: 'fracture', name: 'Fracturing Orb',
    does: 'Locks one random mod for good. Needs a yellow item with at least four mods, not counting desecrated ones.',
    blocked: (item) =>
      needs(item, 'rare')
      ?? (item.mods.some((m) => m.fractured) ? 'Already has a locked mod' : null)
      ?? (item.mods.filter((m) => !m.desecrated).length < 4 ? 'Needs four mods, not counting desecrated' : null),
    use: fractureRandom,
  },
  {
    id: 'divine', name: 'Divine Orb',
    does: 'Rerolls the numbers inside each mod’s range. Mods and tiers stay the same.',
    blocked: (item) => (countSide(item, 'P') + countSide(item, 'S') ? null : 'Nothing to reroll'),
    use: rerollValues,
  },
];
