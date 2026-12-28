export const formatDuration = (seconds: number | null): string | null => {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const formatCount = (count: number): string => {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(count);
};

export const formatBytes = (bytes: number | null): string | null => {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatDate = (date: Date | null): string => {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

export const isMockAudio = (audioKey: string | null): boolean =>
  Boolean(audioKey && audioKey.startsWith('/mock/'));

export const downloadHref = (slug: string, audioKey: string | null): string =>
  isMockAudio(audioKey) ? '/mock/sample.mp3' : `/api/download/${slug}`;

export const filterCategory = (type: string): 'audio' | 'video' | 'mixtape' => {
  if (type === 'video') return 'video';
  if (type === 'mixtape') return 'mixtape';
  return 'audio';
};

export const typeBadge = (type: string): string => {
  if (type === 'video') return '[VIDEO] Concert';
  if (type === 'mixtape') return '[MIXTAPE]';
  if (type === 'album') return '[MP3] Album';
  return '[MP3] Audio';
};

export const typeLabel = (type: string): string => {
  if (type === 'video') return 'VIDEO';
  if (type === 'mixtape') return 'MIXTAPE';
  if (type === 'album') return 'ALBUM';
  return 'AUDIO';
};
