import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from '../src/components/Toaster'
import { actionLabel, payloadFacts } from '../src/lib/activity'
import { ThemeProvider } from '../src/lib/theme'
import { DmHistory } from '../src/routes/DmHistory'
import { GuildAI } from '../src/routes/GuildAI'
import { GuildSettings } from '../src/routes/GuildSettings'
import { GuildWeatherAlerts } from '../src/routes/GuildWeatherAlerts'

const META = { channels: [{ id: '81', name: 'general', can_send: true }, { id: '82', name: 'locked', can_send: false }], roles: [{ id: '91', name: 'DJ', managed: false }], voice_channels: [] }
const SETTINGS = { id: '1', defaults_applied: false, prefix: 'z!', locale: 'en', timezone: 'Asia/Manila', default_volume: 60, dj_role_id: null, music_channel_ids: [], enabled_cogs: [] }
type Reply = { status?: number; body?: unknown }
let replies: Record<string, Reply>
let sent: { method: string; path: string; body: unknown }[]

function open(page: ReactElement) {
  render(<ThemeProvider><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={['/g/1']}><Routes><Route path="/g/:guildId" element={page} /></Routes></MemoryRouter><Toaster /></QueryClientProvider></ThemeProvider>)
}
beforeEach(() => {
  replies = { '/guilds/1/meta': { body: META }, '/guilds/1/settings': { body: SETTINGS } }; sent = []
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    const path = url.replace('/api/v1', ''), method = options?.method ?? 'GET'
    if (method !== 'GET') sent.push({ method, path, body: options?.body ? JSON.parse(String(options.body)) : undefined })
    const { status = 200, body } = replies[`${method} ${path}`] ?? replies[path] ?? { status: 404 }
    return new Response(status === 204 ? null : JSON.stringify(body ?? { error: { code: 'x', message: 'Broken' } }), { status })
  }))
})

describe('server settings', () => {
  it('shows an error with a way to retry when loading fails', async () => {
    replies['/guilds/1/settings'] = { status: 500 }
    open(<GuildSettings />)
    expect(await screen.findByText('The settings didn’t load')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('sends only what changed', async () => {
    open(<GuildSettings />)
    fireEvent.change(await screen.findByLabelText('Who can control music'), { target: { value: '91' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /#general/ }))
    expect(screen.getByText('2 changes not saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(sent).toEqual([{ method: 'PATCH', path: '/guilds/1/settings', body: { dj_role_id: '91', music_channel_ids: ['81'] } }]))
  })

  it('puts a refusal beside the field it is about', async () => {
    replies['PATCH /guilds/1/settings'] = { status: 400, body: { error: { code: 'invalid_value', message: 'No', detail: { field: 'timezone' } } } }
    open(<GuildSettings />)
    const field = await screen.findByLabelText('Time zone')
    fireEvent.change(field, { target: { value: 'Manila' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
    expect(field).toHaveAccessibleDescription(/Pick a time zone from the list/)
  })
})

describe('weather alerts', () => {
  beforeEach(() => { replies['/guilds/1/weather-subs'] = { body: { subscriptions: [], kinds: ['daily', 'severe'], default_thresholds: {} } }; replies['POST /guilds/1/weather-subs'] = { status: 201, body: {} } })

  it('offers only channels Zephyr can post in, and sends a time only for the daily forecast', async () => {
    open(<GuildWeatherAlerts />)
    fireEvent.click(await screen.findByRole('button', { name: 'Add an alert' }))
    const channel = await screen.findByLabelText('Channel')
    expect(channel).not.toHaveTextContent('locked')
    fireEvent.click(screen.getByRole('radio', { name: /Severe weather/ }))
    expect(screen.queryByLabelText('Time')).toBeNull()
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Molo' } })
    fireEvent.change(channel, { target: { value: '81' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add alert' }))
    await waitFor(() => expect(sent[0]?.body).toEqual({ kind: 'severe', location: 'Molo', channel_id: '81', units: 'metric' }))
  })
})

describe('AI', () => {
  const conversation = { id: 1, channel_id: '81', rolling_summary: null, token_count: 20, message_count: 2, updated_at: null, category: null, is_archived: false }

  it('leads with whether it can answer, and names channels', async () => {
    replies['/guilds/1/ai/usage'] = { body: { model: 'm', rpm: 1, tpm: 2, rpd: 3, cooldown_until: null, totals: { total_tokens: 4, successful_requests: 5 } } }
    replies['/guilds/1/ai/personas'] = { body: { personas: [] } }
    replies['/guilds/1/ai/history?archived=false'] = { body: { entries: [conversation], next_cursor: 7 } }
    replies['/guilds/1/ai/history?archived=false&before=7'] = { body: { entries: [{ ...conversation, id: 2, channel_id: '82' }], next_cursor: null } }
    open(<GuildAI />)
    expect(await screen.findByRole('heading', { name: 'Ready to answer' })).toBeInTheDocument()
    expect(await screen.findByText('#general')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show older' }))
    expect(await screen.findByText('#locked')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show older' })).toBeNull()
  })

  it('edits a private message against the version it was read at', async () => {
    replies['/me/ai/history'] = { body: { entries: [conversation], next_cursor: null } }
    replies['/me/ai/history/81'] = { body: { ...conversation, labels: [], annotations: [], messages: [{ id: 5, conversation_id: 1, role: 'user', content: 'Hello', tokens: 1, version: 3, edited_at: null, redacted_at: null, created_at: null }] } }
    replies['PATCH /me/ai/history/81/messages/5'] = { body: {} }
    open(<DmHistory />)
    fireEvent.click(await screen.findByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Message text'), { target: { value: 'Hi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save message' }))
    await waitFor(() => expect(sent[0]).toEqual({ method: 'PATCH', path: '/me/ai/history/81/messages/5', body: { content: 'Hi', expected_version: 3, reason: 'Personal dashboard edit' } }))
  })
})

describe('activity', () => {
  it('turns records into words, with names and without row numbers', () => {
    expect(payloadFacts({ dj_role_id: '91', music_channel_ids: ['81', '99'], default_volume: 60, persona_id: 4 }, META)).toEqual([['Who controls music', '@DJ'], ['Music channels', '#general, 99'], ['Starting volume', '60']])
    expect(payloadFacts(null)).toEqual([])
    expect(payloadFacts('plain text')).toEqual([['Details', 'plain text']])
  })
  it('still says something for an action it does not know', () => { expect(actionLabel('player.new_thing')).toBe('Player new thing') })
})
