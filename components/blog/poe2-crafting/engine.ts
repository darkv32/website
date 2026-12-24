import { BOOTS, type Base, type Mod, type Side, type Tier } from './pool';

/* The crafting rules behind the demos, with no React in them. An item is plain data and every craft returns a new one. */

export type Rarity = 'normal' | 'magic' | 'rare';

export interface RolledMod {
  /** Unique on the item, so React can tell a replaced mod from the one before it. */
  key: number;
  mod: Mod;
  /** Index into mod.tiers. */
  tier: number;
  values: number[];
  /** From an essence. An item can only have one. */
  crafted?: boolean;
  fractured?: boolean;
  desecrated?: boolean;
  /** Desecrated but not revealed yet: it holds a slot and nothing else is known about it. */
  hidden?: boolean;
  /** Put there by the reader to match an item they have, so only its tier is known, not the exact roll. */
  set?: boolean;
}

export interface Item {
  base: Base;
  level: number;
  rarity: Rarity;
  mods: RolledMod[];
}

export interface Candidate {
  mod: Mod;
  tier: number;
  weight: number;
}

/** What limits the next random mod: one side only, or no tier below a modifier level. */
export interface Limits {
  side?: Side;
  min?: number;
}

/** How many mods fit on each side. */
export const SLOTS: Record<Rarity, number> = { normal: 0, magic: 1, rare: 3 };
export const SIDE_NAME: Record<Side, string> = { P: 'prefix', S: 'suffix' };

export const newItem = (base: Base, level: number): Item => ({ base, level, rarity: 'normal', mods: [] });
export const countSide = (item: Item, side: Side) => item.mods.filter((m) => m.mod.side === side).length;
export const openSlots = (item: Item, side: Side) => SLOTS[item.rarity] - countSide(item, side);
export const tierNumber = (mod: Mod, tier: number) => mod.tiers.length - tier;

/** The tiers a mod can roll. A family with nothing at or above the minimum level still offers its best tier. */
function rollableTiers(mod: Mod, itemLevel: number, min: number): number[] {
  const allowed = mod.tiers.flatMap((t: Tier, i) => (t.level <= itemLevel ? [i] : []));
  const above = allowed.filter((i) => mod.tiers[i].level >= min);
  return above.length ? above : allowed.slice(-1);
}

/** Every mod and tier that could be added next, with its weight. */
export function candidates(item: Item, { side, min = 0 }: Limits = {}): Candidate[] {
  const taken = new Set(item.mods.filter((m) => !m.hidden).map((m) => m.mod.family));
  return item.base.mods
    .filter((mod) => (!side || mod.side === side) && openSlots(item, mod.side) > 0 && !taken.has(mod.family))
    .flatMap((mod) => rollableTiers(mod, item.level, min).map((tier) => ({ mod, tier, weight: mod.tiers[tier].weight })));
}

export const totalWeight = (list: Candidate[]) => list.reduce((sum, c) => sum + c.weight, 0);

/** The chance, 0 to 1, that the next mod is one that `wanted` accepts. */
export function chanceOf(item: Item, limits: Limits, wanted: (c: Candidate) => boolean): number {
  const list = candidates(item, limits);
  const total = totalWeight(list);
  return total ? totalWeight(list.filter(wanted)) / total : 0;
}

/** A mod you want, at this tier or better. */
export interface Goal {
  id: string;
  tier: number;
}

export const meets = (m: RolledMod, goal: Goal) => !m.hidden && m.mod.id === goal.id && m.tier >= goal.tier;
export const hasGoal = (item: Item, goal: Goal) => item.mods.some((m) => meets(m, goal));

/** Tells whether a mod would be a goal the item doesn't have yet. */
export const wantedBy = (item: Item, goals: Goal[]) => {
  const left = goals.filter((g) => !hasGoal(item, g));
  return (c: Pick<Candidate, 'mod' | 'tier'>) => left.some((g) => g.id === c.mod.id && c.tier >= g.tier);
};

/** The exact chance, 0 to 1, of having every goal once all six slots are filled with random mods.
    The two sides don't affect each other: whatever order the mods come in, each side ends up with the first three that land on it. */
export function chanceWhenFull(item: Item, goals: Goal[]): number {
  const taken = new Set(item.mods.filter((m) => !m.hidden).map((m) => m.mod.family));
  const { mods } = item.base;
  let chance = 1;
  for (const side of ['P', 'S'] as const) {
    const families = new Map<string, { weight: number; good: number; goal: boolean }>();
    let needed = 0;
    for (const mod of mods.filter((m) => m.side === side)) {
      const goal = goals.find((g) => g.id === mod.id && !hasGoal(item, g));
      if (goal) needed++;
      if (taken.has(mod.family)) {
        if (goal) return 0;
        continue;
      }
      const f = families.get(mod.family) ?? { weight: 0, good: 0, goal: false };
      mod.tiers.forEach((t, i) => {
        if (t.level > item.level) return;
        f.weight += t.weight;
        if (goal && i >= goal.tier) f.good += t.weight;
      });
      f.goal ||= Boolean(goal);
      families.set(mod.family, f);
    }
    const list = [...families.values()];
    const used = new Set<number>();
    const fill = (slots: number, left: number, total: number): number => {
      if (!left) return 1;
      if (slots < left) return 0;
      let sum = 0;
      list.forEach((f, i) => {
        const hit = f.goal ? f.good : f.weight;
        if (used.has(i) || !hit) return;
        used.add(i);
        sum += (hit / total) * fill(slots - 1, f.goal ? left - 1 : left, total - f.weight);
        used.delete(i);
      });
      return sum;
    };
    chance *= fill(SLOTS.rare - countSide(item, side), needed, list.reduce((sum, f) => sum + f.weight, 0));
  }
  return chance;
}

/* ---------- everything below rolls dice ---------- */

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

function pickWeighted(list: Candidate[]): Candidate {
  let left = Math.random() * totalWeight(list);
  return list.find((c) => (left -= c.weight) < 0) ?? list[list.length - 1];
}

function rollValue([low, high]: [number, number]): number {
  const step = Number.isInteger(low) && Number.isInteger(high) ? 1 : 0.1;
  const steps = Math.round((high - low) / step);
  return Number((low + Math.floor(Math.random() * (steps + 1)) * step).toFixed(1));
}

let nextKey = 1;
export const rollMod = (mod: Mod, tier: number, extra: Partial<RolledMod> = {}): RolledMod => ({
  key: nextKey++, mod, tier, values: mod.tiers[tier].ranges.map(rollValue), ...extra,
});

export const withMod = (item: Item, added: RolledMod): Item => ({ ...item, mods: [...item.mods, added] });

/** Adds one random mod, or returns the item as it was when nothing fits. */
export function addRandom(item: Item, limits: Limits = {}): Item {
  const list = candidates(item, limits);
  if (!list.length) return item;
  const { mod, tier } = pickWeighted(list);
  return withMod(item, rollMod(mod, tier));
}

/** The mods an orb could take off. Fractured ones are locked. */
export const removable = (item: Item, side?: Side) => item.mods.filter((m) => !m.fractured && (!side || m.mod.side === side));

export const without = (item: Item, gone: RolledMod): Item => ({ ...item, mods: item.mods.filter((m) => m.key !== gone.key) });

export const removeRandom = (item: Item, side?: Side): Item => {
  const list = removable(item, side);
  return list.length ? without(item, pick(list)) : item;
};

/** The mod whose tier has the lowest modifier level, which is what Omen of Whittling removes. */
export const lowestLevel = (item: Item): RolledMod | undefined =>
  removable(item).filter((m) => !m.hidden).sort((a, b) => a.mod.tiers[a.tier].level - b.mod.tiers[b.tier].level)[0];

export const rerollValues = (item: Item): Item => ({
  ...item,
  mods: item.mods.map((m) => (m.fractured || m.hidden ? m : { ...m, values: m.mod.tiers[m.tier].ranges.map(rollValue) })),
});

export function fractureRandom(item: Item): Item {
  const target = pick(item.mods.filter((m) => !m.desecrated));
  return { ...item, mods: item.mods.map((m) => (m.key === target.key ? { ...m, fractured: true } : m)) };
}

/** Adds a hidden mod. On a full item, or a full side when an omen picks the side, a random mod makes room for it. */
export function desecrate(item: Item, side?: Side): Item {
  let next = item;
  if (side ? openSlots(item, side) === 0 : item.mods.length === 6) next = removeRandom(item, side);
  const open = (['P', 'S'] as const).filter((s) => openSlots(next, s) > 0);
  const landed = side ?? pick(open);
  const stand = item.base.mods.find((m) => m.side === landed)!;
  return withMod(next, { key: nextKey++, mod: stand, tier: 0, values: [], desecrated: true, hidden: true });
}

/** The mods only a bone can give that still fit. Some count as two families, such as Strength and Dexterity. */
export function specialFor(item: Item, side: Side): Mod[] {
  const taken = item.mods.filter((m) => !m.hidden).flatMap((m) => m.mod.family.split('+'));
  return item.level >= 65 ? item.base.abyssal.filter((m) => m.side === side && !m.family.split('+').some((f) => taken.includes(f))) : [];
}

/** Three choices for the hidden mod. How often Abyssal mods show up isn't published, so this always offers one when the side has any. */
export function revealOptions(item: Item): RolledMod[] {
  const hidden = item.mods.find((m) => m.hidden);
  if (!hidden) return [];
  const rest = without(item, hidden);
  const { side } = hidden.mod;
  const options: RolledMod[] = [];
  const special = specialFor(rest, side);
  if (special.length) options.push(rollMod(pick(special), 0, { desecrated: true }));
  while (options.length < 3) {
    const left = candidates(rest, { side }).filter((c) => !options.some((o) => o.mod.family === c.mod.family));
    if (!left.length) break;
    const { mod, tier } = pickWeighted(left);
    options.push(rollMod(mod, tier, { desecrated: true }));
  }
  return options;
}

export const reveal = (item: Item, chosen: RolledMod): Item => ({ ...item, mods: item.mods.map((m) => (m.hidden ? chosen : m)) });

/* ---------- words ---------- */

/** The mod's text with its rolled numbers filled in. */
export function modText({ mod, values }: Pick<RolledMod, 'mod' | 'values'>): string {
  let i = 0;
  return mod.text.replace(/#/g, () => String(values[i++]));
}

/** The mod's text with each number shown as its possible range. */
export function rangeText(mod: Mod, tier: number): string {
  let i = 0;
  return mod.text.replace(/#/g, () => {
    const [low, high] = mod.tiers[tier].ranges[i++];
    return low === high ? String(low) : `${low}–${high}`;
  });
}

/** Only the ranges, for the small print under a rolled mod. Empty when the tier has fixed numbers. */
export const rangesOnly = ({ mod, tier }: RolledMod): string => {
  const { ranges } = mod.tiers[tier];
  return ranges.every(([low, high]) => low === high) ? '' : ranges.map(([low, high]) => (low === high ? low : `${low}–${high}`)).join(' and ');
};

export const percent = (chance: number): string => {
  const p = chance * 100;
  if (p === 0) return '0%';
  if (p < 0.1) return '<0.1%';
  return `${p < 10 ? p.toFixed(1) : Math.round(p)}%`;
};

export const oneIn = (chance: number): string => (chance ? `about 1 in ${Math.max(1, Math.round(1 / chance)).toLocaleString('en-US')}` : 'never');

/** A boots mod with set numbers, for the diagrams. `level` picks the tier. */
export function fixedMod(id: string, level: number, values: number[], extra: Partial<RolledMod> = {}): RolledMod {
  const mod = BOOTS.mods.find((m) => m.id === id);
  const tier = mod?.tiers.findIndex((t) => t.level === level) ?? -1;
  if (!mod || tier < 0) throw new Error(`No ${id} at level ${level}`);
  /* Negative keys keep these apart from rolled mods, and are the same on the server and in the browser. */
  return { key: -1 - BOOTS.mods.indexOf(mod), mod, tier, values, ...extra };
}
