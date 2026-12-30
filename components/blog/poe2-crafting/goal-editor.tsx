import type { CraftOdds } from './craft-sim';
import { fullBase } from './full-gear';
import { finish, goalFor, ITEM_LEVEL, named, want, type Goal, type Want } from './goals';
import type { Level } from './plans';
import type { Mod, Side } from './pool';
import styles from './crafting.module.css';

/* Lets readers pick the mods they're after. Loaded separately, because it needs every mod's tiers. */

export { goalFor };

const SIDES: Side[] = ['P', 'S'];
const NAME = { P: ['prefix', 'prefixes'], S: ['suffix', 'suffixes'] };

/** How high a mod has to roll to count, the way players write it. */
function atLeast(mod: Mod, level: number): string {
  const tier = mod.tiers.findIndex((t) => t.level === level);
  const { ranges } = mod.tiers[tier];
  if (mod.label.endsWith('skill levels')) return `+${ranges[0][0]}`;
  return ranges.length > 1 ? `T${mod.tiers.length - tier}+` : `${ranges[0][0]}${mod.text.includes('#%') ? '%' : ''}+`;
}
const plain = (label: string) => label.replace(/ \((prefix|suffix)\)/, '');

/** The goal with some of it changed: mods that clash with the new key mods are dropped, and the number still needed on each side is worked out again. */
function changed(goal: Goal, change: Partial<Pick<Goal, 'lock' | 'second' | 'P' | 'S'>>): Goal {
  const next = { ...goal, ...change };
  const base = fullBase(goal.gear);
  const keys = [next.lock, next.second].map(([label]) => named(base, label));
  const fits = ([label]: Want) => !keys.some((k) => k.family === named(base, label).family);
  const lists = { P: next.P.filter(fits), S: next.S.filter(fits) };
  const need = (side: Side) => 3 - keys.filter((k) => k.side === side).length;
  /* `finish` turns down a list that's too short, but the reader may be halfway through changing it. */
  return SIDES.every((side) => lists[side].length >= need(side)) ? finish({ ...next, ...lists }) : { ...next, ...lists, need: { P: need('P'), S: need('S') }, essence: false };
}

/** What the reader still has to pick, or nothing when the goal is ready. */
export function missing(goal: Goal): string {
  const parts = SIDES.flatMap((side) => {
    const n = goal.need[side] - goal[side].length;
    return n > 0 ? [`${n} more ${NAME[side][Number(n > 1)]}`] : [];
  });
  return parts.length ? `Pick at least ${parts.join(' and ')}.` : '';
}

const solved = new Map<string, CraftOdds>();
/** Works out a goal in the background. Returns a way to give up on it. */
export function solveGoal(goal: Goal, done: (odds: CraftOdds | null) => void): () => void {
  const key = JSON.stringify(goal);
  const known = solved.get(key);
  if (known) { done(known); return () => {}; }
  const worker = new Worker(new URL('./solve-worker.ts', import.meta.url), { type: 'module' });
  const finished = (odds: CraftOdds | null) => { worker.terminate(); if (odds) solved.set(key, odds); done(odds); };
  worker.onmessage = ({ data }: MessageEvent<{ odds?: CraftOdds }>) => finished(data.odds ?? null);
  worker.onerror = () => finished(null);
  worker.postMessage(goal);
  return () => worker.terminate();
}

interface Props { goal: Goal; level: Level; onChange: (goal: Goal) => void }

/** The four parts of a goal: the locked mod, the second key mod, and which other prefixes and suffixes count. */
export function GoalEditor({ goal, level, onChange }: Props) {
  const base = fullBase(goal.gear);
  const lock = named(base, goal.lock[0]);
  const second = named(base, goal.second[0]);
  const set = (change: Parameters<typeof changed>[1]) => onChange(changed(goal, change));

  /** Every mod that could be one of the key mods. Picking the other key mod swaps the two. */
  const keyOptions = (rival: Mod) => SIDES.map((side) => (
    <optgroup key={side} label={side === 'P' ? 'Prefixes' : 'Suffixes'}>
      {base.mods.filter((m) => m.side === side && (m === rival || m.family !== rival.family)).map((m) => <option key={m.id} value={m.label}>{plain(m.label)}</option>)}
    </optgroup>
  ));
  const pickLock = (label: string) => set(label === second.label ? { lock: goal.second, second: goal.lock } : { lock: want(base, label, level) });
  const pickSecond = (label: string) => set(label === lock.label ? { lock: goal.second, second: goal.lock } : { second: want(base, label, level) });

  const others = (side: Side) => {
    const list = goal[side];
    const need = goal.need[side];
    const taken = [lock.family, second.family, ...list.map(([label]) => named(base, label).family)];
    const free = base.mods.filter((m) => m.side === side && !taken.includes(m.family));
    const [one, many] = NAME[side];
    return (
      <div className={styles.planCard} role="group" aria-label={`Other ${many}`}>
        <span>{list.length < need ? `Pick ${need} ${NAME[side][Number(need > 1)]}` : need < list.length ? `Any ${need} of these ${many}` : need === 1 ? `This ${one}` : `These ${need} ${many}`}</span>
        <div className={styles.goalMods}>
          {list.map((w) => {
            const m = named(base, w[0]);
            const name = `${plain(m.label)} ${atLeast(m, w[1])}`;
            return <button key={m.id} type="button" aria-label={`Remove ${name}`} onClick={() => set({ [side]: list.filter((x) => x !== w) })}>{name}<i aria-hidden="true">×</i></button>;
          })}
          {free.length > 0 && (
            <select aria-label={`Add a ${one}`} value="" onChange={(e) => set({ [side]: [...list, want(base, e.target.value, level)] })}>
              <option value="" disabled>+ Add a {one}</option>
              {free.map((m) => <option key={m.id} value={m.label}>{plain(m.label)}</option>)}
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={styles.planGrid}>
      <div className={styles.planCard}>
        <span>Start with this {NAME[lock.side][0]} locked</span>
        <div className={styles.goalKey}><select aria-label="Locked mod" value={lock.label} onChange={(e) => pickLock(e.target.value)}>{keyOptions(second)}</select></div>
      </div>
      <div className={styles.planCard}>
        <span>Then roll this {NAME[second.side][0]}</span>
        <div className={styles.goalKey}>
          <select aria-label="Second key mod" value={second.label} onChange={(e) => pickSecond(e.target.value)}>{keyOptions(lock)}</select>
          <select aria-label="How high it has to roll" value={goal.second[1]} onChange={(e) => set({ second: [second.label, Number(e.target.value)] })}>
            {second.tiers.filter((t) => t.level <= ITEM_LEVEL).reverse().map((t) => <option key={t.level} value={t.level}>{atLeast(second, t.level)}</option>)}
          </select>
        </div>
      </div>
      {others('P')}
      {others('S')}
    </div>
  );
}
