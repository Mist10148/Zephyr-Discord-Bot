# Redesign decisions

**Who** is `User` only when the user said it. `Claude` marks a choice the user can overrule.

## Goals and scope

| Decision | Reason | Who |
|---|---|---|
| The main goal is "easier to use" | Answered 25 Dec 2026 | User |
| Server managers come first, on phone and desktop equally | Their fastest path is: open a server, then control music or change a setting | User |
| Key screens are Weather, Music, servers and overview, and Home. No screen is off limits | Answered | User |
| A clear upgrade that is still recognizably Zephyr | Answered | User |
| Every feature and web address stays. Menus, layouts and steps may change | Answered | User |
| Frontend only | The API question was skipped, and a skip is not a yes | Claude |
| "Add Zephyr" on Home goes through sign-in to the server list, and says so | The invite link comes from an API call that needs sign-in | Claude |
| No privacy or terms pages | Not chosen | User |

## Look

| Decision | Reason | Who |
|---|---|---|
| Three previews: Habagat, Weather station, and Iloilo afternoon with Night radio as its dark mode | All four moods were chosen | User |
| **Direction: Iloilo afternoon (Night radio in dark mode), with Habagat's Weather layout** | Picked from the previews on 25 Dec 2026 | User |
| Keep Warm, Twilight and Forest with redone colors | Answered | User |
| The name is final. One mark for the site and the app icon | Answered. The mark is still to be picked | User |
| Keep serif headings, warm clay and cream | Answered | User |
| Never generic AI look, Discord copy, cold business dashboard or childish | Answered | User |
| Glass only on floating things. A calm, still background | Answered | User |
| Balanced spacing, and the Density setting must really work | Answered | User |
| New fonts allowed: free, open license, served by the app, two families at most | Answered | User |
| Useful motion only, with a few simple weather drawings and no mascots | Answered | User |
| impeccable's random "concept seed" is not used | The moods are already pinned, and a random roll would work against them | Claude |

### What the direction means in practice (Claude)

- Fonts: Young Serif for headings, Rethink Sans for everything else.
- Large solid blocks with a hablon-style woven stripe on the main block of a screen. Only one per screen, and none on long settings pages.
- Large corners, no shadows except on floating things.
- Weather: the drawing sits in the main block. Rain and feels-like charts are on the left, current details and the week on the right.
- The song slider looks like a radio dial in dark mode only.
- Drawings change with the weather group: sun, cloud, rain, storm, fog, snow.
- Proposed with the branch plan, not yet confirmed: the woven "Z" mark, and calling the audit log "Activity" in the menu. Its address stays the same.

## Content

| Decision | Reason | Who |
|---|---|---|
| Weather shows rain and heat today first, then the week | Answered | User |
| AI shows "Can Zephyr answer now?" first. Use sits below, labeled "whole bot" | The numbers cover every server, not this one | User |
| Bring back, rebuilt: toasts, units, two-column music, better skeletons, Commands links, page titles, footer | Answered | User |
| Show Zephyr's own guidance plus PAGASA's level. The rules do not change | Answered | User |

### Heat advisory wording (User)

1. Zephyr's level first: "Class suspension possible: heat index 39°C".
2. Then "On PAGASA's scale, 39°C is Extreme caution."
3. Then "Zephyr's estimate, not an official order. Check with your school or LGU."

Never suggest that PAGASA issued a warning. The temperature is the higher of `current.feels_like` and `daily[0].feels_like_max`.

PAGASA's bands were read from the legend of its own [heat index chart](https://pubfiles.pagasa.dost.gov.ph/iaas/heat_index/highestheatIndex.png) on 25 Dec 2026: under 27 not hazardous, 27–32 Caution, 33–41 Extreme caution, 42–51 Danger, 52 and up Extreme danger (°C). PAGASA publishes whole numbers, so round before choosing a band (Claude).

## Working rules

| Decision | Reason | Who |
|---|---|---|
| Work on `design_prototype`. Nothing reaches `main` until the user says "ship it" | Brief | User |
| No packages except fonts | Answered | User |
| No co-author or "Generated with" lines | Brief | User |
| Screenshot and accessibility tools stay in a scratch folder outside the project | They are not part of the product | Claude |
