const c = globalThis.crypto as { randomUUID?: () => string } | undefined;

export const newId = (): string => {
  if (c?.randomUUID) return c.randomUUID();
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
};
