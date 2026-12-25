# Zephyr Web: Design System

An Iloilo afternoon by day, a night radio after dark. Solid clay and cream, a hablon-woven stripe, and
one rounded serif. This is the reference for how the look is put together and how to extend it. The live
proof of every shared part is **`/kitchen-sink`**: open it in light and dark before and after any change.
How the design was chosen is in [`design/`](design/), screen by screen detail is in [SCREENS.md](SCREENS.md).

## Principles

- **The task first.** The person here is usually running a server: open it, control music, change a
  setting. A page opens on what it is about, and says it in plain words.
- **One slab a screen.** The solid block with the woven edge holds the one thing the page is about: the
  weather now, the song playing. Never two, and never on a long form.
- **Lists, not cards.** Rows on the page's own ground, split by a hairline. A panel (`Surface`) is for a
  group that needs its own ground, and is never nested.
- **Only things that float are lifted.** Sheets, toasts, menus, the save bar and the search palette have a
  shadow. Glass is used on the top bar alone. The background is still.
- **Motion says what changed.** A sheet rises, a switch slides, rain falls into place once. Nothing loops.
- **Never:** Discord's look, a cold dashboard, mascots, gradient text, emoji as icons, labels in capitals.

## Files

| File | Holds |
| --- | --- |
| `src/styles/theme.css` | Every color, for 3 palettes × light and dark, plus shape, spacing and base type. The only file with color values |
| `src/styles/ui.css` | Shared parts |
| `src/styles/shell.css` | Top bar, tabs, server bar, search palette, footer |
| `src/styles/{public,weather,server,music,manage}.css` | One group of screens each |
| `src/components/ui/index.tsx` | Shared parts |
| `src/components/icons.tsx` | Icons and the mark, all in `currentColor` |

A color that changes in `theme.css` may also need changing in `index.html` (`theme-color`),
`vite.config.ts` (the manifest) and, for the icon, `scripts/generate_icons.py`.

## Color

| Token | For |
| --- | --- |
| `--bg`, `--card`, `--soft` | The page, panels and fields, hover and quiet fills |
| `--ink`, `--muted` | Text, second-rank text |
| `--line`, `--edge`, `--edge-strong` | Hairlines, field borders (3:1 or better), switches and ticks |
| `--accent`, `--accent-text`, `--on-accent` | Main buttons, links, text on the accent |
| `--good`, `--danger`, `--warn` and their partners | States. Always with an icon or words too |
| `--slab`, `--slab-ink`, `--play`, `--w1`–`--w4` | The slab, its button and its weave |
| `--rain`, `--heat`, `--sky-*` | Charts and weather drawings |

Text meets 4.5:1, and borders, icons and chart marks meet 3:1, in all six themes. After any change,
check all six again.

## Type

**Young Serif** for headings and the big temperature, **Rethink Sans** for everything else. Both are under
the Open Font License (`src/fonts/OFL.txt`) and served by the app. Sizes are in `rem`, because "Text size"
changes the root. Numbers that change or line up use tabular figures.

## Shape and spacing

`--radius` (26px) for slabs, panels and sheets, `--radius-control` (22px) for buttons and fields,
`--radius-art` (12px) for covers and icons. Space comes from `--gap`, `--gap-lg`, `--pad`, `--row` and
`--row-y`. "Compact" shrinks those and nothing else, so targets stay at least 44px.

One breakpoint, **860px**. Below it: tabs at the bottom, one column, sheets from the bottom edge. Nothing
may scroll sideways from 320px up, also at 110% text and with very long names.

## Theme

- One class on `<html>`, `.dark`, plus `data-palette`, `data-density`, `data-text-scale` and `data-motion`.
- `src/lib/preferences.ts` owns the rules. `public/theme-init.js` repeats them before the first paint, so
  there is no flash. **Keep the two in step.** It stays an external file because `script-src 'self'` in
  `website/security.py` allows no inline script.
- Saved keys must keep working: `zephyr-preferences-v2`, `zephyr-theme` (older), `zephyr-pinned-guilds`,
  `zephyr-recent-guilds`, `zephyr-weather-places`.

## Interaction rules

- **Every change answers back.** `toast()` from `src/lib/toast.ts` for what worked and for quick failures.
  An error about something still on screen goes beside it, in an `ErrorNote`. Errors stay until closed.
- **Undo beats "are you sure".** Removing a song or a place can be undone. Only what can't be undone asks
  first, with a `ConfirmSheet` that says what is lost.
- **A slider sends one request, on release** (`onCommit`).
- **Dragging always has another way:** the handle also works with the keyboard, and opens a list of moves.
- **No machine values.** Channels and roles by name. If a name can't be had, say so; never show the ID.
- **"Unknown" is not "no".** When the bot hasn't reported, the page says it can't tell.
- **Every query has four states:** loading, failed (with a retry), empty, and data. Check for the failure
  before the skeleton.
- **Charts** start at zero, show units, give exact values on hover, touch and arrow keys, and have a table.
- **Never imply an official order.** Class-suspension text is Zephyr's estimate. PAGASA's word for the
  heat index sits beside it as a scale, not as a warning from them.

## Accessibility

WCAG 2.2 AA. One focus ring for everything (`--focus`). Changing page moves focus to the content and
renames the tab. A dialog returns focus to what opened it. Toast regions are always mounted. Reduced
motion follows the device and the site's own setting.

## Adding a part

Put it in `components/ui`, style it in `ui.css` from tokens, add it to `/kitchen-sink`, and test what a
keyboard or screen reader uses. Hooks and helpers live in `.ts` files in `src/lib`: lint fails on a
component file that exports anything else.
