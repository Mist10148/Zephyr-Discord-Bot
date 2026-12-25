import * as Dialog from '@radix-ui/react-dialog'
import { lazy, Suspense, useEffect } from 'react'
import { useReturnFocus } from '../lib/focus'

// The search itself is only fetched once somebody opens it.
// It sits outside the page's error boundary, so a failed download (a tab left open
// across a new release) must not take the whole site down with it.
const Failed = () => <p className="palette-head">Search didn’t load. Reload the page to try again.</p>
const PaletteSearch = lazy(() => import('./PaletteSearch').then(m => ({ default: m.PaletteSearch }), () => ({ default: Failed as typeof import('./PaletteSearch').PaletteSearch })))

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange(value: boolean): void }) {
  const returnFocus = useReturnFocus()
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); onOpenChange(!open) } }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [open, onOpenChange])
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
    <Dialog.Overlay className="scrim" />
    <Dialog.Content className="palette" {...returnFocus} aria-describedby={undefined}>
      <Dialog.Title className="sr-only">Find a server or command</Dialog.Title>
      <Suspense fallback={<p className="palette-head">Loading…</p>}><PaletteSearch onClose={() => onOpenChange(false)} /></Suspense>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>
}
