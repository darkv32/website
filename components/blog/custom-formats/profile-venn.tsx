import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import styles from './profile-venn.module.css';

const SHARED = ['HDTV-1080p up to WEB 2160p', 'Stops at WEB 2160p', 'Minimum score -1000', 'Same audio scores', 'HDR +300'];

/** What the two profiles share, and the one thing they disagree on. */
export function ProfileVenn() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Diagram · two profiles</span><span>Only Dolby Vision differs</span></div>
      <div className={base.body}>
        <div className={styles.venn}>
          <span className={cn(styles.circle, styles.first)} aria-hidden="true" />
          <span className={cn(styles.circle, styles.second)} aria-hidden="true" />
          <div className={cn(styles.part, styles.left)}>
            <b>Streamer 4K</b>
            <span className={styles.when}>For the Streamer</span>
            <span className={cn(styles.score, styles.up)}>Dolby Vision +500</span>
          </div>
          <div className={cn(styles.part, styles.middle)}>
            <b>Both</b>
            {SHARED.map((item) => <span key={item}>{item}</span>)}
          </div>
          <div className={cn(styles.part, styles.right)}>
            <b>Streamer 4K - No DV</b>
            <span className={styles.when}>For the older TVs, during the wait</span>
            <span className={cn(styles.score, styles.down)}>Dolby Vision -1000</span>
            <span className={cn(styles.score, styles.down)}>No HDR fallback -10000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
