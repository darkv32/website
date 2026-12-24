'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { addRandom, fixedMod, modText, type Item, type RolledMod } from './engine';
import { TierBadge } from './tier-badge';
import { BOOTS } from './pool';
import styles from './crafting.module.css';

/* Item level 60, because Scarlet Hide stops working above 64. Three mods worth keeping and three that aren't. */
const PAIR: Item = {
  base: BOOTS,
  level: 60,
  rarity: 'rare',
  mods: [
    fixedMod('speed', 46, [25]),
    fixedMod('life', 54, [131]),
    fixedMod('mana', 6, [18]),
    fixedMod('fire', 60, [33]),
    fixedMod('stun', 8, [21]),
    fixedMod('requirements', 24, [15]),
  ],
};
const STEPS = [
  { name: 'Mark a bad mod', what: 'It becomes a Forgemark' },
  { name: 'Mark any others', what: 'There’s no limit' },
  { name: 'Reforge', what: 'New mods, all locked' },
];

/** Swaps every marked mod for a random one on the same side. */
function reforge(marked: number[]): RolledMod[] {
  let mods = PAIR.mods.filter((m) => !marked.includes(m.key));
  return PAIR.mods.map((old) => {
    if (!marked.includes(old.key)) return old;
    const after = addRandom({ ...PAIR, mods }, { side: old.mod.side });
    mods = after.mods;
    return { ...mods[mods.length - 1], fractured: true };
  });
}

/** Forgemarks on one pair of boots: mark the mods you don't want, then reforge them all at once. */
export function ForgeDemo() {
  const [marked, setMarked] = useState<number[]>([]);
  const [result, setResult] = useState<RolledMod[] | null>(null);

  const step = result ? 2 : marked.length ? 1 : 0;
  const n = marked.length;
  const text = result
    ? `${n === 1 ? 'The Forgemark is' : n === 2 ? 'Both Forgemarks are' : `All ${n} Forgemarks are`} now ${n === 1 ? 'a random mod' : 'random mods'}, locked for good. That was the one go these boots get, so you can’t mark them again.`
    : n
      ? 'The old mod is gone. Mark every other mod you don’t want, because you only get to reforge once.'
      : 'These boots have good speed, life and fire resistance. The other three mods are weak, so mark one of them.';
  const restart = () => { setMarked([]); setResult(null); };

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · Forgemarks</span><span>boots, item level {PAIR.level}</span></div>
      <div className={cn(base.body, styles.bench)}>
        <div className={cn(styles.loop, styles.loopThree)}>
          {STEPS.map((s, i) => (
            <div key={s.name} className={cn(styles.loopStep, i === step && styles.loopNow)} aria-current={i === step ? 'step' : undefined}>
              <b>{i + 1}. {s.name}</b>
              <span>{s.what}</span>
            </div>
          ))}
        </div>

        <div className={styles.benchMain}>
          <div className={cn(styles.item, styles.rare)}>
            <div className={styles.slotRows}>
              {(result ?? PAIR.mods).map((m) => {
                const isMarked = !result && marked.includes(m.key);
                return (
                  <div key={m.key} className={cn(styles.slotRow, m.fractured && styles.slotNew, isMarked && styles.slotMarked)}>
                    <span className={styles.slotSide}>{m.mod.side === 'P' ? 'Prefix' : 'Suffix'}</span>
                    <span>{isMarked ? 'Unfinished Forgemark' : modText(m)}{m.fractured && <small> locked</small>}</span>
                    <span className={styles.slotEnd}>
                      {!isMarked && <TierBadge mod={m} />}
                      {!result && !isMarked && <button type="button" aria-label={`Mark ${m.mod.label.toLowerCase()}`} onClick={() => setMarked([...marked, m.key])}>Mark</button>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.loopPanel}>
            <p aria-live="polite">{text}</p>
            {!result && <button type="button" className={cn(base.btn, base.pri)} disabled={!n} onClick={() => setResult(reforge(marked))}>Reforge at Varric’s bench</button>}
            {result && <button type="button" className={cn(base.btn, base.pri)} onClick={restart}>Try another pair</button>}
            <div className={styles.loopUsed}>
              <span>Used: {n ? `Scarlet Hide ×${n}` : 'nothing yet'}</span>
              {n > 0 && !result && <button type="button" onClick={restart}>Start over</button>}
            </div>
          </div>
        </div>
        <p className={base.note}>
          I couldn’t confirm whether a new mod always stays on the side it came from. Here it does.
        </p>
      </div>
    </div>
  );
}
