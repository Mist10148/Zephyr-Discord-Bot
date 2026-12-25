import { usePageTitle } from '../lib/title'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { Button } from '../components/legacy'
import { FeatureDashboardIcon, FeatureSystemIcon, FeatureWeatherIcon } from '../components/legacy-icons'

const FEATURES = [
  { to: '/weather', title: 'Weather', body: 'Live conditions, a daily forecast, and heat-index advisories for any city.', Icon: FeatureWeatherIcon },
  { to: '/g', title: 'Dashboard', body: 'Sign in with Discord to manage music, alerts, AI and settings per server.', Icon: FeatureDashboardIcon },
  { to: '/kitchen-sink', title: 'Design system', body: 'The glass primitives this whole interface is built from.', Icon: FeatureSystemIcon },
]

export function Home() {
  usePageTitle()
  const status = useQuery({ queryKey: ['status'], queryFn: () => api<{ bot: { online: boolean } }>('/status') })
  const navigate = useNavigate()
  const online = status.data?.bot.online
  // Three states, not two: "we have not asked yet" must not render as "offline".
  const statusClass = status.isPending ? '' : online ? 'ok' : 'off'
  const statusText = status.isPending ? 'Connecting…' : online ? 'Bot online' : 'Bot offline'

  return <main className="legacy app">
    <section className="hero">
      <span className="hero-mark" aria-hidden>❍</span>
      <h1>Zephyr</h1>
      <p className="hero-tagline">A weather-first Discord companion — forecasts, music and AI, with a dashboard to match.</p>
      <span className={`status-pill ${statusClass}`.trim()} role="status" data-glass="1"><i aria-hidden />{statusText}</span>
      <div className="hero-actions">
        <Button onClick={() => navigate('/weather')}>Check the weather</Button>
        <Button variant="secondary" onClick={() => navigate('/g')}>Open dashboard</Button>
      </div>
    </section>

    <section className="feature-grid">
      {FEATURES.map(({ to, title, body, Icon }) => (
        <Link key={to} to={to} className="glass glass-regular glass-interactive feature-card" data-glass="1">
          <Icon />
          <h2>{title}</h2>
          <p>{body}</p>
          <span className="feature-go">Open<span className="chevron" aria-hidden>›</span></span>
        </Link>
      ))}
    </section>
  </main>
}
