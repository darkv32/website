/* Finds the cheapest way to finish an item, for scripts/poe2-crafting-plans.ts and for goals that readers make on the page. The script explains how it works. */

import type { CraftOdds, Move as OddsMove, Spot } from './craft-sim';
import { fullBase } from './full-gear';
import { modsWithoutOdds, named, type BoneType, type Goal } from './goals';
import type { Mod, Side, Tier } from './pool';

/* ---------- prices in Divine Orbs, from poe2db's economy pages on 28 December 2026 ---------- */
const CHAOS = 1 / 24.7;
const EXALT = 1 / 365;
export const PRICE = {
  chaos: [CHAOS, 2.9 * CHAOS, 2.51], exalt: [EXALT, CHAOS / 2.51, 2.06], annul: 0.37, fracture: 65 * CHAOS,
  light: 15.5, whittling: 4.35, echoes: 2.16, double: 0.33 * CHAOS,
  annulSide: { P: 5.99, S: 4.8 }, erasure: { P: 5.52, S: 4.75 }, exaltSide: { P: 1.1 * CHAOS, S: 0.65 * CHAOS },
  necromancy: { P: 9.13 * CHAOS, S: 5.1 * CHAOS }, crystallisation: { P: 3.62 * CHAOS, S: 4.09 * CHAOS },
};
const BONES: Record<BoneType, [preserved: number, ancient: number]> = { collarbone: [3.21 * CHAOS, 57.4 * CHAOS], rib: [CHAOS / 2.74, 45.5 * CHAOS], jawbone: [CHAOS / 4.65, 5.52] };
const HYSTERIA = 15.3 * CHAOS;

export const GRADES = ['', 'Greater ', 'Perfect '];
export const MIN = [0, 35, 50];
export const ANCIENT_MIN = 40;
/** The Well shows three mods. One is taken to be a bone-only mod that isn't a goal, so two count, and five with Abyssal Echoes. */
export const LOOKS = { plain: 2, echoes: 5 };
export const SIDES: Side[] = ['P', 'S'];

export const other = (side: Side): Side => (side === 'P' ? 'S' : 'P');
/* ---------- the model ---------- */

type PerSide = Record<Side, number>;
/** `low` counts the junk mods with a lower level than every good one, which are the ones Whittling takes first, and `high` counts the other junk.
    `bone` says what kind of mod the bone left, and on which side. When that's junk, `low` and `high` don't count it. */
export interface State { second: boolean; good: PerSide; low: PerSide; high: PerSide; bone: '' | 'second' | `${'good' | 'low' | 'high'}${Side}` }
type Outcome = [chance: number, next: State | 'over'];
interface Action {
  name: string;
  kind: 'exalt' | 'chaos' | 'annul' | 'bone' | 'essence';
  grade: number;
  side?: Side;
  extra?: 'double' | 'whittling' | 'light' | 'echoes';
  cost: number;
  outcomes: Outcome[];
}
export interface Rules {
  /** What a new base costs, for starting over. */
  base: number;
  unlocked?: boolean;
  /** Start with three junk mods next to the locked one, and never strip them. */
  crowded?: boolean;
  /** Adds the mods without published odds as junk, each as common as the commonest mods on that gear. */
  fillGaps?: boolean;
}
/** Turns down moves a plan isn't allowed to make. `open` counts the empty slots on a side. */
export type Without = (a: Move, s: State, open: (side: Side) => number) => boolean;

const BONE_CODES = Object.fromEntries((['', 'second', 'goodP', 'goodS', 'lowP', 'lowS', 'highP', 'highS'] as const).map((bone, i) => [bone, i])) as Record<State['bone'], number>;
/** A situation as one number. Each count is at most 3, so it takes two bits. */
const codeOf = ({ second, good, low, high, bone }: State) =>
  (Number(second) << 15) | (good.P << 13) | (good.S << 11) | (low.P << 9) | (low.S << 7) | (high.P << 5) | (high.S << 3) | BONE_CODES[bone];
/** The same for people to read. */
export const keyOf = (s: State) => [Number(s.second), s.good.P, s.good.S, s.low.P, s.low.S, s.high.P, s.high.S, s.bone].join();
export const plus = (n: PerSide, side: Side, by: number) => ({ ...n, [side]: n[side] + by });
const NONE: PerSide = { P: 0, S: 0 };
export const EMPTY: State = { second: false, good: NONE, low: NONE, high: NONE, bone: '' };
const boneJunk = (s: State, side: Side) => (s.bone === `low${side}` || s.bone === `high${side}` ? 1 : 0);
const junkOn = (s: State, side: Side) => s.low[side] + s.high[side] + boneJunk(s, side);
export const junkIn = (s: State) => junkOn(s, 'P') + junkOn(s, 'S');
export const goodIn = (s: State) => s.good.P + s.good.S;

function model(goal: Goal, rules: Rules) {
  const base = fullBase(goal.gear);
  const lock = named(base, goal.lock[0]);
  const second = named(base, goal.second[0]);
  const highest = Math.max(...base.mods.flatMap((m) => m.tiers.map((t) => t.weight)));
  const pool = rules.fillGaps ? [...base.mods, ...modsWithoutOdds(goal.gear).map((m) => ({ ...m, tiers: m.tiers.map((t) => ({ ...t, weight: highest })) }))] : base.mods;
  const wants = { P: goal.P.map(([l, v]) => [named(base, l), v] as const), S: goal.S.map(([l, v]) => [named(base, l), v] as const) };

  const rollable = (m: Mod, min: number): Tier[] => {
    const allowed = m.tiers.filter((t) => t.level <= goal.level);
    const above = allowed.filter((t) => t.level >= min);
    return above.length ? above : allowed.slice(-1);
  };
  const weight = (m: Mod, min: number, from = 0) => rollable(m, min).filter((t) => t.level >= from).reduce((sum, t) => sum + t.weight, 0);

  /** Every set of `have` good mods the item could hold, and how likely it is. Common ones tend to land first, so the rare ones are what's left. */
  const held = (list: Array<{ all: number; good: number }>, have: number): Array<{ chance: number; all: number; good: number }> => {
    const total = list.reduce((sum, f) => sum + f.good, 0);
    if (!have || !total) return [{ chance: 1, all: 0, good: 0 }];
    return list.filter((f) => f.good).flatMap((f) => held(list.filter((x) => x !== f), have - 1).map((r) => ({ chance: (f.good / total) * r.chance, all: f.all + r.all, good: f.good + r.good })));
  };
  const known = new Map<number, { all: number; second: number; good: number }>();
  /** The weights on one side: everything, the second key mod, and good mods still missing. */
  const odds = (s: State, side: Side, min: number) => {
    const have = s.good[side];
    const key = ((min * 4 + have) * 2 + Number(s.second)) * 2 + Number(side === 'S');
    let found = known.get(key);
    if (!found) {
      const free = (m: Mod) => m.family !== lock.family && !(s.second && m.family === second.family);
      const families = wants[side].filter(([m]) => free(m)).map(([m, level]) => ({ all: weight(m, min), good: weight(m, min, level) }));
      const gone = held(families, have);
      const goodLeft = families.reduce((sum, f) => sum + f.good, 0);
      /* Most of the time goes on the sets that leave only a rare mod to find, so this averages how long each takes and not how likely each is. */
      const wait = gone.reduce((sum, g) => sum + g.chance / Math.max(goodLeft - g.good, 1e-9), 0);
      found = {
        all: pool.filter((m) => m.side === side && free(m)).reduce((sum, m) => sum + weight(m, min), 0) - gone.reduce((sum, g) => sum + g.chance * g.all, 0),
        second: !s.second && second.side === side ? weight(second, min, goal.second[1]) : 0,
        good: have < goal.need[side] ? 1 / wait : 0,
      };
      known.set(key, found);
    }
    return found;
  };
  /** How the levels of a group of mods are spread, as a chance of being above a given level. */
  const above = (tiers: Tier[]) => { const total = tiers.reduce((sum, t) => sum + t.weight, 0); return (level: number) => tiers.filter((t) => t.level > level).reduce((sum, t) => sum + t.weight, 0) / total; };
  const goodAbove = above(SIDES.flatMap((x) => wants[x].flatMap(([m, from]) => rollable(m, MIN[1]).filter((t) => t.level >= from))));
  const secondAbove = above(rollable(second, 0).filter((t) => t.level >= goal.second[1]));
  const lows = new Map<number, number>();
  /** How often a new junk mod has a lower level than every good mod it's next to. */
  const lowChance = (side: Side, min: number, s: State): number => {
    const key = ((min * 8 + goodIn(s)) * 2 + Number(s.second)) * 2 + Number(side === 'S');
    let found = lows.get(key);
    if (found === undefined) {
      const tiers = pool.filter((m) => m.side === side).flatMap((m) => rollable(m, min));
      const lowest = (level: number) => (s.second ? secondAbove(level) : 1) * goodAbove(level) ** goodIn(s);
      found = tiers.reduce((sum, t) => sum + t.weight * lowest(t.level), 0) / tiers.reduce((sum, t) => sum + t.weight, 0);
      lows.set(key, found);
    }
    return found;
  };

  const open = (s: State, side: Side) => 3 - (lock.side === side ? 1 : 0) - (second.side === side && s.second ? 1 : 0) - s.good[side] - junkOn(s, side);
  const then = (list: Outcome[], next: (s: State) => Outcome[]): Outcome[] =>
    list.flatMap(([p, s]) => (s === 'over' ? [[p, s] as Outcome] : next(s).map(([q, t]) => [p * q, t] as Outcome)));

  /* Most junk comes from Greater orbs or replaces theirs, so their odds stand in for how low a leftover junk mod is. */
  const typical = (s: State) => (lowChance('P', MIN[1], s) + lowChance('S', MIN[1], s)) / 2;
  /** A good mod came or went, so each junk mod may have stopped being lower than all the good ones, or started. */
  const settle = (before: State, after: State): Outcome[] => {
    const was = typical(before);
    const is = typical(after);
    const stays = was ? Math.min(1, is / was) : 0;
    const drops = was < 1 ? Math.max(0, (is - was) / (1 - was)) : 0;
    const flip = (list: Outcome[], chance: number, change: (s: State) => State): Outcome[] => (chance ? then(list, (s) => [[1 - chance, s], [chance, change(s)]]) : list);
    let list: Outcome[] = [[1, after]];
    for (const x of SIDES) {
      for (let i = 0; i < after.low[x]; i++) list = flip(list, 1 - stays, (s) => ({ ...s, low: plus(s.low, x, -1), high: plus(s.high, x, 1) }));
      for (let i = 0; i < after.high[x]; i++) list = flip(list, drops, (s) => ({ ...s, low: plus(s.low, x, 1), high: plus(s.high, x, -1) }));
      if (after.bone === `low${x}`) list = flip(list, 1 - stays, (s) => ({ ...s, bone: `high${x}` }));
      if (after.bone === `high${x}`) list = flip(list, drops, (s) => ({ ...s, bone: `low${x}` }));
    }
    return list;
  };
  const settled = (before: State, chance: number, after: State) => (chance ? settle(before, after).map(([p, next]) => [p * chance, next] as Outcome) : []);

  /* Many moves end by adding a mod to an item that another move also led to, so each answer is kept. */
  const added = new Map<number, Outcome[]>();
  const add = (s: State, min: number, only?: Side): Outcome[] => {
    const key = (codeOf(s) * 64 + min) * 3 + (only ? 1 + Number(only === 'S') : 0);
    let list = added.get(key);
    if (!list) added.set(key, list = addTo(s, min, only));
    return list;
  };
  const addTo = (s: State, min: number, only?: Side): Outcome[] => {
    const sides = SIDES.filter((x) => (!only || x === only) && open(s, x) > 0).map((x) => ({ x, ...odds(s, x, min) }));
    const total = sides.reduce((sum, r) => sum + r.all, 0);
    return sides.flatMap((r) => {
      const junk = (r.all - r.second - r.good) / total;
      const low = lowChance(r.x, min, s);
      return [
        ...settled(s, r.second / total, { ...s, second: true }),
        ...settled(s, r.good / total, { ...s, good: plus(s.good, r.x, 1) }),
        [junk * low, { ...s, low: plus(s.low, r.x, 1) }], [junk * (1 - low), { ...s, high: plus(s.high, r.x, 1) }],
      ];
    });
  };
  /** Everything a random removal could take, as [how many there are, the item without one]. */
  const remove = (s: State, only?: Side): Outcome[] => {
    const list: Outcome[] = [];
    for (const x of SIDES) {
      if (only && x !== only) continue;
      const boneGood = s.bone === `good${x}` ? 1 : 0;
      const lessGood = { ...s, good: plus(s.good, x, -1) };
      if (s.good[x]) list.push(...settled(s, s.good[x] - boneGood, lessGood), ...settled(s, boneGood, { ...lessGood, bone: '' }));
      list.push([s.low[x], { ...s, low: plus(s.low, x, -1) }], [s.high[x], { ...s, high: plus(s.high, x, -1) }], [boneJunk(s, x), { ...s, bone: '' }]);
      if (second.side === x && s.second) list.push(...settled(s, 1, { ...s, second: false, bone: s.bone === 'second' ? '' : s.bone }));
      if (lock.side === x && rules.unlocked) list.push([1, 'over']);
    }
    const total = list.reduce((sum, [n]) => sum + n, 0);
    return list.filter(([n]) => n > 0).map(([n, next]) => [n / total, next]);
  };
  const lowIn = (s: State) => s.low.P + s.low.S + (s.bone.startsWith('low') ? 1 : 0);
  const whittle = (s: State): Outcome[] => {
    const list: Outcome[] = SIDES.map((x) => [s.low[x] / lowIn(s), { ...s, low: plus(s.low, x, -1) }]);
    if (s.bone.startsWith('low')) list.push([1 / lowIn(s), { ...s, bone: '' }]);
    return list.filter(([p]) => p > 0);
  };
  const lightly = (s: State): Outcome[] => {
    if (s.bone === 'second') return settle(s, { ...s, second: false, bone: '' });
    return s.bone.startsWith('good') ? settle(s, { ...s, good: plus(s.good, s.bone.slice(-1) as Side, -1), bone: '' }) : [[1, { ...s, bone: '' }]];
  };
  const placeBone = (s: State, side: Side, min: number, looks: number): Outcome[] => {
    const r = odds(s, side, min);
    const isSecond = 1 - (1 - r.second / r.all) ** looks;
    const isAny = 1 - (1 - (r.second + r.good) / r.all) ** looks;
    const low = lowChance(side, min, s);
    return [
      ...settled(s, isSecond, { ...s, second: true, bone: 'second' }),
      ...settled(s, isAny - isSecond, { ...s, good: plus(s.good, side, 1), bone: `good${side}` }),
      [(1 - isAny) * low, { ...s, bone: `low${side}` }], [(1 - isAny) * (1 - low), { ...s, bone: `high${side}` }],
    ];
  };

  const actions = (s: State): Action[] => {
    const list: Action[] = [];
    const gaps = { P: open(s, 'P'), S: open(s, 'S') };
    const both = gaps.P > 0 && gaps.S > 0;
    const put = (a: Action) => { if (a.outcomes.some(([p]) => p > 0)) list.push({ ...a, outcomes: a.outcomes.filter(([p]) => p > 0) }); };

    GRADES.forEach((label, grade) => {
      const min = MIN[grade];
      const orb = { kind: 'exalt' as const, grade };
      for (const side of [undefined, ...SIDES]) {
        if (side ? !gaps[side] : !both) continue;
        const omen = side && both ? PRICE.exaltSide[side] : 0;
        const where = side ? ` ${side}` : '';
        put({ ...orb, name: `${label}Exalted${where}`, side, cost: PRICE.exalt[grade] + omen, outcomes: add(s, min, side) });
        if ((side ? gaps[side] : gaps.P + gaps.S) > 1) put({ ...orb, name: `${label}Exalted x2${where}`, side, extra: 'double', cost: PRICE.exalt[grade] + omen + PRICE.double, outcomes: then(add(s, min, side), (t) => add(t, min, side)) });
      }
      for (const side of [undefined, ...SIDES]) {
        put({ kind: 'chaos', grade, side, name: `${label}Chaos${side ? ` + Erasure ${side}` : ''}`, cost: PRICE.chaos[grade] + (side ? PRICE.erasure[side] : 0), outcomes: then(remove(s, side), (t) => add(t, min)) });
      }
      if (lowIn(s)) put({ kind: 'chaos', grade, extra: 'whittling', name: `${label}Chaos + Whittling`, cost: PRICE.chaos[grade] + PRICE.whittling, outcomes: then(whittle(s), (t) => add(t, min)) });
    });
    if (!rules.crowded) {
      for (const side of [undefined, ...SIDES]) put({ kind: 'annul', grade: 0, side, name: `Annulment${side ? ` ${side}` : ''}`, cost: PRICE.annul + (side ? PRICE.annulSide[side] : 0), outcomes: remove(s, side) });
    }
    if (s.bone) put({ kind: 'annul', grade: 0, extra: 'light', name: 'Annulment + Light', cost: PRICE.annul + PRICE.light, outcomes: lightly(s) });
    else for (const side of SIDES) if (gaps[side]) for (const ancient of [0, 1]) for (const extra of [undefined, 'echoes' as const]) {
      put({
        kind: 'bone', grade: ancient, side, extra, name: `${ancient ? 'Ancient' : 'Preserved'} bone ${side}${extra ? ' + Echoes' : ''}`,
        cost: BONES[goal.bone][ancient] + (extra ? PRICE.echoes : 0) + (both ? PRICE.necromancy[side] : 0),
        outcomes: placeBone(s, side, ancient ? ANCIENT_MIN : 0, extra ? LOOKS.echoes : LOOKS.plain),
      });
    }
    if (goal.essence && !s.second) for (const side of gaps[second.side] ? SIDES : [second.side]) {
      put({ kind: 'essence', grade: 0, side, name: `Essence, removes ${side}`, cost: HYSTERIA + (gaps[second.side] ? PRICE.crystallisation[side] : 0), outcomes: then(remove(s, side), (t) => settle(t, { ...t, second: true })) });
    }
    return list;
  };

  const start: State = { ...EMPTY, low: rules.crowded ? plus({ P: 1, S: 1 }, other(lock.side), 1) : plus(NONE, other(lock.side), 1) };
  const done = (s: State) => s.second && SIDES.every((x) => s.good[x] >= goal.need[x]);
  return { base, lock, second, start, done, actions, open };
}

/* ---------- the solver ---------- */

export type Move = Pick<Action, 'kind' | 'grade' | 'side' | 'extra' | 'cost' | 'name'> & { to: Array<[state: number, chance: number]>; fixed: number };
export const START_OVER = 'Start over';

/** Every situation a craft can get into, and every move from it. */
export function mapOut(goal: Goal, rules: Rules) {
  const m = model(goal, rules);
  const states: State[] = [m.start];
  const index = new Map([[codeOf(m.start), 0]]);
  const moves: Move[][] = [];
  for (let i = 0; i < states.length; i++) {
    moves[i] = m.actions(states[i]).map(({ outcomes, ...a }) => {
      const to = new Map<number, number>();
      let fixed = a.cost;
      for (const [p, next] of outcomes) {
        if (next !== 'over' && m.done(next)) { to.set(-1, (to.get(-1) ?? 0) + p); continue; }
        if (next === 'over') fixed += p * rules.base;
        const key = codeOf(next === 'over' ? m.start : next);
        if (!index.has(key)) { index.set(key, states.length); states.push(next as State); }
        const at = index.get(key)!;
        to.set(at, (to.get(at) ?? 0) + p);
      }
      return { ...a, to: [...to], fixed };
    });
    moves[i].push({ name: START_OVER, kind: 'annul', grade: 0, cost: rules.base, fixed: rules.base, to: [[0, 1]] });
  }
  return { ...m, states, index, moves };
}
export type Mapped = ReturnType<typeof mapOut>;

/** Prices every state by trying the cheapest move over and over, which gets close quickly and exact slowly. This is most of the work, so the moves are packed into plain number lists first. */
function roughPrices(moves: Move[][], value: Float64Array) {
  const list = moves.flat();
  const moveFrom = new Int32Array(moves.length + 1);
  const wayFrom = new Int32Array(list.length + 1);
  const fixed = new Float64Array(list.length);
  const leaves = new Float64Array(list.length);
  const next: number[] = [];
  const chance: number[] = [];
  let m = 0;
  moves.forEach((of, i) => {
    for (const a of of) {
      let stay = 0;
      for (const [t, p] of a.to) if (t === i) stay += p; else if (t >= 0) { next.push(t); chance.push(p); }
      fixed[m] = a.fixed;
      leaves[m] = stay > 1 - 1e-9 ? 0 : 1 - stay;
      wayFrom[++m] = next.length;
    }
    moveFrom[i + 1] = m;
  });
  const to = Int32Array.from(next);
  const odds = Float64Array.from(chance);
  for (let sweep = 0; sweep < 250; sweep++) for (let i = 0; i < moves.length; i++) {
    let low = Infinity;
    for (let a = moveFrom[i]; a < moveFrom[i + 1]; a++) {
      if (!leaves[a]) continue;
      let cost = fixed[a];
      for (let w = wayFrom[a]; w < wayFrom[a + 1]; w++) cost += odds[w] * value[to[w]];
      cost /= leaves[a];
      if (cost < low) low = cost;
    }
    value[i] = low;
  }
}

/** Policy iteration: price a plan exactly, improve every step that can be, and repeat until none can. Starting from a plan that's nearly right saves most of the work and ends in the same place. */
export function solve(map: Mapped, without?: Without, from?: Move[]) {
  const { states, index } = map;
  const moves = without ? map.moves.map((list, i) => list.filter((a) => a.name === START_OVER || !without(a, states[i], (side) => map.open(states[i], side)))) : map.moves;
  const n = states.length;
  const plan = new Int32Array(n);

  const value = new Float64Array(n);
  const priceOf = (a: Move, i: number) => {
    let stay = 0;
    let cost = a.fixed;
    for (const [t, p] of a.to) if (t === i) stay += p; else if (t >= 0) cost += p * value[t];
    return stay > 1 - 1e-9 ? Infinity : cost / (1 - stay);
  };
  const cheapest = (i: number) => { let best = 0; let low = Infinity; moves[i].forEach((a, j) => { const c = priceOf(a, i); if (c < low) { low = c; best = j; } }); return { best, low }; };
  /* With no plan to start from, rough prices give one that's close. */
  if (!from) {
    roughPrices(moves, value);
    from = moves.map((list, i) => list[cheapest(i).best]);
  }

  /* The first plan has to be one that can finish. Moves from the earlier plan stay if they lead there, and the rest go to whichever state is closest to done. */
  const steps = new Float64Array(n).fill(Infinity);
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < n; i++) moves[i].forEach((a, j) => {
      if (a !== from[i]) return;
      const d = 1 + Math.min(...a.to.map(([t]) => (t < 0 ? 0 : steps[t])));
      if (d < steps[i]) { steps[i] = d; plan[i] = j; changed = true; }
    });
  }
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < n; i++) if (steps[i] === Infinity) {
      const j = moves[i].findIndex((a) => a.to.some(([t]) => t < 0 || steps[t] < Infinity));
      if (j >= 0) { plan[i] = j; steps[i] = 0; changed = true; }
    }
  }
  if (steps[0] === Infinity) return null;

  for (let round = 0; ; round++) {
    if (round === 200) throw new Error('The plan never settled');
    const rows = moves.map((list, i) => {
      const row = new Float64Array(n + 1);
      row[i] = 1;
      for (const [t, p] of list[plan[i]].to) if (t >= 0) row[t] -= p;
      row[n] = list[plan[i]].fixed;
      return row;
    });
    for (let c = n - 1; c >= 0; c--) {
      const pivot = rows[c];
      const used: number[] = [];
      for (let z = 0; z < c; z++) if (pivot[z]) used.push(z);
      for (let r = 0; r < c; r++) {
        const f = rows[r][c] / pivot[c];
        if (f) { const row = rows[r]; for (const z of used) row[z] -= f * pivot[z]; row[n] -= f * pivot[n]; }
      }
    }
    for (let r = 0; r < n; r++) {
      let v = rows[r][n];
      for (let z = 0; z < r; z++) if (rows[r][z]) v -= rows[r][z] * value[z];
      value[r] = v / rows[r][r];
    }
    let better = false;
    moves.forEach((list, i) => {
      let low = priceOf(list[plan[i]], i) - 1e-7;
      list.forEach((a, j) => { const c = priceOf(a, i); if (c < low) { low = c; plan[i] = j; better = true; } });
    });
    if (!better) break;
  }
  return { ...map, cost: value[0], costFrom: (s: State) => value[index.get(codeOf(s))!], plan: moves.map((list, i) => list[plan[i]]), moveFor: (s: State) => { const i = index.get(codeOf(s)); return i === undefined ? undefined : moves[i][plan[i]]; } };
}
export type Solved = NonNullable<ReturnType<typeof solve>>;

/* ---------- the odds, for playing crafts on the page ---------- */

/** One move in the game's words: the orb, and the omens to turn on first. Side omens are only needed while both sides have room. */
function inGame(a: Move, goal: Goal, both: boolean): [orb: string, omens: string[]] {
  const side = a.side === 'P' ? 'Sinistral' : 'Dextral';
  const grade = GRADES[a.grade];
  if (a.name === START_OVER) return ['New locked base', []];
  if (a.kind === 'exalt') return [`${grade}Exalted Orb`, [...(a.extra ? ['Greater Exaltation'] : []), ...(a.side && both ? [`${side} Exaltation`] : [])]];
  if (a.kind === 'chaos') return [`${grade}Chaos Orb`, a.extra ? ['Whittling'] : a.side ? [`${side} Erasure`] : []];
  if (a.kind === 'annul') return ['Orb of Annulment', a.extra ? ['Light'] : a.side ? [`${side} Annulment`] : []];
  if (a.kind === 'essence') return ['Essence of Hysteria', a.cost > HYSTERIA ? [`${side} Crystallisation`] : []];
  return [`${a.grade ? 'Ancient' : 'Preserved'} ${goal.bone}`, [...(a.extra ? ['Abyssal Echoes'] : []), ...(both ? [`${side} Necromancy`] : [])]];
}

/** What starting over with another locked base is taken to cost. */
export const LOCKED = 40;

/** The best plan as a list of situations, each with its move and where that can lead, and what the moves do at each spot on the page's diagram. */
export function oddsFor(goal: Goal): CraftOdds {
  const best = solve(mapOut(goal, { base: LOCKED }));
  if (!best) throw new Error('No plan can reach this goal');
  const spotOf = (i: number) => (i < 0 ? 6 : best.states[i].second ? 2 + goodIn(best.states[i]) : 1);

  /* How often an average craft is in each situation. Each one's count is what flows into it from the others, plus one for the start, so it's a set of equations. */
  const reached = [0];
  const place = new Map([[0, 0]]);
  for (const i of reached) for (const [t, p] of best.plan[i].to) if (t >= 0 && p > 0 && !place.has(t)) { place.set(t, reached.length); reached.push(t); }
  const size = reached.length;
  const rows = reached.map((_, r) => { const row = new Float64Array(size + 1); row[r] = 1; return row; });
  rows[0][size] = 1;
  reached.forEach((i, from) => { for (const [t, p] of best.plan[i].to) if (t >= 0 && p > 0) rows[place.get(t)!][from] -= p; });
  for (let c = 0; c < size; c++) for (let r = c + 1; r < size; r++) {
    const f = rows[r][c] / rows[c][c];
    if (f) for (let z = c; z <= size; z++) rows[r][z] -= f * rows[c][z];
  }
  const visits = new Float64Array(best.states.length);
  for (let r = size - 1; r >= 0; r--) {
    let v = rows[r][size];
    for (let z = r + 1; z < size; z++) v -= rows[r][z] * visits[reached[z]];
    visits[reached[r]] = v / rows[r][r];
  }

  /* Situations that fewer than 1 in 50,000 crafts get into are left out, and the rest of the odds scaled up to fill the gap. */
  const kept = [...best.states.keys()].filter((i) => visits[i] > 2e-5).sort((a, b) => a - b);
  const at = new Map(kept.map((i, n) => [i, n]));
  const moves: OddsMove[] = [];
  const known = new Map<string, number>();
  const states = kept.map((i) => {
    const a = best.plan[i];
    const s = best.states[i];
    const [orb, omens] = inGame(a, goal, best.open(s, 'P') > 0 && best.open(s, 'S') > 0);
    const key = [orb, ...omens].join();
    if (!known.has(key)) { known.set(key, moves.length); moves.push({ orb, omens, cost: Number(a.cost.toFixed(4)) }); }
    const to = a.to.filter(([t, p]) => p > 0 && (t < 0 || at.has(t)));
    const total = to.reduce((sum, [, p]) => sum + p, 0);
    return [spotOf(i), known.get(key)!, ...to.flatMap(([t, p]) => [t < 0 ? -1 : at.get(t)!, Number((p / total).toPrecision(4))])];
  });

  const spots = [1, 2, 3, 4, 5].map((spot): Spot => {
    const here = kept.filter((i) => spotOf(i) === spot);
    const uses = here.reduce((sum, i) => sum + visits[i], 0);
    const cost = here.reduce((sum, i) => sum + visits[i] * best.plan[i].cost, 0);
    const tally = () => ({ uses: 0, to: Array<number>(6).fill(0) });
    const all = tally();
    const each = new Map<number, ReturnType<typeof tally>>();
    for (const i of here) {
      const move = states[at.get(i)!][1];
      if (!each.has(move)) each.set(move, tally());
      for (const t of [all, each.get(move)!]) {
        t.uses += visits[i];
        for (const [next, p] of best.plan[i].to) t.to[spotOf(next) - 1] += visits[i] * p;
      }
    }
    const share = (t: ReturnType<typeof tally>) => t.to.map((n) => Number((t.uses ? n / t.uses : 0).toPrecision(3)));
    return {
      uses: Number(uses.toPrecision(3)), cost: Number(cost.toPrecision(3)), to: share(all),
      moves: [...each].sort((a, b) => b[1].uses - a[1].uses).map(([move, t]) => ({ move, share: Number((t.uses / uses).toPrecision(3)), to: share(t) })).filter((m) => m.share >= 0.03),
    };
  });
  return { average: { moves: Number(visits.reduce((sum, n) => sum + n, 0).toPrecision(4)), cost: Number(best.cost.toPrecision(4)) }, moves, states, spots };
}
