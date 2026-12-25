# Redesign progress

**Stage:** 1 of 2, deciding the design. No app code has changed.
**Next:** the user picks one of three previews, then approves the branch plan.

## Done

- [x] Studied the project and asked the questions
- [x] Created `design_prototype` from `main` at `cf20582`
- [x] Built a test server with fake keys, a temporary database and sample weather (outside the project)
- [x] Took "before" screenshots
- [x] Reviewed the running site
- [x] Three previews shown (they live outside git)
- [ ] Direction picked (stop 1)
- [ ] Branch plan approved (stop 2)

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

## Not run yet

Lint, type check, frontend tests and Python tests. They run with the first code branch.

## Branches

None merged yet.

## Previews

| Direction | Fonts | Corners | Main idea |
|---|---|---|---|
| Habagat | Petrona, Albert Sans | 16 px, soft shadow | A sky band that changes with the weather |
| Weather station | Roboto Serif, Atkinson Hyperlegible Next | 4 px, no shadow | Clay side menu, ruled lists, large numbers |
| Iloilo afternoon / Night radio | Young Serif, Rethink Sans | 26 px, no shadow | Solid clay slabs edged with a hablon-style woven stripe. The dark mode turns the song slider into a radio dial |

All 48 renders passed the automatic WCAG A and AA checks (axe). None scrolled sideways at 320, 390, 700, 899, 900, 1024 or 1600 px. Rain and heat colors passed the color-blindness and contrast check in light and dark. Only the main palette of each direction was drawn.

Claude's recommendation: Iloilo afternoon, using Habagat's Weather layout. The user has not picked yet.
