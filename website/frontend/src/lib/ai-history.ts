import { useInfiniteQuery } from '@tanstack/react-query'
import type { AIHistoryConversation } from '../types/api'
import { api } from './api'

// The API refuses longer searches (MAX_HISTORY_QUERY in zephyr/db/ai.py).
export const MAX_SEARCH = 100
type Page = { entries: AIHistoryConversation[]; next_cursor: number | null }

/** Saved conversations, 25 at a time. */
export function useHistory(key: readonly unknown[], path: string, filters: Record<string, string>) {
  return useInfiniteQuery({
    queryKey: [...key, filters],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
      if (pageParam) params.set('before', String(pageParam))
      const query = params.toString()
      return api<Page>(query ? `${path}?${query}` : path)
    },
    initialPageParam: 0,
    getNextPageParam: last => last.next_cursor ?? undefined,
    // Typing in the search must not blank the list between answers.
    placeholderData: previous => previous,
  })
}
export function savedAmount(item: AIHistoryConversation) { return `${item.message_count} message${item.message_count === 1 ? '' : 's'}, ${item.token_count.toLocaleString()} tokens` }
