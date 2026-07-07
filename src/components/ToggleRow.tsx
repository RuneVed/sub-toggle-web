import { formatMonthly } from '@/format/money';
import type { Subscription } from '@/types';
import { isPending } from '@/types';
import { PendingBadge } from './PendingBadge';
import styles from './ToggleRow.module.css';

interface Props {
  sub: Subscription;
  onToggle: () => void;
  onConfirm: () => void;
  onRevert: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ToggleRow({ sub, onToggle, onConfirm, onRevert, onEdit, onDelete }: Props) {
  const pending = isPending(sub.status);
  const switchOn = sub.status === 'active' || sub.status === 'pendingCancel';
  const active = sub.status === 'active';
  const inactive = sub.status === 'inactive';

  const statusLabel = active
    ? 'ACTIVE'
    : inactive
      ? 'INACTIVE'
      : sub.status === 'pendingCancel'
        ? 'CANCELING'
        : 'RESUMING';

  const dotClass = active
    ? styles.dotActive
    : inactive
      ? styles.dotInactive
      : styles.dotPending;

  return (
    <div className={`${styles.row} ${pending ? styles.rowPending : ''}`}>
      <div className={`${styles.accentBar} ${active ? styles.accentBarActive : ''} ${pending ? styles.accentBarPending : ''}`} />
      <div className={styles.body}>
        <div className={styles.top}>
          <div className={styles.left}>
            <span className={`${styles.name} ${inactive ? styles.nameDim : ''}`}>
              {sub.name}
            </span>
            <div className={styles.statusRow}>
              <span className={`${styles.dot} ${dotClass}`} />
              <span className={styles.statusText}>{statusLabel}</span>
            </div>
          </div>
          <div className={styles.right}>
            <span className={`${styles.price} ${inactive ? styles.priceDim : ''}`}>
              {formatMonthly(sub.monthlyCost)}
            </span>
            <div className={styles.actions}>
              <label className={`${styles.switchLabel} ${pending ? styles.switchDisabled : ''}`} title={`${sub.name} — ${switchOn ? 'on' : 'off'}`}>
                <input
                  type="checkbox"
                  className={styles.switchInput}
                  checked={switchOn}
                  onChange={onToggle}
                  disabled={pending}
                />
                <span className={`${styles.switchTrack} ${switchOn ? styles.switchTrackOn : ''}`}>
                  <span className={styles.switchThumb} />
                </span>
              </label>
              <button className={styles.menuBtn} onClick={onEdit} title="Edit">✎</button>
              <button className={styles.menuBtnDanger} onClick={onDelete} title="Delete">✕</button>
            </div>
          </div>
        </div>

        {pending ? (
          <PendingBadge status={sub.status} onConfirm={onConfirm} onRevert={onRevert} />
        ) : null}
      </div>
    </div>
  );
}
