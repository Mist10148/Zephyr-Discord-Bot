<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **First: server managers.** People who own or manage a Discord server that has Zephyr. They open the site to control music or change one setting, then leave.
- **Also:** visitors checking the weather without signing in, people choosing whether to add Zephyr, and people reading their own AI history.
- Phone and desktop matter equally.
- Many users are in the Philippines, especially Iloilo City, where heat and rain can affect classes.

## Product Purpose

Zephyr is a Discord bot for weather, music and AI chat. The website lets people use and manage it without typing commands. It succeeds when a manager can open a server and do the thing they came for in seconds.

## Positioning

One place for a server's local weather, music queue and AI helper, with class-suspension guidance based on Philippine heat conditions.

## Operating Context

- People often have Discord open beside the site, or switch between the two on a phone.
- Music actions need the bot to be online and in a voice channel.
- The bot and the website run separately, so the site must say clearly when the bot is offline or its status is unknown.

## Capabilities and Constraints

- Public: weather for any place, command list, website settings.
- Signed in with Discord: server list, and for each server an overview, music, weather alerts, AI, settings and audit log. Also the person's own AI history.
- Frontend: React, TypeScript, Vite, Tailwind and one theme file. The Flask API stays as it is.
- The site serves its own fonts and scripts. No outside hosts except Discord, YouTube and Spotify images.
- There is no history for AI use or uptime, no AI limits in the API, and no names in the audit log.
- "Unknown" bot status is different from "not in this server".

## Brand Commitments

- The name **Zephyr** is final. The mark is open.
- Keep serif headings, and warm clay and cream.
- Keep three palettes: Warm, Twilight and Forest. Their colors may change.
- Never: generic AI look, a copy of Discord, a cold business dashboard, or anything childish.

## Evidence on Hand

- Live weather from Open-Meteo, live player state and real server data through the API.
- No testimonials, customer names, user photos or usage history. Do not invent any.

## Product Principles

1. The next action comes first. Show what people came to do before showing details.
2. Say it plainly. Names instead of IDs, units on every number, no code words.
3. Every action answers back: done, failed with a way forward, or undo.
4. Guidance is not an order. Heat and class advice always says it is Zephyr's estimate.
5. A feature is never lost to make a screen look simpler.

## Accessibility & Inclusion

- WCAG 2.2 AA in every theme and palette, 44 px targets for frequent actions, full keyboard use.
- No sideways page scrolling down to 320 px wide, including at 110% text size.
- Respect the system's reduced-motion setting and the site's own.
- Never use color alone to show meaning. Dragging always has another way.
