import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const artists = sqliteTable('artists', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  bio: text('bio'),
});

export const releases = sqliteTable('releases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  artistId: integer('artist_id').notNull().references(() => artists.id),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  type: text('type', { enum: ['song', 'video', 'mixtape', 'album'] }).notNull(),
  style: text('style'),
  audioKey: text('audio_key'),
  coverKey: text('cover_key'),
  videoKey: text('video_key'),
  youtubeId: text('youtube_id'),
  description: text('description'),
  lyrics: text('lyrics'),
  credits: text('credits'),
  durationSeconds: integer('duration_seconds'),
  sizeBytes: integer('size_bytes'),
  videoSizeBytes: integer('video_size_bytes'),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
  plays: integer('plays').notNull().default(0),
  downloads: integer('downloads').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('releases_status_published_idx').on(t.status, t.publishedAt)]);

export const tracks = sqliteTable('tracks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  releaseId: integer('release_id').notNull().references(() => releases.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  title: text('title').notNull(),
  startsAtSeconds: integer('starts_at_seconds'),
});

export const posts = sqliteTable('posts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  body: text('body').notNull(),
  coverKey: text('cover_key'),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
});

export const dailyStats = sqliteTable(
  'daily_stats',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    releaseId: integer('release_id')
      .notNull()
      .references(() => releases.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    plays: integer('plays').notNull().default(0),
    downloads: integer('downloads').notNull().default(0),
  },
  (t) => [uniqueIndex('daily_stats_release_day_idx').on(t.releaseId, t.day)],
);
