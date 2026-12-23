import { Check, Download, Filter, Search, Tv, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import styles from './picking-stage.module.css';

const APPS = [
  { name: 'Prowlarr', does: 'Finds every release', Icon: Search },
  { name: 'Radarr · Sonarr', does: 'Pick one', Icon: Filter, pick: true },
  { name: 'qBittorrent', does: 'Downloads it as it is', Icon: Download },
  { name: 'Jellyfin', does: 'Sends it to the TV', Icon: Tv },
];

const CHECKS = [
  { name: 'Quality profile', rule: '1080p to WEB 2160p' },
  { name: 'Custom formats', rule: 'add up the scores' },
  { name: 'Minimum score', rule: '-1000 or more' },
];

interface Lane {
  words: string[];
  /** The words in the name that decide what happens to it. */
  keys: string[];
  allowed: boolean;
  scores: [format: string, points: number][];
  end: 'out' | 'lost' | 'won';
  verdict: string;
}

const MINIMUM = -1000;

/* Made-up names, scored with the Streamer 4K - No DV profile from the post's own table. The two that get through are the same quality, so only the score separates them. */
const LANES: Lane[] = [
  { words: ['720p', 'WEB-DL', 'AAC'], keys: ['720p'], allowed: false, scores: [], end: 'out', verdict: 'Out' },
  { words: ['2160p', 'WEB-DL', 'DV'], keys: ['DV'], allowed: true, scores: [['DV only', -10000]], end: 'out', verdict: 'Out' },
  { words: ['2160p', 'WEB-DL', 'HDR', 'DTS'], keys: ['DTS'], allowed: true, scores: [['HDR', 300], ['DTS', -1000]], end: 'lost', verdict: 'Backup' },
  { words: ['2160p', 'WEB-DL', 'HDR', 'DD+'], keys: ['HDR', 'DD+'], allowed: true, scores: [['HDR', 300], ['DD+', 300]], end: 'won', verdict: 'Picked' },
];

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function LaneRow({ lane }: { lane: Lane }) {
  const total = lane.scores.reduce((sum, [, points]) => sum + points, 0);
  const passes = total >= MINIMUM;
  const Mark = lane.allowed ? Check : X;

  return (
    <div className={cn(styles.lane, styles[lane.end])}>
      <div className={styles.release}>
        {lane.words.map((word) => (
          <span key={word} className={cn(styles.word, lane.keys.includes(word) && styles.key)}>{word}</span>
        ))}
      </div>
      <div className={cn(styles.cell, styles.gate, !lane.allowed && styles.stop)}>
        <span className={styles.what}>{CHECKS[0].name}</span>
        <span className={styles.dot} role="img" aria-label={lane.allowed ? 'Allowed' : 'Not allowed'}>
          <Mark size={14} strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
      {lane.allowed ? (
        <>
          <div className={cn(styles.cell, styles.gate)}>
            <span className={styles.what}>{CHECKS[1].name}</span>
            {lane.scores.map(([format, points]) => (
              <span key={format} className={cn(styles.score, points > 0 ? styles.up : styles.down)}>{format} {signed(points)}</span>
            ))}
          </div>
          <div className={cn(styles.cell, styles.gate, !passes && styles.stop)}>
            <span className={styles.what}>{CHECKS[2].name}</span>
            <span className={styles.total}>
              {signed(total)}
              {!passes && <X size={13} strokeWidth={3} role="img" aria-label="Too low" />}
            </span>
          </div>
        </>
      ) : (
        <>
          <div className={cn(styles.cell, styles.gate, styles.gone)} />
          <div className={cn(styles.cell, styles.gate, styles.gone)} />
        </>
      )}
      <div className={cn(styles.cell, styles.result, lane.end === 'out' && styles.gone)}>
        <span className={styles.what}>Result</span>
        <span className={styles.verdict}>{lane.verdict}</span>
      </div>
    </div>
  );
}

/** Where a release gets chosen, and four example releases going through the checks Radarr and Sonarr run. Placed in the custom formats post with a ```diagram fence. */
export function PickingStage() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Diagram · the picking stage</span><span>Example releases</span></div>
      <div className={base.body}>
        <div className={styles.strip}>
          {APPS.map(({ name, does, Icon, pick }) => (
            <div key={name} className={cn(styles.node, pick && styles.pick)}>
              <span className={styles.icon}><Icon size={20} aria-hidden="true" /></span>
              <span className={styles.name}>{name}</span>
              <span className={styles.does}>{does}</span>
            </div>
          ))}
        </div>
        <div className={styles.zoom} aria-hidden="true" />
        <div className={styles.panel}>
          <div className={styles.head} aria-hidden="true">
            <span className={styles.headCell}><b>Release</b></span>
            {CHECKS.map((check) => (
              <span key={check.name} className={cn(styles.headCell, styles.gate)}><b>{check.name}</b><small>{check.rule}</small></span>
            ))}
            <span className={styles.headCell}><b>Result</b></span>
          </div>
          {LANES.map((lane) => <LaneRow key={lane.words.join(' ')} lane={lane} />)}
        </div>
        <p className={base.note}>
          Made-up releases, scored with my Streamer 4K - No DV profile. The -700 one is still allowed, so it gets picked if nothing better turns up.
        </p>
      </div>
    </div>
  );
}
