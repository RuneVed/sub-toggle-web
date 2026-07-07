import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CURRENCY_SUFFIX, parseCost } from '@/format/money';
import { ReminderFields, useReminderState } from '@/components/ReminderFields';
import { useSubscriptionStore } from '@/store/subscriptions';
import { getReminder, upsertReminder, deleteReminder } from '@/store/reminders';
import styles from './Form.module.css';

export default function Edit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const updateSubscription = useSubscriptionStore((s) => s.updateSubscription);
  const sub = useSubscriptionStore((s) => s.subs.find((x) => x.id === id));

  const [name, setName] = useState<string>(sub?.name ?? '');
  const [costInput, setCostInput] = useState<string>(
    sub ? String(sub.monthlyCost) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Load reminder from Supabase
  const [initialReminderLoaded, setInitialReminderLoaded] = useState(false);
  const [initialReminder, setInitialReminder] = useState<{
    enabled: boolean;
    recurring: boolean;
    date: Date | null;
    leadDays: number;
  } | undefined>(undefined);

  useEffect(() => {
    if (!id || initialReminderLoaded) return;
    setInitialReminderLoaded(true);
    void getReminder(id).then((r) => {
      if (r) {
        setInitialReminder({
          enabled: true,
          recurring: r.reminderRecurring,
          date: new Date(r.reminderDate),
          leadDays: r.reminderLeadDays,
        });
      } else {
        setInitialReminder({ enabled: false, recurring: false, date: null, leadDays: 2 });
      }
    }).catch(() => {
      setInitialReminder({ enabled: false, recurring: false, date: null, leadDays: 2 });
    });
  }, [id, initialReminderLoaded]);

  const reminder = useReminderState(initialReminder);

  const dirty = useMemo(() => {
    if (!sub) return false;
    const cost = parseCost(costInput);
    return (
      name !== sub.name ||
      (cost !== null && cost !== sub.monthlyCost)
    );
  }, [sub, name, costInput]);

  if (!sub) {
    return (
      <div className={styles.container}>
        <header className={styles.formHeader}>
          <button className={styles.backBtn} onClick={() => navigate('/')}>←</button>
          <h2 className={styles.formTitle}>Edit subscription</h2>
        </header>
        <div className={styles.missing}>
          <p className={styles.missingText}>Subscription not found</p>
          <button className={styles.cancelBtn} onClick={() => navigate('/')}>BACK</button>
        </div>
      </div>
    );
  }

  const onSave = async () => {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError('Name cannot be empty.');
      return;
    }
    const cost = parseCost(costInput);
    if (cost === null) {
      setError('Enter a non-negative number for cost.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateSubscription(sub.id, { name: trimmed, monthlyCost: cost });
      // Update reminder
      if (reminder.enabled && reminder.dateMs !== null) {
        await upsertReminder({
          subscriptionId: sub.id,
          reminderDate: reminder.dateMs,
          reminderRecurring: reminder.recurring,
          reminderLeadDays: reminder.leadDays,
        });
      } else {
        await deleteReminder(sub.id).catch(() => { /* ok if not found */ });
      }
      navigate('/');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.formHeader}>
        <button className={styles.backBtn} onClick={() => navigate('/')}>←</button>
        <h2 className={styles.formTitle}>Edit subscription</h2>
      </header>

      <div className={styles.scroll}>
        <p className={styles.eyebrow}>NAME</p>
        <div className={styles.inputWrap}>
          <input
            type="text"
            className={styles.textInput}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <p className={`${styles.eyebrow} ${styles.eyebrowSpaced}`}>COST</p>
        <div className={styles.inputWrap}>
          <input
            type="text"
            inputMode="decimal"
            className={styles.costInput}
            value={costInput}
            onChange={(e) => setCostInput(e.target.value)}
            placeholder="0"
          />
          <span className={styles.inputSuffix}>{CURRENCY_SUFFIX}</span>
        </div>

        <ReminderFields {...reminder.fieldProps} />

        {error ? <p className={styles.errorText}>{error}</p> : null}
      </div>

      <div className={styles.footer}>
        <button className={styles.cancelBtn} onClick={() => navigate('/')}>CANCEL</button>
        <button
          className={`${styles.saveBtn} ${(!dirty || saving) ? styles.saveBtnDisabled : ''}`}
          onClick={() => void onSave()}
          disabled={!dirty || saving}
        >
          {saving ? 'SAVING…' : 'SAVE'}
        </button>
      </div>
    </div>
  );
}
