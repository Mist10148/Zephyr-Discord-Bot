import { ButtonLink, PageHeader } from '../components/ui'
import { usePageTitle } from '../lib/title'

export function NotFound() {
  usePageTitle('Page not found')
  return <main className="page narrow">
    <PageHeader title="There’s no page here" subtitle="The link may be old, or the address may have a typo." />
    <div className="actions"><ButtonLink to="/">Go to Home</ButtonLink><ButtonLink to="/weather" variant="secondary">Check the weather</ButtonLink><ButtonLink to="/g" variant="secondary">Your servers</ButtonLink></div>
  </main>
}
