'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/dom';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import recording from './craft-recording.json';
import styles from './crafting.module.css';

/* One craft recorded by scripts/poe2-crafting-plans.ts, played back a move at a time. */

type Step = 'lock' | 'strip' | 'chaos' | 'fill' | 'bone' | 'repair' | 'finish';
interface Mod { side: string; text: string; tier: number; kind: string; locked?: boolean; bone?: boolean }
interface Recorded { step: Step; used: string[]; spent: number; slots: Array<Mod | null>; count?: number; looks?: Mod[] }
/** `going` is the slot an Annulment is about to empty. `title` stands in for the orb when a frame only shows a result. */
interface Frame extends Recorded { going?: number; title?: string }

/** Named after the bold words in the list above the animation. */
const STEPS: Array<[step: Step, name: string, uses: string]> = [
  ['lock', 'Lock', 'Fracturing Orb'], ['strip', 'Strip', 'Orbs of Annulment'], ['chaos', 'Chaos Orbs', 'Plain ones'], ['fill', 'Fill', 'Greater Exalted Orbs'],
  ['bone', 'Bone', 'Ancient collarbone'], ['repair', 'Repair', 'Omens, if needed'], ['finish', 'Finish', 'Quality, Divine Orbs'],
];

const recorded = recording.frames as Recorded[];
const end = recorded[recorded.length - 1];
const removes = (f?: Recorded) => f?.used[0] === 'Orb of Annulment';
const FRAMES: Frame[] = [
  /* An Annulment first crosses out the mod it's about to take. The slot is empty in the next frame: the next Annulment, or one that shows the result. */
  ...recorded.flatMap((f, i): Frame[] => {
    if (!removes(f)) return [f];
    const { slots } = recorded[i - 1];
    const marked = { ...f, slots, going: slots.findIndex((m, s) => m && !f.slots[s]) };
    return removes(recorded[i + 1]) ? [marked] : [marked, { ...f, used: [], title: f.step === 'strip' ? 'Two mods left' : 'Open again' }];
  }),
  /* The recording stops when the sixth mod is on, so the last two steps show the same item. */
  ...(['repair', 'finish'] as const).map((step) => ({ step, used: [], spent: end.spent, slots: end.slots })),
];
const startOf = (step: Step) => FRAMES.findIndex((f) => f.step === step);

/** What's happening in a frame, and why. */
function say(i: number): string {
  const { step, count, slots, going, title } = FRAMES[i];
  const before = FRAMES[i - 1]?.slots ?? [];
  if (step === 'lock') {
    return i ? `The orb locks one of the four mods at random. It took ${recording.bases === 1 ? 'one base' : `${recording.bases} bases`} to lock the right one.` : '+3 to spell skills is very hard to get, so we want to lock it. The other three mods are junk, but a Fracturing Orb only works on an item with at least four.';
  }
  if (step === 'strip') {
    if (title) return 'Only one of them is loose, so the first Chaos Orb has to replace that one.';
    return i === startOf('strip') ? 'It removes a random mod, but can’t touch the locked one. The crossed-out mod is about to go.' : 'One more, and this mod goes next.';
  }
  if (step === 'chaos') return count === recording.chaos ? 'There it is: 43 or more Spirit, the second key mod.' : 'Each one swaps the loose mod for a random one. We’re waiting for 43 or more Spirit.';
  if (step === 'fill') {
    if (title) return 'The bad mod is gone and the good ones are still there, so try that slot again.';
    if (going !== undefined) return `It can take any of the ${slots.filter((m) => m && !m.locked).length} loose mods. This time it’s about to take the bad one.`;
    const added = slots.find((m, s) => m && !before[s]);
    return added?.kind === 'junk' ? 'It adds a random mod, and this one isn’t useful. Take it off before going on.' : 'It adds a random mod, and this one is worth keeping.';
  }
  if (step === 'bone') return 'The Well of Souls offers several mods for the last slot, and you choose:';
  if (step === 'repair') return 'Nothing to repair this time. On a near-perfect item, this is where omens like Whittling and Light come in.';
  return 'All six mods are useful. Add quality, then use Divine Orbs if any of the numbers are low.';
}

/** How long a frame stays up, in milliseconds. */
function hold({ step, count, looks }: Frame): number {
  if (step === 'chaos' && count !== recording.chaos) return count! <= 3 ? 750 : 230;
  return looks ? 5200 : 3400;
}

export function CraftReplay() {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const frame = FRAMES[at];
  const last = at === FRAMES.length - 1;

  /* Starts by itself the first time it's on screen, and waits whenever it isn't. */
  useEffect(() => {
    let started = prefersReducedMotion();
    const io = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting && !started) { started = true; setPlaying(true); }
    }, { threshold: 0.35 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = setTimeout(() => { if (last) setPlaying(false); else setAt(at + 1); }, last ? 0 : hold(frame));
    return () => clearTimeout(timer);
  }, [at, playing, visible, last, frame]);

  const now = STEPS.findIndex(([step]) => step === frame.step);
  const before = at ? FRAMES[at - 1].slots : frame.slots;

  return (
    <div className={base.try} ref={ref}>
      <div className={base.tag}><span>Animation · one craft, start to finish</span><span>caster amulet</span></div>
      <div className={base.body}>
        <div className={styles.replay}>
          <div className={styles.replaySteps} role="group" aria-label="Go to a step">
            {STEPS.map(([step, name, uses], i) => (
              <button key={step} type="button" aria-label={`${name}: ${uses}`} aria-current={i === now ? 'step' : undefined} className={cn(i < now && styles.replayDone, i === now && styles.replayNow)} onClick={() => setAt(startOf(step))}>
                <span>{i < now ? '✓' : i + 1}</span><b>{name}<small>{uses}</small></b>
              </button>
            ))}
          </div>

          <div>
            <div className={cn(styles.item, styles.rare)}>
              <div className={styles.replayHead}><span className={styles.itemName}>Amulet</span><span>{frame.spent.toFixed(1)} Divine since the lock</span></div>
              <div className={styles.slotRows}>
                {frame.slots.map((m, i) => {
                  const going = i === frame.going;
                  const isNew = m && at > 0 && m.text !== before[i]?.text;
                  const small = [m?.locked && 'locked', m?.bone && 'bone'].filter(Boolean).join(' ');
                  return (
                    <div key={i} className={cn(styles.slotRow, !m && styles.slotEmpty, isNew && styles.slotNew, m && (going ? styles.replayGoing : m.kind === 'junk' ? styles.replayJunk : styles.slotGoal))}>
                      <span className={styles.slotSide}>{i < 3 ? 'Prefix' : 'Suffix'}</span>
                      <span>{m ? m.text : 'Open'}{small && <small> {small}</small>}</span>
                      {m && <span className={cn(styles.tier, m.tier <= 2 && !going && styles.tierTop)}>T{m.tier}</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={styles.replaySay} aria-live={playing ? 'off' : 'polite'}>
              <b>{frame.used.length ? `${frame.used.join(' + ')}${frame.count ? ` number ${frame.count}` : ''}` : frame.title ?? (at ? STEPS[now][1] : 'The base')}</b>
              <p>{say(at)}</p>
              {frame.looks && (
                <div className={styles.replayLooks}>
                  {frame.looks.map((m) => <span key={m.text} className={cn(frame.slots.some((s) => s?.bone && s.text === m.text) && styles.replayPick)}>{m.text}</span>)}
                </div>
              )}
            </div>

            <div className={styles.row}>
              <button type="button" className={cn(base.btn, base.pri)} onClick={() => { if (last) setAt(0); setPlaying(last || !playing); }}>{last ? 'Play again' : playing ? 'Pause' : 'Play'}</button>
              <button type="button" className={base.btn} disabled={at === 0} onClick={() => { setPlaying(false); setAt(at - 1); }}>Back</button>
              <button type="button" className={base.btn} disabled={last} onClick={() => { setPlaying(false); setAt(at + 1); }}>Next</button>
            </div>
          </div>
        </div>
        <p className={base.note}>
          This is a recording from the simulation, picked because it went well. It cost {Math.round(end.spent)} Divine after the lock, and this order averages about {recording.average}. Most of the {recording.chaos} Chaos Orbs are skipped.
        </p>
      </div>
    </div>
  );
}
