import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import type { Database } from './database.types';

// Lazy — throws at first use if env vars are missing, not at import.
let _client: SupabaseClient<Database> | null = null;

export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_target, prop) {
    if (!_client) {
      _client = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      });
    }
    return (_client as SupabaseClient<Database>)[prop as keyof SupabaseClient<Database>];
  },
});
