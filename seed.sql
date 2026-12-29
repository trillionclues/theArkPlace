INSERT OR IGNORE INTO artists (name, slug, bio) VALUES
  ('Tobi Adeyemi', 'tobi-adeyemi', 'Acoustic worship leader and songwriter based in Lagos.'),
  ('Harbor Choir', 'harbor-choir', 'Twenty-voice sanctuary choir recording live congregational sessions.'),
  ('Miriam Boateng', 'miriam-boateng', 'Contemporary gospel vocalist and pianist.'),
  ('Kofi Mensah & Brass', 'kofi-mensah-brass', 'Live horn-driven praise collective blending brass and highlife rhythms.'),
  ('Selector Gideon', 'selector-gideon', 'Curator of non-stop Sunday praise and midweek worship mixtapes.');

INSERT OR IGNORE INTO releases (
  artist_id, title, slug, type, style, audio_key, cover_key, youtube_id,
  description, lyrics, credits, duration_seconds, size_bytes, status, featured, published_at, plays, downloads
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
    'Recorded live at Harbor Hall with upright piano, strings, and full sanctuary choir.',
    'Before the sun breaks over quiet roofs,' || char(10) ||
    'Your mercy meets us in the morning air;' || char(10) ||
    'No shadow lingers where Your voice has called,' || char(10) ||
    'We lift our hands and find our refuge there.',
    'Lead Vocal & Choir: Harbor Choir' || char(10) ||
    'Produced By: Daniel Okafor' || char(10) ||
    'Recorded At: Harbor Hall, Lagos',
    495,
    7920000,
    'published',
    1,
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
    'Intimate one-take acoustic guitar and vocal recording with handwritten chord sheet.',
    'When the noise of the market fades to dusk,' || char(10) ||
    'You lead me out beside the quiet well;' || char(10) ||
    'Every anxious thought grows still inside Your peace,' || char(10) ||
    'And my grateful heart has wonders left to tell.',
    'Vocals & Guitar: Tobi Adeyemi' || char(10) ||
    'Mixed By: Grace Mensah' || char(10) ||
    'Recorded At: Courtyard Studio',
    258,
    4128000,
    'published',
    0,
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
    'Full brass section, Hammond organ, and choir captured in one continuous live room take.',
    NULL,
    'Horn Arrangement: Kofi Mensah' || char(10) ||
    'Hammond Organ: Samuel Boateng' || char(10) ||
    'Directed By: Esther Adewale',
    495,
    7920000,
    'published',
    0,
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
    'Piano-led devotional single written for evening prayer gatherings.',
    'Step by step You light the narrow road,' || char(10) ||
    'Not a mile ahead, just enough for today;' || char(10) ||
    'Grace for the climbing, song for the valley,' || char(10) ||
    'Faithful through every turn along the way.',
    'Lead Vocal & Piano: Miriam Boateng' || char(10) ||
    'Produced By: Caleb Mensah',
    232,
    3712000,
    'published',
    0,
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
    'Non-stop 42-minute uplifting praise and highlife gospel medley for commutes and fellowships.',
    NULL,
    'Curated & Mixed By: Selector Gideon' || char(10) ||
    'Mastered At: Ark Sound Room',
    2530,
    40480000,
    'published',
    0,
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
    'Four-track live worship project recorded with congregation and acoustic percussion.',
    NULL,
    'Performed By: Harbor Choir' || char(10) ||
    'Produced By: Daniel Okafor',
    1140,
    18240000,
    'published',
    0,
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
    'Stripped-back morning session filmed on location with cello and acoustic guitar.',
    NULL,
    'Acoustic Guitar & Vocal: Tobi Adeyemi' || char(10) ||
    'Cello: Naomi Osei',
    284,
    4544000,
    'published',
    0,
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
    'Slow-tempo instrumental and vocal worship blend arranged for late-night prayer.',
    NULL,
    'Curated By: Selector Gideon',
    2180,
    34880000,
    'published',
    0,
    unixepoch() - 604800,
    12900,
    9400
  );

UPDATE releases SET
  audio_key = COALESCE(audio_key, '/mock/sample.mp3'),
  cover_key = COALESCE(cover_key, '/mock/cover-1.jpg'),
  description = 'Intimate piano-led worship single recorded in one take with full lyrics included.',
  lyrics = COALESCE(
    lyrics,
    'When the noise of the city fades to quiet,' || char(10) ||
    'You lead me beside the still waters again;' || char(10) ||
    'No storm can outsing the peace You carry,' || char(10) ||
    'In Your presence my weary heart is whole.'
  ),
  credits = 'Vocals & Piano: Caleb Osei' || char(10) || 'Recorded At: Stillness Room',
  duration_seconds = COALESCE(duration_seconds, 258),
  size_bytes = COALESCE(size_bytes, 4128000),
  downloads = CASE WHEN downloads = 0 THEN 18400 ELSE downloads END,
  plays = CASE WHEN plays = 0 THEN 24100 ELSE plays END
WHERE slug = 'still-waters';

UPDATE releases SET
  description = 'Recorded live at Harbor Hall with upright piano, strings, and full sanctuary choir.',
  credits = 'Lead Vocal & Choir: Harbor Choir' || char(10) || 'Produced By: Daniel Okafor' || char(10) || 'Recorded At: Harbor Hall, Lagos',
  featured = 1
WHERE slug = 'morning-glory-session';

UPDATE releases SET
  description = 'Intimate one-take acoustic guitar and vocal recording with handwritten chord sheet.',
  credits = 'Vocals & Guitar: Tobi Adeyemi' || char(10) || 'Mixed By: Grace Mensah' || char(10) || 'Recorded At: Courtyard Studio'
WHERE slug = 'quiet-courtyard';

UPDATE releases SET
  description = 'Full brass section, Hammond organ, and choir captured in one continuous live room take.',
  credits = 'Horn Arrangement: Kofi Mensah' || char(10) || 'Hammond Organ: Samuel Boateng' || char(10) || 'Directed By: Esther Adewale'
WHERE slug = 'jubilee-horn-medley';

UPDATE releases SET
  description = 'Piano-led devotional single written for evening prayer gatherings.',
  credits = 'Lead Vocal & Piano: Miriam Boateng' || char(10) || 'Produced By: Caleb Mensah'
WHERE slug = 'lamp-unto-my-steps';

UPDATE releases SET
  description = 'Non-stop 42-minute uplifting praise and highlife gospel medley for commutes and fellowships.',
  credits = 'Curated & Mixed By: Selector Gideon' || char(10) || 'Mastered At: Ark Sound Room'
WHERE slug = 'sunday-praise-highlife-vol-4';

UPDATE releases SET
  description = 'Four-track live worship project recorded with congregation and acoustic percussion.',
  credits = 'Performed By: Harbor Choir' || char(10) || 'Produced By: Daniel Okafor'
WHERE slug = 'upper-room-sessions-ep';

UPDATE releases SET
  description = 'Stripped-back morning session filmed on location with cello and acoustic guitar.',
  credits = 'Acoustic Guitar & Vocal: Tobi Adeyemi' || char(10) || 'Cello: Naomi Osei'
WHERE slug = 'dawn-watch-acoustic-video';

UPDATE releases SET
  description = 'Slow-tempo instrumental and vocal worship blend arranged for late-night prayer.',
  credits = 'Curated By: Selector Gideon'
WHERE slug = 'midnight-devotional-mix-vol-2';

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
    'Harbor Choir will open a ten-city acoustic worship tour this autumn, bringing stripped-back sanctuary arrangements and local choir collaborations to community halls.' || char(10) || char(10) ||
    'Rather than relying on heavy backing tracks, the ensemble is traveling with an upright piano, acoustic strings, and a small horn section so every room can sing together without distraction.' || char(10) || char(10) ||
    'Live audio recordings from select evenings will be released on The Ark Place for streaming and free MP3 download throughout the season.',
    '/mock/hero-choir.jpg',
    'published',
    unixepoch() - 7200
  ),
  (
    'Inside the Live Brass Session Behind Jubilee Horn Medley',
    'inside-jubilee-horn-medley-session',
    'Kofi Mensah & Brass spent two days miking vintage horns and Hammond cabinets in a wooden rehearsal room to capture an unhurried, congregation-ready live sound.' || char(10) || char(10) ||
    'Instead of isolating each player in separate booths, the band arranged the room in a wide circle so the horns, organ, and choir could react to one another in real time.',
    '/mock/cover-3.jpg',
    'published',
    unixepoch() - 93600
  ),
  (
    'How Acoustic Choirs Are Bringing Handwritten Chord Sheets Back',
    'acoustic-choirs-handwritten-chord-sheets',
    'From small living-room fellowships to Sunday gatherings, songwriters are publishing plain chord charts alongside their singles so any church pianist can learn them in minutes.' || char(10) || char(10) ||
    'The shift has made it easier for smaller congregations to introduce new worship songs without needing complex stems or expensive software.',
    '/mock/cover-1.jpg',
    'published',
    unixepoch() - 180000
  ),
  (
    'Miriam Boateng Shares Notes From Her Evening Prayer Sessions',
    'miriam-boateng-evening-prayer-notes',
    'Vocalist Miriam Boateng has released a series of voice-memo sketches that later grew into her single Lamp Unto My Steps.' || char(10) || char(10) ||
    'She credits quiet weeknight gatherings and simple four-chord piano progressions for shaping the melody and lyrics.',
    '/mock/cover-2.jpg',
    'published',
    unixepoch() - 266400
  ),
  (
    'Selector Gideon on Curating Non-Stop Sunday Praise Mixtapes',
    'selector-gideon-curating-praise-mixtapes',
    'Putting together a forty-minute highlife and praise medley requires more than matching tempos; it means listening for key transitions that keep a room lifted.' || char(10) || char(10) ||
    'In a brief studio note, Selector Gideon shared how he pairs classic choir choruses with fresh brass-driven praise tracks.',
    '/mock/cover-4.jpg',
    'published',
    unixepoch() - 352800
  ),
  (
    'Why Single-Take Sanctuary Recordings Are Resonating Again',
    'single-take-sanctuary-recordings',
    'Listeners are increasingly drawn to live room recordings where you can hear wooden floors, breath, and unedited congregational harmony.' || char(10) || char(10) ||
    'Engineers across Lagos and Accra say keeping natural room ambience intact helps listeners feel present in the moment.',
    '/mock/hero-choir.jpg',
    'published',
    unixepoch() - 439200
  ),
  (
    'Tobi Adeyemi Opens Courtyard Studio for Young Songwriters',
    'tobi-adeyemi-courtyard-studio',
    'Acoustic worship leader Tobi Adeyemi has begun hosting monthly daytime sessions for emerging gospel writers who need a quiet space to record.' || char(10) || char(10) ||
    'Each session pairs a songwriter with a single ribbon microphone and an acoustic guitar or upright piano.',
    '/mock/cover-1.jpg',
    'published',
    unixepoch() - 525600
  ),
  (
    'Upper Room Sessions: Behind the Four-Track Live EP',
    'upper-room-sessions-behind-the-ep',
    'Harbor Choir recorded all four songs of Upper Room Sessions in a single Friday evening service with minimal overdubs.' || char(10) || char(10) ||
    'The EP focuses on patient, reflective arrangements built for midweek devotionals and quiet morning prayer.',
    '/mock/cover-4.jpg',
    'published',
    unixepoch() - 612000
  ),
  (
    'Brass Sections Return to Modern Highlife Gospel Arrangements',
    'brass-sections-highlife-gospel',
    'Trumpets, tenor saxophones, and trombones are taking center stage again in contemporary praise recordings.' || char(10) || char(10) ||
    'Arrangers say live horn lines bring a warmth and rhythmic lift that synthesized patches rarely match.',
    '/mock/cover-3.jpg',
    'published',
    unixepoch() - 698400
  ),
  (
    'Building a Church Choir Rehearsal Library From Scratch',
    'church-choir-rehearsal-library',
    'Choir directors shared practical tips on organizing vocal parts, plain-text lyric sheets, and reference recordings for weekly rehearsals.' || char(10) || char(10) ||
    'Keeping recordings accessible in standard MP3 format ensures every member can practice on their phone during the week.',
    '/mock/cover-2.jpg',
    'published',
    unixepoch() - 784800
  ),
  (
    'Midnight Devotional Mix Vol. 2: Track Notes and Themes',
    'midnight-devotional-mix-vol-2-notes',
    'Designed for late-night prayer and quiet reflection, Midnight Devotional Mix Vol. 2 blends gentle piano instrumentals with slow-tempo vocal worship.' || char(10) || char(10) ||
    'Each transition is mixed to avoid sudden volume spikes so the session flows smoothly from start to finish.',
    '/mock/cover-2.jpg',
    'published',
    unixepoch() - 871200
  ),
  (
    'Community Song Submissions Now Open for Seasonal Features',
    'community-song-submissions-open',
    'Independent gospel artists and local choirs can now submit master MP3s, cover artwork, and lyric sheets directly to our editorial team.' || char(10) || char(10) ||
    'Every submission is reviewed for audio clarity and published with full artist credits.',
    '/mock/cover-1.jpg',
    'published',
    unixepoch() - 957600
  );

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour'), 420, 310 FROM releases WHERE slug = 'morning-glory-session';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-1 day'), 380, 290 FROM releases WHERE slug = 'morning-glory-session';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour'), 310, 245 FROM releases WHERE slug = 'sunday-praise-highlife-vol-4';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-2 days'), 260, 210 FROM releases WHERE slug = 'jubilee-horn-medley';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-1 day'), 290, 195 FROM releases WHERE slug = 'lamp-unto-my-steps';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-3 days'), 210, 165 FROM releases WHERE slug = 'still-waters';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-4 days'), 175, 130 FROM releases WHERE slug = 'quiet-courtyard';

INSERT OR IGNORE INTO daily_stats (release_id, day, plays, downloads)
SELECT id, date('now', '+1 hour', '-14 days'), 340, 280 FROM releases WHERE slug = 'upper-room-sessions-ep';
