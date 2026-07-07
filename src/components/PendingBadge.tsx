import type { Status } from '@/types';
import styles from './PendingBadge.module.css';

interface Props {
  status: Status;
  onConfirm: () => void;
  onRevert: () => void;
}

export function PendingBadge({ status, onConfirm, onRevert }: Props) {
  const isCancel = status === 'pendingCancel';
  const label = isCancel ? 'Did the cancel go through?' : 'Did the resume go through?';
  const intentLabel = isCancel ? 'AWAITING CANCEL' : 'AWAITING RESUME';

  return (
    <div className={styles.wrap}>
      <div className={styles.headerRow}>
        <span className={styles.pulse} />
        <span className={styles.intentLabel}>{intentLabel}</span>
      </div>
      <p className={styles.label}>{label}</p>
      <div className={styles.actions}>
        <button className={styles.confirm} onClick={onConfirm}>
          Yes, confirm
        </button>
        <button className={styles.revert} onClick={onRevert}>
          No, revert
        </button>
      </div>
    </div>
  );
}
