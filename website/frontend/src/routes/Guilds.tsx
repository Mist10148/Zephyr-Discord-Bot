import { useDeferredValue, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { GuildIcon } from '../components/DiscordAvatar'
import { Icon } from '../components/icons'
import { Button, EmptyState, IconButton, Notice, PageHeader, SearchField, SegmentedControl, Status } from '../components/ui'
import { api } from '../lib/api'
import { useMe } from '../lib/auth'
import { PINS_KEY, RECENTS_KEY, readIds, writeIds, type GuildCategory, type GuildSort } from '../lib/preferences'
import { CATEGORY_LABELS, SORT_LABELS, inCategory, sortGuilds } from '../lib/server-list'
import { useTheme } from '../lib/theme-context'
import { usePageTitle } from '../lib/title'
import type { BotStatus, MeGuild } from '../types/api'

function Presence({ present }: { present: boolean | null }) {
  if (present === null) return <Status tone="unknown">Can’t tell if Zephyr is here</Status>
  return present ? <Status tone="good">Has Zephyr</Status> : <Status tone="off">No Zephyr yet</Status>
}

function Server({ guild, pinned, onPin }: { guild: MeGuild; pinned: boolean; onPin(): void }) {
  return <li className="server">
    <GuildIcon name={guild.name} iconUrl={guild.icon_url} />
    <span className="row-text"><Link to={`/g/${guild.id}`}>{guild.name}</Link><Presence present={guild.bot_present} /></span>
    <IconButton icon={pinned ? 'star-on' : 'star'} label={`Pin ${guild.name}`} aria-pressed={pinned} onClick={onPin} />
  </li>
}

function uptime(seconds: number) {
  const [value, unit] = seconds >= 86400 ? [seconds / 86400, 'day'] : seconds >= 3600 ? [seconds / 3600, 'hour'] : [seconds / 60, 'minute']
  const whole = Math.floor(value)
  return `${whole} ${unit}${whole === 1 ? '' : 's'}`
}

function BotLine() {
  const status = useQuery({ queryKey: ['status'], queryFn: () => api<BotStatus>('/status') })
  if (status.isPending) return <p className="muted">Checking on Zephyr…</p>
  if (status.error) return <Status tone="unknown">Can’t tell if Zephyr is online</Status>
  const { online, uptime_s, latency_ms, guild_count } = status.data.bot
  if (!online) return <Status tone="off">Zephyr is offline, so changes may not save</Status>
  const facts = [uptime_s != null && `On for ${uptime(uptime_s)}`, latency_ms != null && `Answers in ${Math.round(latency_ms)} ms`, guild_count != null && `In ${guild_count} server${guild_count === 1 ? '' : 's'}`].filter(Boolean)
  return <p className="bot-line"><Status tone="good">Zephyr is online</Status>{facts.length > 0 && <span className="muted">{facts.join('. ')}.</span>}</p>
}

export function Guilds() {
  usePageTitle('Your servers')
  const { guilds, invite_url: inviteUrl, guilds_stale: stale } = useMe().data!
  const { preferences: { guildCategory: category, guildSort: sort, dashboardView: view }, patchPreferences } = useTheme()
  const [term, setTerm] = useState('')
  const search = useDeferredValue(term.trim().toLocaleLowerCase())
  const [pins, setPins] = useState(() => readIds(PINS_KEY))
  const [recents] = useState(() => readIds(RECENTS_KEY))
  const count = (key: GuildCategory) => guilds.filter(guild => inCategory(guild, key, pins)).length
  // An empty filter is noise, but never hide the one that is switched on.
  const categories = (Object.keys(CATEGORY_LABELS) as GuildCategory[]).filter(key => key === 'all' || key === category || count(key) > 0)
  const shown = sortGuilds(guilds.filter(guild => inCategory(guild, category, pins) && guild.name.toLocaleLowerCase().includes(search)), sort, pins, recents)
  const togglePin = (id: string) => { const next = pins.includes(id) ? pins.filter(pin => pin !== id) : [...pins, id]; setPins(next); writeIds(PINS_KEY, next) }
  const showAll = () => { setTerm(''); patchPreferences({ guildCategory: 'all' }) }

  return <main className="page">
    <PageHeader title="Your servers" subtitle="The Discord servers you own or manage."><a className="button primary" href={inviteUrl}><Icon name="plus" size={20} />Add Zephyr to a server</a></PageHeader>
    <BotLine />
    {stale && <Notice tone="warn">This list may be out of date. <a className="text-link" href="/api/v1/auth/login?next=%2Fg">Refresh it from Discord</a></Notice>}
    {guilds.length === 0
      ? <EmptyState icon="servers" title="No servers to manage yet">You need to own a server, or have Discord’s “Manage Server” permission in one. If you were just given it, sign out and in again.</EmptyState>
      : <>
        <div className="finder">
          <SearchField label="Search your servers" placeholder="Search your servers" value={term} onChange={setTerm} />
          <label className="finder-sort"><span className="sr-only">Order</span><select className="input" value={sort} onChange={event => patchPreferences({ guildSort: event.target.value as GuildSort })}>{Object.entries(SORT_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <SegmentedControl label="Show as" values={['cards', 'list']} labels={{ cards: 'Cards', list: 'List' }} value={view} onChange={value => patchPreferences({ dashboardView: value as 'cards' | 'list' })} />
        </div>
        {categories.length > 1 && <div className="actions" role="group" aria-label="Filter">{categories.map(key => <button key={key} type="button" className="pill" aria-pressed={key === category} onClick={() => patchPreferences({ guildCategory: key })}>{CATEGORY_LABELS[key]} <span className="tnum">{count(key)}</span></button>)}</div>}
        <p className="sr-only" role="status">{shown.length} shown</p>
        {shown.length > 0
          ? <ul className={view === 'list' ? 'servers list' : 'servers cards'}>{shown.map(guild => <Server key={guild.id} guild={guild} pinned={pins.includes(guild.id)} onPin={() => togglePin(guild.id)} />)}</ul>
          : <EmptyState icon="search" title={search ? `No server matches “${term.trim()}”` : 'No servers in this filter'} action={<Button variant="secondary" small onClick={showAll}>Show all servers</Button>} />}
      </>}
    {guilds.some(guild => guild.bot_present === null) && <p className="muted">Zephyr hasn’t reported which servers it is in. This usually fixes itself in a minute.</p>}
  </main>
}

