/** Ids that follow an item when it moves. The same song can be queued twice, so
 *  the address alone is not enough: the second copy gets its own number. */
export function stableIds<T extends { url: string | null; title: string }>(items: T[]) {
  const seen = new Map<string, number>()
  return items.map(item => { const key = item.url ?? item.title, nth = seen.get(key) ?? 0; seen.set(key, nth + 1); return `${key}#${nth}` })
}

export function songCount(count: number) { return `${count} song${count === 1 ? '' : 's'}` }

/** "1 hr 27 min", for how long a whole list lasts. */
export function longDuration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return 'under a minute'
  const hours = Math.floor(minutes / 60), rest = minutes % 60
  return [hours > 0 && `${hours} hr`, rest > 0 && `${rest} min`].filter(Boolean).join(' ')
}
