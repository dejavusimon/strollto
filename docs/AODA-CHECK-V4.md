# V4 accessibility check against AODA (readability, colour contrast, text size)

Checked 7 Dec 2026 on the `v4` branch, a copy of V3.5 at commit 84af232 with nothing changed except its own saved-progress key.

## What AODA asks for

Under the Integrated Accessibility Standards Regulation (O. Reg. 191/11, section 14), public websites and web content in Ontario must meet WCAG 2.0 Level AA. The only exceptions are live captions (1.2.4) and audio description for pre-recorded video (1.2.5). The City of Toronto is a designated public-sector organisation, so any public launch of StrollTO would have to meet this. For readability, the parts that matter are:

- **1.4.3 Contrast (minimum):** text needs at least 4.5:1 against its background. Large text needs at least 3:1; that means 24 px and up, or 18.66 px and up in bold.
- **1.4.4 Resize text:** people must be able to zoom text to 200% without losing content or functions.
- **1.4.5 Images of text:** use real text, not pictures of text.
- **No minimum font size:** neither AODA nor WCAG sets one. Size is covered by 1.4.4, so people can make text bigger themselves.

CLAUDE.md sets a higher bar for this prototype, WCAG 2.1 AA. That adds 1.4.11 (icons and control borders at least 3:1) and 1.4.12 (text spacing). Those are listed under "Watch list" because AODA itself only requires WCAG 2.0.

## How it was checked

- **Colour tokens:** worked out the contrast of every text colour token in `src/ds/tokens.css` against every surface token, and of every hard-coded text colour in the design file and the design system.
- **Automated scan:** ran axe-core 4 (WCAG 2.0 A and AA rules) on 11 screens:
  - Phone at 390 × 844: Explore, List, Map, Stroll overview, Stop page and Compare.
  - Website at 1440 × 900: Explore, List, Map, Stroll page and Compare.
- **Text on photos, gradients and the map:** axe can't judge these, so I hid each piece of text and sampled the real pixels behind it. Each item is graded on the 10th-percentile pixel, so a few edge pixels don't count but a bright patch does.
- **Rendered text size:** measured on 13 screens, including SVG text and any scaling of the page.
- **Browser zoom:** emulated 200% zoom on the website (720 × 450 CSS pixels at 2× density).

## Fails under AODA (WCAG 2.0 AA)

| # | Rule | Where | What happens | Suggested fix |
|---|---|---|---|---|
| 1 | 1.4.4 Resize text | Phone app, every screen | Zoom is switched off: the viewport has `maximum-scale=1, user-scalable=no`, `touch-action: pan-x pan-y` is on every element, and `src/main.js` blocks the iPhone pinch gesture. Someone with low vision can't enlarge anything. | Allow page zoom again: drop `maximum-scale` and `user-scalable=no`, the gesture blocking and the global `touch-action` rule. Keep `touch-action: none` on the maps only. Then check that the bottom bars and sheets still sit right when zoomed. |
| 2 | 1.4.4 Resize text | Website, every page | Below 1200 px wide, the site shrinks the whole page to fit. Browser zoom at 200% makes the window 720 px wide in CSS terms, so the site shrinks to 0.6× and text ends up only 1.2× bigger (14 px becomes 16.8 px on screen, not 28 px). | Let the website reflow below 1200 px instead of scaling, at least when the browser is zoomed (for example, stop scaling when `devicePixelRatio` goes up). Then test at 200%. |
| 3 | 1.4.3 Contrast | Phone List grid and the Compare stroll picker | White stroll names (12 px bold) on cover photos fall to about 4.1:1 over bright parts of a photo (Guildwood Village's white columns). Most cards pass. | Darken the gradient behind the name (about 60% black at the text line), or add a soft dark text shadow. |
| 4 | 1.4.3 Contrast | Completion postcard stamp | The stamp text ("STROLL TO ★" and the date, 11 px) is `#C98A00` on `#FFF8E2`: **2.78:1**. | Use `--accent-ink` (`#6E4D00`) for the stamp text: about 7.3:1. Keep the dashed border gold. |
| 5 | 4.1.2 Name, role, value (Level A, not readability) | Search box, phone and website | `aria-controls` points to the results list (`q-ph-list`, `q-web-list`), but the list isn't on the page until results appear. axe reports this as critical. | Only set `aria-controls` while the list is shown. |

## Passes

- **Colour tokens:** every text and background pair the app actually uses for text passes 4.5:1.

  | Text token | Lowest contrast on any surface token | On white |
  |---|---|---|
  | `--ink` #1F2430 | 12.71 | 15.52 |
  | `--body` #3A4050 | 8.47 | 10.35 |
  | `--muted` #596070 | 5.16 (on surface-strong) | 6.30 |
  | `--primary` #274490 | 7.43 | 9.07 |
  | `--error` #B42318 | 5.38 | 6.57 |
  | `--accent-ink` #6E4D00 | 6.31 | 7.71 |
  | `--success-ink` #1F5E3A | 6.32 | 7.72 |

- **Text on coloured backgrounds:**
  - White on primary blue: 9.07.
  - Muted white `#D3DBEE` on primary: 6.54.
  - Ink on marigold: 7.72.
  - White on success green: 5.05.
  - White on error red: 6.57.
- **Marigold:** `#F2A900` is never used for text, only for fills, which fits the design rules.
- **axe:** found no contrast failures on solid backgrounds on any of the 11 screens.
- **Images of text:** none. The interface text is real text.
- **Map pin numbers:** ink on white pins (15.5:1) and white on guided-walk blue pins (9.07:1).

## Watch list (not AODA failures, but worth fixing)

**Tokens that must never be used for text.** None of them is used for text today. A lint check or a comment in `tokens.css` would keep it that way.

| Token | Contrast on surfaces | Note |
|---|---|---|
| `--accent` #F2A900 | 1.65–2.01 | |
| `--border-strong` #878D99 | 2.73–3.33 | |
| `--route-upcoming` #6F7584 | 3.78–4.61 | |
| `--success` #2E7D4F | 4.13–5.05 | Fails on every soft surface; use `--success-ink` for text. |

**Icons and control borders (WCAG 2.1 1.4.11, which this project targets):**
- The saved bookmark and the medal use gold `#C98A00` on `#FFF3D1`: 2.67:1, below 3:1. A darker gold such as `#A87200` would pass.
- `--border-strong` used as a control border on `--surface-soft` (2.93) or `--surface-strong` (2.73) would fail. On canvas and white it passes (3.14 and 3.33).

**Small text.** AODA and WCAG don't set a minimum, but these are the smallest pieces of text in the app:
- **Walking-time meter on the website stroll page:** its stop numbers and the "longest stretch" label are SVG text that scales with the window. They are 11.9 px at 1440 wide and **7.3 px at 1100 wide**. This is the only text that gets truly too small. Draw the labels as HTML, or give the SVG a fixed font size.
- **11 px:** map pin numbers and "Guided walk" tags on the phone map, the "Sample" tag, the profile badge count, the "Drawing" credit labels on the List grid, and the postcard stamp.
- **Body text** is 14–16 px. A floor of 12 px for labels and 16 px for anything read while walking (stop stories) would make the app easier to read outdoors.

**Map clutter.** Where pins overlap, the next pin or the not-step-free badge covers the stop numbers. The List view has the same information, so this isn't a failure. Grouping nearby pins at low zoom would help.

## Not covered

- I didn't check the walk buddy (AR), the camera, the Me and badges screens beyond their colours, or the postcard and complete screens beyond their colours.
- I didn't do keyboard and screen-reader passes, captions, or real-device zoom (Android "Force enable zoom", iOS Larger Text). The full AA audit should cover them.
