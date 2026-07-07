export type ProviderAction = { kind: 'deepLink'; url: string };

export interface CatalogEntry {
  readonly id: string;
  readonly displayName: string;
  readonly defaultMonthlyCost: number;
  readonly urls: { readonly cancel: string; readonly resume: string };
}

export interface Catalog {
  readonly version: 1;
  readonly entries: ReadonlyArray<CatalogEntry>;
}

export const CATALOG_SCHEMA_VERSION = 1;
