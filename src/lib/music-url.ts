export interface MusicQuery {
  type?: string;
  style?: string;
  q?: string;
  letter?: string;
  page?: number;
}

export const buildMusicUrl = (params: MusicQuery): string => {
  const sp = new URLSearchParams();
  if (params.type) sp.set('type', params.type);
  if (params.style) sp.set('style', params.style);
  if (params.q) sp.set('q', params.q);
  if (params.letter) sp.set('letter', params.letter);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  const qs = sp.toString();
  return qs ? `/music?${qs}` : '/music';
};

export type LagosGroup = 'Today' | 'This week' | 'Earlier';

const lagosDateParts = (date: Date): { year: number; month: number; day: number } => {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [y, m, d] = fmt.format(date).split('-').map(Number);
  return { year: y, month: m, day: d };
};

export const getLagosGroup = (publishedAt: Date | null, now = new Date()): LagosGroup => {
  if (!publishedAt) return 'Earlier';
  const today = lagosDateParts(now);
  const item = lagosDateParts(publishedAt);

  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const itemUtc = Date.UTC(item.year, item.month - 1, item.day);
  const diffDays = Math.floor((todayUtc - itemUtc) / 86_400_000);

  if (diffDays <= 0) return 'Today';
  if (diffDays < 7) return 'This week';
  return 'Earlier';
};
