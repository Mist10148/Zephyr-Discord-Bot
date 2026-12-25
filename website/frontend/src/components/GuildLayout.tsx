import { Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api'
import { useMe } from '../lib/auth'
import { GUILD_SECTIONS, useGuild, useGuildId } from '../lib/guild'
import { usePlayer } from '../lib/player'
import { RECENTS_KEY, readIds, writeIds } from '../lib/preferences'
import { usePageTitle } from '../lib/title'
import { GuildIcon } from './DiscordAvatar'
import { ErrorNote } from './ErrorNote'
import { Icon } from './icons'
import { ButtonLink, PageHeader, Skeleton } from './ui'

/** The frame around one server's pages: which server, its sections, what's playing.
 *  It stays mounted while the section below it changes. */
export function GuildLayout() {
  const guildId = useGuildId()
  const guild = useGuild(guildId)
  const denied = guild.error instanceof ApiError && [403, 404].includes(guild.error.status)

  useEffect(() => { if (guild.isSuccess) writeIds(RECENTS_KEY, [guildId, ...readIds(RECENTS_KEY).filter(id => id !== guildId)].slice(0, 12)) }, [guild.isSuccess, guildId])

  // Being signed in without access is not being signed out, so this never redirects.
  if (denied) return <NoAccess error={guild.error} />
  // Keyed, so nothing half-done in one server (a removal waiting on Undo, unsaved
  // settings) is carried into the next.
  return <>
    <GuildBar guildId={guildId} />
    <Suspense fallback={<main className="page"><Skeleton title /></main>}><Outlet key={guildId} /></Suspense>
  </>
}

function NoAccess({ error }: { error: unknown }) {
  usePageTitle('No access')
  return <main className="page narrow"><PageHeader title="You can’t open this server" /><ErrorNote error={error} /><ButtonLink to="/g" variant="secondary">See your servers</ButtonLink></main>
}

function GuildBar({ guildId }: { guildId: string }) {
  const me = useMe()
  const guild = useGuild(guildId)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const base = `/g/${guildId}`
  const tabs = useRef<HTMLDivElement>(null)
  const known = me.data?.guilds.find(item => item.id === guildId)
  const name = guild.data?.name ?? known?.name ?? 'Server'
  usePageTitle(GUILD_SECTIONS.find(section => base + section.path === pathname)?.label, name)

  // On a phone the row scrolls sideways; the open section must not sit off screen.
  useEffect(() => {
    const row = tabs.current, link = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && link) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2
  }, [pathname])

  // A native select, drawn over: it opens the phone's own picker, and typing jumps
  // to a name, which matters to somebody with fifty servers.
  return <nav className="guildbar" aria-label="Server sections">
    <label className="switcher">
      <GuildIcon name={name} iconUrl={guild.data?.icon_url ?? known?.icon_url ?? null} />
      <b>{name}</b><Icon name="down" size={20} />
      <select aria-label="Switch server" value={guildId} onChange={event => navigate(`/g/${event.target.value}${pathname.slice(base.length)}`)}>
        {!known && <option value={guildId}>{name}</option>}
        {me.data?.guilds.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    <div className="guild-tabs" ref={tabs}>
      {GUILD_SECTIONS.map(section => <NavLink key={section.path} to={base + section.path} end className="nav-link">{section.label}</NavLink>)}
    </div>
    <NowPlaying guildId={guildId} hidden={pathname === base || pathname === `${base}/music`} />
  </nav>
}

function NowPlaying({ guildId, hidden }: { guildId: string; hidden: boolean }) {
  const player = usePlayer(hidden ? undefined : guildId)
  const track = player.data?.live ? player.data.track : null
  if (hidden || !track) return null
  return <Link className="now-playing" to={`/g/${guildId}/music`}><Icon name={player.data?.paused ? 'pause' : 'note'} size={20} /><span className="sr-only">{player.data?.paused ? 'Paused:' : 'Playing:'}</span><span className="now-playing-title">{track.title}</span></Link>
}
