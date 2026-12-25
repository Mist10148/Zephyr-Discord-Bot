/** "Today, 3:40 PM" or "12 May, 3:40 PM", in the reader's own time zone. */
export function when(iso: string | null | undefined, now = new Date()) {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return ''
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`
  return `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' })}, ${time}`
}

export function timeZones(): string[] { try { return Intl.supportedValuesOf('timeZone') } catch { return [] } }
