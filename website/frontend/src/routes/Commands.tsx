import Fuse from 'fuse.js'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ErrorNote } from '../components/ErrorNote'
import { Button, EmptyState, IconButton, ListGroup, PageHeader, SearchField, SectionHead, Skeleton } from '../components/ui'
import { api } from '../lib/api'
import { usePageTitle } from '../lib/title'
import { toast } from '../lib/toast'
import type { CommandInfo, CommandList } from '../types/api'

// "Music — Queue" reads as "Music: Queue"; the emoji stays in Discord.
const heading = (title: string) => title.replace(/\s+—\s+/, ': ')
const words = (name: string) => name.replace(/_/g, ' ')

async function copy(name: string) {
  try { await navigator.clipboard.writeText(name); toast(`Copied ${name}. Paste it in Discord.`) } catch { toast(`Type ${name} in Discord to use it.`) }
}

function CommandRow({ command }: { command: CommandInfo }) {
  return <li className="row command">
    <span className="row-text">
      <span className="row-label">{command.name}{command.args.map(arg => <span className="command-arg" key={arg.name}>{words(arg.name)}{!arg.required && ' (optional)'}</span>)}</span>
      <span className="row-detail">{command.description}{command.aliases.length > 0 && ` Also ${command.aliases.join(', ')}.`}</span>
    </span>
    <IconButton icon="copy" label={`Copy ${command.name}`} onClick={() => copy(command.name)} />
  </li>
}

export function Commands() {
  usePageTitle('All commands')
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['commands'], queryFn: () => api<CommandList>('/commands') })
  const term = search.trim()
  const groups = useMemo(() => {
    const all = query.data?.commands ?? []
    const found = term ? new Fuse(all, { keys: [{ name: 'name', weight: 3 }, { name: 'aliases', weight: 3 }, 'description'], threshold: .33, ignoreLocation: true }).search(term.replace(/^\//, '')).map(item => item.item) : all
    return (query.data?.categories ?? []).map(category => ({ ...category, items: found.filter(command => command.category === category.key) })).filter(group => group.items.length)
  }, [query.data, term])

  return <main className="page">
    <PageHeader title="All commands" subtitle={query.data ? `${query.data.commands.length} commands. Type one in any channel Zephyr can see.` : 'Type one in any channel Zephyr can see.'} />
    <SearchField label="Search commands" placeholder="Search by name or what it does" value={search} onChange={setSearch} />
    {query.isPending && <Skeleton />}
    {query.error && !query.data && <ErrorNote error={query.error} onRetry={() => query.refetch()} />}
    {!term && groups.length > 0 && <nav aria-label="Jump to a group"><ul className="jump">{groups.map(group => <li key={group.key}><a className="pill" href={`#${group.key}`}>{heading(group.title)}</a></li>)}</ul></nav>}
    {groups.map(group => <section key={group.key} aria-labelledby={group.key}><SectionHead id={group.key} title={heading(group.title)} count={term ? undefined : `${group.items.length}`} /><ListGroup>{group.items.map(command => <CommandRow key={command.name} command={command} />)}</ListGroup></section>)}
    {query.data && groups.length === 0 && <EmptyState icon="search" title={`Nothing matches “${term}”`} action={<Button variant="secondary" small onClick={() => setSearch('')}>Clear search</Button>}>Try a shorter word, like “rain” or “queue”.</EmptyState>}
  </main>
}
