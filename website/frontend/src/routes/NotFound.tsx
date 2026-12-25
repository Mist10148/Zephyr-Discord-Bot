import { usePageTitle } from '../lib/title'
import { useNavigate } from 'react-router-dom'
import { LargeTitleHeader, Button } from '../components/legacy'

// Replaces the old `*` route, which silently rendered Home. With /g/:guildId in the
// table, `*` now catches things like /g/1/music, and showing the marketing page
// there reads as a bug rather than a 404.
export function NotFound() {
  usePageTitle('Page not found')
  const navigate = useNavigate()
  return <main className="legacy app narrow centred">
    <LargeTitleHeader title="Not found" subtitle="That page does not exist." />
    <Button variant="secondary" onClick={() => navigate('/')}>Home</Button>
  </main>
}
