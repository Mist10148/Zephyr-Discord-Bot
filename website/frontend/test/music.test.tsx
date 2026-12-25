import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from '../src/components/Toaster'
import { GuildMusic } from '../src/routes/GuildMusic'
import { stableIds, longDuration } from '../src/lib/reorder'

const song = (title: string) => ({ title, url: `https://y.test/${title}`, duration_s: 200, requester_id: null, requester_mention: '', uploader: 'Band', thumbnail: null, source: 'youtube' })
const PLAYER = { guild_id: '1', live: true, connected: true, playing: true, paused: false, position_s: 10, duration_s: 200, loop: 'off', volume: 60, autoplay: false, effects: {}, track: song('Now'), queue: [song('A'), song('B'), song('C')] }

let sent: { path: string; body: unknown }[]
let status = 200

function open() {
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    const path = url.replace('/api/v1', '')
    if (options?.method === 'POST') { sent.push({ path: path.split('/player/')[1] ?? path, body: JSON.parse(String(options.body)) }); return new Response(JSON.stringify(status === 200 ? {} : { error: { code: 'conflict', message: 'The queue changed.' } }), { status }) }
    return new Response(JSON.stringify(path.startsWith('/playlists') ? { playlists: [] } : PLAYER))
  }))
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={['/g/1/music']}><Routes><Route path="/g/:guildId/music" element={<GuildMusic />} /></Routes></MemoryRouter><Toaster /></QueryClientProvider>)
}
const titles = () => within(screen.getByRole('list', { name: 'Up next' })).getAllByRole('listitem').map(row => row.querySelector('.row-label')?.textContent)

describe('queue', () => {
  beforeEach(() => { sent = []; status = 200; vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })
  afterEach(() => { document.querySelectorAll<HTMLButtonElement>('.toast button').forEach(button => act(() => button.click())) })

  it('sends nothing when a removal is undone', async () => {
    open()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove B' }))
    expect(titles()).toEqual(['A', 'C'])
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(titles()).toEqual(['A', 'B', 'C'])
    expect(sent).toEqual([])
  })

  it('sends a waiting removal, naming the song, before the next edit', async () => {
    open()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove A' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play C next' }))
    expect(titles()).toEqual(['C', 'B'])
    await waitFor(() => expect(sent).toEqual([
      { path: 'remove', body: { index: 0, expect: { url: 'https://y.test/A', title: 'A' } } },
      { path: 'move', body: { from: 1, to: 0, expect: { url: 'https://y.test/C', title: 'C' } } },
    ]))
  })

  it('sends a waiting removal when the page is left', async () => {
    const page = open()
    fireEvent.click(await screen.findByRole('button', { name: 'Remove C' }))
    page.unmount()
    await waitFor(() => expect(sent.map(item => item.path)).toEqual(['remove']))
  })

  it('moves a song without dragging', async () => {
    open()
    fireEvent.click(await screen.findByRole('button', { name: 'Move A' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move to the bottom' }))
    expect(titles()).toEqual(['B', 'C', 'A'])
    await waitFor(() => expect(sent[0]).toEqual({ path: 'move', body: { from: 0, to: 2, expect: { url: 'https://y.test/A', title: 'A' } } }))
  })

  it('puts the queue back and says why when the bot refuses', async () => {
    open(); status = 409
    fireEvent.click(await screen.findByRole('button', { name: 'Play B next' }))
    expect(await screen.findByText('The queue changed.')).toBeInTheDocument()
    expect(titles()).toEqual(['A', 'B', 'C'])
  })

  it('keeps what was typed when a song cannot be added', async () => {
    open(); status = 409
    const field = await screen.findByLabelText('Add a song')
    fireEvent.change(field, { target: { value: 'habagat' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add to queue' }))
    expect(await screen.findByText('The queue changed.')).toBeInTheDocument()
    expect(field).toHaveValue('habagat')
  })
})

it('tells two copies of one song apart', () => { expect(new Set(stableIds([song('A'), song('B'), song('A')])).size).toBe(3) })
it('writes long lengths in words', () => { expect([20, 150, 3600, 5216].map(longDuration)).toEqual(['under a minute', '3 min', '1 hr', '1 hr 27 min']) })
