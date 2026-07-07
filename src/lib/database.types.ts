// Hand-authored from supabase/schema.sql — no CLI available.
// Keep in sync if schema changes.

export type Status = 'active' | 'inactive' | 'pendingCancel' | 'pendingResume';

export type ProviderUrls = { cancel: string; resume: string };

export interface Database {
  public: {
    Tables: {
      providers: {
        Row: {
          id: string;
          display_name: string;
          default_monthly_cost: number;
          urls: ProviderUrls;
          schema_version: number;
        };
        Insert: {
          id: string;
          display_name: string;
          default_monthly_cost: number;
          urls: ProviderUrls;
          schema_version?: number;
        };
        Update: {
          id?: string;
          display_name?: string;
          default_monthly_cost?: number;
          urls?: ProviderUrls;
          schema_version?: number;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          provider_id: string;
          name: string;
          monthly_cost: number;
          status: Status;
          pending_since: string | null;
          deleted_at: string | null;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          provider_id: string;
          name: string;
          monthly_cost: number;
          status: Status;
          pending_since?: string | null;
          deleted_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider_id?: string;
          name?: string;
          monthly_cost?: number;
          status?: Status;
          pending_since?: string | null;
          deleted_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscription_reminders: {
        Row: {
          subscription_id: string;
          user_id: string;
          reminder_date: string;
          reminder_recurring: boolean;
          reminder_lead_days: number;
          last_sent_at: string | null;
          updated_at: string;
        };
        Insert: {
          subscription_id: string;
          user_id: string;
          reminder_date: string;
          reminder_recurring?: boolean;
          reminder_lead_days?: number;
          last_sent_at?: string | null;
          updated_at?: string;
        };
        Update: {
          subscription_id?: string;
          user_id?: string;
          reminder_date?: string;
          reminder_recurring?: boolean;
          reminder_lead_days?: number;
          last_sent_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
