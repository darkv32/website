/* Works out the cheapest way to finish a Path of Exile 2 item, for the third crafting post:  bun scripts/poe2-crafting-plans.ts

   An item is reduced to what matters for the next decision: which key mods it has, how many good and junk mods sit on each side, and
   whether its desecrated slot is used. Every orb, omen, bone and essence is an action with a price and real odds from the bench's mod
   lists. Solving that gives the cheapest plan. Solving it again with one tool or one order taken away shows what that step is worth.
   It then plays each plan on real items with the bench's own odds, to check the shortcut above didn't bend the answer.

   The solver itself is components/blog/poe2-crafting/solver.ts, and the goals are in goals.ts next to it. Gear where the mods without published odds could change the cost too much is left out.

   Writes plan-results.json, side-results.json and craft-recording.json (one craft, for the animation) in components/blog/poe2-crafting, and
   each plan's odds in its odds folder, which the page plays crafts from. Prices are typed in below and go stale fast.
   All of it takes about five minutes. Add the start of a gear name (… plans.ts helmets) to redo only that gear and keep the other results,
   or "odds" (… plans.ts odds) to redo only the odds folder, for the gear already in plan-results.json. */

import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { addRandom, candidates, chanceOf, lowestLevel, modText, openSlots, removeRandom, rollMod, tierNumber, withMod, without, type Item, type RolledMod } from '../components/blog/poe2-crafting/engine';
import { fullBase } from '../components/blog/poe2-crafting/full-gear';
import { GEAR } from '../components/blog/poe2-crafting/gear';
import type { Mod, Side, Tier } from '../components/blog/poe2-crafting/pool';
import type { CraftOdds } from '../components/blog/poe2-crafting/craft-sim';
import { cheapPlan, GEAR_WITH_GOALS, goalFor, modsWithoutOdds, named, rearranged, type Goal, type Want } from '../components/blog/poe2-crafting/goals';
import type { Level } from '../components/blog/poe2-crafting/plans';
import { ANCIENT_MIN, EMPTY, goodIn, GRADES, junkIn, keyOf, LOCKED, LOOKS, mapOut, MIN, oddsFor, other, plus, PRICE, SIDES, solve, START_OVER, type Mapped, type Move, type Rules, type Solved, type State, type Without } from '../components/blog/poe2-crafting/solver';

/* ---------- playing a plan on real items ---------- */

/** The same plan on another map of the same craft, for solving it with something changed. */
const planOn = (map: Mapped, best: Solved): Move[] => map.states.map((s, i) => {
  const name = best.moveFor(s)?.name;
  return map.moves[i].find((a) => a.name === name) ?? map.moves[i][0];
});

/** What one move uses up, the way you'd put it on a shopping list. */
function itemsIn(a: Move, goal: Goal, omenNeeded: boolean): string[] {
  const grade = GRADES[a.grade];
  const removal = { P: 'Omen of Sinistral ', S: 'Omen of Dextral ' };
  if (a.name === START_OVER) return ['New locked base'];
  if (a.kind === 'exalt') return [`${grade}Exalted Orb`, ...(a.extra ? ['Omen of Greater Exaltation'] : []), ...(a.side && omenNeeded ? ['Omen of Sinistral or Dextral Exaltation'] : [])];
  if (a.kind === 'chaos') return [`${grade}Chaos Orb`, ...(a.extra ? ['Omen of Whittling'] : a.side ? [`${removal[a.side]}Erasure`] : [])];
  if (a.kind === 'annul') return ['Orb of Annulment', ...(a.extra ? ['Omen of Light'] : a.side ? [`${removal[a.side]}Annulment`] : [])];
  if (a.kind === 'essence') return ['Essence of Hysteria'];
  return [`${a.grade ? 'Ancient' : 'Preserved'} ${goal.bone}`, ...(a.extra ? ['Omen of Abyssal Echoes'] : [])];
}

/** The engine's list of what can land next, kept so that rolling the same situation again is quick. */
const pools = new Map<string, { list: ReturnType<typeof candidates>; total: number }>();
function roll(item: Item, { side, min = 0 }: { side?: Side; min?: number } = {}): Item {
  const key = [item.base.key, item.level, side, min, ...item.mods.map((m) => m.mod.id).sort()].join();
  let pool = pools.get(key);
  if (!pool) {
    const list = candidates(item, { side, min });
    pool = { list, total: list.reduce((sum, c) => sum + c.weight, 0) };
    if (pools.size > 200_000) pools.clear();
    pools.set(key, pool);
  }
  let at = Math.random() * pool.total;
  const { mod, tier } = pool.list.find((c) => (at -= c.weight) < 0) ?? pool.list.at(-1)!;
  return withMod(item, rollMod(mod, tier));
}

/** Real items for a goal: how the plan sees one, and what each move does to it. */
function table(goal: Goal, plan: Solved) {
  const { base, lock, second } = plan;
  const levelOf = (m: RolledMod) => m.mod.tiers[m.tier].level;
  const kind = (m: RolledMod) => (m.mod.id === second.id && levelOf(m) >= goal.second[1] ? 'second' : goal[m.mod.side].some(([l, v]) => l === m.mod.label && levelOf(m) >= v) ? 'good' : 'junk');
  const read = (item: Item): State => {
    let s = EMPTY;
    const junk: RolledMod[] = [];
    let lowestGood = Infinity;
    for (const m of item.mods.filter((x) => !x.fractured)) {
      const { side } = m.mod;
      const k = kind(m);
      if (k === 'junk' || (k === 'good' && s.good[side] >= goal.need[side])) { junk.push(m); continue; }
      lowestGood = Math.min(lowestGood, levelOf(m));
      s = k === 'second' ? { ...s, second: true } : { ...s, good: plus(s.good, side, 1) };
      if (m.desecrated) s = { ...s, bone: k === 'second' ? k : `good${side}` };
    }
    for (const m of junk) {
      const where = levelOf(m) < lowestGood ? 'low' : 'high';
      s = m.desecrated ? { ...s, bone: `${where}${m.mod.side}` } : { ...s, [where]: plus(s[where], m.mod.side, 1) };
    }
    return s;
  };
  const topTier = lock.tiers.filter((t) => t.level <= goal.level).length - 1;
  const fresh = (): Item => {
    for (;;) {
      const item = roll({ base, level: goal.level, rarity: 'rare', mods: [rollMod(lock, topTier, { fractured: true })] }, { side: other(lock.side) });
      if (kind(item.mods[1]) === 'junk') return item;
    }
  };
  /** The usable mods the Well of Souls offers for a bone. */
  const look = (item: Item, a: Move) => Array.from({ length: a.extra ? LOOKS.echoes : LOOKS.plain }, () => roll(item, { side: a.side, min: a.grade ? ANCIENT_MIN : 0 }).mods.at(-1)!);
  const craft = (item: Item, a: Move, looks = a.kind === 'bone' ? look(item, a) : []): Item => {
    const limits = { side: a.side, min: MIN[a.grade] };
    if (a.kind === 'exalt') return a.extra === 'double' ? roll(roll(item, limits), limits) : roll(item, limits);
    if (a.kind === 'annul') return a.extra === 'light' ? without(item, item.mods.find((m) => m.desecrated)!) : removeRandom(item, a.side);
    if (a.kind === 'chaos') return roll(a.extra === 'whittling' ? without(item, lowestLevel(item)!) : removeRandom(item, a.side), { min: limits.min });
    if (a.kind === 'essence') {
      const left = removeRandom(item, a.side);
      return withMod({ ...left, mods: left.mods.filter((m) => m.mod.family !== second.family) }, rollMod(second, second.tiers.findIndex((t) => t.level === goal.second[1]), { crafted: true }));
    }
    const chosen = looks.find((m) => kind(m) === 'second') ?? looks.find((m) => kind(m) === 'good') ?? looks[0];
    return withMod(item, { ...chosen, desecrated: true });
  };
  return { topTier, kind, read, fresh, look, craft };
}

function play(goal: Goal, plan: Solved, runs: number) {
  const { read, fresh, craft } = table(goal, plan);
  const used: Record<string, number> = {};
  const costs = Array.from({ length: runs }, () => {
    let item = fresh();
    let spent = 0;
    for (;;) {
      const s = read(item);
      if (plan.done(s)) return spent;
      const a = plan.moveFor(s);
      if (!a) throw new Error(`No plan for ${keyOf(s)}`);
      spent += a.cost;
      for (const name of itemsIn(a, goal, openSlots(item, 'P') > 0 && openSlots(item, 'S') > 0)) used[name] = (used[name] ?? 0) + 1;
      item = a.name === START_OVER ? fresh() : craft(item, a);
    }
  }).sort((a, b) => a - b);
  const average = costs.reduce((sum, c) => sum + c, 0) / runs;
  const spread = Math.sqrt(costs.reduce((sum, c) => sum + (c - average) ** 2, 0) / runs);
  return { average, error: (1.96 * spread) / Math.sqrt(runs), median: costs[runs >> 1], unlucky: costs[Math.floor(runs * 0.9)], used: Object.entries(used).map(([name, n]) => [name, n / runs] as const).sort((a, b) => b[1] - a[1]) };
}

/* ---------- what each step is worth ---------- */

/** Gear is left out when its mods without odds could make a craft cost more than this many times as much. */
const MOST_OFF = 1.1;
const removalOmen = (a: Move) => a.extra === 'whittling' || a.extra === 'light' || ((a.kind === 'chaos' || a.kind === 'annul') && a.side !== undefined);
const CHANGES = {
  prefixesFirst: (a, s, open) => (a.kind === 'exalt' || a.kind === 'bone') && a.side !== 'P' && open('P') > 0,
  suffixesFirst: (a, s, open) => (a.kind === 'exalt' || a.kind === 'bone') && a.side !== 'S' && open('S') > 0,
  boneFirst: (a, s) => a.kind === 'exalt' && !s.bone,
  noGreater: (a) => a.grade === 1 && (a.kind === 'exalt' || a.kind === 'chaos'),
  noPerfect: (a) => a.grade === 2,
  noSideExalts: (a, s, open) => a.kind === 'exalt' && a.side !== undefined && open(other(a.side)) > 0,
  noBone: (a) => a.kind === 'bone',
  noRemovalOmens: removalOmen,
  /* When a good mod lands before the second key mod, roll over it like any other. */
  ignoreEarly: (a, s) => !s.second && goodIn(s) === 1 && junkIn(s) === 0 && !(a.kind === 'chaos' && !a.side && !a.extra && a.grade === 0),
} satisfies Record<string, Without>;

const round = (n: number) => Number(n.toFixed(n < 10 ? 1 : 0));
const priceFor = (goal: Goal, rules: Partial<Rules> = {}, like?: Solved) => {
  const map = mapOut(goal, { base: LOCKED, ...rules });
  return solve(map, undefined, like && planOn(map, like))?.cost ?? null;
};

/** Locking your own: buy a base at `base`, take it to four mods, and fracture at 1 in 4. The three cheap mods cost next to nothing. */
const ownLock = (base: number) => 4 * (base + PRICE.fracture + 3 * PRICE.exalt[1]);

/* ---------- one pass on a blue base, with no repairs ---------- */

/** How many of the six mods end up useful, on average, for each way of spending one pass. */
function cheap(goal: Goal, runs: number) {
  const base = fullBase(goal.gear);
  const plan = cheapPlan(goal.gear);
  const start = named(base, plan.blue);
  const essence = base.essences.find((e) => e.name === plan.essence);
  const given = base.mods.find((m) => m.id === essence?.mod);
  const wants = [goal.lock, goal.second, ...goal.P, ...goal.S];
  const useful = (m: RolledMod) => wants.some(([l, v]) => l === m.mod.label && m.mod.tiers[m.tier].level >= v);
  const blue = () => roll({ base, level: goal.level, rarity: 'magic', mods: [rollMod(start, start.tiers.filter((t) => t.level <= goal.level).length - 1)] }, { side: other(start.side) });
  const yellow = (item: Item): Item => ({ ...item, rarity: 'rare' });
  const withEssence = () => (essence && given ? withMod(yellow(blue()), rollMod(given, given.tiers.findIndex((t) => t.level === essence.levels[2]), { crafted: true })) : yellow(blue()));
  const fill = (item: Item, min: number, slots = 0): Item => {
    let next = item;
    while (openSlots(next, 'P') + openSlots(next, 'S') > slots) next = roll(next, { min });
    return next;
  };
  const bone = (item: Item) => {
    const open = SIDES.filter((x) => openSlots(item, x));
    const side = open[Math.floor(Math.random() * open.length)];
    const looks = Array.from({ length: LOOKS.plain }, () => roll(item, { side }).mods.at(-1)!);
    return withMod(item, looks.find(useful) ?? looks[0]);
  };
  const ways: Record<string, () => Item> = {
    alchemy: () => fill({ base, level: goal.level, rarity: 'rare', mods: [] }, 0),
    plain: () => fill(yellow(blue()), 0),
    greater: () => fill(yellow(blue()), MIN[1]),
    ...(essence && { essence: () => fill(withEssence(), MIN[1]) }),
    boneFirst: () => fill(bone(withEssence()), MIN[1]),
    boneLast: () => bone(fill(withEssence(), MIN[1], 1)),
  };
  return Object.fromEntries(Object.entries(ways).map(([name, way]) => {
    let total = 0;
    for (let i = 0; i < runs; i++) total += way().mods.filter(useful).length;
    return [name, Number((total / runs).toFixed(1))];
  }));
}

/** Plain, Greater and Perfect Chaos Orbs for the second key mod, with only the locked mod on the item: 1 in how many, and the Divines that takes. */
function chaosGrades({ gear, level, lock, second }: Goal) {
  const base = fullBase(gear);
  const locked = named(base, lock[0]);
  const item: Item = { base, level, rarity: 'rare', mods: [rollMod(locked, 0, { fractured: true })] };
  return MIN.map((min, grade) => {
    const chance = chanceOf(item, { min }, (c) => c.mod.label === second[0] && c.mod.tiers[c.tier].level >= second[1]);
    return { oneIn: Math.round(1 / chance), cost: round(PRICE.chaos[grade] / chance) };
  });
}

/** A mod the way the post says it, with the lowest roll that counts. */
function inWords(goal: Goal, [label, level]: Want): string {
  const m = named(fullBase(goal.gear), label);
  const at = m.tiers.findIndex((t) => t.level === level);
  const low = m.tiers[at].ranges[0][0];
  if (/skill levels$/.test(label)) return `+${low} ${label.toLowerCase()}`;
  if (m.tiers[at].ranges.length > 1) return `${label}, tier ${tierNumber(m, at)} or better`;
  return `${label.replace(/ \((prefix|suffix)\)/, '')}, ${low}${m.text.includes('#%') ? '%' : ''} or more`;
}

const SIDE = { P: 'prefix', S: 'suffix' };
/** 1 in how many plain Chaos Orbs land this mod, with nothing on the item but the other key mod. */
function rarity(goal: Goal, [label, level]: Want, next: Want): number {
  const base = fullBase(goal.gear);
  const item: Item = { base, level: goal.level, rarity: 'rare', mods: [rollMod(named(base, next[0]), 0)] };
  return Math.round(1 / chanceOf(item, {}, (c) => c.mod.label === label && c.mod.tiers[c.tier].level >= level));
}

function workOut(gear: string, level: Level) {
  const goal = goalFor(gear, level);
  const map = mapOut(goal, { base: LOCKED });
  const best = solve(map)!;
  const played = play(goal, best, level === 'top' ? 400 : 2000);
  const against = (cost: number | null) => (cost === null ? null : Number((cost / best.cost).toFixed(2)));
  const key = (want: Want, next: Want) => ({ mod: inWords(goal, want), side: SIDE[named(best.base, want[0]).side], oneIn: rarity(goal, want, next) });
  const rest = (side: Side) => ({ need: goal.need[side], of: goal[side].map((w) => w[0].replace(/ \((prefix|suffix)\)/, '')) });
  return {
    lockMod: key(goal.lock, goal.second), secondMod: key(goal.second, goal.lock), essence: goal.essence, prefixes: rest('P'), suffixes: rest('S'),
    model: round(best.cost), average: round(played.average), error: round(played.error), median: round(played.median), unlucky: round(played.unlucky),
    /** What each change does to the model's cost, as a multiple of the best plan. */
    changes: {
      otherLock: against(priceFor({ ...goal, lock: goal.second, second: goal.lock, essence: false })),
      neverStrip: against(priceFor(goal, { crowded: true }, best)),
      ...(Object.fromEntries(Object.entries(CHANGES).map(([name, without]) => [name, against(solve(map, without, best.plan)?.cost ?? null)])) as Record<keyof typeof CHANGES, number | null>),
    },
    /** With a base at 1 Divine: locking your own first, against never locking anything. */
    lock: round(ownLock(1) + best.cost), never: round(1 + priceFor(goal, { base: 1, unlocked: true }, best)!),
    chaos: chaosGrades(goal),
    ...(level === 'good' && { cheap: cheap(goal, 10_000) }),
    /** What an average craft uses up, leaving out what most crafts never touch. */
    used: played.used.filter(([, n]) => n >= 0.5).map(([name, n]) => [name, Math.round(n) || 1]),
  };
}

/** How many times as much a craft could cost, at worst, because some of this gear's mods have no published odds. */
const gapsIn = (gear: string) => (modsWithoutOdds(gear).length
  ? Math.max(...(['good', 'top'] as const).map((level) => {
    const goal = goalFor(gear, level);
    const best = solve(mapOut(goal, { base: LOCKED }))!;
    return Number((priceFor(goal, { fillGaps: true }, best)! / best.cost).toFixed(2));
  }))
  : 1);

/* ---------- prefixes or suffixes first ---------- */

/** What always finishing one side first costs, as a multiple of choosing freely, with the key mods arranged the other way around from the plan. */
function sidesFirst(gear: string, level: Level) {
  const goal = rearranged(goalFor(gear, level));
  const map = mapOut(goal, { base: LOCKED });
  const best = solve(map)!;
  const against = (name: keyof typeof CHANGES) => Number((solve(map, CHANGES[name], best.plan)!.cost / best.cost).toFixed(2));
  return { model: round(best.cost), secondMod: inWords(goal, goal.second), prefixes: against('prefixesFirst'), suffixes: against('suffixesFirst') };
}

/* ---------- one craft to watch ---------- */

/** Random numbers that come out the same every time, so the recording only changes when the plan does. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

/** The steps the way the post's short answer puts them: plain Chaos Orbs until the second key mod lands, then none, and no Perfect orbs. */
const IN_ORDER = (a: Move, s: State) => {
  if (a.grade === 2 || (s.second && a.kind === 'chaos')) return true;
  return !s.second && goodIn(s) + junkIn(s) === 1 && !(a.kind === 'chaos' && !a.side && !a.extra);
};
/** Which Chaos Orbs the recording keeps. There are too many to show, so it skips ahead faster and faster. */
const shown = (n: number, last: number) => n <= 3 || n === last || Math.floor(Math.log(n / 3) / Math.log(1.3)) > Math.floor(Math.log((n - 1) / 3) / Math.log(1.3));

/** Plays the good amulet in that order until a craft has a mistake or two but never has to go back to an earlier step. Each frame is the item after one move. */
function record() {
  const goal = goalFor('amulets', 'good');
  const plan = solve(mapOut(goal, { base: LOCKED }), IN_ORDER)!;
  const { base, lock } = plan;
  const { topTier, kind, read, look, craft } = table(goal, plan);
  const saved = (m: RolledMod) => ({
    side: m.mod.side, text: modText(m), tier: tierNumber(m.mod, m.tier), kind: m.mod.id === lock.id ? 'lock' as const : kind(m),
    ...(m.fractured && { locked: true }), ...(m.desecrated && { bone: true }),
  });
  interface Frame { step: string; used: string[]; spent: number; slots: Array<ReturnType<typeof saved> | null>; count?: number; looks?: ReturnType<typeof saved>[] }
  const random = Math.random;
  try {
    for (let seed = 1; seed < 200_000; seed++) {
      Math.random = seeded(seed);
      let item: Item = { base, level: goal.level, rarity: 'rare', mods: [rollMod(lock, topTier)] };
      for (const side of ['P', 'P', 'S'] as const) item = roll(item, { side });
      if (item.mods.slice(1).some((m) => kind(m) !== 'junk')) continue;
      let bases = 1;
      while (Math.random() >= 1 / 4) bases++;

      const frames: Frame[] = [];
      let slots: Array<RolledMod | undefined> = Array(6).fill(undefined);
      let spent = 0;
      /** A mod keeps its slot for as long as it's on the item: prefixes in the first three, suffixes in the rest. */
      const add = (step: string, used: string[], extra: Partial<Frame> = {}) => {
        slots = slots.map((old) => item.mods.find((m) => m.key === old?.key));
        for (const m of item.mods.filter((x) => !slots.some((old) => old?.key === x.key))) {
          const from = m.mod.side === 'P' ? 0 : 3;
          slots[slots.findIndex((old, i) => !old && i >= from)] = m;
        }
        frames.push({ step, used, spent: Number(spent.toFixed(2)), slots: slots.map((m) => (m ? saved(m) : null)), ...extra });
      };
      add('lock', []);
      item = { ...item, mods: item.mods.map((m, i) => (i ? m : { ...m, fractured: true })) };
      add('lock', ['Fracturing Orb']);
      for (let i = 0; i < 2; i++) {
        item = removeRandom(item);
        spent += PRICE.annul;
        add('strip', ['Orb of Annulment']);
      }

      let count = 0;
      let mistakes = 0;
      for (let s = read(item); !plan.done(s); s = read(item)) {
        const a = plan.moveFor(s);
        const junk = junkIn(s);
        if (!a || a.name === START_OVER || frames.at(-1)!.looks || (count && !s.second && a.name !== 'Chaos') || (s.second && junk && a.kind !== 'annul') || count > 220) break;
        const looks = a.kind === 'bone' ? look(item, a) : undefined;
        const omen = openSlots(item, 'P') > 0 && openSlots(item, 'S') > 0;
        spent += a.cost;
        item = craft(item, a, looks);
        if (a.kind === 'chaos') count++;
        if (a.kind === 'annul') mistakes++;
        if (s.second && !read(item).second) break;
        add(a.kind === 'chaos' ? 'chaos' : a.kind === 'bone' ? 'bone' : 'fill', itemsIn(a, goal, omen), { ...(a.kind === 'chaos' && { count }), ...(looks && { looks: looks.filter((m, i) => looks.findIndex((x) => x.mod.family === m.mod.family) === i).map(saved) }) });
      }
      if (!plan.done(read(item)) || !frames.at(-1)!.looks || count < 120 || mistakes < 1 || mistakes > 2) continue;
      return { bases, chaos: count, average: round(plan.cost), frames: frames.filter((f) => !f.count || shown(f.count, count)) };
    }
  } finally {
    Math.random = random;
  }
  throw new Error('No craft went smoothly enough to record');
}

/* Each goal runs in its own process, several at once, leaving a few cores free. */
async function main() {
  const [job, gear, level] = process.argv.slice(2);
  if (job === 'record') return console.log(JSON.stringify(record()));
  if (job === 'plan') return console.log(JSON.stringify(workOut(gear, level as Level)));
  if (job === 'gaps') return console.log(JSON.stringify(gapsIn(gear)));
  if (job === 'side') return console.log(JSON.stringify(sidesFirst(gear, level as Level)));

  if (job === 'odds' && gear) return console.log(JSON.stringify(oddsFor(goalFor(gear, level as Level))));

  const run = promisify(execFile);
  /** Runs every job, a dozen or so at once. Items that take longest should come first. */
  const all = async <T,>(jobs: string[][]) => {
    const done = new Map<string, T>();
    const waiting = [...jobs];
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 4) }, async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) done.set(next.join(' '), JSON.parse((await run(process.execPath, [fileURLToPath(import.meta.url), ...next])).stdout) as T);
    }));
    return done;
  };

  const file = (name: string) => new URL(`../components/blog/poe2-crafting/${name}`, import.meta.url);
  const saveOdds = async (gears: string[]) => {
    const odds = await all<CraftOdds>((['top', 'good'] as const).flatMap((l) => gears.map((g) => ['odds', g, l])));
    mkdirSync(file('odds'), { recursive: true });
    for (const [name, data] of odds) writeFileSync(file(`odds/${name.split(' ').slice(1).join('-')}.json`), `${JSON.stringify(data)}\n`);
    console.log(`Wrote ${odds.size} files in components/blog/poe2-crafting/odds`);
  };
  if (job === 'odds') return saveOdds((JSON.parse(readFileSync(file('plan-results.json'), 'utf8')) as Array<{ id: string }>).map((p) => p.id));

  const chosen = GEAR_WITH_GOALS.filter((g) => !job || g.startsWith(job));
  if (!chosen.length) throw new Error(`No gear starts with ${job}`);
  const gaps = await all<number>(chosen.map((g) => ['gaps', g]));
  const off = (g: string) => gaps.get(`gaps ${g}`)!;
  const kept = chosen.filter((g) => off(g) <= MOST_OFF);
  console.log(`Left out, with how much the unknown odds could add: ${chosen.filter((g) => !kept.includes(g)).map((g) => `${g} ×${off(g)}`).join(', ') || 'nothing'}`);

  const slowest = [...kept].sort((a, b) => Number(b === 'daggers') - Number(a === 'daggers'));
  const done = await all<unknown>([...slowest.map((g) => ['plan', g, 'top']), ['record'], ...slowest.map((g) => ['plan', g, 'good']), ...slowest.flatMap((g) => [['side', g, 'top'], ['side', g, 'good']])]);
  const plan = (g: string, l: Level) => done.get(`plan ${g} ${l}`) as ReturnType<typeof workOut>;
  for (const g of kept) console.log(`${g.padEnd(20)} unknown odds ×${off(g)} ${[plan(g, 'good'), plan(g, 'top')].map((r) => `| model ${r.model}, played ${r.average} ± ${r.error}`).join(' ')}`);
  const save = (name: string, data: unknown) => {
    writeFileSync(file(name), `${JSON.stringify(data)}\n`);
    console.log(`Wrote components/blog/poe2-crafting/${name}`);
  };
  /** The new results, with the old ones for any gear that wasn't redone, in the usual order. */
  const merge = <T,>(name: string, fresh: T[], gearOf: (row: T) => string): T[] => {
    const old = job ? (JSON.parse(readFileSync(file(name), 'utf8')) as T[]).filter((row) => !chosen.includes(gearOf(row))) : [];
    return GEAR_WITH_GOALS.flatMap((g) => [...old, ...fresh].filter((row) => gearOf(row) === g));
  };
  save('plan-results.json', merge('plan-results.json', kept.map((g) => {
    const { label, one, group } = GEAR.find((x) => x.id === g)!;
    return { id: g, label, one, group, good: plan(g, 'good'), top: plan(g, 'top') };
  }), (row) => row.id));
  save('side-results.json', merge('side-results.json', kept.flatMap((g) => (['good', 'top'] as const).flatMap((l) => {
    const { lockMod, secondMod, model: cost, changes } = plan(g, l);
    const split = lockMod.side !== secondMod.side;
    const { model, prefixes, suffixes } = done.get(`side ${g} ${l}`) as ReturnType<typeof sidesFirst>;
    return [{ gear: g, level: l, split, cost, prefixes: changes.prefixesFirst, suffixes: changes.suffixesFirst }, { gear: g, level: l, split: !split, cost: model, prefixes, suffixes }];
  })), (row) => row.gear));
  save('craft-recording.json', done.get('record'));
  await saveOdds(kept);
}

await main();
