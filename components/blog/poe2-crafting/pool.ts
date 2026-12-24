/* The modifiers each demo can roll, copied from poe2db.tw's modifier tables for patch 1.0.1 (read 24 December 2026).
   Weights are that site's figures; the developer doesn't publish any. Mods it lists with a placeholder weight of 1 are left out:
   cast speed on rings, and critical hit chance, extra frenzy charges, movement penalty and ailment magnitude on bows. */

export type Side = 'P' | 'S';
export interface Tier {
  /** The modifier level: the item level needed before this tier can roll. */
  level: number;
  weight: number;
  /** One [low, high] per # in the text. */
  ranges: Array<[number, number]>;
}

export interface Mod {
  id: string;
  label: string;
  side: Side;
  /** An item can only have one mod of each family. */
  family: string;
  text: string;
  /** Worst first, so the last one is T1. */
  tiers: Tier[];
}

export interface Essence {
  name: string;
  mod: string;
  /** The modifier levels that the Lesser, normal and Greater versions give; null where the version doesn't work on this item. */
  levels: [number | null, number | null, number | null];
}

export interface Base {
  key: string;
  label: string;
  name: string;
  mods: Mod[];
  /** What essences can do for this gear. Only the full bench fills these two in. */
  essences: Essence[];
  /** Essences used on a yellow item, which swap a random mod for their own. */
  swaps: Array<{ name: string; mod: Mod; /** Which tier it gives, when the mod has more than one. */ tier?: number }>;
  /** Mods that only come from desecrating the item. */
  abyssal: Mod[];
}

/** Tiers are written as `level:values`, or `level*weight:values` where a tier differs from the family's usual weight. Values for several #s are joined with _. */
export function mod(side: Side, id: string, label: string, text: string, weight: number, tiers: string, family = id): Mod {
  return {
    id, label, side, family, text,
    tiers: tiers.split(' ').map((entry) => {
      const [head, values] = entry.split(':');
      const [level, own] = head.split('*');
      return {
        level: Number(level),
        weight: own ? Number(own) : weight,
        ranges: values.split('_').map((v) => {
          const [low, high = low] = v.split('-');
          return [Number(low), Number(high)];
        }),
      };
    }),
  };
}

const abyssal = (side: Side, label: string, text: string, values: string) => mod(side, `abyss-${label}`, label, text, 1, `65:${values}`);

/* ---------- mods that several items share ---------- */
const dexterity = mod('S', 'dex', 'Dexterity', '+# to Dexterity', 1000, '1:5-8 11:9-12 22:13-16 33:17-20 44:21-24 55:25-27 66:28-30 74:31-33');
const strength = mod('S', 'str', 'Strength', '+# to Strength', 1000, '1:5-8 11:9-12 22:13-16 33:17-20 44:21-24 55:25-27 66:28-30 74:31-33');
const intelligence = mod('S', 'int', 'Intelligence', '+# to Intelligence', 1000, '1:5-8 11:9-12 22:13-16 33:17-20 44:21-24 55:25-27 66:28-30 74:31-33');
const fire = mod('S', 'fire', 'Fire resistance', '+#% to Fire Resistance', 1000, '1:6-10 12:11-15 24:16-20 36:21-25 48:26-30 60:31-35 71:36-40 82:41-45');
const cold = mod('S', 'cold', 'Cold resistance', '+#% to Cold Resistance', 1000, '1:6-10 14:11-15 26:16-20 38:21-25 50:26-30 60:31-35 71:36-40 82:41-45');
const lightning = mod('S', 'lightning', 'Lightning resistance', '+#% to Lightning Resistance', 1000, '1:6-10 13:11-15 25:16-20 37:21-25 49:26-30 60:31-35 71:36-40 82:41-45');
const chaos = mod('S', 'chaos', 'Chaos resistance', '+#% to Chaos Resistance', 250, '16:4-7 30:8-11 44:12-15 56:16-19 68:20-23 81:24-27');
const raritySuffix = mod('S', 'rarity-s', 'Item rarity (suffix)', '#% increased Rarity of Items found', 1000, '3:6-10 24:11-14 40:15-18');
const abyssResists = [
  abyssal('S', 'Fire and chaos resistance', '+#% to Fire and Chaos Resistances', '13-17'),
  abyssal('S', 'Cold and chaos resistance', '+#% to Cold and Chaos Resistances', '13-17'),
  abyssal('S', 'Lightning and chaos resistance', '+#% to Lightning and Chaos Resistances', '13-17'),
];

export const BOOTS: Base = {
  key: 'boots',
  label: 'Boots',
  name: 'Evasion Boots',
  mods: [
    mod('P', 'speed', 'Movement speed', '#% increased Movement Speed', 1000, '1:10 16:15 33:20 46:25 65:30 82:35'),
    mod('P', 'life', 'Maximum life', '+# to maximum Life', 1000, '1:10-19 6:20-29 16:30-39 24:40-59 33:60-79 38:80-99 46:100-119 54:120-139 60:140-159'),
    mod('P', 'mana', 'Maximum mana', '+# to maximum Mana', 1000, '1:10-14 6:15-24 16:25-34 25:35-54 33:55-64 38:65-79 46:80-89 54:90-104 60:105-124'),
    mod('P', 'evasion', 'Flat evasion', '+# to Evasion Rating', 1000, '1:11-18 8:19-46 16:47-66 25:67-87 33:88-116 46:117-146 54:147-176'),
    mod('P', 'evasion-pct', 'Increased evasion', '#% increased Evasion Rating', 1000, '2:15-26 16:27-42 33:43-55 46:56-67 54:68-79 60:80-91 65:92-100'),
    mod('P', 'evasion-stun', 'Evasion and stun threshold', '#% increased Evasion Rating, +# to Stun Threshold', 1000, '10:6-13_8-13 19:14-20_14-24 38:21-26_25-40 48:27-32_41-63 63:33-38_64-94 74:39-42_95-136'),
    fire, cold, lightning, chaos, dexterity, raritySuffix,
    mod('S', 'stun', 'Stun threshold', '+# to Stun Threshold', 800, '1:6-11 8:12-29 15:30-49 22:50-72 29:73-97 36:98-124 45:125-163 54:164-206 63:207-253 72:254-304 80:305-352'),
    mod('S', 'regen', 'Life regeneration', '# Life Regeneration per second', 1000, '1:1-2 5:2.1-3 11:3.1-4 17:4.1-6 26:6.1-9 35:9.1-13 47:13.1-18 58:18.1-23'),
    mod('S', 'requirements', 'Lower requirements', '#% reduced Attribute Requirements', 750, '24:15 32:20 40:25 52:30 60:35'),
    mod('S', 'deflection', 'Deflection', 'Gain Deflection Rating equal to #% of Evasion Rating', 1000, '1:8-11 16:12-14 36:15-17 48:18-20 66:21-23'),
    mod('S', 'shock', 'Shorter shocks', '#% reduced Shock duration on you', 500, '20:36-40 36:41-45 49:46-50 63:51-55 75:56-60', 'ailment'),
    mod('S', 'chill', 'Shorter chills', '#% reduced Chill Duration on you', 500, '20:36-40 36:41-45 49:46-50 63:51-55 75:56-60', 'ailment'),
    mod('S', 'freeze', 'Shorter freezes', '#% reduced Freeze Duration on you', 500, '20:36-40 36:41-45 49:46-50 63:51-55 75:56-60', 'ailment'),
  ],
  essences: [],
  swaps: [],
  abyssal: [
    ...abyssResists,
    abyssal('S', 'Dodge roll distance', '+# metres to Dodge Roll distance', '0.1-0.2'),
    abyssal('S', 'Less slowed', '#% reduced Slowing Potency of Debuffs on You', '12-20'),
    abyssal('S', 'Shorter ignites', '#% reduced Ignite Duration on you', '20-30'),
    abyssal('S', 'Regeneration while moving', '#% increased Life Regeneration Rate while moving', '40-50'),
    abyssal('S', 'Two attributes', '+# to Strength and Dexterity', '9-15'),
  ],
};
