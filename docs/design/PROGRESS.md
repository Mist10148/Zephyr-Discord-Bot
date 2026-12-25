# Redesign progress

**Stage:** 1 of 2, deciding the design. No app code has changed.
**Next:** the user picks one of three previews, then approves the branch plan.

## Done

- [x] Studied the project and asked the questions
- [x] Created `design_prototype` from `main` at `cf20582`
- [x] Built a test server with fake keys, a temporary database and sample weather (outside the project)
- [x] Took "before" screenshots
- [x] Reviewed the running site
- [ ] Three previews shown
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
