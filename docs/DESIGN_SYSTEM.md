# Design system

Warm, editorial, like a music magazine. Type and spacing do the organising: **no cards, no borders, no gradients on controls**.

Colours and fonts were matched by eye from the screenshots. Confirm them against the original design file.

## Colour

```css
:root {
  --cream: #fdf9ee; /* page */
  --tint: #f4eedd; /* quiet buttons, feature band */
  --ink: #1a1703; /* text, footer */
  --body: #4c4632; /* paragraphs */
  --muted: #6b6450; /* meta lines */
  --brown: #82511a; /* primary action, active filter, labels */
  --peach: #f5b981; /* player accent on dark */
  --butter: #f8e9a8; /* headings on dark */
}
```

Peach and butter are for dark backgrounds only.

## Type

| Use                   | Font           | Desktop / mobile |
| --------------------- | -------------- | ---------------- |
| Page hero             | Newsreader 400 | 54 / 38 px       |
| Section title         | Newsreader 400 | 40 / 32 px       |
| Release title         | Newsreader 400 | 23 px            |
| Body                  | Lato 400       | 15 to 17 px      |
| Buttons, artist names | Lato 700       | 15 px            |
| Meta                  | Lato 400       | 13 px            |

## Spacing and layout

- Steps: 8, 12, 18, 24, 40, 56, 72 px
- Page side padding: 56 px desktop, 20 px mobile
- Two columns (feed and side list) wrap to one on narrow screens
- Images are square for releases and wide for the hero, with square corners

## Components

| Component      | Rules                                                             |
| -------------- | ----------------------------------------------------------------- |
| Primary button | Brown fill, white text, pill, 48 px high                          |
| Quiet button   | Tint fill, ink text, pill                                         |
| Text action    | No fill, brown or ink, at least 44 px high                        |
| Filter         | Text only; active is brown and bold                               |
| Release row    | Cover, title, artist, meta, actions; space between rows, no lines |
| Chart row      | Large serif number in brown, title, artist                        |
| Player bar     | Dark, fixed to the bottom, peach play button and progress         |

## Accessibility

- Text contrast at least 4.5:1
- Every control reachable by keyboard with a visible focus outline
- Icon-only buttons have an `aria-label`
- Covers that repeat the title use empty `alt`
- Never signal state by colour alone: the active filter is also bold and has `aria-pressed`

## Words

Plain and warm. Buttons say what happens: "Play", "Download MP3", "Watch video", "Send us your song".
