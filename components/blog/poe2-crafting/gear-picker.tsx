import base from '../media-server/media-server.module.css';
import { canRoll, GEAR, type Gear } from './gear';
import styles from './crafting.module.css';

const QUICK = [['boots-dex', 'Boots'], ['rings', 'Ring'], ['bows', 'Bow']];
const GROUPS = [...new Set(GEAR.map((g) => g.group))];

interface Props {
  value: string;
  onChange: (id: string) => void;
  /** Turns off the gear poe2db has no odds for, for demos that roll dice. */
  needsOdds?: boolean;
}

/** Three quick picks, and every type of gear in a dropdown. */
export function GearPicker({ value, onChange, needsOdds = false }: Props) {
  const off = (gear: Gear) => needsOdds && !canRoll(gear);
  return (
    <div className={styles.gearPicker}>
      <div className={base.seg} role="group" aria-label="Quick picks">
        {QUICK.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>
        ))}
      </div>
      <label className={styles.select}>
        <span>or any gear</span>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {GEAR.filter((g) => g.group === group).map((g) => <option key={g.id} value={g.id} disabled={off(g)}>{g.label}{off(g) ? ': no odds yet' : ''}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
    </div>
  );
}
