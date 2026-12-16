import type { CSSProperties } from 'react';
import run from './final-run.json';
import s from './delivery-flow.module.css';

/* A replay of one real run, from timings alone (seconds from its start). One path per kind of mark keeps 90 rows light. */

const ROW = 3;
const HEIGHT = run.rows.length * ROW;
/* the drawing is 1000 units wide, stretched to fit */
const x = (seconds: number) => Math.round((seconds / run.seconds) * 10000) / 10;
const y = (row: number) => row * ROW + ROW / 2;

const windows = (cancelled: boolean) =>
  run.rows.map((r, i) => (r.cancelled === cancelled ? `M${x(r.from)} ${y(i)}H${x(r.due)}` : '')).join('');
/* a zero-length line with a round cap draws a dot that stays round however wide the chart is */
const dots = run.rows.map((r, i) => r.acks.map((t) => `M${x(t)} ${y(i)}h0`).join('')).join('');

const STRIPS = [
  { name: 'token expired', at: run.events.token },
  { name: 'timeout', at: run.events.timeout },
  { name: 'busy', at: run.events.busy },
];
const rotated = x(run.events.locked[0]) / 10;
const minutes = Array.from({ length: Math.floor(run.seconds / 60) + 1 }, (_, m) => m);

const summary = `The passing run: ${run.rows.length} gifts over about five minutes. Every gift that was not cancelled was acknowledged inside its window.`;

export function FinalRun() {
  return (
    <figure className={`${s.figure} ${s.replay}`} style={{ '--loop': '16s' } as CSSProperties}>
      <div className={s.scroll} role="img" aria-label={summary} tabIndex={0}>
        <div className={s.panel} aria-hidden="true">
          <div className={s.grid}>
            <div className={s.names}>
              <div className={s.name} style={{ height: HEIGHT }}>gifts</div>
              {STRIPS.map((strip) => <div key={strip.name} className={s.stripName}>{strip.name}</div>)}
            </div>
            <div className={s.plot}>
              <div className={s.mark} style={{ left: `${rotated}%` }}>
                <span>credentials rotated</span>
              </div>
              <div className={s.reveal}>
                <svg className={s.chart} viewBox={`0 0 1000 ${HEIGHT}`} preserveAspectRatio="none" height={HEIGHT}>
                  <path className={s.open} d={windows(false)} />
                  <path className={s.dropped} d={windows(true)} />
                  <path className={s.acked} d={dots} />
                </svg>
                {STRIPS.map((strip) => (
                  <svg key={strip.name} className={s.strip} viewBox="0 0 1000 10" preserveAspectRatio="none">
                    <path d={strip.at.map((t) => `M${x(t)} 2V8`).join('')} />
                  </svg>
                ))}
              </div>
              <div className={s.head} />
            </div>
          </div>
          <div className={s.axis}>
            {minutes.map((m) => <span key={m} style={{ left: `${x(m * 60) / 10}%` }}>{m === 0 ? '0' : `${m} min`}</span>)}
          </div>
        </div>
      </div>
      <figcaption className={s.caption}>
        <span>Grey line: a gift&apos;s window. Dot: an accepted ack. Dashed red: a cancelled gift, which must get none.</span>
        <label className={s.play}>
          <input type="checkbox" />
          <span className={s.off}>▶ Play</span>
          <span className={s.on}>❚❚ Pause</span>
        </label>
      </figcaption>
    </figure>
  );
}
