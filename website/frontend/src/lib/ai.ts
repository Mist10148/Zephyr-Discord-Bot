import { useQuery } from '@tanstack/react-query'
import type { AIUsage } from '../types/api'
import { api } from './api'

export function useAIUsage(guildId: string | undefined, poll = false) {
  return useQuery({ queryKey: ['ai-usage', guildId], queryFn: () => api<AIUsage>(`/guilds/${guildId}/ai/usage`), enabled: !!guildId, refetchInterval: poll && 10_000 })
}

/** Whether the AI answers right now. A cooldown that has passed is not a cooldown. */
export function restingUntil(usage: AIUsage | undefined, now = Date.now()) {
  if (!usage?.cooldown_until) return null
  const end = new Date(usage.cooldown_until)
  if (!(end.getTime() > now)) return null
  const today = end.toDateString() === new Date(now).toDateString()
  return end.toLocaleString(undefined, { ...(today ? {} : { weekday: 'short' }), hour: 'numeric', minute: '2-digit' })
}
