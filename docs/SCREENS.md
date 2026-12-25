# Zephyr Web: Screens

What each screen holds and what it must keep doing. Routes are in `website/frontend/src/App.tsx`, screens
in `src/routes/`. The look and the rules behind it are in [DESIGN.md](DESIGN.md).

15 screens: 6 public, 8 that need a sign-in, and the not-found page.

## Around every screen

- **Top bar** (`AppShell`): home link, Weather, Servers, Settings, "Find a server or command" (Ctrl or ⌘ K),
  light/dark button, and the account menu or "Sign in". On a phone the three sections move to **tabs** at
  the bottom, with Home.
- **Search palette** (`CommandPalette`): this server's sections, your servers, pages, and Discord commands,
  which it copies. It isn't offered while signing in. Its code loads the first time it opens.
- **Banners:** offline, and a new version ready. **Footer:** Open-Meteo credit, all commands, settings.
- **Server bar** (`GuildLayout`), on every `/g/:guildId` page: switch server and keep the section, the six
  sections, and what's playing. A 403 or 404 shows "You can't open this server", never the sign-in page.
- **Sheets** (`Sheet`, `ConfirmSheet`) and **toasts** (`Toaster`).

## Public

| Address | Screen | Holds |
| --- | --- | --- |
| `/` | Home | Visitor: what Zephyr is, "Add Zephyr to Discord" (goes through sign-in, and says so), bot status. Signed in: up to four of your servers. Both: the weather now, and what Zephyr does |
| `/weather` | Weather | Opens on the last place, or Iloilo City. City search, "Use my location", up to six saved places with Undo. The weather now, class-suspension estimate, 24 hours of rain and feels-like with a table, details and air quality, the week |
| `/commands` | All commands | Search, jump links, each command with its options, other names and a copy button |
| `/settings` | Website settings | Theme, colors, spacing, text size, motion, units, and how the server list looks. Kept in this browser |
| `/login` | Sign in | One real link, "Continue with Discord". Each failure in words |
| `/kitchen-sink` | Shared parts | Every shared part. Not linked from the site |
| `*` | Not found | Ways back |

## Signed in

**`/g`, Your servers.** Search, filters with counts, order, cards or list, pins, bot status, and "Add Zephyr
to a server". A stale list says so and offers a refresh.

**`/g/:guildId`, Overview.** Whether Zephyr is in the server, what's playing, weather alerts, the main
settings, and whether the AI can answer. Each part leads to its own page and fails on its own.

**`/g/:guildId/music`, Music.**
- The player: song, position, shuffle, play, skip, stop (which also clears the queue). At night the
  position bar becomes a radio dial.
- Add a song to the end or next, by name or link.
- The queue: drag, keyboard, or a list of moves; play next; remove with Undo; clear. A removal is sent when
  its toast closes. Every edit names the song it means, so the bot can refuse one that has moved.
- Sound: volume to 200%, repeat, keep playing, effects.
- Playlists: add to queue, edit, share, delete, import from Spotify.

**`/g/:guildId/weather-alerts`, Weather alerts.** Daily forecast, severe weather and class suspension. Add,
pause (settings are kept), preview what would be posted now, delete. Only channels Zephyr can post in are
offered. Without the bot, a channel ID can be pasted.

**`/g/:guildId/ai`, AI.** First whether it can answer now. Under it, use by the **whole bot**: the API gives
no limits, so there are no gauges. Personalities: add, edit, use, delete. Memory by channel: search, filter,
archive, delete, and open to read, edit, hide, label and add private notes.

**`/g/:guildId/settings`, Settings.** Starting volume, who controls music, music channels. Prefix, language
and time zone are kept under "Saved for later", because the bot doesn't use them yet. Only changed fields
are sent. A refusal shows beside its field. Without the bot, a role ID can be pasted.

**`/g/:guildId/audit`, Activity.** What changed, by day, in words, and whether it was done on the website or
in Discord. The API gives no name for who did it.

**`/account/ai-history`, My AI history.** Your private messages with Zephyr: search, read, edit, hide, see
what changed, edit the summary, download a copy, delete.

## Known gaps

These need an API or bot change, so the redesign left them.

- Home can't link straight to Discord's invite for a visitor. The invite link comes with sign-in.
- Activity can't say who made a change, and the AI page can't show limits.
- The bot doesn't read the saved prefix, language or time zone.
- There are no privacy or terms pages ([ENHANCEMENTS.md](ENHANCEMENTS.md) 12.2).
