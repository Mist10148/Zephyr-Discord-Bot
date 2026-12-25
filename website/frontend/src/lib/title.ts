import { useEffect } from 'react'

/** Name the browser tab after the page: "Music, Iloilo Study Hall | Zephyr". */
export function usePageTitle(...parts: (string | undefined)[]) {
  const name = parts.filter(Boolean).join(', ')
  useEffect(() => { document.title = name ? `${name} | Zephyr` : 'Zephyr' }, [name])
}
