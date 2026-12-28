'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { CHANGES, PLANS, planFor, type Level, type Result } from './plans';
import styles from './crafting.module.css';

const QUICK = [['amulets', 'Amulet'], ['rings', 'Ring'], ['boots-int', 'Boots']];
const GROUPS = [...new Set(PLANS.map((p) => p.group))];
const LEVELS: Array<[Level, string]> = [['good', 'Good'], ['top', 'Near perfect']];
/** Bars stop here, so one huge number doesn't flatten the rest. */
const MOST = 3;
/** The model isn’t exact enough to tell differences smaller than this apart. */
const TIE = 1.1;

const times = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)}×`;

const listed = ({ need, of }: Result['prefixes']) => (need === of.length ? of.join(', ') : `Any ${need} of: ${of.join(', ')}`);

/** Pick an item and how good it should be: what to lock, what it costs, and what each change to the plan does to that. */
export function PlanExplorer() {
  const [id, setId] = useState('amulets');
  const [level, setLevel] = useState<Level>('good');
  const plan = planFor(id);
  const result = plan[level];

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · what each step is worth</span><span>simulated crafts</span></div>
      <div className={base.body}>
        <div className={styles.controls}>
          <div className={styles.gearPicker}>
            <div className={base.seg} role="group" aria-label="Quick picks">
              {QUICK.map(([value, label]) => <button key={value} type="button" aria-pressed={id === value} onClick={() => setId(value)}>{label}</button>)}
            </div>
            <label className={styles.select}>
              <span>or</span>
              <select aria-label="Any simulated gear" value={id} onChange={(e) => setId(e.target.value)}>
                {GROUPS.map((group) => (
                  <optgroup key={group} label={group}>{PLANS.filter((p) => p.group === group).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</optgroup>
                ))}
              </select>
            </label>
          </div>
          <div className={base.seg} role="group" aria-label="How good">
            {LEVELS.map(([value, label]) => <button key={value} type="button" aria-pressed={level === value} onClick={() => setLevel(value)}>{label}</button>)}
          </div>
        </div>

        <div className={styles.planGrid}>
          <div className={styles.planCard}><span>Lock this {result.lockMod.side}</span><b>{result.lockMod.mod}</b><p>1 in {result.lockMod.oneIn.toLocaleString('en-US')} plain Chaos Orbs</p></div>
          <div className={styles.planCard}><span>Then roll this {result.secondMod.side}</span><b>{result.secondMod.mod}</b><p>1 in {result.secondMod.oneIn.toLocaleString('en-US')} plain Chaos Orbs{result.essence && ', or an Essence of Hysteria'}</p></div>
          <div className={styles.planCard}><span>Fill the prefixes</span><b>{listed(result.prefixes)}</b></div>
          <div className={styles.planCard}><span>Fill the suffixes</span><b>{listed(result.suffixes)}</b></div>
        </div>

        <div className={styles.planCost} aria-live="polite">
          <p><b>{result.average.toLocaleString('en-US')} Divine</b> on average, once you have the locked base, for all six mods</p>
          <p>Half of these crafts cost less than {result.median.toLocaleString('en-US')}. One in ten costs more than {result.unlucky.toLocaleString('en-US')}.</p>
        </div>

        <p className={base.ptitle}>If you change one thing, it costs…</p>
        <div className={styles.changes}>
          {CHANGES.map(([change, label]) => {
            const value = result.changes[change];
            if (value === null || value === undefined) return null;
            const tie = value < TIE;
            return (
              <div key={change} className={cn(styles.change, tie && styles.changeTie)}>
                <span>{label}</span>
                <span className={styles.changeTrack} aria-hidden="true"><i style={{ width: `${(Math.min(Math.max(value, 1), MOST) / MOST) * 100}%` }} />{value > MOST && <em>»</em>}</span>
                <b>{tie ? 'about the same' : `${times(value)} as much`}</b>
              </div>
            );
          })}
        </div>

        <details className={styles.shopping}>
          <summary>What an average craft uses up</summary>
          <p>{result.used.map(([name, count]) => `${count.toLocaleString('en-US')} × ${name}`).join(', ')}.</p>
        </details>
        <p className={base.note}>
          These are example goals, at item level 82. “Good” takes roughly the top three tiers of a mod, and “near perfect” the top two. Prices are poe2db’s from 28 December 2026. Differences under 10% count as the same, because the simulation isn’t more exact than that. Bars stop at {MOST}×.
        </p>
      </div>
    </div>
  );
}
