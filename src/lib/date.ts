const LAGOS_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Returns YYYY-MM-DD in Africa/Lagos time, offset by `daysAgo` (0 = today). */
export const lagosDay = (daysAgo = 0): string => {
  const target = new Date(Date.now() - daysAgo * 86_400_000);
  return LAGOS_FMT.format(target);
};
