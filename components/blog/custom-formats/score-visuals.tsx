import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import styles from './score-visuals.module.css';

type Tone = 'good' | 'meh' | 'never';

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const pct = (n: number) => `${Math.round(n * 100) / 100}%`;
const vars = (values: Record<string, number>) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [`--${key}`, pct(value)])) as CSSProperties;

/* ---------- plus or minus ---------- */

const GROUPS: { title: string; why: string; tone: Tone; formats: [name: string, points: number][] }[] = [
  { title: 'Audio the TVs play as it is', why: 'AAC and Dolby Digital are the safe ones.', tone: 'good', formats: [['DD+ Atmos', 500], ['DD+', 300], ['DD, AAC', 100]] },
  { title: 'HDR', why: 'Most 4K TVs understand HDR10.', tone: 'good', formats: [['HDR', 300]] },
  { title: 'Lossless audio', why: 'TrueHD, DTS-HD and friends are big, and usually need a soundbar or receiver.', tone: 'meh', formats: [['each', -500]] },
  { title: 'Plain DTS', why: "The one TVs most often can't play.", tone: 'never', formats: [['DTS', -1000]] },
];

/** The bars run from -1000 to +500. */
const barAt = (points: number) => ((points + 1000) / 1500) * 100;

/** Which formats gain or lose points, and why. */
export function ScoreReasons() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Chart · plus or minus</span><span>Points per format</span></div>
      <div className={base.body}>
        {GROUPS.map((group) => (
          <div key={group.title} className={cn(styles.group, styles[group.tone])}>
            <div className={styles.why}><b>{group.title}</b><span>{group.why}</span></div>
            <div className={styles.bars}>
              {group.formats.map(([name, points]) => (
                <div
                  key={name}
                  className={cn(styles.bar, points > 0 ? styles.up : styles.down)}
                  style={vars({ zero: barAt(0), from: barAt(Math.min(points, 0)), to: barAt(Math.max(points, 0)) })}
                >
                  <i aria-hidden="true" />
                  <span className={styles.what}>{name} <b>{signed(points)}</b></span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- where the total lands ---------- */

const MINIMUM = -1000;

/** Two stretches of one scale: -10500 to -7500 on the left, then a gap, then -1200 to +1000. */
const scaleAt = (points: number) => (points <= -7500 ? ((points + 10500) / 3000) * 26 : 29 + ((points + 1200) / 2200) * 71);

const ZONES: { name: string; from: number; to: number; tone: Tone }[] = [
  { name: 'Never', from: 0, to: scaleAt(MINIMUM), tone: 'never' },
  { name: 'Rather not', from: scaleAt(MINIMUM), to: scaleAt(0), tone: 'meh' },
  { name: 'Yes please', from: scaleAt(0), to: 100, tone: 'good' },
];

/* 2000 is every plus score in the post's table added together. */
const SUMS: { minus?: [string, number]; plus: [string, number]; verdict: string; tone: Tone }[] = [
  { plus: ['HDR and DD+', 600], verdict: 'Picked first', tone: 'good' },
  { minus: ['DTS', -1000], plus: ['HDR', 300], verdict: 'Allowed, if nothing better exists', tone: 'meh' },
  { minus: ['DV only', -10000], plus: ['every plus in the table', 2000], verdict: 'Still rejected', tone: 'never' },
];

/** Three totals on one scale: a -1000 can be climbed back from, a -10000 cannot. */
export function ScoreLimit() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Diagram · where the total lands</span><span>Minimum -1000</span></div>
      <div className={base.body}>
        <div className={styles.zones}>
          {ZONES.map((zone) => (
            <span key={zone.name} className={cn(styles.zone, styles[zone.tone])} style={vars({ from: zone.from, to: zone.to })}>{zone.name}</span>
          ))}
        </div>
        {SUMS.map(({ minus, plus, verdict, tone }) => {
          const low = minus?.[1] ?? 0;
          const total = low + plus[1];
          return (
            <div key={plus[0]} className={cn(styles.lane, styles[tone])}>
              <div className={styles.sum}>
                {minus && <span className={cn(styles.part, styles.minus)}>{minus[0]} {signed(low)}</span>}
                <span className={cn(styles.part, styles.plus)}>{plus[0]} {signed(plus[1])}</span>
                <span>=</span>
                <span className={styles.total}>{signed(total)}</span>
                <span className={styles.verdict}>{verdict}</span>
              </div>
              <div className={styles.track} aria-hidden="true">
                <span className={styles.zero} style={vars({ at: scaleAt(0) })} />
                {minus && <span className={cn(styles.move, styles.back)} style={vars({ from: scaleAt(low), to: scaleAt(0) })} />}
                <span className={cn(styles.move, styles.fwd)} style={vars({ from: scaleAt(low), to: scaleAt(total) })} />
                <span className={styles.gap} />
                <span className={styles.limit} style={vars({ at: scaleAt(MINIMUM) })} />
                <span className={styles.end} style={vars({ at: scaleAt(total) })} />
              </div>
            </div>
          );
        })}
        <div className={styles.ticks} aria-hidden="true">
          <span style={vars({ at: scaleAt(-10000) })}>-10000</span>
          <span className={styles.min} style={vars({ at: scaleAt(MINIMUM) })}>-1000<br />minimum</span>
          <span style={vars({ at: scaleAt(0) })}>0</span>
        </div>
        <p className={base.note}>Red takes points away, green adds them back, and the circle is the total. The scale skips the empty stretch in the middle.</p>
      </div>
    </div>
  );
}
