'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { percent, rangeText, tierNumber } from './engine';
import { GEAR, gearMods, hasOdds } from './gear';
import { GearPicker } from './gear-picker';
import type { Mod } from './pool';
import styles from './crafting.module.css';

const MAX_LEVEL = 86;

/** Everything that could land on an empty rare item, and how item level opens up the better tiers. */
export function PoolExplorer() {
  const [gearId, setGearId] = useState('boots-dex');
  const [level, setLevel] = useState(40);
  const [open, setOpen] = useState('Movement speed');

  const gear = GEAR.find((g) => g.id === gearId) ?? GEAR[0];
  const mods = useMemo(() => gearMods(gear), [gear]);
  const weightOf = (mod: Mod) => mod.tiers.reduce((sum, t) => sum + (t.level <= level ? t.weight : 0), 0);
  const total = mods.reduce((sum, m) => sum + weightOf(m), 0);
  const top = Math.max(...mods.map(weightOf));
  /* Changing gear keeps the same mod open when the new item can have it too. */
  const picked = mods.find((m) => m.label === open) ?? mods[0];

  /** poe2db lists some mods without saying how common they are. */
  const unknown = (mod: Mod) => !hasOdds(mod);
  const isLocked = (mod: Mod) => mod.tiers[0].level > level;
  const unknowns = mods.filter(unknown).length;
  const order = (mod: Mod) => (isLocked(mod) ? -2 : unknown(mod) ? -1 : weightOf(mod));

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · what can land?</span><span>poe2db weights, 1.0.1</span></div>
      <div className={base.body}>
        <div className={styles.controls}>
          <GearPicker value={gearId} onChange={setGearId} />
          <label className={styles.slider}>
            <span>Item level <b>{level}</b></span>
            <input type="range" min={1} max={MAX_LEVEL} value={level} onChange={(e) => setLevel(Number(e.target.value))} />
          </label>
        </div>
        <div className={styles.cols}>
          {(['P', 'S'] as const).map((side) => (
            <div key={side} className={styles.poolCol}>
              <span className={styles.sideName}>{side === 'P' ? 'Prefixes' : 'Suffixes'}</span>
              {mods.filter((m) => m.side === side).sort((a, b) => order(b) - order(a)).map((mod) => (
                <button key={mod.id} type="button" className={cn(styles.poolRow, isLocked(mod) && styles.locked)} aria-pressed={picked.id === mod.id} onClick={() => setOpen(mod.label)}>
                  <span className={styles.poolBar} style={{ width: `${top ? (weightOf(mod) / top) * 100 : 0}%` }} aria-hidden="true" />
                  <span>{mod.label}</span>
                  <span className={styles.num}>{isLocked(mod) ? 'locked' : unknown(mod) ? '?' : percent(weightOf(mod) / total)}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.ladder}>
          <p className={base.ptitle}>{picked.label}: its tiers</p>
          <div className={styles.tiers}>
            {picked.tiers.map((t, i) => {
              const canLand = t.level <= level;
              return (
                <div key={t.level} className={cn(styles.tierRow, !canLand && styles.locked)}>
                  <span className={cn(styles.tier, tierNumber(picked, i) <= 2 && styles.tierTop)}>T{tierNumber(picked, i)}</span>
                  <span className={styles.tierText}>{rangeText(picked, i)}</span>
                  <span className={styles.num}>{!canLand ? `needs ${t.level}` : t.weight ? percent(t.weight / total) : '?'}</span>
                </div>
              );
            }).reverse()}
          </div>
        </div>
        <p className={base.note}>
          {unknowns < mods.length && <>The percentages are for one random mod on an empty rare {gear.one}. </>}
          Drag the item level up and watch what happens: better tiers unlock, but the bad ones stay in the pool.
          {unknowns === mods.length && <> poe2db has no odds for this type of gear yet, so this shows what it lists, not how often each mod lands.</>}
          {unknowns > 0 && unknowns < mods.length && <> A ? means poe2db lists the mod but has no odds for it. If those mods can land, the real percentages for the others are lower.</>}
        </p>
      </div>
    </div>
  );
}
