import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../lib/api'
import { useDebouncedValue } from '../lib/debounce'
import type { Place } from '../types/api'
import { ErrorNote } from './ErrorNote'
import { ListGroup, ListRow, SearchField } from './ui'

const MIN_LETTERS = 2

/** Type a city, pick it from the list under the field. */
export function PlaceSearch({ onPick, label = 'Search for a city' }: { onPick(place: Place): void; label?: string }) {
  const [query, setQuery] = useState('')
  const term = query.trim()
  const search = useDebouncedValue(term, 250)
  const places = useQuery({ queryKey: ['geocode', search], queryFn: () => api<{ results: Place[] }>(`/geocode?q=${encodeURIComponent(search)}`), enabled: search.length >= MIN_LETTERS })
  // Still typing, or the request for what was typed is in flight. Without this the
  // empty-result branch said "no city" on every keystroke.
  const searching = term !== search || places.isLoading
  const results = places.data?.results ?? []
  return <div className="place-search">
    <SearchField label={label} placeholder={label} value={query} onChange={setQuery} />
    {term.length >= MIN_LETTERS && <div className="place-results" aria-live="polite">
      {searching ? <p className="muted">Searching…</p>
        : places.isError ? <ErrorNote error={places.error} onRetry={() => places.refetch()} />
          : results.length === 0 ? <p>No city called “{term}”. Check the spelling, or try a bigger city nearby.</p>
            : <ListGroup>{results.map(place => <ListRow key={`${place.latitude}:${place.longitude}`} label={place.name} detail={[place.admin1, place.country].filter(Boolean).join(', ')} onClick={() => { setQuery(''); onPick(place) }} />)}</ListGroup>}
    </div>}
  </div>
}
