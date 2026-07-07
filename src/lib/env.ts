// env values are read lazily so tsc && vite build succeeds without a real .env.
// Missing keys throw at runtime when the supabase client is first used.

const getRequired = (key: string): string => {
  const value = import.meta.env[key] as string | undefined;
  if (!value) {
    throw new Error(`Missing env var "${key}". Set it in .env.`);
  }
  return value;
};

// Lazy getters — no throw at module eval time (build time).
export const env = {
  get supabaseUrl(): string {
    return getRequired('VITE_SUPABASE_URL');
  },
  get supabaseAnonKey(): string {
    return getRequired('VITE_SUPABASE_ANON_KEY');
  },
};
