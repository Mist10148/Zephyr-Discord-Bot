import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { GuildIcon } from '../components/DiscordAvatar'
import { Icon, type IconName } from '../components/icons'
import { ButtonLink, Skeleton, Slab, Status } from '../components/ui'
import { api } from '../lib/api'
import { useMe } from '../lib/auth'
import { PINS_KEY, RECENTS_KEY, readIds } from '../lib/preferences'
import { useTheme } from '../lib/theme-context'
import { usePageTitle } from '../lib/title'
import { withUnit } from '../lib/units'
import { DEFAULT_PLACE, rainOutlook, readPlaces, useWeather } from '../lib/weather'
import type { BotStatus, Me } from '../types/api'

const FEATURES: { title: string; icon: IconName; body: string; example: string }[] = [
  { title: 'Weather', icon: 'cloud', body: 'Hourly rain, heat index and class-suspension guidance, posted to your channel each morning.', example: '/weather Iloilo City' },
  { title: 'Music', icon: 'note', body: 'Queue songs from YouTube or Spotify, and control them from Discord or this site.', example: '/play Habagat Season' },
  { title: 'AI', icon: 'chat', body: 'Give Zephyr a personality for your server and ask it anything.', example: '/prompt What should I pack today?' },
]
const SHORTCUTS = 4

export function Home() {
  usePageTitle()
  const me = useMe()
  return <main className="page home">
    <Slab>{me.data ? <Member me={me.data} /> : <Visitor />}</Slab>
    <div className="home-more">
      <WeatherNow />
      <section aria-labelledby="does"><h2 id="does">What Zephyr does</h2><ul className="features">{FEATURES.map(feature => <li key={feature.title}>
        <Icon name={feature.icon} size={28} /><div><h3>{feature.title}</h3><p>{feature.body}</p><p><code className="example">{feature.example}</code></p></div>
      </li>)}</ul><Link className="text-link" to="/commands">See all commands</Link></section>
    </div>
  </main>
}

function BotLine() {
  const status = useQuery({ queryKey: ['status'], queryFn: () => api<BotStatus>('/status') })
  if (status.isPending) return <p className="home-status">Checking on Zephyr…</p>
  if (status.error) return <p className="home-status"><Status tone="unknown">Can’t tell if Zephyr is online</Status></p>
  return <p className="home-status">{status.data.bot.online ? <Status tone="good">Zephyr is online</Status> : <Status tone="off">Zephyr is offline right now</Status>}</p>
}

function Visitor() {
  return <>
    <h1 className="home-title">Weather, music and AI for your Discord server</h1>
    <p className="home-lead">Know when the rain and heat will hit, play songs together, and ask questions, all from one bot.</p>
    <div className="actions home-actions"><ButtonLink to="/login?next=/g">Add Zephyr to Discord</ButtonLink><ButtonLink to="/weather" variant="secondary">Check the weather</ButtonLink></div>
    <p>You’ll sign in with Discord first, then choose a server.</p>
    <BotLine />
  </>
}

// Somebody who runs a server came to run it, so their servers are the first thing.
function Member({ me }: { me: Me }) {
  const order = [...readIds(PINS_KEY), ...readIds(RECENTS_KEY)]
  const rank = (id: string) => { const at = order.indexOf(id); return at < 0 ? order.length : at }
  const guilds = me.guilds.filter(guild => guild.bot_present !== false).sort((a, b) => rank(a.id) - rank(b.id)).slice(0, SHORTCUTS)
  return <>
    <h1 className="home-title short">Welcome back, {me.user.global_name ?? me.user.username}</h1>
    {guilds.length > 0
      ? <ul className="shortcuts" aria-label="Your servers">{guilds.map(guild => <li key={guild.id}><Link to={`/g/${guild.id}`}><GuildIcon name={guild.name} iconUrl={guild.icon_url} /><b>{guild.name}</b></Link></li>)}</ul>
      : <p className="home-lead">Add Zephyr to a server you manage to start playing music and posting forecasts.</p>}
    <div className="actions home-actions"><ButtonLink to="/g">{guilds.length ? 'All your servers' : 'Choose a server'}</ButtonLink>{me.invite_url && <a className="button secondary" href={me.invite_url}>Add Zephyr to a server</a>}</div>
    <BotLine />
  </>
}

function WeatherNow() {
  const { preferences: { units } } = useTheme()
  const place = readPlaces()[0] ?? DEFAULT_PLACE
  const weather = useWeather(place, units)
  const now = weather.data?.current
  return <section className="surface home-weather" aria-labelledby="now">
    <h2 id="now">{place.name} now</h2>
    {weather.isPending && <Skeleton shape="text" label="Loading the forecast" />}
    {weather.error && !now && <p>The forecast isn’t available right now.</p>}
    {now && weather.data && <>
      <p className="home-temp">{withUnit(now.temperature, units, 'temperature')}</p>
      <p>{now.description}, feels like {withUnit(now.feels_like, units, 'temperature')}</p>
      <p className="home-rain"><Icon name="rain" />{rainOutlook(weather.data.hourly.slice(0, 24))}</p>
    </>}
    <Link className="text-link" to="/weather">See the full forecast</Link>
  </section>
}
