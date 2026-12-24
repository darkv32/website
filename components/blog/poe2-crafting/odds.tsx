'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { candidates, chanceOf, newItem, oneIn, percent, tierNumber, type Item } from './engine';
import { BOOTS as BASE } from './pool';
import styles from './crafting.module.css';

const LEVEL = 82;
const CUTS = [
  { label: 'Any tier', best: Infinity },
  { label: 'T3 or better', best: 3 },
  { label: 'T1 only', best: 1 },
];
const GRADES = [
  { name: 'Exalted Orb', min: 0, does: 'Can roll every tier', look: '' },
  { name: 'Greater Exalted Orb', min: 35, does: 'Nothing below level 35', look: styles.gradeGreater },
  { name: 'Perfect Exalted Orb', min: 50, does: 'Nothing below level 50', look: styles.gradePerfect },
];

const BOOTS: Item = { ...newItem(BASE, LEVEL), rarity: 'rare' };
const SPEED = BASE.mods.find((m) => m.id === 'speed')!;

/** Movement speed on boots, rolled six ways: three grades of Exalted Orb, each with and without an omen. */
export function Odds() {
  const [cut, setCut] = useState(1);
  const { best } = CUTS[cut];

  const cards = GRADES.map((grade) => {
    const chance = (side?: 'P') => chanceOf(BOOTS, { min: grade.min, side }, (c) => c.mod.id === SPEED.id && tierNumber(c.mod, c.tier) <= best);
    return {
      ...grade,
      canRoll: new Set(candidates(BOOTS, { min: grade.min }).filter((c) => c.mod.id === SPEED.id).map((c) => c.tier)),
      rows: [{ label: 'On its own', chance: chance() }, { label: '+ Omen of Sinistral Exaltation', chance: chance('P') }],
    };
  });
  const top = Math.max(...cards.flatMap((c) => c.rows.map((r) => r.chance)));

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · what are the odds?</span><span>boots, item level {LEVEL}</span></div>
      <div className={base.body}>
        <div className={styles.controls}>
          <span>I want <b>movement speed</b> (a prefix)</span>
          <div className={base.seg} role="group" aria-label="How good">
            {CUTS.map((c, i) => <button key={c.label} type="button" aria-pressed={cut === i} onClick={() => setCut(i)}>{c.label}</button>)}
          </div>
        </div>
        <div className={styles.grades}>
          {cards.map((card) => (
            <div key={card.name} className={cn(styles.grade, card.look)}>
              <div className={styles.gradeHead}><b>{card.name}</b><span>{card.does}</span></div>
              <div className={styles.gradeTiers}>
                {SPEED.tiers.map((t, i) => {
                  const n = tierNumber(SPEED, i);
                  const rolls = card.canRoll.has(i);
                  return (
                    <span key={t.level} className={cn(!rolls ? styles.tierCut : n <= best && styles.tierCounts)}>
                      <b>T{n}</b>{t.ranges[0][0]}%{!rolls && <span className="sr-only"> can’t roll</span>}
                    </span>
                  );
                })}
              </div>
              {card.rows.map((r) => (
                <div key={r.label} className={styles.gradeRow}>
                  <span>{r.label}</span>
                  <p><b>{percent(r.chance)}</b> {oneIn(r.chance)}</p>
                  <span className={styles.oddsTrack} aria-hidden="true"><i style={{ width: `${(r.chance / top) * 100}%` }} /></span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className={base.note}>
          Crossed-out tiers can’t roll with that orb, and the green ones are what you asked for. The omen limits the orb to prefixes. The odds are for one mod on yellow boots with nothing on them yet. Mods already on your item drop out of the pool, so real odds are usually a little better. None of the regular essences give movement speed, so rolling is the way to get it.
        </p>
      </div>
    </div>
  );
}
