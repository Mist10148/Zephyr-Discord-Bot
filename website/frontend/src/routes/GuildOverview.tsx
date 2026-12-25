import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { GuildIcon } from '../components/DiscordAvatar'
import { ErrorNote } from '../components/ErrorNote'
import { Icon } from '../components/icons'
import { ButtonLink, Notice, Skeleton, Slab, Status } from '../components/ui'
import { restingUntil, useAIUsage } from '../lib/ai'
import { api } from '../lib/api'
import { useMe } from '../lib/auth'
import { channelName, languageName, moduleName, nameOf, useGuild, useGuildId } from '../lib/guild'
import { useGuildMeta, usePlayer } from '../lib/player'
import type { GuildOverview as Overview, WeatherSubList } from '../types/api'

const ALERTS_SHOWN = 4

export function GuildOverview() {
  const guild = useGuild(useGuildId())
  if (guild.isPending) return <main className="page"><Skeleton title /></main>
  if (!guild.data) return <main className="page"><h1>Overview</h1><ErrorNote error={guild.error} onRetry={() => guild.refetch()} /></main>

  const g = guild.data
  const absent = g.bot_present === false
  return <main className="page">
    <header className="server-head">
      <GuildIcon name={g.name} iconUrl={g.icon_url} large />
      <div><h1>{g.name}</h1><p>{g.bot_present === null ? <Status tone="unknown">Can’t tell if Zephyr is here</Status> : absent ? <Status tone="off">Zephyr isn’t here yet</Status> : <Status tone="good">Zephyr is here</Status>}<span className="muted">{g.owner ? 'You own this server' : 'You manage this server'}</span></p></div>
    </header>
    {absent ? <Invite /> : <Playing guildId={g.id} />}
    <div className="overview">
      <Alerts guildId={g.id} />
      <SettingsCard guild={g} named={!absent} />
      <AI guildId={g.id} />
    </div>
  </main>
}

function Invite() {
  const me = useMe()
  return <Notice tone="info" title="Add Zephyr to use any of this" action={me.data?.invite_url && <a className="button primary small" href={me.data.invite_url}>Add Zephyr</a>}>You can look around and change settings now. They start working once Zephyr joins.</Notice>
}

function Playing({ guildId }: { guildId: string }) {
  const player = usePlayer(guildId)
  const data = player.data
  const track = data?.live ? data.track : null
  return <Slab className="overview-music">
    {track?.thumbnail && <img className="art" src={track.thumbnail} alt="" referrerPolicy="no-referrer" />}
    <div className="row-text">
      <p>{track ? `${data?.paused ? 'Paused' : 'Playing'}${data?.voice_channel_name ? ` in ${data.voice_channel_name}` : ''}` : 'Music'}</p>
      <h2>{track ? track.title : player.isPending ? 'Checking what’s playing…' : player.error ? 'Can’t reach the player' : 'Nothing is playing'}</h2>
    </div>
    <ButtonLink to={`/g/${guildId}/music`} icon="note">{track ? 'Open the player' : 'Open Music'}</ButtonLink>
  </Slab>
}

function Alerts({ guildId }: { guildId: string }) {
  const subs = useQuery({ queryKey: ['weather-subs', guildId], queryFn: () => api<WeatherSubList>(`/guilds/${guildId}/weather-subs`) })
  const meta = useGuildMeta(guildId)
  const list = subs.data?.subscriptions ?? []
  const on = list.filter(sub => sub.enabled).length
  return <section aria-labelledby="alerts">
    <h2 id="alerts">Weather alerts</h2>
    {subs.isPending && <Skeleton shape="text" />}
    {subs.error && !subs.data && <ErrorNote error={subs.error} onRetry={() => subs.refetch()} />}
    {subs.data && <p className="muted">{list.length === 0 ? 'None yet. Zephyr can post the forecast each morning, or warn you about storms and heat.' : `${on} on${on < list.length ? `, ${list.length - on} paused` : ''}`}</p>}
    {list.length > 0 && <ul className="list">{list.slice(0, ALERTS_SHOWN).map(sub => <li key={sub.id} className="row"><span className="row-text"><span className="row-label">{sub.kind_label}</span><span className="row-detail">{sub.location}{sub.schedule_local_time && ` at ${sub.schedule_local_time}`}, posts in {channelName(meta.data?.channels, sub.channel_id)}</span></span>{!sub.enabled && <span className="tag">Paused</span>}</li>)}</ul>}
    <Link className="text-link go" to={`/g/${guildId}/weather-alerts`}>{list.length ? 'Manage alerts' : 'Set up an alert'}</Link>
  </section>
}

function SettingsCard({ guild: g, named }: { guild: Overview; named: boolean }) {
  const meta = useGuildMeta(named ? g.id : undefined)
  const unknown = meta.isLoading ? 'Loading…' : 'Name not available'
  const channels = g.music_channel_ids.map(id => nameOf(meta.data?.channels, id, '')).filter(Boolean)
  return <section className="surface" aria-labelledby="settings">
    <h2 id="settings">Settings</h2>
    {g.defaults_applied && <p className="muted">Nobody has changed these yet, so they are Zephyr’s defaults.</p>}
    <dl className="facts">
      <div><dt>Prefix</dt><dd>{g.prefix}</dd></div>
      <div><dt>Language</dt><dd>{languageName(g.locale)}</dd></div>
      <div><dt>Time zone</dt><dd>{g.timezone.replace(/_/g, ' ')}</dd></div>
      <div><dt>Starting volume</dt><dd>{g.default_volume}%</dd></div>
      <div><dt>Who controls music</dt><dd>{g.dj_role_id ? `@${nameOf(meta.data?.roles, g.dj_role_id, unknown)}`.replace(/^@(?=Loading|Name not)/, '') : 'Everyone'}</dd></div>
      <div><dt>Music commands in</dt><dd>{g.music_channel_ids.length === 0 ? 'Any channel' : channels.length ? channels.map(name => `#${name}`).join(', ') : `${g.music_channel_ids.length} channel${g.music_channel_ids.length === 1 ? '' : 's'}`}</dd></div>
      <div><dt>Switched on</dt><dd>{g.enabled_cogs.length ? g.enabled_cogs.map(moduleName).join(', ') : 'Nothing'}</dd></div>
    </dl>
    <Link className="text-link go" to={`/g/${g.id}/settings`}>Change settings</Link>
  </section>
}

function AI({ guildId }: { guildId: string }) {
  const usage = useAIUsage(guildId)
  const resting = restingUntil(usage.data)
  return <section aria-labelledby="ai">
    <h2 id="ai">AI</h2>
    <p className="ai-ready"><Icon name={resting ? 'pause' : 'chat'} size={20} />{usage.isPending ? 'Checking…' : usage.error ? 'Can’t tell if the AI is ready' : resting ? `Resting until ${resting}` : 'Ready to answer'}</p>
    <Link className="text-link go" to={`/g/${guildId}/ai`}>Personalities and memory</Link>
  </section>
}
