import { useRef } from 'react'

/** Puts the keyboard back where it was when a dialog closes. Radix does this only
 *  for its own trigger element, and ours are opened from state: without this, focus
 *  fell to the top of the page. Spread it on Dialog.Content. */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null)
  return {
    onOpenAutoFocus: () => { opener.current = document.activeElement },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      const back = opener.current
      // The opener can be gone by now, like a row that was just deleted.
      const target = back instanceof HTMLElement && back.isConnected && back !== document.body ? back : document.getElementById('main-content')
      target?.focus({ preventScroll: true })
    },
  }
}
