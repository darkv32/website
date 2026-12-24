'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import {
  hasGoal, meets, modText, newItem, rangesOnly, rangeText, revealOptions, rollMod, SLOTS, tierNumber, type Goal, type Item, type RolledMod,
} from './engine';
import { GEAR, gearBase, gearMods } from './gear';
import { GearPicker } from './gear-picker';
import { TierBadge } from './tier-badge';
import type { Base, Mod, Side } from './pool';
import type { Suggestion } from './suggest';
import styles from './crafting.module.css';

/* The parts the two benches share: the first post's has the five basic orbs, the second post's has everything. */

const LEVELS = [35, 65, 82];
const SIDES: Array<[Side, string]> = [['P', 'Prefix'], ['S', 'Suffix']];

/** What to aim for on each type of gear until you choose for yourself: the first three of these it can have. */
const WISHES = [
  'Movement speed', 'Increased physical damage', 'Increased spirit', 'Damage as extra fire', 'Attack speed', 'Projectile skill levels', 'Cast speed', 'Ally damage',
  'Maximum life', 'Increased energy shield', 'Fire resistance', 'Cold resistance', 'Spell critical hit chance', 'Critical damage',
];

const bestTier = (mod: Mod, level: number) => mod.tiers.filter((t) => t.level <= level).length - 1;

/** The mods that could still be goals: the item can roll them, and they fit on it next to the goals you have. */
function addable(gear: string, level: number, goals: Goal[]): Mod[] {
  const { mods } = gearBase(gear);
  const chosen = goals.map((g) => mods.find((m) => m.id === g.id)!);
  return mods.filter((m) =>
    bestTier(m, level) >= 0
    && !chosen.some((c) => c.family === m.family)
    && chosen.filter((c) => c.side === m.side).length < 3);
}

/** The second-best tier the item can roll: worth having, without needing a miracle. */
const newGoal = (mod: Mod, level: number): Goal => ({ id: mod.id, tier: Math.max(0, bestTier(mod, level) - 1) });

function defaultGoals(gear: string, level: number): Goal[] {
  const goals: Goal[] = [];
  for (const wish of WISHES) {
    const mod = goals.length < 3 && addable(gear, level, goals).find((m) => m.label === wish);
    if (mod) goals.push(newGoal(mod, level));
  }
  return goals;
}

/** The lowest roll a goal accepts, the way you'd say it: 25%+, or 16 / 28+ for a mod with two numbers. */
const tierOption = (mod: Mod, tier: number) => {
  const isPercent = [...mod.text.matchAll(/#(%?)/g)].map((m) => m[1]);
  return `${mod.tiers[tier].ranges.map(([low], i) => `${low}${isPercent[i]}`).join(' / ')}+ (T${tierNumber(mod, tier)})`;
};

const tierRange = (mod: Mod, tier: number) =>
  `T${tierNumber(mod, tier)} (${mod.tiers[tier].ranges.map(([low, high]) => (low === high ? low : `${low}–${high}`)).join(' / ')})`;

/** The tiers an item can have, best first. */
const tiersFor = (mod: Mod, level: number) => mod.tiers.map((_, i) => i).filter((i) => i <= bestTier(mod, level)).reverse();

const COLOUR = { normal: 'White', magic: 'Blue', rare: 'Yellow' } as const;

interface SlotsProps {
  item: Item;
  goals: Goal[];
  /** Keys of the mods the last orb added. */
  added: number[];
  /** Every mod this gear can have, with or without odds. */
  all: Mod[];
  onSet: (mod: Mod, slot: number) => void;
  onTier: (key: number, tier: number) => void;
  onRemove: (key: number) => void;
}

/** All six slots, one line each, whatever the item's colour, so the bench never changes height much. An empty one can be set to a mod you already have. */
function Slots({ item, goals, added, all, onSet, onTier, onRemove }: SlotsProps) {
  const empty = (i: number) => {
    if (i < SLOTS[item.rarity]) return 'Open';
    return i < SLOTS.magic ? 'Opens when it’s blue' : 'Opens when it’s yellow';
  };
  const free = all.filter((m) => bestTier(m, item.level) >= 0 && !item.mods.some((n) => n.mod.family === m.family));
  return (
    <div className={styles.slotRows}>
      {SIDES.flatMap(([side, name]) => {
        const mods = item.mods.filter((m) => m.mod.side === side);
        return [0, 1, 2].map((i) => {
          const m = mods[i];
          const tag = <span className={styles.slotSide}>{name}</span>;
          if (!m) {
            return (
              <div key={`${side}${i}`} className={cn(styles.slotRow, styles.slotEmpty, i >= SLOTS[item.rarity] && styles.slotShut)}>
                {tag}
                <span>{empty(i)}</span>
                <select className={styles.slotSet} value="" aria-label={`Set ${name.toLowerCase()} ${i + 1}`} onChange={(e) => onSet(free.find((f) => f.id === e.target.value)!, i)}>
                  <option value="" disabled>+ Set</option>
                  {free.filter((f) => f.side === side).map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </div>
            );
          }
          const wanted = goals.some((g) => meets(m, g));
          const small = [!m.set && !m.hidden && rangesOnly(m) && `(${rangesOnly(m)})`, m.crafted && 'crafted', m.fractured && 'locked', m.desecrated && 'bone'].filter(Boolean).join(' ');
          return (
            <div key={m.key} className={cn(styles.slotRow, added.includes(m.key) && styles.slotNew, wanted && styles.slotGoal)}>
              {tag}
              {m.set ? (
                <>
                  <span>{m.mod.label}{small && <small> {small}</small>}</span>
                  <span className={styles.slotEdit}>
                    <select value={m.tier} aria-label={`Tier of ${m.mod.label}`} title={rangeText(m.mod, m.tier)} onChange={(e) => onTier(m.key, Number(e.target.value))}>
                      {tiersFor(m.mod, item.level).map((t) => <option key={t} value={t}>{tierRange(m.mod, t)}</option>)}
                    </select>
                    <button type="button" aria-label={`Take ${m.mod.label} off`} onClick={() => onRemove(m.key)}>×</button>
                  </span>
                </>
              ) : (
                <>
                  <span>{m.hidden ? 'Hidden mod' : modText(m)}{small && <small> {small}</small>}</span>
                  <TierBadge mod={m} />
                </>
              )}
            </div>
          );
        });
      })}
    </div>
  );
}

export const oneInExact = (chance: number) => {
  const n = 1 / chance;
  return `1 in ${n < 10 ? Number(n.toFixed(1)) : Math.round(n).toLocaleString('en-US')}`;
};

interface Bench {
  item: Item;
  spent: Record<string, number>;
  /** Keys of the mods the last orb added. */
  added: number[];
  /** What the last orb did, in words. */
  last: string;
  /** The Well of Souls' three mods, once you have asked for them. */
  choices: RolledMod[];
  /** Whether an Omen of Abyssal Echoes has been used on those three. */
  rerolled: boolean;
  /** The item as it was when you last set a mod on it, to go back to and try again. */
  mine?: Item;
}

const fresh = (gear: Base, level: number): Bench => ({ item: newItem(gear, level), spent: {}, added: [], last: '', choices: [], rerolled: false });
const describe = (m: RolledMod) => (m.hidden ? 'a hidden mod' : m.set ? m.mod.label.toLowerCase() : `${modText(m)} (T${tierNumber(m.mod, m.tier)})`);

/** What changed between two versions of an item. */
function changes(before: Item, after: Item): string {
  const lost = before.mods.filter((m) => !after.mods.some((n) => n.key === m.key));
  const added = after.mods.filter((m) => !before.mods.some((n) => n.key === m.key));
  const locked = after.mods.find((m) => m.fractured && before.mods.some((n) => n.key === m.key && !n.fractured));
  const parts = [
    lost.length && `removed ${lost.map(describe).join(' and ')}`,
    added.length && `added ${added.map(describe).join(' and ')}`,
    locked && `locked ${describe(locked)}`,
  ].filter(Boolean);
  return parts.join(', then ') || 'rerolled the numbers';
}

/** Everything a bench keeps track of: the item, the goals, what you've used, and undo. `baseFor` turns a gear type's id into its mod lists. */
export function useBench(startGear: string, startLevel: number, baseFor: (id: string) => Base = gearBase) {
  const [bench, setBench] = useState<Bench>(() => fresh(baseFor(startGear), startLevel));
  const [past, setPast] = useState<Bench[]>([]);
  const [goals, setGoals] = useState<Goal[]>(() => defaultGoals(startGear, startLevel));
  const { item } = bench;
  const { key: gearId, mods } = item.base;

  const commit = (next: Bench) => {
    setPast((p) => [...p.slice(-49), bench]);
    setBench(next);
  };
  const pay = (names: string[]) => names.reduce((spent, n) => ({ ...spent, [n]: (spent[n] ?? 0) + 1 }), bench.spent);
  /** Changes the item by hand, which makes it the one to come back to. */
  const setItem = (next: Item) =>
    commit({ ...bench, item: next, added: [], last: '', choices: [], rerolled: false, mine: next.mods.some((m) => m.set) ? next : undefined });

  return {
    bench,
    goals,
    setGoals,
    canUndo: past.length > 0,
    /** Starts over with a different type of gear or item level. */
    setUp: (gear: string, level: number) => {
      const untouched = JSON.stringify(goals) === JSON.stringify(defaultGoals(gearId, item.level));
      setGoals(gear !== gearId || untouched
        ? defaultGoals(gear, level)
        : goals.flatMap((g) => {
            const best = bestTier(mods.find((m) => m.id === g.id)!, level);
            return best < 0 ? [] : [{ ...g, tier: Math.min(g.tier, best) }];
          }));
      setBench(fresh(baseFor(gear), level));
      setPast([]);
    },
    /** Puts the result of an orb on the bench. `names` is what it cost. */
    apply: (after: Item, names: string[], how = names.join(' + ')) => commit({
      ...bench,
      item: after,
      spent: pay(names),
      added: after.mods.filter((m) => !item.mods.some((n) => n.key === m.key)).map((m) => m.key),
      last: `${how}: ${changes(item, after)}.`,
      choices: [],
      rerolled: false,
    }),
    /** Shows the Well of Souls' three mods. A second look costs an omen. */
    openWell: (again: boolean) => commit({ ...bench, choices: revealOptions(item), rerolled: again, spent: again ? pay(['Omen of Abyssal Echoes']) : bench.spent }),
    undo: () => {
      setBench(past[past.length - 1]);
      setPast(past.slice(0, -1));
    },
    newItem: () => commit(fresh(item.base, item.level)),
    myItem: () => bench.mine && commit({ ...fresh(item.base, item.level), item: bench.mine, mine: bench.mine }),
    setMod: (mod: Mod, slot: number) => {
      /* A slot that only a yellow item has makes the item yellow, and any mod at all makes a white one blue. */
      const rarity = slot >= SLOTS.magic || item.rarity === 'rare' ? 'rare' : 'magic';
      setItem({ ...item, rarity, mods: [...item.mods, rollMod(mod, newGoal(mod, item.level).tier, { set: true })] });
    },
    setTier: (key: number, tier: number) => setItem({ ...item, mods: item.mods.map((m) => (m.key === key ? { ...m, tier } : m)) }),
    takeOff: (key: number) => {
      const rest = item.mods.filter((m) => m.key !== key);
      setItem({ ...item, rarity: rest.length ? item.rarity : 'normal', mods: rest });
    },
  };
}
type Benched = ReturnType<typeof useBench>;

/** Gear, item level and goals. */
export function BenchSetup({ bench: { item }, goals, setGoals, setUp }: Benched) {
  const { key: gearId, mods } = item.base;
  const options = addable(gearId, item.level, goals);
  return (
    <>
      <div className={styles.benchTop}>
        <GearPicker value={gearId} onChange={(gear) => setUp(gear, item.level)} needsOdds />
        <div className={styles.levels}>
          <span>Item level</span>
          <div className={base.seg} role="group" aria-label="Item level">
            {LEVELS.map((l) => <button key={l} type="button" aria-pressed={item.level === l} onClick={() => setUp(gearId, l)}>{l}</button>)}
          </div>
        </div>
      </div>
      <div className={styles.goalChips}>
        <span className={base.label}>Goals</span>
        {goals.map((goal) => {
          const mod = mods.find((m) => m.id === goal.id)!;
          const done = hasGoal(item, goal);
          return (
            <span key={goal.id} className={cn(styles.goalChip, done && styles.goalDone)}>
              <span>{done ? '✓ ' : ''}{mod.label}</span>
              <select
                value={goal.tier}
                aria-label={`Lowest tier for ${mod.label}`}
                title={rangeText(mod, goal.tier)}
                onChange={(e) => setGoals(goals.map((g) => (g.id === goal.id ? { ...g, tier: Number(e.target.value) } : g)))}
              >
                {tiersFor(mod, item.level).map((i) => <option key={i} value={i}>{tierOption(mod, i)}</option>)}
              </select>
              <button type="button" aria-label={`Remove ${mod.label}`} onClick={() => setGoals(goals.filter((g) => g.id !== goal.id))}>×</button>
            </span>
          );
        })}
        {options.length > 0 && (
          <select
            className={styles.goalAdd}
            value=""
            aria-label="Add a goal"
            onChange={(e) => setGoals([...goals, newGoal(options.find((m) => m.id === e.target.value)!, item.level)])}
          >
            <option value="" disabled>+ Add a goal</option>
            {SIDES.map(([side, group]) => (
              <optgroup key={side} label={`${group}es`}>
                {options.filter((m) => m.side === side).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </optgroup>
            ))}
          </select>
        )}
      </div>
    </>
  );
}

/** The item: its colour, its six slots, and the buttons that act on all of it. `nudge` lights up New item. */
export function ItemPanel({ nudge, ...b }: Benched & { nudge: boolean }) {
  const { bench, goals } = b;
  const { item } = bench;
  const { key: gearId, name } = item.base;
  const all = useMemo(() => gearMods(GEAR.find((g) => g.id === gearId)!), [gearId]);
  return (
    <div className={cn(styles.item, styles[item.rarity])}>
      <div className={styles.benchHead}>
        <span className={styles.itemName}>{COLOUR[item.rarity]} {name.charAt(0).toLowerCase() + name.slice(1)}</span>
        <button type="button" disabled={!b.canUndo} onClick={b.undo}>Undo</button>
        {bench.mine && bench.mine !== item && <button type="button" title="Back to the item you set" onClick={b.myItem}>My item</button>}
        <button type="button" className={cn(nudge && styles.nudge)} disabled={item.rarity === 'normal'} onClick={b.newItem}>New item</button>
      </div>
      <Slots item={item} goals={goals} added={bench.added} all={all} onSet={b.setMod} onTier={b.setTier} onRemove={b.takeOff} />
    </div>
  );
}

/** The suggested next step for the goals, with a button that does it. */
export function NextStep({ step, done, onDo }: { step: Suggestion; done: boolean; onDo: () => void }) {
  return (
    <div className={cn(styles.next, done && styles.nextDone)}>
      <p role="status"><span>{done ? 'Done' : 'Suggested'}</span> <b>{step.title}.</b> {step.why}</p>
      {step.does !== 'none' && <button type="button" className={cn(base.btn, base.pri)} onClick={onDo}>Do it</button>}
    </div>
  );
}

/** What this item has cost you so far. */
export function Used({ spent }: { spent: Record<string, number> }) {
  const used = Object.entries(spent);
  return (
    <div className={cn(styles.stat, styles.statUsed)}>
      <span>Used on this item</span>
      {used.length ? <div>{used.map(([orb, n]) => <em key={orb}>{orb.replace(/^Omen of /, '').replace(/Orb of | Orb$/, '')} ×{n}</em>)}</div> : <small>Nothing yet</small>}
    </div>
  );
}
