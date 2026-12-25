import { savedTime } from '../src/lib/time'
import { describe, expect, it } from 'vitest'
import { groupByDay, timeOfDay } from '../src/lib/audit-groups'
import { airQualityLabel } from '../src/lib/weather'
import { buildTranscriptMarkdown } from '../src/lib/export'
import { ApiError } from '../src/lib/api'
import { isPermanentPlayerError } from '../src/lib/player'
import type { AuditEntry } from '../src/types/api'

function entry(id: number, createdAt: string | null): AuditEntry {
  return { id, guild_id: '1', actor_id: '2', action: 'settings.update', payload: null, source: 'web', created_at: createdAt }
}

describe('airQualityLabel', () => {
  it('title-cases the band and drops the underscores', () => {
    expect(airQualityLabel('very_poor')).toBe('Very poor')
    expect(airQualityLabel('good')).toBe('Good')
  })

  it('returns null when there is no band', () => {
    expect(airQualityLabel(null)).toBeNull()
    expect(airQualityLabel(undefined)).toBeNull()
  })
})

describe('groupByDay', () => {
  const now = new Date(2026, 7, 1, 12, 0, 0) // 1 Aug 2026, local

  it('labels the current and previous local days', () => {
    const groups = groupByDay([
      entry(1, new Date(2026, 7, 1, 9, 0).toISOString()),
      entry(2, new Date(2026, 6, 31, 22, 0).toISOString()),
    ], now)
    expect(groups.map(group => group.date)).toEqual(['Today', 'Yesterday'])
  })

  it('keeps entries from the same day in one group', () => {
    const groups = groupByDay([
      entry(1, new Date(2026, 7, 1, 14, 0).toISOString()),
      entry(2, new Date(2026, 7, 1, 9, 0).toISOString()),
      entry(3, new Date(2026, 7, 1, 1, 0).toISOString()),
    ], now)
    expect(groups).toHaveLength(1)
    expect(groups[0].entries.map(item => item.id)).toEqual([1, 2, 3])
  })

  it('gives undated entries their own bucket', () => {
    // A row with no usable timestamp is still a record of something that happened;
    // folding it into whichever day precedes it would date it wrongly.
    const groups = groupByDay([
      entry(1, new Date(2026, 7, 1, 9, 0).toISOString()),
      entry(2, null),
    ], now)
    expect(groups.map(group => group.date)).toEqual(['Today', 'Undated'])
  })

  it('returns nothing for an empty log', () => {
    expect(groupByDay([], now)).toEqual([])
  })
})

describe('timeOfDay', () => {
  it('is empty rather than "Invalid Date" for unusable input', () => {
    expect(timeOfDay(null)).toBe('')
    expect(timeOfDay('not a date')).toBe('')
  })

  it('formats a real timestamp', () => {
    expect(timeOfDay(new Date(2026, 7, 1, 14, 2).toISOString())).toMatch(/\d/)
  })
})

describe('buildTranscriptMarkdown', () => {
  const message = (id: number, role: string, content: string, createdAt: string | null = null) => ({ id, conversation_id: 1, role, content, tokens: 1, version: 1, edited_at: null, redacted_at: null, created_at: createdAt })
  const at = new Date('2026-10-05T00:00:00Z')

  it('puts the summary before the messages, in order', () => {
    const text = buildTranscriptMarkdown({ channel_id: '42', rolling_summary: ' Likes tea. ', messages: [message(1, 'user', 'hello', '2026-10-04T10:00:00Z'), message(2, 'model', 'hi there')] }, at)
    expect(text).toContain('# DM conversation 42')
    expect(text).toContain('Exported 2026-10-05T00:00:00.000Z')
    expect(text.indexOf('Likes tea.')).toBeLessThan(text.indexOf('**user** · 2026-10-04T10:00:00Z'))
    expect(text.indexOf('hello')).toBeLessThan(text.indexOf('**model**'))
    expect(text).toContain('hi there')
  })

  it('handles a missing summary and no messages', () => {
    const text = buildTranscriptMarkdown({ channel_id: '7', rolling_summary: null, messages: [] }, at)
    expect(text).toContain('_No summary._')
    expect(text).toContain('_No retained messages._')
  })
})

describe('safeNext', () => {
  it('keeps same-site paths', async () => {
    const { safeNext } = await import('../src/lib/auth')
    expect(safeNext('/g/1?tab=music')).toBe('/g/1?tab=music')
  })

  it('falls back to /g for anything that could leave the site', async () => {
    const { safeNext } = await import('../src/lib/auth')
    for (const value of ['//evil.com', '/\\evil.com', 'https://evil.com', '/\t/evil.com', '/\n/evil.com', null, ''])
      expect(safeNext(value)).toBe('/g')
  })
})

describe('isPermanentPlayerError', () => {
  it('stops polling for errors that will not clear up by themselves', () => {
    expect(isPermanentPlayerError(new ApiError(401, 'unauthenticated', 'Sign in'))).toBe(true)
    expect(isPermanentPlayerError(new ApiError(403, 'forbidden', 'No'))).toBe(true)
    expect(isPermanentPlayerError(new ApiError(503, 'bridge_not_configured', 'No Redis'))).toBe(true)
  })
  it('keeps polling through transient failures', () => {
    expect(isPermanentPlayerError(new ApiError(503, 'bridge_unavailable', 'Blip'))).toBe(false)
    expect(isPermanentPlayerError(new Error('network'))).toBe(false)
    expect(isPermanentPlayerError(null)).toBe(false)
  })
})

describe('saved times', () => {
  it('reads a time without a zone as UTC, and leaves one with a zone alone', () => {
    const utc = Date.UTC(2026, 11, 25, 2, 40)
    expect(savedTime('2026-12-25T02:40:00')?.getTime()).toBe(utc)
    expect(savedTime('2026-12-25T02:40:00Z')?.getTime()).toBe(utc)
    expect(savedTime('2026-12-25T10:40:00+08:00')?.getTime()).toBe(utc)
    expect(savedTime('nonsense')).toBeNull()
    expect(savedTime(null)).toBeNull()
  })
})
