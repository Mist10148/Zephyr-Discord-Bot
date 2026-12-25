# Redesign checklist

What each screen contains is in [SCREENS.md](../SCREENS.md). This list tracks who uses it, which branch changes it, and whether the result was checked.

Branches are the `design/…` branches in [PROGRESS.md](PROGRESS.md). "Checked" means looked at on phone, tablet and desktop, in light and dark, by mouse, touch and keyboard.

**People:** V = visitor, S = signed in, M = manages the server.

## Shared parts

| Item | Who | Branch | Checked |
|---|---|---|---|
| Colors, type, spacing, corners, focus ring | All | foundation | ☑ |
| Theme (light, system, dark) with no flash on load | All | foundation | ☐ |
| Palettes: Warm, Twilight, Forest | All | foundation | ☑ |
| Density, text size, reduced motion | All | foundation | ☐ |
| Buttons, icon buttons, fields, toggles, sliders, stepper, segmented control | All | foundation | ☑ |
| Lists and rows, surfaces, skeletons, error note, empty state | All | foundation | ☑ |
| Toasts with optional Undo | All | foundation | ☑ |
| Sheet and confirmation sheet | All | foundation | ☑ |
| Site mark, favicon, app icons | All | foundation | ☑ |
| Top bar, tab bar, server menu, server switcher | All | navigation | ☑ |
| Command palette | All | navigation | ☑ |
| Skip link, page titles, footer | All | navigation | ☑ |
| Mini player | M | navigation | ☑ |
| App update banner, offline banner, page crash screen | All | navigation | ☑ |

## Public screens

| Item | Who | Branch | Checked |
|---|---|---|---|
| Home: bot online, offline, unknown | V, S | public | ☑ |
| Home: signed in | S | public | ☑ |
| Sign in: normal, expired, denied, sign-in turned off | V | public | ☑ |
| Commands: list, search, no match, loading, error | All | public | ☑ |
| Website settings | All | public | ☑ |
| Not found | All | public | ☑ |
| Kitchen sink (internal) | Developers | foundation, then every branch | ☐ |
| Weather: first visit, search, no match, location refused | All | weather | ☑ |
| Weather: forecast, saved places, air quality | All | weather | ☑ |
| Weather: heat levels, cold level, no advisory | All | weather | ☑ |
| Weather: loading, error, old data, imperial units | All | weather | ☑ |

## Server screens

| Item | Who | Branch | Checked |
|---|---|---|---|
| Server list: none, one, 50+ servers | S | servers | ☑ |
| Server list: search, filter, sort, cards, list, pin | S | servers | ☑ |
| Server list: Zephyr in, not in, unknown | S | servers | ☑ |
| Add Zephyr (invite link), sign out | S | servers | ☑ |
| Overview: bot in, not in, offline, unknown | M | servers | ☑ |
| Music: playing, paused, nothing playing, not connected, offline | M | music | ☐ |
| Music: add a song, play next, add from playlist | M | music | ☐ |
| Queue: move, remove, undo, clear, shuffle, changed by someone else | M | music | ☐ |
| Loop, volume, autoplay, seek, stop, audio effects | M | music | ☐ |
| Playlists: save, edit, share, delete, Spotify import | M | music | ☐ |
| Alerts: list, none, add, edit, pause, preview, delete | M | manage | ☐ |
| Alerts: daily, severe weather, class suspension | M | manage | ☐ |
| AI: status, use, personas (add, edit, default, delete) | M | manage | ☐ |
| AI: channel memory (search, view, archive, delete) | M | manage | ☐ |
| Settings: edit, save, discard, unsaved changes, failed load | M | manage | ☐ |
| Audit log: list, none, details, load more | M | manage | ☐ |
| My AI history: search, view, edit, redact, edit history | S | manage | ☐ |
| My AI history: summary, delete | S | manage | ☐ |

## Exports

| Item | Who | Branch | Checked |
|---|---|---|---|
| Download AI conversation backup | S | manage | ☐ |

## Whole-site checks

| Item | Branch | Checked |
|---|---|---|
| No sideways scrolling from 320 to 1600 px, at 110% text too | polish | ☐ |
| Contrast passes in 3 palettes × light and dark | polish | ☐ |
| Very long server, song and city names | polish | ☐ |
| Saved settings, pins, recent servers and places still work | polish | ☐ |
