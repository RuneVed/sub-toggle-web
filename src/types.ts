export type Status = 'active' | 'inactive' | 'pendingCancel' | 'pendingResume';

export type Intent = 'cancel' | 'resume';

export interface Subscription {
  id: string;
  providerId: string;
  name: string;
  monthlyCost: number;
  status: Status;
  pendingSince: number | null;
}

export interface Reminder {
  subscriptionId: string;
  reminderDate: number;
  reminderRecurring: boolean;
  reminderLeadDays: number;
}

export const isPending = (s: Status): s is 'pendingCancel' | 'pendingResume' =>
  s === 'pendingCancel' || s === 'pendingResume';

export const intentFor = (s: Status): Intent | null => {
  if (s === 'active') return 'cancel';
  if (s === 'inactive') return 'resume';
  return null;
};
