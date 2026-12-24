import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import styles from './crafting.module.css';

const SIDES = [
  { name: '3 prefixes', mods: ['Movement speed', 'Life', 'Evasion'] },
  { name: '3 suffixes', mods: ['Fire resistance', 'Cold resistance', 'Dexterity'] },
];

type Cell = 'mod' | 'open' | 'gone' | 'new';

/** Each move as six slots, prefixes on top, before and after. */
const MOVES: Array<{ name: string; text: string; before: Cell[]; after: Cell[] }> = [
  { name: 'Add', text: 'A mod goes into an open slot.', before: ['mod', 'mod', 'open', 'mod', 'open', 'open'], after: ['mod', 'mod', 'new', 'mod', 'open', 'open'] },
  { name: 'Remove', text: 'A mod comes off and leaves the slot open.', before: ['mod', 'mod', 'open', 'mod', 'gone', 'open'], after: ['mod', 'mod', 'open', 'mod', 'open', 'open'] },
  { name: 'Swap', text: 'One mod comes off and another goes on.', before: ['mod', 'gone', 'open', 'mod', 'mod', 'open'], after: ['mod', 'new', 'open', 'mod', 'mod', 'open'] },
];

const SIGN: Record<Cell, string> = { mod: '', open: '', gone: '−', new: '+' };

const Slots = ({ cells }: { cells: Cell[] }) => (
  <span className={styles.miniSlots}>
    {cells.map((c, i) => <i key={i} className={styles[`mini_${c}`]}>{SIGN[c]}</i>)}
  </span>
);

/** The opening picture: six slots, and the three things crafting does to them. */
export function IdeaGraphic() {
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Diagram · crafting in one picture</span><span>6 slots, 3 moves</span></div>
      <div className={base.body}>
        <div className={styles.cols}>
          {SIDES.map((side) => (
            <div key={side.name} className={styles.ideaSide}>
              <span className={base.ptitle}>{side.name}</span>
              <span className={styles.ideaEg}>For example, on boots:</span>
              <div className={styles.ideaMods}>{side.mods.map((m) => <span key={m}>{m}</span>)}</div>
            </div>
          ))}
        </div>
        <p className={base.note}>These six are only examples. Each slot can hold any of the prefixes or suffixes that item type can roll.</p>
        <div className={styles.moves}>
          {MOVES.map((move) => (
            <div key={move.name} className={styles.move}>
              <span className={base.ptitle}>{move.name}</span>
              <div className={styles.moveArt} aria-hidden="true">
                <Slots cells={move.before} /><span className={cn(base.ar, styles.moveArrow)}>→</span><Slots cells={move.after} />
              </div>
              <p>{move.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
