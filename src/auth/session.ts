import { useSyncExternalStore } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

let current: Session | null = null;
let bootstrapped = false;
const listeners = new Set<() => void>();

const notify = (): void => {
  listeners.forEach((cb) => cb());
};

const subscribe = (cb: () => void): (() => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

const getSnapshot = (): Session | null => current;

export const bootstrapSession = async (): Promise<void> => {
  if (bootstrapped) return;
  bootstrapped = true;
  const { data } = await supabase.auth.getSession();
  current = data.session ?? null;
  notify();
  supabase.auth.onAuthStateChange((_event, session) => {
    current = session ?? null;
    notify();
  });
};

export const useSession = (): Session | null =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

export const getUserId = (): string | null => current?.user.id ?? null;

export const signOut = async (): Promise<void> => {
  await supabase.auth.signOut();
};

/**
 * Permanently delete the account: server-side wipe via the delete-account Edge Function,
 * then sign out. Required by App Store guideline 5.1.1(v).
 */
export const deleteAccount = async (): Promise<void> => {
  const { error } = await supabase.functions.invoke('delete-account', {
    method: 'POST',
  });
  if (error) throw error;
  await supabase.auth.signOut();
};
