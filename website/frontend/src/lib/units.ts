import type { Units } from './preferences'

// The API is asked for metric or imperial and answers in it, so a number that
// arrives here is only labelled, never converted.
const LABELS = { metric: { temperature: '°C', speed: 'km/h', length: 'mm' }, imperial: { temperature: '°F', speed: 'mph', length: 'in' } } as const
export const NO_DATA = 'No data'

export function withUnit(value: number | null | undefined, units: Units, kind: keyof typeof LABELS.metric) {
  if (value == null || Number.isNaN(value)) return NO_DATA
  return kind === 'temperature' ? `${Math.round(value)}${LABELS[units].temperature}` : `${kind === 'speed' ? Math.round(value) : value} ${LABELS[units][kind]}`
}
export function temperatureUnit(units: Units) { return LABELS[units].temperature }
export function percent(value: number | null | undefined) { return value == null ? NO_DATA : `${Math.round(value)}%` }
