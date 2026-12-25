# Redesign progress

**Stage:** 2 of 2, building.
**Next:** finish the first branch below that is not merged.

## Done

- [x] Studied the project and asked the questions
- [x] Created `design_prototype` from `main` at `cf20582`
- [x] Built a test server with fake keys, a temporary database and sample weather (outside the project)
- [x] Took "before" screenshots
- [x] Reviewed the running site
- [x] Three previews shown (they live outside git)
- [x] Direction picked (stop 1): Iloilo afternoon with Habagat's Weather layout
- [x] Branch plan approved (stop 2)

## Measured before the redesign

| Check | Result |
|---|---|
| Sideways scrolling, signed in, at 390 px | Server screens and server list 89 px, other screens 10 px |
| Sideways scrolling, signed in, at 320 px | Server screens and server list 159 px, other screens 80 px |
| Sideways scrolling at 768 and 860 px | None |
| Contrast (axe, Warm palette) | Failures on all 13 screens tested, in light and dark. Lowest 2.48:1 light, 2.58:1 dark |
| Keyboard | "Skip to content" is the 7th stop, not the 1st. The hourly strip cannot be scrolled by keyboard |
| Page titles | "Zephyr Weather" on every screen |
| Build | Main JS 508 kB (164 kB compressed), CSS 49 kB (11 kB compressed) |

## Test results

Before any code change: lint and type check clean, 26 frontend tests and 1,011 Python tests passed.

| Branch | Lint, types, build | Frontend tests | Python tests | Looked at |
|---|---|---|---|---|
| foundation | Pass | 33 passed | 1,011 passed | Shared parts page in 3 palettes, light and dark, phone and desktop. No contrast failures |
| navigation | Pass | 39 passed | 1,011 passed | Menus, palette and account menu on phone and desktop, light and dark. No sideways scrolling from 320 to 1600 px |
| public | Pass | 49 passed | 1,011 passed | 144 views: 6 pages and user types, 3 palettes, light and dark, 320 to 1600 px. One small button at 320 px, fixed |
| weather | Pass | 44 passed | 1,011 passed | All kinds of weather, heat, cold, failure, search and tables, 320 to 1600 px, 3 palettes |
| servers | Pass | 45 passed | 1,011 passed | Every user type and bot state, cards and list, 320 to 1600 px, 3 palettes |
| music | Pass | 53 passed | 1,011 passed | Playing, paused, offline, effects, undo, moves without dragging, playlist sheets, 320 to 1600 px, 3 palettes |
| manage | Pass | 61 passed | 1,011 passed | Lists, empty and offline states, every dialog, failed load, 320 to 1600 px, 3 palettes, light and dark |
| polish | Pass | 66 passed | 1,011 passed | Every page at 320, 390 and 1280 px, light and dark, at 110% text; every main task from start to finish by mouse, touch or keyboard; contrast in 3 palettes. Not tried with a real screen reader |

## Branch plan (approved by the user on 25 Dec 2026)

Each branch starts from `design_prototype`, is tested, then merged back with `--no-ff` before the next one starts.

| # | Branch | What changes | Status |
|---|---|---|---|
| 1 | `design/foundation` | Colors for 3 palettes in light and dark, fonts, sizes, spacing, working density, buttons, fields, lists, sheets, toasts, skeletons, error and empty states, icon | Merged |
| 2 | `design/navigation` | Top bar, phone tabs, server menu and switcher, command palette, page titles, skip link, footer, mini player, banners | Merged |
| 3 | `design/public` | Home, sign in, commands, website settings, not found | Merged |
| 4 | `design/weather` | Forecast on open, units, rain and feels-like charts with a table, week ranges, advisory, drawings | Merged |
| 5 | `design/servers` | Server list and overview, names instead of IDs | Merged |
| 6 | `design/music` | Two columns, player, add a song, queue with Undo, sound effects, playlists | Merged |
| 7 | `design/manage` | Weather alerts, AI, server settings, activity log, my AI history | Merged |
| 8 | `design/polish` | Motion, speed, final accessibility and long-text checks, code cleanup and review, docs | Merged |

## Previews

| Direction | Fonts | Corners | Main idea |
|---|---|---|---|
| Habagat | Petrona, Albert Sans | 16 px, soft shadow | A sky band that changes with the weather |
| Weather station | Roboto Serif, Atkinson Hyperlegible Next | 4 px, no shadow | Clay side menu, ruled lists, large numbers |
| Iloilo afternoon / Night radio | Young Serif, Rethink Sans | 26 px, no shadow | Solid clay slabs edged with a hablon-style woven stripe. The dark mode turns the song slider into a radio dial |

All 48 renders passed the automatic WCAG A and AA checks (axe). None scrolled sideways at 320, 390, 700, 899, 900, 1024 or 1600 px. Rain and heat colors passed the color-blindness and contrast check in light and dark. Only the main palette of each direction was drawn.

The user picked Iloilo afternoon with Habagat's Weather layout.
