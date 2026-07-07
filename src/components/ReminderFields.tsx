import { useState } from 'react';
import styles from './ReminderFields.module.css';

const LEAD_OPTIONS = [1, 2, 3] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

const toDateInputValue = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export function useReminderState(initial?: {
  enabled?: boolean;
  recurring?: boolean;
  date?: Date | null;
  leadDays?: number;
}) {
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [recurring, setRecurring] = useState(initial?.recurring ?? false);
  const [date, setDate] = useState<Date | null>(initial?.date ?? null);
  const [leadDays, setLeadDays] = useState(initial?.leadDays ?? 2);

  const fieldProps = {
    enabled,
    onEnabledChange: (v: boolean) => {
      setEnabled(v);
      if (v && !date) setDate(new Date(Date.now() + 7 * DAY_MS));
    },
    recurring,
    onRecurringChange: setRecurring,
    date,
    onDateChange: setDate,
    leadDays,
    onLeadDaysChange: setLeadDays,
  };

  return {
    fieldProps,
    enabled,
    recurring,
    date,
    leadDays,
    dateMs: enabled && date ? date.getTime() : null,
  };
}

interface Props {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  recurring: boolean;
  onRecurringChange: (recurring: boolean) => void;
  date: Date | null;
  onDateChange: (date: Date) => void;
  leadDays: number;
  onLeadDaysChange: (days: number) => void;
}

export function ReminderFields({
  enabled,
  onEnabledChange,
  recurring,
  onRecurringChange,
  date,
  onDateChange,
  leadDays,
  onLeadDaysChange,
}: Props) {
  return (
    <div className={styles.section}>
      <p className={styles.eyebrow}>REMINDER</p>
      <div className={styles.toggleRow}>
        <div className={styles.toggleText}>
          <p className={styles.toggleTitle}>Remind me before this charges</p>
          <p className={styles.toggleHint}>For a free trial ending or a one-off payment.</p>
        </div>
        <label className={styles.switchLabel}>
          <input
            type="checkbox"
            className={styles.switchInput}
            checked={enabled}
            onChange={(e) => onEnabledChange(e.target.checked)}
          />
          <span className={`${styles.switchTrack} ${enabled ? styles.switchTrackOn : ''}`}>
            <span className={styles.switchThumb} />
          </span>
        </label>
      </div>

      {enabled ? (
        <>
          <div className={styles.segment}>
            <button
              className={`${styles.segmentBtn} ${!recurring ? styles.segmentBtnSelected : ''}`}
              onClick={() => onRecurringChange(false)}
              type="button"
            >
              Free trial
            </button>
            <button
              className={`${styles.segmentBtn} ${recurring ? styles.segmentBtnSelected : ''}`}
              onClick={() => onRecurringChange(true)}
              type="button"
            >
              Renews monthly
            </button>
          </div>

          <div className={styles.dateField}>
            <span className={styles.dateLabel}>{recurring ? 'NEXT CHARGE' : 'TRIAL ENDS'}</span>
            <input
              type="date"
              className={styles.dateInput}
              value={date ? toDateInputValue(date) : ''}
              min={toDateInputValue(new Date())}
              onChange={(e) => {
                if (e.target.value) onDateChange(new Date(e.target.value));
              }}
            />
          </div>

          {recurring ? (
            <p className={styles.modeHint}>Repeats every month around this day.</p>
          ) : null}

          <p className={`${styles.eyebrow} ${styles.leadEyebrow}`}>WARN ME</p>
          <div className={styles.leadRow}>
            {LEAD_OPTIONS.map((days) => {
              const selected = days === leadDays;
              return (
                <button
                  key={days}
                  type="button"
                  className={`${styles.leadChip} ${selected ? styles.leadChipSelected : ''}`}
                  onClick={() => onLeadDaysChange(days)}
                >
                  {days} day{days === 1 ? '' : 's'} before
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
