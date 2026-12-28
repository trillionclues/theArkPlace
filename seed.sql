INSERT OR IGNORE INTO artists (name, slug, bio) VALUES
  ('Tobi Adeyemi', 'tobi-adeyemi', 'Acoustic worship leader and songwriter based in Lagos.'),
  ('Harbor Choir', 'harbor-choir', 'Twenty-voice sanctuary choir recording live congregational sessions.'),
  ('Miriam Boateng', 'miriam-boateng', 'Contemporary gospel vocalist and pianist.'),
  ('Kofi Mensah & Brass', 'kofi-mensah-brass', 'Live horn-driven praise collective blending brass and highlife rhythms.'),
  ('Selector Gideon', 'selector-gideon', 'Curator of non-stop Sunday praise and midweek worship mixtapes.');

UPDATE releases
SET
  audio_key = COALESCE(audio_key, '/mock/sample.mp3'),
  cover_key = COALESCE(cover_key, '/mock/cover-1.jpg'),
  lyrics = COALESCE(
    lyrics,
    'When the noise of the city fades to quiet,' || char(10) ||
    'You lead me beside the still waters again;' || char(10) ||
    'No storm can outsing the peace You carry,' || char(10) ||
    'In Your presence my weary heart is whole.'
  ),
  credits = COALESCE(credits, 'Intimate piano-led worship single recorded in one take with full lyrics included.'),
  duration_seconds = COALESCE(duration_seconds, 258),
  size_bytes = COALESCE(size_bytes, 4128000),
  downloads = CASE WHEN downloads = 0 THEN 18400 ELSE downloads END,
  plays = CASE WHEN plays = 0 THEN 24100 ELSE plays END
WHERE slug = 'still-waters';

INSERT OR IGNORE INTO releases (
  artist_id, title, slug, type, style, audio_key, cover_key, youtube_id,
  lyrics, credits, duration_seconds, size_bytes, status, published_at, plays, downloads
) VALUES
  (
    (SELECT id FROM artists WHERE slug = 'harbor-choir'),
    'Morning Glory Session',
    'morning-glory-session',
    'song',
    'worship',
    '/mock/sample.mp3',
    '/mock/hero-choir.jpg',
    'dQw4w9WgXcQ',
    'Before the sun breaks over quiet roofs,' || char(10) ||
    'Your mercy meets us in the morning air;' || char(10) ||
    'No shadow lingers where Your voice has called,' || char(10) ||
    'We lift our hands and find our refuge there.',
    'Recorded live at Harbor Hall with full brass, Hammond organ, and sanctuary choir. Stream the audio single, watch the concert film, or download the master track.',
    495,
    7920000,
    'published',
    unixepoch() - 3600,
    51200,
    48200
  ),
  (
    (SELECT id FROM artists WHERE slug = 'tobi-adeyemi'),
    'Quiet Courtyard',
    'quiet-courtyard',
    'song',
    'acoustic',
    '/mock/sample.mp3',
    '/mock/cover-1.jpg',
    NULL,
    'When the noise of the market fades to dusk,' || char(10) ||
    'You lead me out beside the quiet well;' || char(10) ||
    'Every anxious thought grows still inside Your peace,' || char(10) ||
    'And my grateful heart has wonders left to tell.',
    'Intimate one-take acoustic guitar and vocal recording with handwritten chord sheet.',
    258,
    4128000,
    'published',
    unixepoch() - 86400,
    24100,
    18400
  ),
  (
    (SELECT id FROM artists WHERE slug = 'kofi-mensah-brass'),
    'Jubilee Horn Medley (Live Film)',
    'jubilee-horn-medley',
    'video',
    'praise',
    '/mock/sample.mp3',
    '/mock/cover-3.jpg',
    'jfKfPfyJRdk',
    NULL,
    'Full brass section, Hammond organ, and choir captured in one continuous live room take.',
    495,
    7920000,
    'published',
    unixepoch() - 172800,
    34900,
    28500
  ),
  (
    (SELECT id FROM artists WHERE slug = 'miriam-boateng'),
    'Lamp Unto My Steps',
    'lamp-unto-my-steps',
    'song',
    'worship',
    '/mock/sample.mp3',
    '/mock/cover-2.jpg',
    NULL,
    'Step by step You light the narrow road,' || char(10) ||
    'Not a mile ahead, just enough for today;' || char(10) ||
    'Grace for the climbing, song for the valley,' || char(10) ||
    'Faithful through every turn along the way.',
    'Piano-led devotional single written for evening prayer gatherings.',
    232,
    3712000,
    'published',
    unixepoch() - 259200,
    31500,
    27400
  ),
  (
    (SELECT id FROM artists WHERE slug = 'selector-gideon'),
    'Sunday Praise & Highlife Mix Vol. 4',
    'sunday-praise-highlife-vol-4',
    'mixtape',
    'highlife',
    '/mock/sample.mp3',
    '/mock/cover-4.jpg',
    NULL,
    NULL,
    'Non-stop 42-minute uplifting praise and highlife gospel medley for commutes and fellowships.',
    2530,
    40480000,
    'published',
    unixepoch() - 345600,
    38700,
    31000
  ),
  (
    (SELECT id FROM artists WHERE slug = 'harbor-choir'),
    'Upper Room Sessions (EP)',
    'upper-room-sessions-ep',
    'album',
    'worship',
    '/mock/sample.mp3',
    '/mock/cover-4.jpg',
    NULL,
    NULL,
    'Four-track live worship project recorded with congregation and acoustic percussion.',
    1140,
    18240000,
    'published',
    unixepoch() - 432000,
    19200,
    14900
  ),
  (
    (SELECT id FROM artists WHERE slug = 'tobi-adeyemi'),
    'Dawn Watch (Acoustic Video)',
    'dawn-watch-acoustic-video',
    'video',
    'acoustic',
    '/mock/sample.mp3',
    '/mock/cover-1.jpg',
    '5qap5aO4i9A',
    NULL,
    'Stripped-back morning session filmed on location with cello and acoustic guitar.',
    284,
    4544000,
    'published',
    unixepoch() - 518400,
    15800,
    11200
  ),
  (
    (SELECT id FROM artists WHERE slug = 'selector-gideon'),
    'Midnight Devotional Mix Vol. 2',
    'midnight-devotional-mix-vol-2',
    'mixtape',
    'worship',
    '/mock/sample.mp3',
    '/mock/cover-2.jpg',
    NULL,
    NULL,
    'Slow-tempo instrumental and vocal worship blend arranged for late-night prayer.',
    2180,
    34880000,
    'published',
    unixepoch() - 604800,
    12900,
    9400
  );

INSERT INTO tracks (release_id, position, title, starts_at_seconds)
SELECT r.id, 1, 'Joyful Morning Intro', 0
FROM releases r
WHERE r.slug = 'sunday-praise-highlife-vol-4'
  AND NOT EXISTS (
    SELECT 1 FROM tracks t WHERE t.release_id = r.id AND t.position = 1
  );

INSERT INTO tracks (release_id, position, title, starts_at_seconds)
SELECT r.id, 2, 'Cedar & Brass Praise', 380
FROM releases r
WHERE r.slug = 'sunday-praise-highlife-vol-4'
  AND NOT EXISTS (
    SELECT 1 FROM tracks t WHERE t.release_id = r.id AND t.position = 2
  );

INSERT INTO tracks (release_id, position, title, starts_at_seconds)
SELECT r.id, 1, 'Open the Gates', 0
FROM releases r
WHERE r.slug = 'upper-room-sessions-ep'
  AND NOT EXISTS (
    SELECT 1 FROM tracks t WHERE t.release_id = r.id AND t.position = 1
  );

INSERT INTO tracks (release_id, position, title, starts_at_seconds)
SELECT r.id, 2, 'Resting in Grace', 290
FROM releases r
WHERE r.slug = 'upper-room-sessions-ep'
  AND NOT EXISTS (
    SELECT 1 FROM tracks t WHERE t.release_id = r.id AND t.position = 2
  );

INSERT OR IGNORE INTO posts (title, slug, body, cover_key, status, published_at) VALUES
  (
    'Harbor Choir Announces 10-City Autumn Worship Gathering',
    'harbor-choir-autumn-gathering',
    'Harbor Choir will open a ten-city acoustic worship tour this autumn, bringing stripped-back sanctuary arrangements and local choir collaborations to community halls.',
    '/mock/hero-choir.jpg',
    'published',
    unixepoch() - 7200
  ),
  (
    'Inside the Live Brass Session Behind Jubilee Horn Medley',
    'inside-jubilee-horn-medley-session',
    'Kofi Mensah & Brass spent two days miking vintage horns and Hammond cabinets in a wooden rehearsal room to capture an unhurried, congregation-ready live sound.',
    '/mock/cover-3.jpg',
    'published',
    unixepoch() - 93600
  ),
  (
    'How Acoustic Choirs Are Bringing Handwritten Chord Sheets Back',
    'acoustic-choirs-handwritten-chord-sheets',
    'From small living-room fellowships to Sunday gatherings, songwriters are publishing plain chord charts alongside their singles so any church pianist can learn them in minutes.',
    '/mock/cover-1.jpg',
    'published',
    unixepoch() - 180000
  );
