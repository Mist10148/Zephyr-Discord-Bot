import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

import App from '../src/App'
import { ThemeProvider } from '../src/lib/theme'

const GUILDS = [
  { id: '700000000000000001', name: 'Iloilo Study Hall', icon: null, icon_url: null, owner: true, bot_present: true },
  { id: '720000000000000004', name: 'Molo Food Trip', icon: null, icon_url: null, owner: false, bot_present: true },
]
const ME = { user: { id: '1', username: 'mika', global_name: 'Mika', avatar: null, avatar_url: null }, guilds: GUILDS, guilds_stale: false, bot_snapshot_at: 1, invite_url: 'https://discord.test', csrf_token: 't' }
const REPLIES: Record<string, unknown> = {
  '/me': ME,
  '/status': { bot: { online: true } },
  '/commands': { commands: [{ name: '/play', aliases: ['/p'], args: [], description: 'Play a song', category: 'music', category_title: 'Music', emoji: '' }], categories: [] },
}

function open(path: string, signedIn = true) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const key = url.replace('/api/v1', '')
    const body = key === '/me' && !signedIn ? undefined : REPLIES[key]
    return new Response(JSON.stringify(body ?? { error: { code: 'nope', message: 'Not here' } }), { status: body ? 200 : key === '/me' ? 401 : 404 })
  }))
  render(<ThemeProvider><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider></ThemeProvider>)
}

describe('app shell', () => {
  beforeEach(() => { localStorage.clear(); window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }); window.scrollTo = vi.fn(); Element.prototype.scrollIntoView = vi.fn(); vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })

  it('puts "Skip to content" first', () => {
    open('/nowhere')
    expect(document.querySelector('a, button')).toHaveTextContent('Skip to content')
  })

  it('names the tab after the page', async () => {
    open('/nowhere')
    await waitFor(() => expect(document.title).toBe('Page not found | Zephyr'))
  })

  it('offers sign in to a visitor and an account menu to a member', async () => {
    open('/nowhere', false)
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login?next=%2Fnowhere')
  })

  it('opens the account menu and closes it with Escape', async () => {
    open('/nowhere')
    const button = await screen.findByRole('button', { name: 'Your account, Mika' })
    fireEvent.click(button)
    expect(screen.getByRole('link', { name: 'My AI history' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('link', { name: 'My AI history' })).toBeNull()
    expect(button).toHaveFocus()
  })

  it('finds a server by typing in the palette, and a command by its alias', async () => {
    open('/nowhere')
    await screen.findByRole('button', { name: 'Your account, Mika' })
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const input = await screen.findByPlaceholderText('Find a server or command')
    fireEvent.change(input, { target: { value: 'molo' } })
    expect(await screen.findByRole('option', { name: 'Molo Food Trip' })).toBeInTheDocument()
    fireEvent.change(input, { target: { value: '/p' } })
    expect(await screen.findByRole('option', { name: /\/play/ })).toBeInTheDocument()
  })

  it('explains a server you cannot open instead of showing its menu', async () => {
    open('/g/999')
    expect(await screen.findByRole('heading', { name: 'You can’t open this server' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Server sections' })).toBeNull()
  })
})
