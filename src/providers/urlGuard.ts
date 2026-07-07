// Catalog URLs are handed to window.open; only allow https so a poisoned
// cache / row can't inject javascript:, file:, or arbitrary app schemes.
// Dependency-free on purpose: imported by both catalog (ingest) and
// actions (execution) without dragging in supabase.
export const isHttpsUrl = (v: unknown): v is string => {
  if (typeof v !== 'string') return false;
  try {
    return new URL(v).protocol === 'https:';
  } catch {
    return false;
  }
};
