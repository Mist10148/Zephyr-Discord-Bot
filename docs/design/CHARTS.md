# Numbers and charts

Every number on the site, the question it answers and the best form for it. Only real API fields are used. There is no history for AI use or uptime, so no trend is drawn for them.

| Question | API field | Now | Recommended |
|---|---|---|---|
| What is it like outside? | `current.temperature`, `feels_like`, `description` | Large "31.4°" with no unit, and an icon that never changes | Large rounded temperature with °C or °F, "Feels like" beside it, and a drawing that matches the weather |
| When will it rain today? | `hourly[].precipitation_probability` | Faint tint behind 48 small cards, with no scale | **Bars for the next 24 hours, from 0 to 100%.** The peak is labeled. A sentence says it too: "Rain most likely around 3 PM, 90%" |
| When will it feel hottest? | `hourly[].apparent_temperature` | Not shown by the hour | A separate line under the rain bars on the same hours. Never a second scale on the rain chart |
| What about the next two days? | `hourly[24..47]` | Same strip, scrolled sideways | A table view with every hour |
| How warm is the week? | `daily[].temp_min`, `temp_max` | Seven cards of tiny text | One row per day: range bar on a shared scale, with low and high written at each end |
| Which days will be wet? | `daily[].precipitation_probability` | "90%" inside a sentence | A rain percentage column beside the range |
| Is the wind strong? | `current.wind_speed`, `daily[].wind_speed_max` | "Wind 14.8" | Number with km/h or mph. No gauge |
| How much rain is falling now? | `current.precipitation` | "Rain 0.2" | Number with mm or in |
| How humid is it? | `current.humidity` | "Humidity 78%" | Same number, in the details list |
| Is the air safe? | `air_quality.european_aqi`, `european_band`, `us_aqi` | A word, details hidden | The word first ("Fair"), then the number with its scale's name. Pollutants in µg/m³ under Details |
| Might classes be suspended? | `class_suspension`, `current.feels_like`, `daily[0].feels_like_max` | Small red chip, reason only on hover | A written notice, always visible. See DECISIONS.md |
| Is Zephyr online? | `bot.online` | Dot and word | Same, with a separate "unknown" state |
| How fast is it answering? | `bot.latency_ms` | "48 ms" | Moved to a small detail. "ms" is fine there |
| How long has it been on? | `bot.uptime_s` | Large card "4d 15h" | Small detail: "Online for 4 days" |
| How many servers use it? | `bot.guild_count` | Under uptime | Small detail, plain number |
| How many of my servers have it? | `guilds[].bot_present` | "2/3" card | Filter labels with counts: "Has Zephyr 2" |
| How far into the song am I? | `position_s`, `duration_s` | Slider that is 140 px wide | Full-width slider with both times |
| How long is the queue? | `queue_length`, `queue_duration_s` | "Queue (6) · 1:26:56" | "6 songs, 1 hr 27 min" |
| How loud is it? | `volume` | Slider with % | Same |
| Can Zephyr's AI answer now? | `cooldown_until`, `model` | Not stated | A clear sentence first: "Ready to answer", or "Resting until 3:40 PM" |
| How busy is the AI? | `rpm`, `tpm`, `rpd` | "3 RPM 4,210 TPM 128 today" | Labeled rows under "Whole bot": requests this minute, tokens this minute, requests today. No meter, because the API gives no limits |
| How much has the AI been used? | `totals` | "1,014,332 tokens total" | Labeled rows under "Whole bot". No chart |
| How many alerts are on? | `weather-subs[].enabled` | Not shown | "2 on, 1 paused" |

## Rules

- Bars start at zero. One scale per chart.
- Units and time zone are always shown. Times are the place's local time.
- One color for rain and one for heat, the same everywhere.
- Exact values show on hover, tap and keyboard focus, and every chart has a table.
- A missing value says "No data", never zero.
