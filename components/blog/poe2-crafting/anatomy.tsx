'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { RingDrawing } from './ring-drawing';
import styles from './crafting.module.css';

interface Part {
  title: string;
  text: string;
}

const PARTS = {
  rarity: {
    title: 'Rarity',
    text: 'The colour tells you how many mods fit. Normal (white) has none. Magic (blue) fits 1 prefix and 1 suffix. Rare (yellow) fits 3 and 3. Most of crafting is turning a white item into a yellow one with six mods you want.',
  },
  base: {
    title: 'Base type',
    text: 'What the item is. The line above it is a random name that rare items get, and it means nothing. The base type is the one to look at, because it decides the implicit and which mods can land.',
  },
  level: {
    title: 'Item level',
    text: 'This is set when the item drops, from the level of the area, and crafting never changes it. It decides which tiers can roll. It is not the level you need to wear the item.',
  },
  implicit: {
    title: 'Implicit',
    text: 'This one comes with the type of ring. It sits above the other mods, doesn’t use a slot, and the orbs that add and remove mods leave it alone.',
  },
  prefix: {
    title: 'Prefix',
    text: 'One of up to three. On armour and jewellery, prefixes are things like life, mana and defences. On weapons, they are mostly damage.',
  },
  suffix: {
    title: 'Suffix',
    text: 'The other three. Resistances, attributes, attack speed and critical hits are suffixes. A resistance can never land in a prefix slot, so having three suffixes already means no more resistances.',
  },
  tier: {
    title: 'Tier',
    text: 'How good the roll is. T1 is the best and higher numbers are worse. This life mod is T2, and the best a ring can get is T1. In game, hold Alt over an item to see tiers and ranges.',
  },
  range: {
    title: 'Roll range',
    text: 'Within a tier the number is random too. This T2 can be anything from 100 to 119. A Divine Orb rerolls the number inside the range, but it can never move the mod to another tier.',
  },
  open: {
    title: 'Open slot',
    text: 'The game doesn’t draw these, so you have to count. This ring has two prefixes and two suffixes, which leaves one of each open. Open slots are what Exalted Orbs fill.',
  },
} satisfies Record<string, Part>;

type PartKey = keyof typeof PARTS;
const ORDER = Object.keys(PARTS) as PartKey[];

export function Anatomy() {
  const [active, setActive] = useState<PartKey>('rarity');
  const step = ORDER.indexOf(active);

  const spot = (key: PartKey, children: ReactNode, className?: string) => (
    <button type="button" className={cn(styles.spot, className)} aria-pressed={active === key} onClick={() => setActive(key)}>
      {children}
    </button>
  );

  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · tap any part of the ring</span><span>{step + 1} of {ORDER.length}</span></div>
      <div className={cn(base.body, styles.split)}>
        <div className={styles.popup}>
          <div className={styles.popupHead}>
            <RingDrawing className={styles.ringArt} />
            <div className={styles.popupName}>
              {spot('rarity', 'Heron Loop')}
              {spot('base', 'Sapphire Ring')}
              <span className={styles.popupLevel}>Ring: {spot('level', 'Item level 75')}</span>
            </div>
          </div>
          <div className={cn(styles.popupPart, styles.popupMod)}>{spot('implicit', '+25% to Cold Resistance')}</div>
          <div className={cn(styles.popupPart, styles.popupRows)}>
            <span className={styles.popupSide}>{spot('prefix', 'Prefix')}</span>
            <span className={styles.popupMod}>+112{spot('range', '(100–119)', styles.popupRange)} to maximum Life</span>
            <span className={styles.popupTier}>{spot('tier', 'T2')}</span>

            <span className={styles.popupSide}>Prefix</span>
            <span className={styles.popupMod}>+97<span className={styles.popupRange}>(90–104)</span> to maximum Mana</span>
            <span className={styles.popupTier}>T5</span>

            <span className={cn(styles.popupSide, styles.popupEmpty)}>Prefix</span>
            <span className={styles.popupOpen}>{spot('open', 'open slot')}</span>
            <span />

            <span className={styles.popupSide}>{spot('suffix', 'Suffix')}</span>
            <span className={styles.popupMod}>+38<span className={styles.popupRange}>(36–40)</span>% to Fire Resistance</span>
            <span className={styles.popupTier}>T2</span>

            <span className={styles.popupSide}>Suffix</span>
            <span className={styles.popupMod}>+22<span className={styles.popupRange}>(21–24)</span> to Intelligence</span>
            <span className={styles.popupTier}>T4</span>

            <span className={cn(styles.popupSide, styles.popupEmpty)}>Suffix</span>
            <span className={styles.popupOpen}>open slot</span>
            <span />
          </div>
        </div>
        <div className={cn(styles.explain, styles.follow)}>
          <div aria-live="polite">
            <span className={base.label}>What you tapped</span>
            <p className={base.ptitle}>{PARTS[active].title}</p>
            <p>{PARTS[active].text}</p>
          </div>
          <div className={styles.row}>
            <button type="button" className={base.btn} disabled={step === 0} onClick={() => setActive(ORDER[step - 1])}>Back</button>
            <button type="button" className={cn(base.btn, base.pri)} disabled={step === ORDER.length - 1} onClick={() => setActive(ORDER[step + 1])}>Next part</button>
          </div>
        </div>
      </div>
    </div>
  );
}
