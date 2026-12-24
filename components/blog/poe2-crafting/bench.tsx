'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { BenchSetup, ItemPanel, NextStep, oneInExact, Used, useBench } from './bench-parts';
import { chanceWhenFull, countSide, hasGoal, newItem, oneIn, percent, SLOTS, tierNumber, wantedBy, type Goal, type Item } from './engine';
import { GEAR, gearMods, hasOdds } from './gear';
import { ORBS, type Orb } from './orbs';
import type { Suggestion } from './suggest';
import styles from './crafting.module.css';

type Colour = Item['rarity'];
/** The orbs in the order you'd use them, each with the item colours it goes from and to. Alchemy is the shortcut past all of them. */
const BASIC = ([
  ['transmute', 'White to blue, adds 1 mod', 'normal', 'magic'],
  ['augment', 'Adds 1 mod to a blue item', 'magic', 'magic'],
  ['regal', 'Blue to yellow, adds 1 mod', 'magic', 'rare'],
  ['exalt', 'Adds 1 mod to a yellow item', 'rare', 'rare'],
  ['alchemy', 'Shortcut to yellow, 4 mods', 'normal', 'rare'],
] as Array<[string, string, Colour, Colour]>).map(([id, does, from, to]) => ({ orb: ORBS.find((o) => o.id === id)!, does, from, to }));
const PLAIN = { grade: 0, essence: 0 };

/** A crafting bench with real modifier data, for the five basic orbs. */
export function CraftingBench() {
  const b = useBench('boots-dex', 65);
  const { bench, goals } = b;
  const { item } = bench;
  const { base: gear, level } = item;
  const { key: gearId, mods } = gear;
  const missing = useMemo(() => gearMods(GEAR.find((g) => g.id === gearId)!).filter((m) => !hasOdds(m)).length, [gearId]);
  const left = goals.filter((g) => !hasGoal(item, g));
  const allDone = goals.length > 0 && left.length === 0;
  const fromHere = useMemo(() => chanceWhenFull(item, goals), [item, goals]);
  const fromNew = useMemo(() => chanceWhenFull(newItem(gear, level), goals), [gear, level, goals]);
  const stuck = goals.length > 0 && fromHere === 0;

  /** Why a goal is out of reach on this item, or null while it can still land. */
  const lost = (goal: Goal): string | null => {
    const mod = mods.find((m) => m.id === goal.id)!;
    const same = item.mods.find((m) => m.mod.id === goal.id);
    if (same) return `its ${mod.label.toLowerCase()} is only T${tierNumber(mod, same.tier)}`;
    const blocked = item.mods.some((m) => m.mod.family === mod.family) || countSide(item, mod.side) === SLOTS.rare;
    return blocked ? `there’s no room for ${mod.label.toLowerCase()}` : null;
  };
  const startAgain = (why: string): Suggestion => ({ title: 'Take a new item', why, does: 'new' });

  /** What to do next for the goals. A bad mod can't come off again with these orbs, so it's keep going or start over. */
  const suggest = (): Suggestion => {
    if (!goals.length) return { title: 'Add a goal', why: 'Then the bench can suggest what to do next.', does: 'none' };
    if (allDone) {
      const used = Object.values(bench.spent).reduce((sum, n) => sum + n, 0);
      return { title: 'Stop here', why: `You hit every goal with ${used} ${used === 1 ? 'orb' : 'orbs'}. In the real game, this is where you wear it.`, does: 'none' };
    }
    if (stuck) return startAgain(`This one can’t get there, because ${left.map(lost).find(Boolean) ?? 'there aren’t enough open slots'}.`);
    if (fromHere < fromNew * 0.999) return startAgain('Your odds on this one are worse than on a new one.');
    const [id, why] = item.rarity === 'normal' ? ['transmute', 'White items cost next to nothing, so see what the first mod is.']
      : item.rarity === 'rare' ? ['exalt', 'Your odds are better than starting over, so keep going.']
      : item.mods.length < 2 ? ['augment', 'There’s still an open slot, and this is the cheap way to fill it.']
      : ['regal', 'Blue is full, so turn it yellow to open more slots.'];
    const { orb } = BASIC.find((o) => o.orb.id === id)!;
    return { title: orb.name, why, orb, does: 'use' };
  };
  const step = suggest();

  const use = (orb: Orb) => b.apply(orb.use(item, PLAIN), [orb.name]);

  /** The right-hand side of an orb: why it can't be used, or how likely it is to help. */
  const odds = (orb: Orb, why: string | null) => {
    if (why) return why.replace('a white or blue item', 'white or blue');
    if (!left.length) return '';
    if (!orb.chance) return '4 mods at once';
    const chance = orb.chance(item, PLAIN, wantedBy(item, goals));
    return chance ? <><b>{percent(chance)}</b> {oneIn(chance).replace('about ', '')}</> : 'no goal can land';
  };

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · the crafting bench</span><span>nothing here costs you anything</span></div>
      <div className={cn(base.body, styles.bench)}>
        <BenchSetup {...b} />
        <NextStep step={step} done={allDone} onDo={() => (step.does === 'new' ? b.newItem() : use(step.orb!))} />

        <div className={styles.benchMain}>
          <ItemPanel {...b} nudge={step.does === 'new'} />
          <div className={styles.orbRows}>
            <span className={styles.orbHint}><span>Pick an orb to use it</span><span>Chance of a goal</span></span>
            {BASIC.map(({ orb, does, from, to }) => {
              const why = orb.blocked(item, PLAIN);
              return (
                <button key={orb.id} type="button" className={cn(styles.orbRow, step.orb === orb && styles.suggested)} disabled={why !== null} onClick={() => use(orb)}>
                  <span className={styles.dots} aria-hidden="true">
                    <i className={styles[from]} />{from !== to && <i className={styles[to]} />}
                  </span>
                  <span className={styles.orbName}><b>{orb.name}</b><small>{does}</small></span>
                  <span className={styles.orbOdds}>{odds(orb, why)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.benchFoot}>
          <div className={styles.stat}>
            <span>Every goal, this item</span>
            <b>{allDone ? 'Done' : !goals.length ? '–' : stuck ? 'Not possible' : oneInExact(fromHere)}</b>
            <small>{goals.length > 0 && !allDone && !stuck ? percent(fromHere) : ''}</small>
          </div>
          <div className={styles.stat}>
            <span>Every goal, new item</span>
            <b>{goals.length ? oneInExact(fromNew) : '–'}</b>
            <small>{goals.length > 0 ? percent(fromNew) : ''}</small>
          </div>
          <Used spent={bench.spent} />
        </div>
        <p className={base.note}>
          Already have an item? Use <b>+ Set</b> on the empty slots to match it. Both odds are for filling all six slots with these orbs.
          {missing > 0 && <> poe2db has no odds for {missing} other {missing === 1 ? 'mod' : 'mods'} on this gear, so {missing === 1 ? 'it' : 'they'} can’t land here, and your real chances could be lower.</>}
        </p>
      </div>
    </div>
  );
}
