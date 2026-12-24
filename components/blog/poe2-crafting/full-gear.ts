import { gearBase, gearMod } from './gear';
import { EXTRA_MODS, EXTRAS } from './gear-extras';
import { mod, type Base, type Mod } from './pool';

/* Gear with its essences and bone mods. Apart from gear.ts, so the first post doesn't download data it never uses. */

const extraMod = (kind: string, i: number): Mod => {
  const [side, text, level, values, family] = EXTRA_MODS[i];
  return mod(side, `${kind}-${i}`, text, text, 1, `${level}:${values}`, family);
};

const bases = new Map<string, Base>();

/** A gear type with everything the full bench can do to it. */
export function fullBase(id: string): Base {
  let found = bases.get(id);
  if (!found) {
    const extras = EXTRAS[id];
    found = {
      ...gearBase(id),
      ...(extras && {
        essences: extras.essences.map(([name, i, levels]) => ({ name, mod: String(i), levels })),
        swaps: extras.swaps.map(([name, i, level]) => {
          if (level === undefined) return { name, mod: extraMod('swap', i) };
          const shared = gearMod(i);
          return { name, mod: shared, tier: shared.tiers.findIndex((t) => t.level === level) };
        }),
        abyssal: extras.abyssal.map((i) => extraMod('abyss', i)),
      }),
    };
    bases.set(id, found);
  }
  return found;
}
