const LOCALE = 'nb-NO';
const CURRENCY = 'NOK';

/** Suffix for input adornments — single source for the literal `kr / mo`. */
export const CURRENCY_SUFFIX = 'kr / mo';

const formatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

export const formatAmount = (amount: number): string => formatter.format(amount);

export const formatMonthly = (amount: number): string => `${formatAmount(amount)}/mo`;

/** Parse a user-typed cost (comma or dot decimal). Null if not a valid non-negative number. */
export const parseCost = (input: string): number | null => {
  const trimmed = input.trim();
  if (trimmed === '') return null; // Number('') is 0; treat blank as invalid.
  // Number() (unlike parseFloat) rejects trailing garbage like "12abc" → NaN.
  const n = Number(trimmed.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
};
