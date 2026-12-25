import { useEffect } from 'react'
import { ApiError } from '../lib/api'
import { haptic } from '../lib/haptics'
import { Button, Notice } from './ui'

// The one place an error is put into words. ApiError messages come from the Flask
// envelope and are written for people; anything else is a fetch that never landed,
// and "TypeError: Failed to fetch" is not.
export function ErrorNote({ error, title, onRetry, retryLabel = 'Try again' }: { error: unknown; title?: string; onRetry?: () => void; retryLabel?: string }) {
  useEffect(() => { haptic([10, 40, 10]) }, [error])
  return <Notice tone="error" title={title} action={onRetry && <Button variant="secondary" small onClick={onRetry}>{retryLabel}</Button>}>
    {error instanceof ApiError ? error.message : 'Zephyr could not be reached. Check your connection and try again.'}
  </Notice>
}
