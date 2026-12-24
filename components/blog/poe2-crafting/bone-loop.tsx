'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { desecrate, fixedMod, modText, reveal, revealOptions, tierNumber, type Item, type RolledMod } from './engine';
import { TierBadge } from './tier-badge';
import { BOOTS } from './pool';
import styles from './crafting.module.css';

/* Three prefixes and two suffixes worth keeping, which leaves one suffix for the bone. */
const GOOD: Item = {
  base: BOOTS,
  level: 82,
  rarity: 'rare',
  mods: [
    fixedMod('speed', 82, [35]),
    fixedMod('life', 46, [112]),
    fixedMod('evasion-pct', 65, [96]),
    fixedMod('fire', 71, [38]),
    fixedMod('cold', 71, [37]),
  ],
};

const STEPS = [
  { name: 'Use a bone', what: 'Adds a hidden mod' },
  { name: 'Go to the Well', what: 'Shows three mods' },
  { name: 'Pick one', what: 'The other two are gone' },
  { name: 'Light + Annulment', what: 'Removes only that mod' },
];

/** The desecration loop on one pair of boots: bone, Well of Souls, pick, then an Omen of Light to go again. */
export function BoneLoop() {
  const [step, setStep] = useState(0);
  const [item, setItem] = useState(GOOD);
  const [choices, setChoices] = useState<RolledMod[]>([]);
  const [bones, setBones] = useState(0);
  const [removed, setRemoved] = useState(0);

  const last = item.mods.find((m) => m.desecrated);
  const actions = [
    {
      text: 'These boots have five good mods and one open suffix. A Rib is the bone for armour, so use one to fill the slot.',
      button: 'Use a Rib',
      run: () => { setItem(desecrate(GOOD, 'S')); setBones(bones + 1); },
    },
    {
      text: 'The slot is taken, but you can’t see the mod yet. The Well of Souls shows you what it could be.',
      button: 'Go to the Well of Souls',
      run: () => setChoices(revealOptions(item)),
    },
    { text: 'Pick the one you want to keep.' },
    {
      text: 'Happy with it? Stop here. If not, the omen makes the Annulment remove only this mod, so the other five are safe.',
      button: 'Use Omen of Light + Annulment',
      run: () => { setItem(GOOD); setRemoved(removed + 1); },
    },
  ];
  const now = actions[step];

  const take = (m: RolledMod) => { setItem(reveal(item, m)); setStep(3); };
  const restart = () => { setItem(GOOD); setStep(0); setBones(0); setRemoved(0); };

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · the desecration loop</span><span>boots, item level {GOOD.level}</span></div>
      <div className={cn(base.body, styles.bench)}>
        <div>
          <div className={styles.loop}>
            {STEPS.map((s, i) => (
              <div key={s.name} className={cn(styles.loopStep, i === step && styles.loopNow)} aria-current={i === step ? 'step' : undefined}>
                <b>{i + 1}. {s.name}</b>
                <span>{s.what}</span>
              </div>
            ))}
          </div>
          <div className={styles.loopBack}><span>Don’t like the mod? Back to step 1</span></div>
        </div>

        <div className={styles.benchMain}>
          <div className={cn(styles.item, styles.rare)}>
            <div className={styles.slotRows}>
              {GOOD.mods.map((m) => (
                <div key={m.key} className={styles.slotRow}>
                  <span className={styles.slotSide}>{m.mod.side === 'P' ? 'Prefix' : 'Suffix'}</span>
                  <span>{modText(m)}</span>
                  <TierBadge mod={m} />
                </div>
              ))}
              <div key={last?.key ?? 'open'} className={cn(styles.slotRow, last ? styles.slotNew : styles.slotEmpty)}>
                <span className={styles.slotSide}>Suffix</span>
                <span>{!last ? 'Open' : last.hidden ? 'Hidden mod' : modText(last)}</span>
                {last && (last.mod.id.startsWith('abyss') && !last.hidden ? <span className={styles.tier}>Abyss</span> : <TierBadge mod={last} />)}
              </div>
            </div>
          </div>

          <div className={styles.loopPanel}>
            <p aria-live="polite">{now.text}</p>
            {now.button && (
              <button type="button" className={cn(base.btn, base.pri)} onClick={() => { now.run(); setStep((step + 1) % STEPS.length); }}>{now.button}</button>
            )}
            {step === 2 && choices.map((m) => (
              <button key={m.key} type="button" className={styles.choice} onClick={() => take(m)}>
                <span className={styles.tier}>{m.mod.id.startsWith('abyss') ? 'Abyss' : `T${tierNumber(m.mod, m.tier)}`}</span> {modText(m)}
              </button>
            ))}
            <div className={styles.loopUsed}>
              <span>Used: {bones ? `Rib ×${bones}` : 'nothing yet'}{removed > 0 && `, Omen of Light ×${removed}, Annulment ×${removed}`}</span>
              {bones > 0 && <button type="button" onClick={restart}>Start over</button>}
            </div>
          </div>
        </div>
        <p className={base.note}>
          “Abyss” marks a mod that only bones can give. How often those show up isn’t published, so here one of the three always is.
        </p>
      </div>
    </div>
  );
}
