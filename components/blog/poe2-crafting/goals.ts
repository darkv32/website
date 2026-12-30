/* What a simulated craft aims for: six useful mods. Has a ready-made goal for every type of gear with enough published odds, which
   scripts/poe2-crafting-plans.ts works out ahead of time, and what the page needs to let readers make their own. */

import { gearMods, GEAR, hasOdds } from './gear';
import { fullBase } from './full-gear';
import type { Level } from './plans';
import type { Base, Mod, Side } from './pool';

/** A mod's label and the lowest modifier level that counts. */
export type Want = [label: string, level: number];
export interface Goal {
  gear: string;
  level: number;
  /** The mod to lock, and the second key mod. */
  lock: Want;
  second: Want;
  /** Other mods worth having, and how many of them the finished item needs on each side. */
  P: Want[];
  S: Want[];
  need: Record<Side, number>;
  bone: BoneType;
  /** Whether an Essence of Hysteria gives the second key mod for certain. */
  essence: boolean;
}
export type BoneType = 'collarbone' | 'rib' | 'jawbone';

export const ITEM_LEVEL = 82;
const SIDES: Side[] = ['P', 'S'];

/** A label, or a label and how many of its top tiers count: one number for both goals, or one each. */
type Spec = string | [label: string, good: number, top?: number];
interface Type {
  bone: BoneType;
  lock: Spec;
  second: Spec;
  /** Whether the near-perfect item locks the second key mod instead, because its best tier is the rarer of the two. */
  topLocksSecond?: boolean;
  /** Mods that count for both goals, then the ones that only count for the good item. */
  P: [both: Spec[], good?: Spec[]];
  S: [both: Spec[], good?: Spec[]];
  /** For the cheap version: the mod on the blue base, when it isn't the one to lock, and the essence to add. */
  blue?: string;
  cheapEssence?: string;
}

const RES = ['Fire resistance', 'Cold resistance', 'Lightning resistance'];
const FLAT_ELEMENTS = ['Added fire damage', 'Added cold damage', 'Added lightning damage'];
const DEFENCE: Record<string, string> = {
  str: 'armour', dex: 'evasion', int: 'energy shield', 'str-dex': 'armour and evasion', 'str-int': 'armour and energy shield', 'dex-int': 'evasion and energy shield',
};
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Armour comes in six kinds that only differ in which defence they roll. */
const armour = (type: string, make: (d: { flat: string; more: string; both: string; life: string; stun: string }) => Type) =>
  Object.fromEntries(Object.entries(DEFENCE).map(([id, name]) => {
    const and = `${capital(name)}${name.includes(' and ') ? ',' : ''} and`;
    return [`${type}-${id}`, make({ flat: `Flat ${name}`, more: `Increased ${name}`, both: `Flat and increased ${name}`, life: `${and} life`, stun: `${and} stun threshold` })];
  }));

const weapon = (suffixes: Spec[], good: Spec[] = []): Type => ({
  bone: 'jawbone', lock: 'Increased physical damage', second: 'Added physical damage', cheapEssence: 'Essence of Abrasion',
  P: [['Physical damage and accuracy'], FLAT_ELEMENTS], S: [['Critical damage', ...suffixes], good],
});

const TYPES: Record<string, Type> = {
  amulets: {
    bone: 'collarbone', lock: ['Spell skill levels', 1], second: ['Flat spirit', 2, 1], cheapEssence: 'Essence of the Body',
    P: [['Flat energy shield', 'Increased energy shield', 'Spell damage'], ['Maximum life', 'Item rarity (prefix)']],
    S: [['Critical hit chance', 'Critical damage', 'All elemental resistances'], ['Mana regeneration', ...RES, 'Chaos resistance', 'Item rarity (suffix)']],
  },
  belts: {
    bone: 'collarbone', lock: ['Chaos resistance', 2], second: ['Maximum life', 2, 1], cheapEssence: 'Essence of Insulation',
    P: [['Flat armour', 'Maximum mana', 'Flask life recovery'], ['Charm duration', 'Thorns']],
    S: [RES, ['Strength', 'Charm charges gained']],
  },
  rings: {
    bone: 'collarbone', lock: ['Increased cold damage', 1], second: 'Chaos resistance', cheapEssence: 'Essence of Ruin',
    P: [['Maximum life', 'Maximum mana', 'Added cold damage'], ['Item rarity (prefix)']],
    S: [[...RES, 'All elemental resistances'], ['Intelligence', 'Item rarity (suffix)']],
  },
  ...armour('helmets', (d) => ({
    bone: 'rib', lock: ['Chaos resistance', 2], second: ['Critical hit chance', 2, 1], topLocksSecond: true, cheapEssence: 'Essence of Enhancement',
    P: [['Maximum life', d.flat, d.more, d.life], ['Item rarity (prefix)']], S: [RES, ['Item rarity (suffix)', 'Intelligence']],
  })),
  ...armour('body-armours', (d) => ({
    bone: 'rib', lock: ['Flat spirit', 3, 2], second: 'Chaos resistance', cheapEssence: 'Essence of Ruin',
    P: [[d.more, d.both, d.life], ['Maximum life', d.flat]], S: [RES],
  })),
  ...armour('gloves', (d) => ({
    bone: 'rib', lock: ['Melee skill levels', 1], second: ['Attack speed', 2, 1], cheapEssence: 'Essence of Enhancement',
    P: [['Maximum life', d.flat, d.more, d.life, 'Added physical damage'], FLAT_ELEMENTS], S: [[...RES, 'Chaos resistance'], ['Life leech']],
  })),
  ...armour('boots', (d) => ({
    bone: 'rib', lock: ['Fire resistance', 2], second: ['Movement speed', 2, 1], blue: 'Movement speed', cheapEssence: 'Essence of Enhancement',
    P: [[d.flat, d.more], [d.stun, 'Maximum life']], S: [['Cold resistance', 'Lightning resistance', 'Chaos resistance']],
  })),
  bucklers: {
    bone: 'rib', lock: ['All maximum elemental resistances', 2, 1], second: ['Block chance', 2, 1], cheapEssence: 'Essence of Ruin',
    P: [['Maximum life', 'Flat evasion', 'Increased evasion'], ['Evasion and stun threshold']], S: [[...RES, 'Chaos resistance'], ['Deflection']],
  },
  quivers: {
    bone: 'jawbone', lock: ['Attack critical hit chance', 2, 1], second: 'Attack critical damage',
    P: [['Added physical damage', ...FLAT_ELEMENTS, 'Bow skill damage'], ['Projectile speed']], S: [[['Attack speed', 1], ['Projectile skill levels', 1]], ['Pierce']],
  },
  bows: weapon([['Attack speed', 2, 1], ['Projectile skill levels', 3, 2], ['Extra projectiles', 3, 2]]),
  crossbows: weapon([['Attack speed', 2, 1], ['Projectile skill levels', 3, 2], ['Extra bolts', 2]]),
  daggers: weapon(['Attack speed', ['Melee skill levels', 3, 2], 'Critical hit chance']),
  spears: weapon(['Attack speed', ['Projectile skill levels', 3, 2]], ['Life leech']),
  quarterstaves: weapon(['Attack speed', ['Melee skill levels', 3, 2]], ['Life leech']),
  talismans: weapon(['Attack speed', ['Melee skill levels', 3, 2]], ['Life leech']),
  'one-hand-maces': weapon(['Attack speed', ['Melee skill levels', 3, 2]], ['Life leech', 'Stun buildup']),
  'two-hand-maces': weapon(['Attack speed', ['Melee skill levels', 3, 2]], ['Life leech', 'Stun buildup']),
};

/** Every gear type with a goal, whether or not its odds turn out good enough. */
export const GEAR_WITH_GOALS = Object.keys(TYPES);

export const named = (base: Base, label: string): Mod => {
  const found = base.mods.find((m) => m.label === label);
  if (!found) throw new Error(`${base.key} has no ${label}`);
  return found;
};

/** A good item takes the top three tiers and a near-perfect one the top two, as long as they aren't from low-level items. The best tier always counts. */
const DEFAULT = { good: { tiers: 3, floor: 40 }, top: { tiers: 2, floor: 50 } };

export function want(base: Base, spec: Spec, level: Level): Want {
  const [label, good, top] = typeof spec === 'string' ? [spec] : spec;
  const tiers = named(base, label).tiers.map((t) => t.level).filter((l) => l <= ITEM_LEVEL).sort((a, b) => b - a);
  const fixed = level === 'top' ? top ?? good : good;
  if (fixed) return [label, tiers[Math.min(fixed, tiers.length) - 1]];
  const { tiers: n, floor } = DEFAULT[level];
  return [label, tiers.slice(0, n).filter((l, i) => !i || l >= floor).at(-1)!];
}

/** Whether an Essence of Hysteria gives this mod at a tier that counts. */
const fromHysteria = (base: Base, [label, level]: Want) =>
  base.swaps.some((s) => s.name === 'Essence of Hysteria' && s.mod.label === label && s.tier !== undefined && s.mod.tiers[s.tier].level >= level);

/** Works out how many mods each side still needs once the two key mods are on. Throws if the goal can't be done. */
export const finish = (goal: Omit<Goal, 'need' | 'essence'>): Goal => {
  const base = fullBase(goal.gear);
  const keys = [goal.lock, goal.second].map(([l]) => named(base, l).side);
  const need = { P: 3 - keys.filter((s) => s === 'P').length, S: 3 - keys.filter((s) => s === 'S').length };
  for (const side of SIDES) if (goal[side].length < need[side]) throw new Error(`${goal.gear} needs ${need[side]} more ${side} mods and only lists ${goal[side].length}`);
  const families = [goal.lock, goal.second, ...goal.P, ...goal.S].map(([l]) => named(base, l).family);
  if (new Set(families).size < families.length) throw new Error(`${goal.gear} wants two mods from the same family`);
  return { ...goal, need, essence: fromHysteria(base, goal.second) };
};

export function goalFor(gear: string, level: Level): Goal {
  const t = TYPES[gear];
  const base = fullBase(gear);
  const all = (list: Type['P']) => [...list[0], ...(level === 'good' ? list[1] ?? [] : [])].map((s) => want(base, s, level));
  const [lock, second] = level === 'top' && t.topLocksSecond ? [t.second, t.lock] : [t.lock, t.second];
  return finish({ gear, level: ITEM_LEVEL, bone: t.bone, lock: want(base, lock, level), second: want(base, second, level), P: all(t.P), S: all(t.S) });
}

/** The same six mods with the other arrangement of key mods: on one side if they were split, or split if they shared one. The hardest mod on the side it needs becomes the second key mod. */
export function rearranged(goal: Goal): Goal {
  const base = fullBase(goal.gear);
  const from = named(base, goal.second[0]).side;
  const to: Side = from === 'P' ? 'S' : 'P';
  const chance = ([label, level]: Want) => named(base, label).tiers.filter((t) => t.level >= level && t.level <= goal.level).reduce((sum, t) => sum + t.weight, 0);
  const second = [...goal[to]].sort((a, b) => chance(a) - chance(b))[0];
  return finish({ ...goal, second, [to]: goal[to].filter((w) => w !== second), [from]: [...goal[from], goal.second] });
}

export const cheapPlan = (gear: string) => {
  const t = TYPES[gear];
  const label = typeof t.lock === 'string' ? t.lock : t.lock[0];
  return { blue: t.blue ?? label, essence: t.cheapEssence };
};

/** The mods poe2db lists for this gear without saying how common they are. Trap skills are left out, because the game has no traps yet. */
export const modsWithoutOdds = (gear: string): Mod[] => gearMods(GEAR.find((g) => g.id === gear)!).filter((m) => !hasOdds(m) && m.label !== 'Trap skill levels');
