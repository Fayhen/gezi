# Product

<!-- impeccable:product-schema 1 -->

The spec in `docs/specs/gezi-specs.md` is the authority. This file summarises the product facts that design work needs; where the two differ, the spec wins.

## Platform

web

## Users

Self-learners, teachers and students of Chinese writing, with no primary audience: a decision should not favour one group at another's expense.

The person at the screen and the person writing on the sheet are often not the same. A teacher prepares handouts for a class, and a parent prints paper for a child. The person who sets up the sheet may not know what each grid is for, so each grid type carries its Hanzi, pinyin and a plain-language purpose. The writer may be a beginner or a child, which the large-cell presets serve.

## Product Purpose

Gézi (格子) is a free, open-source generator of Chinese writing paper: 方格, 田字格, 米字格, 井字格, 回宫格, 米字回宫格 and 四线三格. The user sets paper size, cell size, guides and colours, sees the sheet update as they go, and downloads a vector PDF. A calligraphy mode fills the grid with model characters and pinyin to trace (behind an opt-in until v1.1).

Success: the default sheet downloads in one click from the home page, and a printed sheet measures what it claims (10 cells of 9 mm = 90 mm ± 0.5 mm at 100% scale).

## Positioning

Free paper with exact physical measurements: a vector PDF where 9 mm prints at 9 mm, with no account, no watermark and no page limit. Everything runs in the browser, and any sheet fits in a link.

## Operating Context

- Many visitors arrive from search on a phone, download the PDF and print it later or on another device. Desktop is the place for fine-tuning a sheet next to a printer. Both are first-class.
- The output is paper. The PDF is printed at 100%, and the "How to print" page explains how. The sheet itself stays white in the dark theme.
- Links carry the whole sheet, so a teacher can share exact settings with a class.
- After the first visit the editor works offline as an installable PWA.
- Interface in English, Brazilian Portuguese and Simplified Chinese, on routes `/en/`, `/pt-br/` and `/zh/`.

## Capabilities and Constraints

- One editor screen: controls on one side and the sheet in true proportion on the other, with "Download PDF" always visible. On phones, the preview sits on top and the controls are in a bottom drawer with tabs.
- A gallery of 15 ready-made sheets, each with an SEO page and PDFs built in advance.
- No accounts, no server storage, no cookies, no third-party trackers and no usage metrics in v1. No data leaves the browser.
- No ads, no pop-ups, no email requests. Warnings appear next to the control that caused them, never in a modal.
- Non-goals for v1: freehand drawing, handwriting recognition, AI-generated exercises and native apps.
- Undecided: own domain (after v1.0), stroke order from Arphic data (v1.2), ready-made character lists for the calligraphy mode (after M5).

## Brand Commitments

- Name: Gézi (格子), `gezi`.
- The visual reference is `docs/design/`, exported from Claude Design, with its tokens in `docs/design/tokens.css`. The four print colour styles (Red as the default, Green, Black, Blue) come from those tokens.
- The footer credit on the sheet starts off. A discreet "Support" link in the site footer is acceptable.
- Generated sheets are CC0. The code is MIT.

## Evidence on Hand

- The 15 presets, their thumbnails drawn by the renderer, and the reference composition sheet (`composition-420-tian`) used as golden test nº 1.
- No testimonials, user counts, usage metrics or press exist. Do not invent them.

## Product Principles

1. No friction: one click from arrival to a printable PDF, and nothing asked of the user in return.
2. Physical accuracy over screen appearance: the printed millimetre is the measure of correctness.
3. Everything on the client: privacy and offline use are features, not trade-offs.

## Accessibility & Inclusion

WCAG 2.2 AA: contrast, visible focus, touch targets of at least 44 px, and the full flow operable by keyboard. Every control has a label, and numeric fields state their unit. Respects `prefers-reduced-motion` and `prefers-color-scheme`. No serious or critical axe-core violations in any of the three languages.
