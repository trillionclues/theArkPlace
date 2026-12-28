# Initial implementation

Build in this order. Each phase ends with something you can show the client.

## Phase 0: Prove the pipeline

- [ ] Run the starter locally
- [ ] Deploy it as it is (see [DEPLOYMENT](DEPLOYMENT.md))
- [ ] Upload, play and download one real MP3 in production

**Done when** the song plays and downloads on your phone from the live address.

## Phase 1: Admin publishing

- [ ] `/admin` list of releases with draft and published filter
- [ ] React form: artist, title, type, style, lyrics, credits
- [ ] MP3 and cover upload with a progress bar
- [ ] Read duration and file size in the browser and save them
- [ ] YouTube field that accepts a full link and stores the video ID
- [ ] `POST`, `PUT` and `DELETE` under `/api/admin/releases`, validating input on the server
- [ ] Publish and unpublish

**Done when** the client can publish a song without your help.

## Phase 2: Public pages

- [ ] Base styles from [DESIGN_SYSTEM](DESIGN_SYSTEM.md)
- [ ] Home: song of the day, newest releases, top 10 by downloads
- [ ] Music & Releases: filters in the address (`?type=song&style=worship`), search, pages of 20
- [ ] Release page: player, download, video, lyrics, credits
- [ ] Custom player controls: play, pause, seek, time
- [ ] Lazy-loaded YouTube embeds
- [ ] 404 page

**Done when** every published release has a working page on desktop and mobile.

"Top 10 this week" needs dated play or download records. Phase 2 ranks by all-time downloads. Add an events table later if weekly ranking matters.

## Phase 3: Sharing and launch

- [ ] Title, description and share image for each release (this is the WhatsApp preview)
- [ ] WhatsApp share and copy link
- [ ] Sitemap and `robots.txt`
- [ ] Count plays once per song per visit
- [ ] News posts in admin and public pages
- [ ] Accessibility pass: keyboard, contrast, labels
- [ ] Load the first 10 releases

**Done when** a shared link shows the cover and title in WhatsApp.

## Later, only if asked

MP4 downloads, newsletter, public song submission, comments, artist pages with A to Z.

## Decisions to confirm with the client

- [ ] No MP4 download (the earlier design shows an HD video button)
- [ ] How artists send songs: WhatsApp number or email
- [ ] He has permission to offer each song for download
- [ ] Domain name and social links
