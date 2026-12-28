import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import styles from './crafting.module.css';

const BASES = [
  { colour: styles.magic, name: 'Blue base', mod: '+3 to spell skills', verdict: 'Good', why: 'Your hardest mod is on it. You still have to lock it.', good: true },
  { colour: styles.rare, name: 'Yellow base', mod: '+3 to spell skills', locked: true, verdict: 'Good', why: 'The mod is already locked, so you can skip that step.', good: true },
  { colour: undefined, name: 'White base', mod: 'No mods', verdict: 'Slow', why: 'Rolling +3 yourself is about 1 in 300, even with a Perfect Orb of Transmutation.', good: false },
];

/** The lowest item level that allows each mod, from the bench's mod lists. */
const LEVELS: Array<[level: number, allows: string]> = [
  [65, '30% movement speed'],
  [75, '+3 to skills on an amulet'],
  [82, '35% movement speed, the best resistances, and the best % physical damage on a weapon'],
];

/** What to look at before buying a base, most important first. */
export function BaseChecklist() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Checklist · before you buy a base</span><span>most important first</span></div>
      <div className={cn(base.body, styles.checks)}>
        <section className={styles.checkWide}>
          <h3><span>1</span>It already has a key mod</h3>
          <div className={styles.bases}>
            {BASES.map((b) => (
              <div key={b.name}>
                <div className={cn(styles.item, styles.baseItem, b.colour)}>
                  <span className={styles.itemName}>{b.name}</span>
                  <span className={cn(!b.good && styles.baseNone)}>{b.mod}{b.locked && <small> locked</small>}</span>
                </div>
                <p><b className={b.good ? styles.baseGood : styles.baseSlow}>{b.good ? '✓' : '✕'} {b.verdict}.</b> {b.why}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.checkTall}>
          <h3><span>2</span>The item level is just high enough</h3>
          <p>Higher isn’t better, because extra levels let in mods you don’t want.</p>
          <dl className={styles.baseLevels}>
            {LEVELS.map(([level, allows]) => <div key={level}><dt>{level}</dt><dd>{allows}</dd></div>)}
          </dl>
        </section>

        <section>
          <h3><span>3</span>The type suits your build</h3>
          <p>Some staves and wands can only roll one element’s mods, so there’s less junk in the pool.</p>
        </section>

        <section>
          <h3><span>4</span>Extra sockets or quality <em>Optional</em></h3>
          <p>Worth paying for on an item you’ll keep for good.</p>
        </section>
      </div>
    </div>
  );
}
