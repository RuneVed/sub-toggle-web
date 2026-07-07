import { useSyncExternalStore } from 'react';
import type { Intent, Subscription } from '@/types';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import {
  CATALOG_SCHEMA_VERSION,
  type Catalog,
  type CatalogEntry,
  type ProviderAction,
} from '@/providers/ProviderAdapter';
import defaultCatalog from '@/providers/defaultCatalog.json';
import { isHttpsUrl } from '@/providers/urlGuard';

const CACHE_KEY = 'catalog:v1';

const isValidEntry = (e: unknown): e is CatalogEntry => {
  if (typeof e !== 'object' || e === null) return false;
  const o = e as Record<string, unknown>;
  if (typeof o['id'] !== 'string') return false;
  if (typeof o['displayName'] !== 'string') return false;
  if (typeof o['defaultMonthlyCost'] !== 'number') return false;
  const u = o['urls'];
  if (typeof u !== 'object' || u === null) return false;
  const urls = u as Record<string, unknown>;
  return isHttpsUrl(urls['cancel']) && isHttpsUrl(urls['resume']);
};

const isValidCatalog = (c: unknown): c is Catalog => {
  if (typeof c !== 'object' || c === null) return false;
  const obj = c as { version?: unknown; entries?: unknown };
  return (
    obj.version === CATALOG_SCHEMA_VERSION &&
    Array.isArray(obj.entries) &&
    obj.entries.every(isValidEntry)
  );
};

const bundled: Catalog = isValidCatalog(defaultCatalog)
  ? defaultCatalog
  : { version: CATALOG_SCHEMA_VERSION, entries: [] };

let current: Catalog = bundled;
const listeners = new Set<() => void>();

const subscribe = (cb: () => void): (() => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

const getSnapshot = (): Catalog => current;

const setCatalog = (next: Catalog): void => {
  if (next === current) return;
  current = next;
  listeners.forEach((cb) => cb());
};

type ProviderRow = Database['public']['Tables']['providers']['Row'];

const fetchRemote = async (): Promise<Catalog | null> => {
  const { data, error } = await supabase
    .from('providers')
    .select('id, display_name, default_monthly_cost, urls, schema_version');
  if (error || !data) {
    if (error) console.warn('[catalog] fetch error:', error.message);
    return null;
  }
  const entries: CatalogEntry[] = [];
  for (const row of data as ProviderRow[]) {
    if (row.schema_version !== CATALOG_SCHEMA_VERSION) continue;
    const entry: unknown = {
      id: row.id,
      displayName: row.display_name,
      defaultMonthlyCost: row.default_monthly_cost,
      urls: row.urls,
    };
    if (isValidEntry(entry)) entries.push(entry);
  }
  const catalog: Catalog = { version: CATALOG_SCHEMA_VERSION, entries };
  return isValidCatalog(catalog) ? catalog : null;
};

const hydrateFromCache = (): void => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (isValidCatalog(parsed)) setCatalog(parsed);
  } catch (e) {
    console.warn('[catalog] cache hydrate failed:', e);
  }
};

const persistToCache = (catalog: Catalog): void => {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(catalog));
  } catch (e) {
    console.warn('[catalog] cache persist failed:', e);
  }
};

export const refreshCatalog = async (): Promise<void> => {
  const fresh = await fetchRemote();
  if (!fresh) return;
  setCatalog(fresh);
  persistToCache(fresh);
};

// Hydrate from localStorage synchronously, then fetch from Supabase.
hydrateFromCache();
void refreshCatalog();

export const useCatalog = (): { entries: ReadonlyArray<CatalogEntry> } => {
  const cat = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { entries: cat.entries };
};

export const getEntry = (providerId: string): CatalogEntry | undefined =>
  current.entries.find((e) => e.id === providerId);

export const resolveAction = (
  sub: Subscription,
  intent: Intent,
): ProviderAction | null => {
  const entry = getEntry(sub.providerId);
  if (!entry) return null;
  return { kind: 'deepLink', url: entry.urls[intent] };
};
