import { useQuery } from '@tanstack/react-query'
import type { IconName } from '../components/icons'
import type { Place, WeatherHour, WeatherReport } from '../types/api'
import { api } from './api'
import type { Units } from './preferences'
import { withUnit } from './units'

export const PLACES_KEY = 'zephyr-weather-places'
export const MAX_PLACES = 6
export const DEFAULT_PLACE: Place = { name: 'Iloilo City', country: 'Philippines', latitude: 10.69694, longitude: 122.56444 }

export function samePlace(a: Place, b: Place) { return a.latitude === b.latitude && a.longitude === b.longitude }

/** Saved places, the last one opened first. */
export function readPlaces(): Place[] {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(PLACES_KEY) ?? '[]')
    if (!Array.isArray(items)) return []
    return items.filter((item): item is Place => typeof item?.name === 'string' && Number.isFinite(item.latitude) && Number.isFinite(item.longitude)).slice(0, MAX_PLACES)
  } catch { return [] }
}
export function writePlaces(places: Place[]) { try { localStorage.setItem(PLACES_KEY, JSON.stringify(places)) } catch { /* storage can be unavailable */ } }

export function useWeather(place: Place, units: Units) {
  return useQuery({
    queryKey: ['weather', place.latitude, place.longitude, units],
    queryFn: () => api<WeatherReport>(`/weather?lat=${place.latitude}&lon=${place.longitude}&units=${units}`),
    staleTime: 5 * 60_000,
  })
}

// The API's times are the place's own local time, written without a zone. They are
// read as plain numbers: parsing them as instants would shift them to the reader's.
function parts(local: string) { const [date, time = ''] = local.split('T'); const [y, m, d] = date.split('-').map(Number); const [h = 0, min = 0] = time.split(':').map(Number); return new Date(y, m - 1, d, h, min) }
export function hourLabel(local: string) { return parts(local).toLocaleTimeString(undefined, { hour: 'numeric' }) }
export function clockLabel(local: string) { return parts(local).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) }
export function dayLabel(local: string, index: number) { return index === 0 ? 'Today' : parts(local).toLocaleDateString(undefined, { weekday: 'short' }) }
export function dayAndHour(local: string, first: string) { return local.slice(0, 10) === first.slice(0, 10) ? hourLabel(local) : `${hourLabel(local)} tomorrow` }

// WMO codes, not the API's `description`: the words are for people and may change.
export function weatherIcon(code: number | null | undefined, local?: string | null): IconName {
  const hour = local ? parts(local).getHours() : 12
  if (code == null) return 'cloud'
  if (code <= 1) return hour < 6 || hour >= 18 ? 'moon' : 'sun'
  if (code === 2) return hour < 6 || hour >= 18 ? 'cloud' : 'sun-cloud'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 71 && code <= 77 || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  return code >= 51 ? 'rain' : 'cloud'
}

export function peak(hours: WeatherHour[], key: 'precipitation_probability' | 'apparent_temperature') {
  let best: WeatherHour | null = null
  for (const hour of hours) if (hour[key] != null && (best === null || hour[key]! > best[key]!)) best = hour
  return best
}

const LIKELY = 50
/** One sentence on rain in the hours given: the first stretch at 50% or more. */
export function rainOutlook(hours: WeatherHour[]) {
  if (!hours.some(hour => hour.precipitation_probability != null)) return 'No rain forecast is available right now.'
  const wet = (hour: WeatherHour | undefined) => (hour?.precipitation_probability ?? 0) >= LIKELY
  const start = hours.findIndex(wet)
  if (start < 0) return `Rain is unlikely in the next ${hours.length} hours.`
  let end = start
  while (wet(hours[end + 1])) end++
  if (start === 0 && end === hours.length - 1) return `Rain is likely for the next ${hours.length} hours.`
  const first = hours[0].time_local
  // The stretch ends when its last hour does.
  const until = hours[end + 1] ? dayAndHour(hours[end + 1].time_local, first) : null
  if (start === 0) return `Rain is likely until ${until}.`
  const from = dayAndHour(hours[start].time_local, first)
  return until ? `Rain is likely from ${from} to ${until}.` : `Rain is likely from ${from}.`
}

// The heat index bands printed on PAGASA's own chart, in whole degrees Celsius.
export function pagasaBand(celsius: number) {
  const value = Math.round(celsius)
  if (value >= 52) return 'Extreme danger'
  if (value >= 42) return 'Danger'
  if (value >= 33) return 'Extreme caution'
  return value >= 27 ? 'Caution' : null
}

/** What to say about class suspension today, or null when there is nothing to say.
 *  The level is the API's; PAGASA's word sits beside it, never as a warning from them. */
export function classAdvisory(report: WeatherReport, units: Units) {
  const { level, reason } = report.class_suspension ?? { level: 'none', reason: null }
  if (level !== 'possible' && level !== 'likely' && level !== 'certain') return null
  const readings = [report.current.feels_like, report.daily[0]?.feels_like_max].filter((value): value is number => value != null)
  if (!readings.length) return null
  const highest = Math.max(...readings)
  const shown = withUnit(highest, units, 'temperature')
  const chance = { possible: 'possible', likely: 'likely', certain: 'very likely' }[level]
  if (reason === 'Cold Weather') return { title: `Class suspension ${chance}: cold, feels like ${shown} at most`, scale: null }
  const band = pagasaBand(units === 'imperial' ? (highest - 32) * 5 / 9 : highest)
  return { title: `Class suspension ${chance}: heat index ${shown}`, scale: band && `On PAGASA’s scale, ${shown} is ${band}.` }
}

const BANDS: Record<string, string> = { good: 'Good', fair: 'Fair', moderate: 'Moderate', poor: 'Poor', very_poor: 'Very poor', extremely_poor: 'Extremely poor' }
export function airQualityLabel(band: string | null | undefined) { return band ? BANDS[band] ?? band.replace(/_/g, ' ').replace(/^./, letter => letter.toUpperCase()) : null }
