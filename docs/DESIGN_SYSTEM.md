# Design system

The screenshots in `docs/design/` are the source of truth. Warm, editorial, like a music magazine, structured with 1px dividers, subtle outlines, and a high-contrast dark hero and footer band.

## Implementation (Tailwind CSS v4)

- Styled with **Tailwind CSS v4** (`@tailwindcss/vite` in `astro.config.mjs`, `src/styles/global.css` imported in `src/layouts/Base.astro`).
- Colours and fonts below are defined in `@theme` in `src/styles/global.css`.
- Do not use default Tailwind palette colours or external UI component libraries.

## Colour

```css
--cream: #FDF9EE;      /* page background */
--tint: #F4EEDD;       /* quiet surfaces, badges */
--digest: #FAF0CA;     /* butter Weekly Digest box */
--ink: #1A1703;        /* text, hero, dark footer, player */
--body: #4C4632;       /* paragraphs */
--muted: #6B6450;      /* meta lines */
--line: #E5DAC6;       /* 1px light dividers and outlines */
--dark-line: #3D3505;  /* 1px dividers on dark backgrounds */
--brown: #82511A;      /* primary action, active filter, labels */
--peach: #F5B981;      /* primary action & accents on dark */
--butter: #F8E9A8;     /* headings on dark */
--teal: #00647E;       /* video badge */
```

## Type & Sizes (1280px desktop / 390px mobile)

- Fonts: `Newsreader` 400 (serif headings), `Lato` 400 & 700 (UI, nav, body, labels).
- Side padding: `32px` at `1280px` desktop, `16px` at `390px` mobile.
- Header: `64px` tall on desktop, white (`#FFFFFF`) background; nav links `13px` bold (`Music`, `Videos`, `Mixtapes`, `Lyrics & Gist`, `Charts`), no public Admin button.
- Hero: `500px` tall on desktop (`380px` mobile), full-bleed width with gradient scrim. Eyebrow `12px`, title `48px` serif (`32px` mobile), description `15px`. Hero buttons `44px` tall, `14px` text; secondary buttons have a thin light outline.
- Main layout: Main column + `345px` sidebar with a `1px` vertical divider between them.
- Section eyebrow: `11px` uppercase; `"Fresh Music, Videos & Mixtapes"` heading `36px`; sidebar headings `26px`.
- Filters: `30px` tall pills, `12px` text. Active is solid `--brown`, others outlined.
- Feed rows: `80px` square thumbnail, `1px` divider, `20px` vertical padding. Badge `11px` on tinted background, meta `11px`, title `20px` serif, description `13px`. Row buttons `36px` tall, `13px` text: solid `--brown` `Stream`/`Watch`, outlined `MP3`/`MP4`.
- Chart: `14px` bold sans rank (`01`–`05`), `15px` title, `13px` artist, `32px` outlined play circle, `1px` dividers between rows.
- Weekly Digest: Butter (`--digest`) box with subtle border and `--brown` pill CTA.
- Dark bottom band: `--ink` background with `Weekly Worship Charts` and `Follow The Ark Place`.
- Player bar: Fixed to bottom, compact on `390px` mobile, full progress & controls on desktop.
