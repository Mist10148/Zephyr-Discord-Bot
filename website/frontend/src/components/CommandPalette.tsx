import * as Dialog from '@radix-ui/react-dialog'
import { Command } from 'cmdk'
import Fuse from 'fuse.js'
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useMatch, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useMe } from '../lib/auth'
import { GUILD_SECTIONS } from '../lib/guild'
import { RECENTS_KEY, readIds } from '../lib/preferences'
import { useTheme } from '../lib/theme-context'
import { toast } from '../lib/toast'
import type { CommandList } from '../types/api'
import { Icon, type IconName } from './icons'

type Item = { id: string; group: string; label: string; detail?: string; words?: string[]; icon: IconName; run(): void }
const MAX_COMMANDS = 8

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange(value: boolean): void }) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); onOpenChange(!open) } }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [open, onOpenChange])
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
    <Dialog.Overlay className="scrim" />
    <Dialog.Content className="palette" aria-describedby={undefined}>
      <Dialog.Title className="sr-only">Find a server or command</Dialog.Title>
      <Palette onClose={() => onOpenChange(false)} />
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>
}

function Palette({ onClose }: { onClose(): void }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const me = useMe()
  const { theme, toggle } = useTheme()
  const guildId = useMatch('/g/:guildId/*')?.params.guildId
  const commands = useQuery({ queryKey: ['commands'], queryFn: () => api<CommandList>('/commands') })

  const items = useMemo<Item[]>(() => {
    const go = (path: string) => () => { navigate(path); onClose() }
    const copy = (name: string) => async () => {
      onClose()
      try { await navigator.clipboard.writeText(name); toast(`Copied ${name}. Paste it in Discord.`) } catch { toast(`Type ${name} in Discord to use it.`) }
    }
    const recents = readIds(RECENTS_KEY)
    const rank = (id: string) => { const at = recents.indexOf(id); return at < 0 ? recents.length : at }
    const guilds = [...me.data?.guilds ?? []].sort((a, b) => rank(a.id) - rank(b.id))
    const here = guilds.find(guild => guild.id === guildId)
    return [
      ...(here ? GUILD_SECTIONS.map(section => ({ id: `here${section.path}`, group: here.name, label: section.label, icon: section.icon, run: go(`/g/${here.id}${section.path}`) })) : []),
      ...guilds.filter(guild => guild !== here).map(guild => ({ id: guild.id, group: 'Servers', label: guild.name, icon: 'servers' as const, run: go(`/g/${guild.id}`) })),
      { id: 'home', group: 'Pages', label: 'Home', icon: 'home', run: go('/') },
      { id: 'weather', group: 'Pages', label: 'Weather', words: ['forecast', 'rain', 'heat'], icon: 'cloud', run: go('/weather') },
      { id: 'servers', group: 'Pages', label: 'Your servers', icon: 'servers', run: go('/g') },
      { id: 'commands', group: 'Pages', label: 'All commands', words: ['help'], icon: 'command', run: go('/commands') },
      { id: 'settings', group: 'Pages', label: 'Website settings', words: ['theme', 'palette', 'units', 'appearance'], icon: 'settings', run: go('/settings') },
      ...(me.data ? [{ id: 'history', group: 'Pages', label: 'My AI history', icon: 'chat' as const, run: go('/account/ai-history') }] : []),
      { id: 'theme', group: 'Pages', label: theme === 'dark' ? 'Switch to light' : 'Switch to dark', words: ['theme'], icon: theme === 'dark' ? 'sun' : 'moon', run: () => { toggle(); onClose() } },
      ...(commands.data?.commands ?? []).map(command => ({ id: command.name, group: 'Discord commands', label: command.name, detail: command.description, words: command.aliases, icon: 'command' as const, run: copy(command.name) })),
    ]
  }, [me.data, commands.data, guildId, theme, toggle, navigate, onClose])

  const groups = useMemo(() => {
    const term = query.trim().replace(/^\//, '')
    const found = term ? new Fuse(items, { keys: [{ name: 'label', weight: 3 }, { name: 'words', weight: 2 }, 'detail'], threshold: .33, ignoreLocation: true }).search(term).map(result => result.item) : items
    const map = new Map<string, Item[]>()
    for (const item of found) map.set(item.group, [...map.get(item.group) ?? [], item])
    if (!term && map.has('Discord commands')) map.set('Discord commands', map.get('Discord commands')!.slice(0, MAX_COMMANDS))
    return [...map]
  }, [items, query])

  return <Command shouldFilter={false} loop label="Find a server or command">
    <div className="palette-head"><Icon name="search" /><Command.Input value={query} onValueChange={setQuery} placeholder="Find a server or command" /><Dialog.Close className="icon-button" aria-label="Close"><Icon name="close" /></Dialog.Close></div>
    <Command.List>
      <Command.Empty>{commands.isPending ? 'Loading…' : `Nothing matches “${query}”.`}</Command.Empty>
      {groups.map(([group, entries]) => <Command.Group key={group} heading={group}>{entries.map(item => <Command.Item key={item.id} value={item.id} onSelect={item.run}><Icon name={item.icon} size={20} /><span className="palette-label">{item.label}</span>{item.detail && <span className="palette-detail">{item.detail}</span>}</Command.Item>)}</Command.Group>)}
    </Command.List>
  </Command>
}
