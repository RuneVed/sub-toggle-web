import { supabase } from '@/lib/supabase';
import { getUserId } from '@/auth/session';
import type { Reminder } from '@/types';

type ReminderRow = {
  subscription_id: string;
  user_id: string;
  reminder_date: string;
  reminder_recurring: boolean;
  reminder_lead_days: number;
};

const rowToReminder = (r: ReminderRow): Reminder => ({
  subscriptionId: r.subscription_id,
  reminderDate: new Date(r.reminder_date).getTime(),
  reminderRecurring: r.reminder_recurring,
  reminderLeadDays: r.reminder_lead_days,
});

export const getReminder = async (subscriptionId: string): Promise<Reminder | null> => {
  const { data, error } = await supabase
    .from('subscription_reminders')
    .select('subscription_id, user_id, reminder_date, reminder_recurring, reminder_lead_days')
    .eq('subscription_id', subscriptionId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToReminder(data as ReminderRow);
};

export const upsertReminder = async (reminder: {
  subscriptionId: string;
  reminderDate: number;
  reminderRecurring: boolean;
  reminderLeadDays: number;
}): Promise<void> => {
  const userId = getUserId()!;
  const { error } = await supabase.from('subscription_reminders').upsert({
    subscription_id: reminder.subscriptionId,
    user_id: userId,
    reminder_date: new Date(reminder.reminderDate).toISOString(),
    reminder_recurring: reminder.reminderRecurring,
    reminder_lead_days: reminder.reminderLeadDays,
  });
  if (error) throw error;
};

export const deleteReminder = async (subscriptionId: string): Promise<void> => {
  const { error } = await supabase
    .from('subscription_reminders')
    .delete()
    .eq('subscription_id', subscriptionId);
  if (error) throw error;
};
