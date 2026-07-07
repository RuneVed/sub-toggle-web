import { create } from 'zustand';
import type { Status, Subscription } from '@/types';
import { isPending, intentFor } from '@/types';
import { runAction } from '@/providers/actions';
import { resolveAction } from '@/catalog/catalog';
import { getUserId } from '@/auth/session';
import { supabase } from '@/lib/supabase';
import { newId } from './id';
import { nextOnToggle, settle as settleStatus, autoRevert } from './transitions';

const STALE_MS = 7 * 24 * 60 * 60 * 1000;

type SubscriptionRow = {
  id: string;
  provider_id: string;
  name: string;
  monthly_cost: number;
  status: string;
  pending_since: string | null;
};

const rowToSub = (r: SubscriptionRow): Subscription => ({
  id: r.id,
  providerId: r.provider_id,
  name: r.name,
  monthlyCost: r.monthly_cost,
  status: r.status as Status,
  pendingSince: r.pending_since != null ? new Date(r.pending_since).getTime() : null,
});

interface State {
  subs: ReadonlyArray<Subscription>;
  loaded: boolean;
  autoRevertedIds: ReadonlyArray<string>;
  load: () => Promise<void>;
  addSubscription: (input: {
    providerId: string;
    name: string;
    monthlyCost: number;
  }) => Promise<void>;
  updateSubscription: (
    id: string,
    patch: { name?: string; monthlyCost?: number },
  ) => Promise<void>;
  removeSubscription: (id: string) => Promise<void>;
  toggle: (id: string) => Promise<void>;
  confirmPending: (id: string) => Promise<void>;
  revertPending: (id: string) => Promise<void>;
  dismissAutoReverted: () => void;
}

const persistStatus = async (
  id: string,
  status: Status,
  pendingSince: number | null,
): Promise<void> => {
  const { error } = await supabase
    .from('subscriptions')
    .update({
      status,
      pending_since: pendingSince != null ? new Date(pendingSince).toISOString() : null,
    })
    .eq('id', id);
  if (error) throw error;
};

export const useSubscriptionStore = create<State>((set, get) => {
  const settle = async (id: string, kind: 'confirm' | 'revert'): Promise<void> => {
    const sub = get().subs.find((s) => s.id === id);
    if (!sub || !isPending(sub.status)) return;
    const next = settleStatus(sub.status, kind);
    if (!next) return;
    await persistStatus(id, next, null);
    set({
      subs: get().subs.map((s) =>
        s.id === id ? { ...s, status: next, pendingSince: null } : s,
      ),
    });
  };

  return {
    subs: [],
    loaded: false,
    autoRevertedIds: [],

    async load() {
      const userId = getUserId()!;
      const { data, error } = await supabase
        .from('subscriptions')
        .select('id, provider_id, name, monthly_cost, status, pending_since')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('name');
      if (error) throw error;

      const rows = (data ?? []) as SubscriptionRow[];
      const now = Date.now();
      const reverted: string[] = [];
      const subs: Subscription[] = [];

      for (const r of rows) {
        const sub = rowToSub(r);
        if (
          isPending(sub.status) &&
          sub.pendingSince !== null &&
          now - sub.pendingSince > STALE_MS
        ) {
          const revertedStatus = autoRevert(sub.status);
          if (revertedStatus !== null) {
            await persistStatus(sub.id, revertedStatus, null);
            subs.push({ ...sub, status: revertedStatus, pendingSince: null });
            reverted.push(sub.id);
          } else {
            subs.push(sub);
          }
        } else {
          subs.push(sub);
        }
      }

      set({ subs, loaded: true, autoRevertedIds: reverted });
    },

    async addSubscription({ providerId, name, monthlyCost }) {
      const id = newId();
      const userId = getUserId()!;
      const { error } = await supabase.from('subscriptions').insert({
        id,
        provider_id: providerId,
        name,
        monthly_cost: monthlyCost,
        status: 'active' satisfies Status,
        user_id: userId,
      });
      if (error) throw error;
      const sub: Subscription = {
        id,
        providerId,
        name,
        monthlyCost,
        status: 'active',
        pendingSince: null,
      };
      set({
        subs: [...get().subs, sub].sort((a, b) => a.name.localeCompare(b.name)),
      });
    },

    async updateSubscription(id, patch) {
      if (patch.name === undefined && patch.monthlyCost === undefined) return;
      const updates: { name?: string; monthly_cost?: number } = {};
      if (patch.name !== undefined) updates.name = patch.name;
      if (patch.monthlyCost !== undefined) updates.monthly_cost = patch.monthlyCost;
      const { error } = await supabase
        .from('subscriptions')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
      set({
        subs: get()
          .subs.map((s) =>
            s.id === id
              ? {
                  ...s,
                  ...(patch.name !== undefined ? { name: patch.name } : {}),
                  ...(patch.monthlyCost !== undefined
                    ? { monthlyCost: patch.monthlyCost }
                    : {}),
                }
              : s,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      });
    },

    async removeSubscription(id) {
      const { error } = await supabase
        .from('subscriptions')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      set({ subs: get().subs.filter((s) => s.id !== id) });
    },

    async toggle(id) {
      const sub = get().subs.find((s) => s.id === id);
      if (!sub) return;
      const intent = intentFor(sub.status);
      if (!intent) return;
      const transition = nextOnToggle(sub.status);
      if (!transition) return;
      const action = resolveAction(sub, intent);
      if (!action) return;
      const { status: nextStatus } = transition;
      const pendingSince = Date.now();
      await persistStatus(id, nextStatus, pendingSince);
      set({
        subs: get().subs.map((s) =>
          s.id === id ? { ...s, status: nextStatus, pendingSince } : s,
        ),
      });
      runAction(action);
    },

    async confirmPending(id) {
      await settle(id, 'confirm');
    },

    async revertPending(id) {
      await settle(id, 'revert');
    },

    dismissAutoReverted() {
      set({ autoRevertedIds: [] });
    },
  };
});
