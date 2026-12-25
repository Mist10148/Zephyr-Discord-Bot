import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { api } from './api'
import type { GuildOverview } from '../types/api'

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
