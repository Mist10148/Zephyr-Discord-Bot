import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { isUnauthorized, isUnconfigured, useMe } from '../lib/auth'
import { ErrorNote } from './ErrorNote'
import { PageHeader, Skeleton } from './ui'

// Three distinct states, deliberately not collapsed into two:
//   pending  -> skeleton, so there is no blank flash and no premature redirect
//   401      -> redirect to /login, so the URL reflects the state and Back works
//   anything else (offline, 5xx) -> retry surface, NEVER a redirect
// That last one matters most: bouncing someone to the sign-in page because their
// connection blipped reads as a spurious logout, which is the worst auth UX bug.
export function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe()
  const location = useLocation()
  if (me.isPending) return <main className="page"><Skeleton title /></main>
  // A server with no OAuth application configured is a deployment state, not an
  // outage: send it to the sign-in screen, which explains it, rather than to a
  // "Try again" button that can never succeed.
  if (isUnconfigured(me.error)) return <Navigate to="/login?error=not_configured" replace />
  // replace: otherwise Back bounces between the guarded page and /login.
  if (isUnauthorized(me.error)) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  // Data from an earlier load still stands when a later refresh fails.
  if (me.error && !me.data) return <main className="page narrow"><PageHeader title="Can’t check who you are" subtitle="You are still signed in." /><ErrorNote error={me.error} onRetry={() => me.refetch()} /></main>
  return <>{children}</>
}
