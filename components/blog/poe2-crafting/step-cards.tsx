import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { CRAFTS, KINDS, planFor, type Change, type Level } from './plans';
import styles from './crafting.module.css';

/* The seven steps with their reasons, as pictures and numbers. The numbers come from plan-results.json. */

/** What a change does to the cost, from the least to the most over every simulated craft. */
function range(change: Change): string {
  const all = CRAFTS.map((c) => c.result.changes[change]!);
  return `${Math.min(...all).toFixed(1)}× to ${Math.max(...all).toFixed(1)}×`;
}

type Cell = 'open' | 'shut' | 'key' | 'lock' | 'junk' | 'good' | 'gone' | 'bone';
const SIGN: Partial<Record<Cell, string>> = { key: '★', lock: '★', gone: '−', good: '✓', bone: '?' };

/** Six slots, prefixes on top. */
const Slots = ({ cells }: { cells: Cell[] }) => (
  <span className={styles.miniSlots}>{cells.map((c, i) => <i key={i} className={styles[`mini_${c}`]}>{SIGN[c]}</i>)}</span>
);

/** The item at each stage of a step, with what was used under it. */
const Flow = ({ stages }: { stages: Array<[label: string, cells: Cell[]]> }) => (
  <div className={styles.flow}>
    {stages.map(([label, cells], i) => (
      <div key={label}>
        {i > 0 && <span className={styles.flowArrow} aria-hidden="true">→</span>}
        <figure><span aria-hidden="true"><Slots cells={cells} /></span><figcaption>{label}</figcaption></figure>
      </div>
    ))}
  </div>
);

/** A small table: a label, then a number or two. */
const Facts = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <table className={styles.facts}>
    <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => (j ? <td key={j}>{cell}</td> : <th key={j} scope="row">{cell}</th>))}</tr>)}</tbody>
  </table>
);

const odds = (label: string, id: string, level: Level) => [
  label,
  ...planFor(id)[level].chaos.map((c, i) => <span key={i} className={cn(styles.oddsCell, !i && styles.oddsBest)}><b>{Math.round(c.cost)} Divine</b>1 in {c.oneIn}</span>),
];

interface StepProps { n: number; title: string; uses: string; optional?: boolean; side?: ReactNode; wide?: ReactNode; children: ReactNode }

const Step = ({ n, title, uses, optional, side, wide, children }: StepProps) => (
  <li className={cn(!side && styles.stepPlain)}>
    <div className={styles.stepText}>
      <h3><span>{n}</span>{title}{optional && <em>Optional</em>}</h3>
      <p className={styles.stepUses}>{uses}</p>
      {children}
    </div>
    {side && <div className={styles.stepSide}>{side}</div>}
    {wide && <div className={styles.stepWide}>{wide}</div>}
  </li>
);

export function StepCards() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>The plan · step by step</span><span>★ key mod, solid when locked · ✓ good mod</span></div>
      <ol className={styles.stepCards}>
        <Step
          n={1} title="Lock the key mod" uses="Fracturing Orb, about 2.6 Divine"
          wide={<Flow stages={[
            ['Blue base with your key mod', ['open', 'shut', 'shut', 'key', 'shut', 'shut']],
            ['Regal Orb: 2 mods', ['junk', 'open', 'open', 'key', 'open', 'open']],
            ['2 Exalted Orbs: 4 mods', ['junk', 'junk', 'open', 'key', 'junk', 'open']],
            ['Fracturing Orb: 1 in 4 to lock it', ['junk', 'junk', 'open', 'lock', 'junk', 'open']],
          ]} />}
          side={<Facts
            head={['Total, if a base costs 1 Divine', 'Lock first', 'Never lock']}
            rows={KINDS.map((k) => {
              const [lock, never] = [k.of('good', (r) => r.lock), k.of('good', (r) => r.never)].map(Math.round);
              return [`Good ${k.name.toLowerCase()}`, lock < never ? <b key="lock">{lock}</b> : lock, never < lock ? <b key="never">{never}</b> : never];
            })}
          />}
        >
          <p>The orb only works with <b>at least four mods</b>, and locks one at random. Stop at exactly four, because a fifth makes the odds worse.</p>
          <p>If the mod’s number can vary, use Divine Orbs first. You can’t change it once it’s locked.</p>
          <p>Expect to need about four bases, or buy one that’s already locked if that’s cheaper.</p>
          <p><b>Skip this on cheap crafts</b>, like good boots or bucklers. There, the lock costs more than it saves.</p>
        </Step>

        <Step
          n={2} title="Strip it to two mods" uses="Orbs of Annulment"
          side={<Flow stages={[
            ['Take the junk off', ['gone', 'gone', 'open', 'lock', 'junk', 'open']],
            ['One loose mod left', ['open', 'open', 'open', 'lock', 'junk', 'open']],
          ]} />}
        >
          <p>A Chaos Orb removes a random mod. With one loose mod left, it always removes the right one.</p>
          <p className={styles.stepSkip}>Skip this: <b>{range('neverStrip')}</b> the cost</p>
        </Step>

        <Step
          n={3} title="Roll the second key mod" uses="Plain Chaos Orbs"
          wide={<Facts
            head={['Average cost to hit', 'Plain', 'Greater', 'Perfect']}
            rows={[odds('43+ Spirit, amulet', 'amulets', 'good'), odds('35% speed, boots', 'boots-int', 'top'), odds('T3+ flat physical, dagger', 'daggers', 'good')]}
          />}
        >
          <p>Greater Chaos Orbs hit about twice as often, but cost almost three times as much. Plain ones were cheapest on every item. The odds below count a roll that’s too low as a miss.</p>
          <p>If a different mod you want lands first, carry on anyway. The next Chaos Orb will remove it, but working around it only saves about 5%.</p>
        </Step>

        <Step
          n={4} title="Fill all but one slot" uses="Greater Exalted Orbs + side omens"
          wide={<Facts
            head={['If you leave out', 'Cost against the best plan']}
            rows={[
              ['Side omens, about 1 Chaos each', range('noSideExalts')],
              ['Greater orbs', range('noGreater')],
              ['Perfect orbs, over 100 times the price of Greater', range('noPerfect')],
            ]}
          />}
          side={<Flow stages={[
            ['Two key mods', ['key', 'open', 'open', 'lock', 'open', 'open']],
            ['Five good mods', ['key', 'good', 'open', 'lock', 'good', 'good']],
          ]} />}
        >
          <p>The omen picks the side, which keeps junk off the other one. It doesn’t save much, but it’s cheap. If junk lands anyway, take it off with an Annulment before you go on.</p>
        </Step>

        <Step
          n={5} title="Use the bone last" uses="Ancient bone + Omen of Abyssal Echoes"
          side={<Flow stages={[
            ['Pick 1 of 6 mods', ['key', 'good', 'bone', 'lock', 'good', 'good']],
            ['Finished', ['key', 'good', 'good', 'lock', 'good', 'good']],
          ]} />}
        >
          <p>Six choices for one slot are the best odds in the craft, and you can only have one desecrated mod. Save it for the slot that finishes the item.</p>
          <p className={styles.stepSkip}>Use it first: <b>{range('boneFirst')}</b> the cost<br />Never use one: <b>{range('noBone')}</b> the cost</p>
        </Step>

        <Step n={6} title="Repair it" uses="Whittling, Light, Erasure and Annulment omens" optional>
          <p>For near-perfect items, and for weapons. The table in <a href="#when-it-goes-wrong">When it goes wrong</a> says which omen fixes what.</p>
        </Step>

        <Step n={7} title="Finish it" uses="Quality, then sockets and runes, then Divine Orbs">
          <p>Only use Divine Orbs if the numbers are low.</p>
          <p><b>Want more than 20% quality?</b> Use a Vaal Infuser last, if you use one. It takes quality past the normal maximum, but it can corrupt the item, and then you can’t finish the rest.</p>
          <p>
            <b>Still have one junk mod?</b> A Perfect essence or an alloy removes a random mod and adds the one written on it. Before you do the rest of this step, you can use one to replace the junk, but only if both are prefixes or both are suffixes. Otherwise it takes a good mod off instead. Even then it’s a gamble, because it can hit any mod on that side that isn’t locked. You can only have one crafted mod.
          </p>
        </Step>
      </ol>
    </div>
  );
}
