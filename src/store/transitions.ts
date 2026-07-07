import type { Status } from '@/types';

/**
 * Pure status-transition functions for the subscription state machine.
 * No Supabase, no side effects — safe to unit-test in isolation.
 */

/**
 * Returns the next status when the user toggles a subscription,
 * or null if the current status cannot be toggled (already pending).
 * The `setsPending: true` tag signals that pendingSince must be set.
 */
export const nextOnToggle = (
  status: Status,
): { status: Status; setsPending: true } | null => {
  if (status === 'active') return { status: 'pendingCancel', setsPending: true };
  if (status === 'inactive') return { status: 'pendingResume', setsPending: true };
  // pendingCancel | pendingResume — already in-flight, no-op
  return null;
};

/**
 * Returns the next status when confirming or reverting a pending action,
 * or null if the current status is not pending.
 *
 * confirm: pendingCancel→inactive, pendingResume→active
 * revert:  pendingCancel→active,   pendingResume→inactive
 */
export const settle = (
  status: Status,
  kind: 'confirm' | 'revert',
): Status | null => {
  if (status === 'pendingCancel') return kind === 'confirm' ? 'inactive' : 'active';
  if (status === 'pendingResume') return kind === 'confirm' ? 'active' : 'inactive';
  return null;
};

/**
 * Returns the auto-reverted status for stale pending rows (>7d),
 * or null if not pending.
 *
 * pendingCancel→active, pendingResume→inactive
 */
export const autoRevert = (status: Status): Status | null => {
  if (status === 'pendingCancel') return 'active';
  if (status === 'pendingResume') return 'inactive';
  return null;
};
