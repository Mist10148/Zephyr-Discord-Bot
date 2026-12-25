/** A saved time. They are all UTC, but SQLite hands them back without saying so, and
 *  the browser would read those as local. */
export function savedTime(iso: string | null | undefined) {
  if (!iso) return null
  const date = new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso : `${iso}Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "Today, 3:40 PM" or "12 May, 3:40 PM", in the reader's own time zone. */
export function when(iso: string | null | undefined, now = new Date()) {
  const date = savedTime(iso)
  if (!date) return ''
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`
  return `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' })}, ${time}`
}

export function timeZones(): string[] { try { return Intl.supportedValuesOf('timeZone') } catch { return [] } }
