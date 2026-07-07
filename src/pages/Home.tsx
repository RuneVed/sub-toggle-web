import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ToggleRow } from '@/components/ToggleRow';
import { formatAmount } from '@/format/money';
import { refreshCatalog } from '@/catalog/catalog';
import { useSubscriptionStore } from '@/store/subscriptions';
import { isPending, type Subscription } from '@/types';
import { signOut, deleteAccount } from '@/auth/session';
import styles from './Home.module.css';

export default function Home() {
  const navigate = useNavigate();
  const subs = useSubscriptionStore((s) => s.subs);
  const loaded = useSubscriptionStore((s) => s.loaded);
  const load = useSubscriptionStore((s) => s.load);
  const toggle = useSubscriptionStore((s) => s.toggle);
  const confirmPending = useSubscriptionStore((s) => s.confirmPending);
  const revertPending = useSubscriptionStore((s) => s.revertPending);
  const removeSubscription = useSubscriptionStore((s) => s.removeSubscription);
  const autoRevertedIds = useSubscriptionStore((s) => s.autoRevertedIds);
  const dismissAutoReverted = useSubscriptionStore((s) => s.dismissAutoReverted);

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    void load().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Failed to load subscriptions.');
    });
    void refreshCatalog();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      await Promise.all([load(), refreshCatalog()]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Refresh failed.');
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const pendingCount = subs.filter((s) => isPending(s.status)).length;
  const activeCount = subs.filter(
    (s) => s.status === 'active' || s.status === 'pendingCancel',
  ).length;

  const monthlyTotal = useMemo(
    () =>
      subs
        .filter((s) => s.status === 'active' || s.status === 'pendingCancel')
        .reduce((acc, s) => acc + s.monthlyCost, 0),
    [subs],
  );

  const pausedMonthly = useMemo(
    () =>
      subs
        .filter((s) => s.status === 'inactive' || s.status === 'pendingResume')
        .reduce((acc, s) => acc + s.monthlyCost, 0),
    [subs],
  );

  const onDelete = (sub: Subscription) => {
    if (!window.confirm(`Remove "${sub.name}"?`)) return;
    void removeSubscription(sub.id).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Failed to remove.');
    });
  };

  const onSignOut = () => {
    setShowAccount(false);
    void signOut();
  };

  const onDeleteAccount = () => {
    setShowAccount(false);
    if (!window.confirm('Permanently delete your account and all synced subscriptions? This cannot be undone.')) return;
    void deleteAccount().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Could not delete account.');
    });
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.brandRow}>
          <span className={styles.brandWord}>SUB</span>
          <span className={styles.brandDot}>·</span>
          <span className={styles.brandWord}>TOGGLE</span>
        </div>
        <div className={styles.headerRight}>
          <button className={styles.accountBtn} onClick={() => setShowAccount((v) => !v)}>
            ACCOUNT
          </button>
          {showAccount ? (
            <div className={styles.accountMenu}>
              <button className={styles.accountMenuItem} onClick={onSignOut}>Sign out</button>
              <button className={`${styles.accountMenuItem} ${styles.accountMenuItemDanger}`} onClick={onDeleteAccount}>Delete account</button>
            </div>
          ) : null}
        </div>
      </header>

      <div className={styles.scrollArea}>
        {/* Stats */}
        <div className={styles.statsHeader}>
          <p className={styles.eyebrow}>MONTHLY SPEND</p>
          <div className={styles.totalRow}>
            <span className={styles.totalAmount}>{formatAmount(monthlyTotal)}</span>
            <span className={styles.totalPer}>/mo</span>
          </div>
          <p className={styles.annualLine}>≈ {formatAmount(monthlyTotal * 12)} / yr</p>
          {pausedMonthly > 0 ? (
            <p className={styles.savingLine}>Paused — saving {formatAmount(pausedMonthly)}/mo</p>
          ) : null}
          <div className={styles.statsRow}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{activeCount}</span>
              <span className={styles.statLabel}>ACTIVE</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={`${styles.statValue} ${pendingCount > 0 ? styles.statValueWarn : ''}`}>{pendingCount}</span>
              <span className={styles.statLabel}>PENDING</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={styles.statValue}>{subs.length}</span>
              <span className={styles.statLabel}>TOTAL</span>
            </div>
          </div>

          {error ? (
            <div className={styles.errorBanner}>
              <div className={styles.bannerLeft}>
                <p className={styles.errorBannerTitle}>ERROR</p>
                <p className={styles.bannerText}>{error}</p>
              </div>
              <button className={styles.bannerAction} onClick={() => void onRefresh()}>RETRY</button>
            </div>
          ) : null}

          {autoRevertedIds.length > 0 ? (
            <div className={styles.warnBanner}>
              <div className={styles.bannerLeft}>
                <p className={styles.warnBannerTitle}>AUTO-REVERTED</p>
                <p className={styles.bannerText}>
                  {autoRevertedIds.length} pending subscription{autoRevertedIds.length === 1 ? '' : 's'} older than 7 days.
                </p>
              </div>
              <button className={styles.bannerAction} onClick={dismissAutoReverted}>DISMISS</button>
            </div>
          ) : null}

          {pendingCount > 0 ? (
            <div className={styles.pendingBanner}>
              <span className={styles.pendingDot} />
              <span className={styles.pendingBannerText}>
                {pendingCount} subscription{pendingCount === 1 ? '' : 's'} awaiting confirmation
              </span>
            </div>
          ) : null}
        </div>

        {/* List */}
        {refreshing ? (
          <div className={styles.loadingRow}>
            <span className={styles.loadingText}>Refreshing…</span>
          </div>
        ) : null}

        {loaded && subs.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyGlyph}>○</span>
            <p className={styles.emptyText}>Nothing tracked yet</p>
            <p className={styles.emptyHint}>Tap the + button to add your first subscription</p>
          </div>
        ) : null}

        <div className={styles.list}>
          {subs.map((sub) => (
            <ToggleRow
              key={sub.id}
              sub={sub}
              onToggle={() => void toggle(sub.id).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Toggle failed.'))}
              onConfirm={() => void confirmPending(sub.id).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Confirm failed.'))}
              onRevert={() => void revertPending(sub.id).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Revert failed.'))}
              onEdit={() => navigate(`/edit/${sub.id}`)}
              onDelete={() => onDelete(sub)}
            />
          ))}
        </div>
      </div>

      {/* FAB */}
      <Link to="/add" className={styles.fab}>
        <span className={styles.fabPlus}>+</span>
        <span className={styles.fabText}>NEW</span>
      </Link>
    </div>
  );
}
