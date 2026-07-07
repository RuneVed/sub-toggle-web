import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CURRENCY_SUFFIX, formatAmount, parseCost } from '@/format/money';
import { ReminderFields, useReminderState } from '@/components/ReminderFields';
import { useCatalog } from '@/catalog/catalog';
import { useSubscriptionStore } from '@/store/subscriptions';
import { upsertReminder } from '@/store/reminders';
import styles from './Form.module.css';

export default function Add() {
  const navigate = useNavigate();
  const addSubscription = useSubscriptionStore((s) => s.addSubscription);
  const { entries } = useCatalog();
  const [step, setStep] = useState<'pick' | 'details'>('pick');
  const [providerId, setProviderId] = useState<string>(entries[0]?.id ?? '');
  const [costInput, setCostInput] = useState<string>(
    entries[0] ? String(Math.round(entries[0].defaultMonthlyCost)) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const reminder = useReminderState();

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === providerId),
    [entries, providerId],
  );

  useEffect(() => {
    const first = entries[0];
    if (!first) return;
    if (entries.some((e) => e.id === providerId)) return;
    setProviderId(first.id);
    setCostInput(String(Math.round(first.defaultMonthlyCost)));
  }, [entries, providerId]);

  const onPickProvider = (id: string) => {
    setProviderId(id);
    const entry = entries.find((e) => e.id === id);
    if (entry) setCostInput(String(Math.round(entry.defaultMonthlyCost)));
  };

  const onSave = async () => {
    if (!selectedEntry) return;
    const cost = parseCost(costInput);
    if (cost === null) {
      setError('Enter a non-negative number for cost.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await addSubscription({
        providerId: selectedEntry.id,
        name: selectedEntry.displayName,
        monthlyCost: cost,
      });
      if (reminder.dateMs !== null) {
        await upsertReminder({
          subscriptionId: '', // Will be patched after we get the id — but since store returns void, we skip for now
          reminderDate: reminder.dateMs,
          reminderRecurring: reminder.recurring,
          reminderLeadDays: reminder.leadDays,
        });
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
        <h2 className={styles.formTitle}>Add subscription</h2>
      </header>

      <div className={styles.scroll}>
        {step === 'pick' ? (
          <>
            <p className={styles.eyebrow}>STEP 1 — PROVIDER</p>
            <p className={styles.sectionTitle}>Which service?</p>

            {entries.length === 0 ? (
              <div className={styles.emptyProviders}>
                <p className={styles.emptyProvidersText}>No providers available. Check your connection.</p>
              </div>
            ) : (
              <div className={styles.providerList}>
                {entries.map((e) => {
                  const selected = providerId === e.id;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      className={`${styles.provider} ${selected ? styles.providerSelected : ''}`}
                      onClick={() => onPickProvider(e.id)}
                    >
                      <span className={`${styles.providerText} ${selected ? styles.providerTextSelected : ''}`}>
                        {e.displayName}
                      </span>
                      <span className={`${styles.providerHint} ${selected ? styles.providerHintSelected : ''}`}>
                        {formatAmount(e.defaultMonthlyCost)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <p className={styles.eyebrow}>STEP 2 — DETAILS</p>
            <p className={styles.sectionTitle}>{selectedEntry?.displayName}</p>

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
          </>
        )}

        {error ? <p className={styles.errorText}>{error}</p> : null}
      </div>

      <div className={styles.footer}>
        {step === 'pick' ? (
          <>
            <button className={styles.cancelBtn} onClick={() => navigate('/')}>
              CANCEL
            </button>
            <button
              className={`${styles.saveBtn} ${!selectedEntry ? styles.saveBtnDisabled : ''}`}
              onClick={() => setStep('details')}
              disabled={!selectedEntry}
            >
              CONTINUE
            </button>
          </>
        ) : (
          <>
            <button className={styles.cancelBtn} onClick={() => setStep('pick')}>
              BACK
            </button>
            <button
              className={`${styles.saveBtn} ${(!selectedEntry || saving) ? styles.saveBtnDisabled : ''}`}
              onClick={() => void onSave()}
              disabled={!selectedEntry || saving}
            >
              {saving ? 'SAVING…' : 'ADD SUBSCRIPTION'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
