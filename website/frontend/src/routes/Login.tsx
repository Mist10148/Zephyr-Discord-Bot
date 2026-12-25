import { useEffect } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { ButtonLink, Notice, Skeleton, Slab } from '../components/ui'
import { loginUrl, safeNext, useMe } from '../lib/auth'
import { haptic } from '../lib/haptics'
import { usePageTitle } from '../lib/title'

// Only failures arrive as a query parameter; success is silent, and the SPA learns
// it by calling /me. Keep this in step with website/api/auth.py.
const MESSAGES: Record<string, string> = {
  not_configured: 'Signing in is turned off on this copy of Zephyr. The person who runs it needs to set up Discord sign-in.',
  access_denied: 'You cancelled the Discord sign-in. Nothing was changed.',
  oauth_error: 'Discord refused the sign-in. Please try again.',
  invalid_request: 'That sign-in link was incomplete. Please try again.',
  state_mismatch: 'That sign-in could not be verified. Please try again.',
  state_expired: 'That sign-in took too long and expired. Please try again.',
  token_exchange_failed: 'Discord did not finish the sign-in. Please try again.',
  insufficient_scope: 'Zephyr needs to see your username and your server list. Allow both to continue.',
  discord_unavailable: 'Discord is not responding. Please try again shortly.',
  discord_rate_limited: 'Discord is asking us to slow down. Please try again in a minute.',
  session_unavailable: 'Zephyr can’t keep you signed in right now. Please try again shortly.',
}

export function Login() {
  usePageTitle('Sign in')
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const error = params.get('error')
  const me = useMe()

  // Existing installs still carry a service worker that swallows /api navigations,
  // which would eat the sign-in redirect. Kicking an update check on mount closes
  // that window well before any click, which is also why the affordance below stays
  // a plain <a> with no await in a click handler.
  useEffect(() => { navigator.serviceWorker?.getRegistration().then(registration => registration?.update()).catch(() => {}) }, [])

  // Skeleton first, so somebody already signed in does not see the button flash.
  if (me.isPending) return <main className="page narrow"><Skeleton shape="slab" /></main>
  if (me.data) return <Navigate to={next} replace />

  return <main className="page narrow">
    {error && <Notice tone="error">{MESSAGES[error] ?? 'The sign-in did not work. Please try again.'}</Notice>}
    <Slab className="login">
      <h1>Sign in to manage your servers</h1>
      <p>Control music, set up weather alerts and change settings in the servers you run.</p>
      {/* A real link, not a button: full-page navigation to Flask, which keeps
          keyboard, middle-click and copy-link behaviour that <Link> cannot give. */}
      {error !== 'not_configured' && <a className="button primary" href={loginUrl(next)} onClick={() => haptic()}>Continue with Discord</a>}
      <p>Zephyr sees your username and your server list. Nothing else, and it never posts as you.</p>
    </Slab>
    <ButtonLink to="/weather" variant="text">Check the weather without signing in</ButtonLink>
  </main>
}
