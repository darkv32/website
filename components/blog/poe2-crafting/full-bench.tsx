'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { BenchSetup, ItemPanel, NextStep, oneInExact, Used, useBench } from './bench-parts';
import { chanceWhenFull, hasGoal, modText, percent, rangeText, reveal, tierNumber, type Item, type RolledMod } from './engine';
import { fullBase } from './full-gear';
import type { Options, Orb } from './orbs';
import { hitChance, lossChance, nameOf, suggest } from './suggest';
import { TOOLS } from './tools';
import styles from './crafting.module.css';

/** Every tool in the order you'd meet them: a short name, and what to say under it when there are no odds to show. */
const BUTTONS = ([
  ['transmute', 'Transmutation', 'adds 1 mod'],
  ['augment', 'Augmentation', 'adds 1 mod'],
  ['regal', 'Regal', 'adds 1 mod'],
  ['essence', 'Essence', 'you choose'],
  ['alchemy', 'Alchemy', '4 mods at once'],
  ['exalt', 'Exalted', 'adds 1 mod'],
  ['bone', 'Abyssal bone', 'pick 1 of 3'],
  ['chaos', 'Chaos', 'swaps 1 mod'],
  ['annul', 'Annulment', 'removes 1 mod'],
  ['swap', 'Perfect essence', 'swaps 1 mod'],
  ['fracture', 'Fracturing', 'locks 1 mod'],
  ['divine', 'Divine', 'new numbers'],
]).map(([id, name, does]) => ({ orb: TOOLS.find((o) => o.id === id)!, name, does }));

/** The reasons an orb can't be used, short enough for its button. */
const SHORT: Record<string, string> = {
  'No open slots': 'no open slots',
  'Already has a desecrated mod': 'used already',
  'Already has its one crafted mod': 'used already',
  'Already has a locked mod': 'used already',
  'Needs four mods, not counting desecrated': 'needs 4 mods',
  'Nothing to reroll': 'no mods yet',
  'No mod it can remove': 'no mods yet',
};
const shorten = (why: string) => SHORT[why] ?? why.replace(/^Needs an? (?=.* or )/, '').replace(/^Needs an? /, 'needs ').replace(' item', '');

const lists = (orb: Orb, item: Item) => (orb.essences === 'upgrade' ? item.base.essences : item.base.swaps);

/** Why nothing about this orb works on the item, or null if some version of it does. */
function unusable(orb: Orb, item: Item): string | null {
  if (!orb.essences) return orb.blocked(item, { grade: 0, essence: 0 });
  const grades = orb.grades?.map((_, i) => i) ?? [0];
  const reasons = lists(orb, item).flatMap((_, essence) => grades.map((grade) => orb.blocked(item, { grade, essence })));
  return reasons.some((r) => r === null) ? null : reasons[0] ?? 'None for this gear';
}

/** The tool to show when the last one is no use any more. */
const naturalNext = (item: Item) => {
  if (item.rarity === 'normal') return 'transmute';
  if (item.rarity === 'magic') return item.mods.length < 2 ? 'augment' : 'regal';
  return item.mods.some((m) => m.hidden) ? 'bone' : item.mods.length < 6 ? 'exalt' : 'chaos';
};

/** The bench with every orb, omen, essence and bone. The first post has the basic one, in bench.tsx. */
export function FullBench() {
  const b = useBench('boots-dex', 65, fullBase);
  const { bench, goals } = b;
  const { item, choices } = bench;
  const [chosen, setChosen] = useState('transmute');
  const [options, setOptions] = useState<Options>({ grade: 0, essence: 0 });

  const hidden = item.mods.some((m) => m.hidden);
  const off = useMemo(() => Object.fromEntries(BUTTONS.map(({ orb }) => [orb.id, unusable(orb, item)])), [item]);
  const step = useMemo(() => suggest(item, goals, choices), [item, goals, choices]);
  const have = goals.filter((g) => hasGoal(item, g)).length;
  const allDone = goals.length > 0 && have === goals.length;
  const filled = useMemo(() => (hidden ? 0 : chanceWhenFull(item, goals)), [hidden, item, goals]);

  /* While a mod is hidden, the bone is the way to the Well of Souls. */
  const atWell = hidden && chosen === 'bone';
  const { orb } = BUTTONS.find((t) => t.orb.id === chosen)!;
  const why = off[chosen] ?? orb.blocked(item, options);
  const hit = why || atWell || !goals.length || allDone ? undefined : hitChance(orb, item, options, goals);
  const loss = why || atWell || !have ? undefined : lossChance(orb, item, options, goals);

  /** Opens a tool. An essence starts on one that gives a goal, if there is one. */
  const open = (id: string, on: Item = item) => {
    const next = BUTTONS.find((t) => t.orb.id === id)!.orb;
    const all = next.essences ? lists(next, on).flatMap((_, essence) => (next.grades ?? [null]).map((_g, grade) => ({ grade, essence }))) : [];
    const works = all.filter((o) => next.blocked(on, o) === null);
    setChosen(id);
    setOptions(works.find((o) => hitChance(next, on, o, goals)) ?? works[works.length - 1] ?? { grade: 0, essence: 0 });
  };
  /** After the item changes, moves on if the open tool has nothing left to do. */
  const settle = (next: Item) => {
    const wellNext = next.mods.some((m) => m.hidden);
    if (wellNext || unusable(orb, next)) open(naturalNext(next), next);
    else if (orb.essences || orb.blocked(next, options)) open(chosen, next);
  };
  const spend = (tool: Orb, how: Options) => {
    const after = tool.use(item, how);
    b.apply(after, [nameOf(tool, item, how), ...(how.omen ? [how.omen.name] : [])]);
    settle(after);
  };
  const take = (m: RolledMod) => {
    const after = reveal(item, m);
    b.apply(after, [], 'Well of Souls');
    open(naturalNext(after), after);
  };
  const followStep = () => {
    if (step.does === 'new') { b.newItem(); setChosen('transmute'); setOptions({ grade: 0, essence: 0 }); }
    if (step.does === 'well') { b.openWell(false); setChosen('bone'); }
    if (step.does === 'pick') take(step.choice!);
    if (step.does === 'use') spend(step.orb!, step.options!);
  };

  /** The line under a tool's name. */
  const under = ({ orb: tool, does }: (typeof BUTTONS)[number]) => {
    if (choices.length) return tool.id === 'bone' ? 'pick 1 of 3' : 'pick a mod first';
    if (hidden && tool.id === 'bone') return 'go to the Well';
    const reason = off[tool.id];
    if (reason) return shorten(reason);
    const chance = tool.chance && !allDone && goals.length ? hitChance(tool, item, { grade: 0, essence: 0 }, goals) : undefined;
    return chance === undefined ? does : <><b>{percent(chance)}</b> for a goal</>;
  };

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · the full bench</span><span>nothing here costs you anything</span></div>
      <div className={cn(base.body, styles.bench)}>
        <BenchSetup {...b} setUp={(gear, level) => { b.setUp(gear, level); setChosen('transmute'); setOptions({ grade: 0, essence: 0 }); }} />
        <NextStep step={step} done={allDone} onDo={followStep} />

        <div className={styles.tools} role="group" aria-label="Orbs and other tools">
          {BUTTONS.map((tool) => {
            const { id } = tool.orb;
            const ready = choices.length ? id === 'bone' : !off[id] || (hidden && id === 'bone');
            return (
              <button
                key={id}
                type="button"
                className={cn(styles.tool, !ready && styles.toolOff, step.orb?.id === id && styles.suggested)}
                aria-pressed={chosen === id}
                disabled={choices.length > 0 && id !== 'bone'}
                onClick={() => open(id)}
              >
                <span>{tool.name}</span>
                <small>{under(tool)}</small>
              </button>
            );
          })}
        </div>

        <div className={styles.benchMain}>
          <ItemPanel {...b} nudge={step.does === 'new'} />

          <div className={styles.toolPanel}>
            <p className={base.ptitle}>{atWell ? 'Well of Souls' : orb.name}</p>
            {atWell && !choices.length && (
              <>
                <p>There’s a hidden mod on the item. The Well shows you three it could be, and you pick one.</p>
                <button type="button" className={cn(base.btn, base.pri)} onClick={() => b.openWell(false)}>Go to the Well</button>
              </>
            )}
            {atWell && choices.length > 0 && (
              <>
                <p>Pick one. The other two are gone.</p>
                {choices.map((m) => (
                  <button key={m.key} type="button" className={styles.choice} onClick={() => take(m)}>
                    <span className={styles.tier}>{m.mod.id.startsWith('abyss') ? 'Abyss' : `T${tierNumber(m.mod, m.tier)}`}</span> {modText(m)}
                  </button>
                ))}
                {!bench.rerolled && <button type="button" className={styles.textButton} onClick={() => b.openWell(true)}>See three others once, with an Omen of Abyssal Echoes</button>}
              </>
            )}
            {!atWell && (
              <>
                <p>{orb.does}</p>
                {orb.essences && lists(orb, item).length > 0 && (
                  <label className={styles.field}>
                    <span>Which one</span>
                    <select value={options.essence} onChange={(e) => setOptions({ ...options, essence: Number(e.target.value) })}>
                      {orb.essences === 'upgrade'
                        ? item.base.essences.map((e, i) => <option key={e.name} value={i}>{e.name}: {item.base.mods.find((m) => m.id === e.mod)!.label.toLowerCase()}</option>)
                        : item.base.swaps.map((s, i) => <option key={s.name} value={i}>{s.name}: {rangeText(s.mod, s.tier ?? 0)}</option>)}
                    </select>
                  </label>
                )}
                {orb.grades && (
                  <div className={styles.field}>
                    <span>Version</span>
                    <div className={base.seg} role="group" aria-label="Version">
                      {orb.grades.map((g, i) => (
                        <button key={g.label} type="button" aria-pressed={options.grade === i} title={g.min ? `No mods below level ${g.min}` : undefined} onClick={() => setOptions({ ...options, grade: i })}>
                          {g.label}{g.min > 0 && <small> {g.min}+</small>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {orb.omens && (
                  <label className={styles.field}>
                    <span>Omen</span>
                    <select value={options.omen?.id ?? ''} onChange={(e) => setOptions({ ...options, omen: orb.omens?.find((o) => o.id === e.target.value) })}>
                      <option value="">None</option>
                      {orb.omens.map((o) => <option key={o.id} value={o.id}>{o.name.replace('Omen of ', '')}: {o.does}</option>)}
                    </select>
                  </label>
                )}
                <div className={styles.useRow}>
                  <button type="button" className={cn(base.btn, base.pri)} disabled={why !== null} onClick={() => spend(orb, options)}>Use it</button>
                  <span aria-live="polite">
                    {why}
                    {hit !== undefined && <span><b>{percent(hit)}</b> to hit a goal</span>}
                    {loss !== undefined && <span><b>{percent(loss)}</b> to lose a goal</span>}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className={cn(styles.benchFoot, styles.fullFoot)}>
          <div className={styles.stat}>
            <span>The rest, with plain orbs</span>
            <b>{allDone ? 'Done' : !goals.length || hidden ? '–' : filled ? oneInExact(filled) : 'Not possible'}</b>
          </div>
          <div className={cn(styles.stat, styles.statLast)}>
            <span>What just happened</span>
            <p aria-live="polite">{bench.last || 'Nothing yet'}</p>
          </div>
          <Used spent={bench.spent} />
        </div>
        <p className={base.note}>
          Already have an item? Use <b>+ Set</b> on the empty slots to match it. Suggestions ignore what the orbs cost.
        </p>
      </div>
    </div>
  );
}
