import type { MeGuild } from '../types/api'
import type { GuildCategory, GuildSort } from './preferences'

export const CATEGORY_LABELS: Record<GuildCategory, string> = { all: 'All', pinned: 'Pinned', installed: 'Has Zephyr', 'needs-bot': 'No Zephyr yet', unknown: 'Not known' }
export const SORT_LABELS: Record<GuildSort, string> = { pinned: 'Pinned first', recent: 'Last opened', 'name-asc': 'A to Z', 'name-desc': 'Z to A', status: 'Has Zephyr first' }

export function inCategory(guild: MeGuild, category: GuildCategory, pins: string[]) {
  if (category === 'pinned') return pins.includes(guild.id)
  if (category === 'installed') return guild.bot_present === true
  if (category === 'needs-bot') return guild.bot_present === false
  // null means the bot has not reported, which is not the same as "not there".
  return category === 'all' || guild.bot_present === null
}

export function sortGuilds(guilds: MeGuild[], sort: GuildSort, pins: string[], recents: string[]) {
  const last = Number.MAX_SAFE_INTEGER
  const place = (list: string[], id: string) => { const at = list.indexOf(id); return at < 0 ? last : at }
  const presence = (guild: MeGuild) => guild.bot_present === true ? 0 : guild.bot_present === false ? 1 : 2
  const key = (guild: MeGuild) => sort === 'pinned' ? Number(!pins.includes(guild.id)) : sort === 'recent' ? place(recents, guild.id) : sort === 'status' ? presence(guild) : 0
  return [...guilds].sort((a, b) => key(a) - key(b) || (sort === 'name-desc' ? -1 : 1) * a.name.localeCompare(b.name))
}
