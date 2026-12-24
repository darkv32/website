import { chanceOf, hasGoal, meets, openSlots, percent, specialFor, tierNumber, wantedBy, without, type Goal, type Item, type RolledMod } from './engine';
import type { Options, Orb } from './orbs';
import { essenceMod, swapMod, TOOLS } from './tools';

/* What to do next, given the goals. Suggestions go by odds and ignore prices, except that a cheaper version wins when it does nearly as well. */

export interface Suggestion {
  /** What it tells you to do. */
  title: string;
  why: string;
  /** The orb to use, and how. */
  orb?: Orb;
  options?: Options;
  /** Which of the Well of Souls' three mods to take. */
  choice?: RolledMod;
  does: 'use' | 'new' | 'well' | 'pick' | 'none';
}

const orbs = Object.fromEntries(TOOLS.map((o) => [o.id, o]));
const GRADES = [0, 1, 2];

/** The chance that this use lands a goal you still need. Undefined where it adds several mods at once, or none. */
export function hitChance(orb: Orb, item: Item, o: Options, goals: Goal[]): number | undefined {
  const wanted = wantedBy(item, goals);
  if (orb.id === 'essence') return wanted(essenceMod(item, o)) ? 1 : 0;
  if (orb.id === 'swap') return wanted({ tier: 0, ...swapMod(item, o) }) ? 1 : 0;
  if (orb.id === 'bone') {
    const sides = o.omen?.side ? [o.omen.side] : (['P', 'S'] as const).filter((s) => openSlots(item, s) > 0);
    if (sides.some((s) => !openSlots(item, s)) || !sides.length) return undefined;
    /* One of the three is a mod only bones give, where there is one, so the goals get the other two looks. */
    return sides.reduce((sum, side) => sum + 1 - (1 - chanceOf(item, { side }, wanted)) ** (specialFor(item, side).length ? 2 : 3), 0) / sides.length;
  }
  return o.omen?.id === 'double' ? undefined : orb.chance?.(item, o, wanted);
}

/** The chance that this use removes a mod you were aiming for. Undefined when it doesn't remove anything. */
export function lossChance(orb: Orb, item: Item, o: Options, goals: Goal[]): number | undefined {
  if (!orb.takes || o.omen?.id === 'double') return undefined;
  const taken = orb.takes(item, o);
  return taken.length ? taken.filter((m) => goals.some((g) => meets(m, g))).length / taken.length : undefined;
}

interface Move { orb: Orb; options: Options; value: number; hit: number; loss?: number }

/** Every way to use an orb right now, cheapest first, with how many goals it gains or loses on average. */
function moves(id: string, item: Item, goals: Goal[]): Move[] {
  const orb = orbs[id];
  const which = orb.essences === 'upgrade' ? item.base.essences : orb.essences === 'swap' ? item.base.swaps : [null];
  const omens = [undefined, ...(orb.omens ?? []).filter((o) => o.id !== 'double')];
  return (orb.grades ? GRADES : [0]).flatMap((grade) => omens.flatMap((omen) => which.flatMap((_, essence) => {
    const options = { grade, omen, essence };
    if (orb.blocked(item, options)) return [];
    const hit = hitChance(orb, item, options, goals) ?? 0;
    const loss = lossChance(orb, item, options, goals);
    return [{ orb, options, hit, loss, value: hit - (loss ?? 0) }];
  })));
}

/** The best move, or a cheaper one that does nearly as well. */
const best = (list: Move[]): Move | undefined => {
  const top = Math.max(0, ...list.map((m) => m.value));
  return top > 0 ? list.find((m) => m.value >= top * 0.9) : undefined;
};

const adding = (item: Item, goals: Goal[]) => best([...moves('exalt', item, goals), ...moves('bone', item, goals)]);

/** An Annulment gains nothing by itself, so it is worth what you could do with the slot it opens. */
function clearing(item: Item, goals: Goal[]): Move[] {
  const after = new Map(item.mods.map((gone) => [gone.key, gone.fractured ? 0 : adding(without(item, gone), goals)?.value ?? 0]));
  return moves('annul', item, goals).map((m) => {
    const outcomes = m.orb.takes!(item, m.options).map((gone) => after.get(gone.key)!);
    const next = outcomes.reduce((sum, v) => sum + v, 0) / outcomes.length;
    return { ...m, value: next * 0.9 - (m.loss ?? 0) };
  });
}

export function nameOf(orb: Orb, item: Item, { grade, essence }: Options): string {
  if (orb.essences === 'swap') return item.base.swaps[essence].name;
  const label = orb.grades?.[grade].label;
  const name = orb.essences === 'upgrade' ? item.base.essences[essence].name : orb.name;
  return label && label !== 'Normal' ? `${label} ${name}` : name;
}

function describeMove(move: Move, item: Item, goals: Goal[]): Suggestion {
  const { orb, options, hit, loss } = move;
  const title = `${nameOf(orb, item, options)}${options.omen ? ` with ${options.omen.name}` : ''}`;
  const plain = hitChance(orb, item, { ...options, grade: 0, omen: undefined }, goals) ?? 0;
  const given = orb.essences === 'upgrade' ? essenceMod(item, options) : orb.essences === 'swap' ? { tier: 0, ...swapMod(item, options) } : null;
  let why = `${percent(hit)} to hit a goal${percent(plain) !== percent(hit) && !orb.blocked(item, { ...options, grade: 0, omen: undefined }) ? `, against ${percent(plain)} for the plain version` : ''}.`;
  if (given) why = `It always gives ${given.mod.label.toLowerCase()} at T${tierNumber(given.mod, given.tier)}, which is one of your goals.`;
  if (orb.id === 'bone') why = `You pick from three mods, so it’s about ${percent(hit)} to hit a goal.`;
  if (orb.id === 'annul') why = 'It makes room for another try.';
  if (loss === 0) why += ' It can’t take a goal you already have.';
  if (loss) why += ` The risk of losing a goal is ${percent(loss)}.`;
  return { title, why, orb, options, does: 'use' };
}

const startAgain = (why: string): Suggestion => ({ title: 'Take a new item', why, does: 'new' });

export function suggest(item: Item, goals: Goal[], choices: RolledMod[] = []): Suggestion {
  if (!goals.length) return { title: 'Add a goal', why: 'Then the bench can suggest what to do next.', does: 'none' };
  const have = goals.filter((g) => hasGoal(item, g)).length;
  if (choices.length) {
    const wanted = wantedBy(item, goals);
    const good = choices.find(wanted);
    if (good) return { title: `Pick ${good.mod.label.toLowerCase()}`, why: 'It’s one of your goals.', choice: good, does: 'pick' };
    return { title: 'Pick any of the three', why: 'None of them is a goal. An Omen of Light can take it off again.', choice: choices[0], does: 'pick' };
  }
  if (have === goals.length) return { title: 'Stop here', why: 'You hit every goal. In the real game, this is where you wear it.', does: 'none' };
  if (item.mods.some((m) => m.hidden)) return { title: 'Go to the Well of Souls', why: 'It shows you three mods for the hidden slot, and you pick one.', orb: orbs.bone, does: 'well' };

  if (item.rarity === 'normal') {
    const first = best(moves('transmute', item, goals));
    return first ? describeMove(first, item, goals) : startAgain('None of your goals can land on this one.');
  }
  if (item.rarity === 'magic') {
    const second = best(moves('augment', item, goals));
    if (second) return describeMove(second, item, goals);
    /* An essence is certain, so spend it on the goal that is hardest to get by chance. */
    const alone = (m: Move) => {
      const { mod } = essenceMod(item, m.options);
      const goal = goals.find((g) => g.id === mod.id)!;
      return chanceOf({ ...item, rarity: 'rare' }, {}, (c) => c.mod.id === goal.id && c.tier >= goal.tier);
    };
    const essence = moves('essence', item, goals).filter((m) => m.value === 1).sort((a, b) => alone(a) - alone(b))[0];
    if (!have && !(essence && goals.length === 1)) return startAgain('This one has none of your goals, and a white item costs next to nothing.');
    const third = essence ?? best(moves('regal', item, goals));
    return third ? describeMove(third, item, goals) : startAgain('None of your other goals can land on this one.');
  }
  if (!have) return startAgain('This one has none of your goals, so fixing it costs more than starting over.');
  const move = best([...moves('exalt', item, goals), ...moves('bone', item, goals), ...moves('swap', item, goals), ...clearing(item, goals), ...moves('chaos', item, goals)]);
  return move ? describeMove(move, item, goals) : startAgain('Every way to change this one is more likely to cost you a goal than to add one.');
}
