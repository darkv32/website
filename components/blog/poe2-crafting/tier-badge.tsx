import { cn } from '@/lib/utils';
import { tierNumber, type RolledMod } from './engine';
import styles from './crafting.module.css';

export function TierBadge({ mod }: { mod: RolledMod }) {
  if (mod.hidden) return <span className={styles.tier}>?</span>;
  const n = tierNumber(mod.mod, mod.tier);
  return <span className={cn(styles.tier, n <= 2 && styles.tierTop)}>T{n}</span>;
}
