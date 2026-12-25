import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { api } from './api'
import type { GuildOverview, SubKind, WeatherSub } from '../types/api'

// Shared by the server bar and every server page, so they cost one request.
// No polling: settings are static, and the player snapshot is polled on its own.
export function useGuild(guildId: string | undefined) {
  return useQuery({ queryKey: ['guild', guildId], queryFn: () => api<GuildOverview>(`/guilds/${guildId}`), enabled: !!guildId })
}

/** The server in the address, which every page under /g/:guildId has. */
export function useGuildId() { return useParams().guildId! }

export const GUILD_SECTIONS = [
  { path: '', label: 'Overview', icon: 'grid' },
  { path: '/music', label: 'Music', icon: 'note' },
  { path: '/weather-alerts', label: 'Weather alerts', icon: 'bell' },
  { path: '/ai', label: 'AI', icon: 'chat' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
  { path: '/audit', label: 'Activity', icon: 'log' },
] as const

/** The parts of Zephyr a server can switch off, in words. The keys are the bot's. */
export const MODULES: Record<string, string> = { weather: 'Weather', weather_alerts: 'Weather alerts', music: 'Music', voice_tts: 'Text to speech', chat: 'AI chat', help: 'Help' }
export function moduleName(key: string) { return MODULES[key] ?? key.replace(/_/g, ' ').replace(/^./, letter => letter.toUpperCase()) }

export function languageName(locale: string) {
  try { return new Intl.DisplayNames(undefined, { type: 'language' }).of(locale) ?? locale } catch { return locale }
}

/** A channel or role by name. The bot supplies names, so when it is not answering
 *  the honest text is that the name is unknown, never the 18-digit id. */
export function channelName(channels: { id: string; name: string }[] | undefined, id: string) { const name = nameOf(channels, id, ''); return name ? `#${name}` : 'a channel we can’t name right now' }
export function nameOf(list: { id: string; name: string }[] | undefined, id: string, missing: string) { return list?.find(item => item.id === id)?.name ?? missing }

export const ALERT_KINDS: Record<SubKind, { label: string; help: string }> = {
  daily: { label: 'Daily forecast', help: 'Posted once a day, at a time you pick.' },
  severe: { label: 'Severe weather', help: 'Posted only when strong wind, rain, heat or a storm is coming.' },
  class_suspension: { label: 'Class suspension', help: 'Posted when heat or cold may suspend classes. It’s Zephyr’s estimate, not an official order.' },
}
export function alertName(sub: WeatherSub) { return ALERT_KINDS[sub.kind]?.label ?? sub.kind_label }
