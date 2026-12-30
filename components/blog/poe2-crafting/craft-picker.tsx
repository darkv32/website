import { useSyncExternalStore } from 'react';
import base from '../media-server/media-server.module.css';
import { PLANS, type Level } from './plans';
import styles from './crafting.module.css';

const QUICK = [['amulets', 'Amulet'], ['rings', 'Ring'], ['boots-int', 'Boots']];
const GROUPS = [...new Set(PLANS.map((p) => p.group))];
const LEVELS: Array<[Level, string]> = [['good', 'Good'], ['top', 'Near perfect']];

interface Choice { id: string; level: Level }
const FIRST: Choice = { id: 'amulets', level: 'good' };
let choice = FIRST;
const listeners = new Set<() => void>();
const choose = (next: Partial<Choice>) => { choice = { ...choice, ...next }; listeners.forEach((tell) => tell()); };
const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };

/** The craft the reader picked. Every demo that uses it changes together, so a goal picked in one carries over to the next. */
export const useCraftChoice = () => useSyncExternalStore(subscribe, () => choice, () => FIRST);

/** Which item to craft, and how good it should be. */
export function CraftPicker({ id, level }: Choice) {
  return (
    <div className={styles.controls}>
      <div className={styles.gearPicker}>
        <div className={base.seg} role="group" aria-label="Quick picks">
          {QUICK.map(([value, label]) => <button key={value} type="button" aria-pressed={id === value} onClick={() => choose({ id: value })}>{label}</button>)}
        </div>
        <label className={styles.select}>
          <span>or</span>
          <select aria-label="Any simulated gear" value={id} onChange={(e) => choose({ id: e.target.value })}>
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>{PLANS.filter((p) => p.group === group).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</optgroup>
            ))}
          </select>
        </label>
      </div>
      <div className={base.seg} role="group" aria-label="How good">
        {LEVELS.map(([value, label]) => <button key={value} type="button" aria-pressed={level === value} onClick={() => choose({ level: value })}>{label}</button>)}
      </div>
    </div>
  );
}
