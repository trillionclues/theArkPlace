export const BASE_STYLES = [
  'Worship',
  'Praise',
  'Choir',
  'Highlife',
  'Igbo',
  'Yoruba',
] as const;

/**
 * Merges the canonical style list with any additional styles present in D1,
 * preserving case-insensitive uniqueness.
 */
export const mergeStyles = (dbStyles: Array<string | null | undefined>): string[] => {
  const seen = new Set<string>(BASE_STYLES.map((s) => s.toLowerCase()));
  const result: string[] = [...BASE_STYLES];

  for (const raw of dbStyles) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
};
