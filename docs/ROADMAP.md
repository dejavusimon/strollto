# Roadmap: from prototype runtime to a real app

Today the app runs the Claude Design file through a small template player (`src/runtime/player.js`). That got it deployed and testable quickly, but it isn't a codebase people can grow: one 560 KB file holds all screens, data and logic. Each step below should land as its own pull request, with `npm run check` green.

## 1. Pull the data out (small)
- Move strolls, stops, community posts, featured picks and the City stroll list out of the logic into `src/data/*.json`.
- Add a `scripts/` importer for the City's StrollTO open data, so stories stay word for word and can be refreshed.
- Keep a test that every stop has a name, coordinates, a story and a credited photo (or `photoSoon`).

## 2. State and routing (medium)
- One store (React context with a reducer) for: saved strolls, the active walk, the plan (skipped stops), compare, stamps and the board.
- Real routes with a hash router, so GitHub Pages needs no server config: `#/`, `#/map`, `#/compare`, `#/stroll/:id`, `#/stroll/:id/stop/:n`, `#/stroll/:id/done`.
- Keep the current query links (`?s=…&skip=…`) working, because QR codes already in the wild use them.

## 3. Rebuild the screens as components (largest)
Work in this order, and remove each screen from the Claude Design template once its component replaces it:
1. Phone stop page (the core walking loop)
2. Phone overview, with Plan your walk
3. Completion, skip sheet and Explore
4. Phone map and compare
5. Website: home, stroll page, map, compare, guide page
6. Missions and stamps, the community board, and the walk buddy (AR placeholder)

Rewrite `src/ds/bundle.js` as ES-module React components with TypeScript types (`index.d.ts` is the starting point).

## 4. App polish
- PWA: a manifest and an offline cache for the stroll being walked, since the PRD asks for offline use.
- Real location: an optional "Near me" mode and arrival hints, with location kept on the device.
- French: string tables, so translators can work outside the code.

## 5. Before a public launch
- Photo permissions, or replacement team photos, for the Street View and third-party images.
- A licence for the code, and attribution for the City data under the Open Government Licence – Toronto.
- An accessibility audit with screen readers on iOS and Android.

## To-do (design)

- Website stroll page: bring back the Community board (hidden for now, 29 Nov; turn on `web.boardOn` in `design/Main.dc.html`, left column under Plan your walk).

## To-do from user-test feedback (not yet checked off)

From "PP and P Feedback with screens" (By screen tab), 29 Nov: 22 open items.

**Phone: Explore**
- Make the first screen say what the app is and draw people in, e.g. a welcome line, and a subtitle saying what a place like Danforth Village is. (P1 40:16, P4 05:40)

**Phone: Pick your own and matches**
- "Under 1 hour" is hard to answer for people who don't judge walk length. (P2 05:15)
- Browsing other strolls without search: only two matches were visible before he found the sideways cards. (P2 24:10)

**Phone: Stroll page**
- Explain local short forms like "the Don" and odd lines like "the farm on the site of Toronto's first zoo" (City text, word for word). (Pilot 2 04:15)
- Lots of photos but unclear what to expect on the walk. (P4 13:00)
- Seeing every stop first spoils the walk; idea: hide some stops as surprises along the way. (P4 10:40)

**Phone: Getting there and getting home**
- Show the nearest intersection at the start and end. (Pilot 2 07:10)
- Start Getting there and getting home from the user's location, or a saved home address under Me. (Pre-pilot 21:19)

**Phone: Compare**
- The second-stroll picker is "a lot of pictures"; he lost his place. (P2 11:30)

**Phone: At a stop**
- Show other visitors' photos once you arrive, e.g. "visited by X people last week". (P4 18:40)
- Too much to read at a stop; offer audio while walking. (P1 21:00 and 36:47, P2 21:10)
- A photo of Tom Longboat for his stop. (P2 21:10)
- Explain "stamp post". (P3 18:05)
- "Wander off the route" seems odd. (P4 21:30)
- How many stops are left: "Stop 3 done. 11 stops to go." was missed; make it prominent. (P2 22:40)
- Losing your place: a map you can open and close without the whole page changing; always show where am I, what's next, back and forward. (Pilot 2 11:17)

**Phone: Me**
- A personal map of where you've walked, favourite walks, and a home address for nearby picks. (Pre-pilot 35:50)

**Website**
- Show distance from the user on the home page; make clear filters carry to the Map; list/map toggle on one page. (Pre-pilot 42:38)
- Less self-serve for newcomers: a guided, personal suggestion (history, home, weather, location). (Pre-pilot 49:48)
- Warn when reordering stops makes a big detour; planning feels too advanced. (Pre-pilot 46:30)

**Closing comments (insight, no fix needed yet)**
- People make meaning on the walk themselves, like finding Graffiti Alley; supports discovery over showing everything. (P4 32:40)
