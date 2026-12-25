import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Units } from '../lib/preferences'
import { NO_DATA, percent, temperatureUnit, withUnit } from '../lib/units'
import { dayAndHour, hourLabel, peak } from '../lib/weather'
import type { WeatherHour } from '../types/api'
import { Button } from './ui'

const SHOWN = 24

/** The next 24 hours: chance of rain as bars, and feels-like as a line on the same
 *  hours below it. Two measures, so two scales in two plots, never one with two axes. */
export function HourChart({ hours, units }: { hours: WeatherHour[]; units: Units }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const shown = hours.slice(0, SHOWN)
  const wettest = peak(shown, 'precipitation_probability')
  const hottest = peak(shown, 'apparent_temperature')
  // Until somebody points at an hour, the readout is the one worth knowing.
  const at = Math.min(picked ?? Math.max(0, wettest ? shown.indexOf(wettest) : 0), shown.length - 1)
  const hour = shown[at]
  const words = `${dayAndHour(hour.time_local, shown[0].time_local)}: ${hour.precipitation_probability == null ? 'no rain data' : `${percent(hour.precipitation_probability)} chance of rain`}, feels like ${withUnit(hour.apparent_temperature, units, 'temperature')}`

  const point = (event: PointerEvent<HTMLDivElement>) => {
    // From the bars, not the plot: the scale takes up room on the left of it.
    const box = event.currentTarget.querySelector('.bars')!.getBoundingClientRect()
    setPicked(Math.max(0, Math.min(shown.length - 1, Math.floor((event.clientX - box.left) / box.width * shown.length))))
  }
  const step = (event: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 6, PageDown: at - 6, Home: 0, End: shown.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setPicked(Math.max(0, Math.min(shown.length - 1, to)))
  }

  const heat = shown.map(item => item.apparent_temperature).filter((value): value is number => value != null)
  const low = Math.min(...heat), high = Math.max(...heat)
  const y = (value: number) => high === low ? 50 : 88 - (value - low) / (high - low) * 76
  let pen = 'M'
  const line = shown.map((item, i) => { if (item.apparent_temperature == null) { pen = 'M'; return '' } const part = `${pen}${i + .5} ${y(item.apparent_temperature)}`; pen = 'L'; return part }).join('')

  return <div className="hours">
    <p className="readout" aria-hidden>{picked === null && wettest && <span className="muted">Highest at </span>}{words}</p>
    {/* One stop for the keyboard, not 24: arrows move the hour, like a slider. */}
    <div className="plot" role="slider" tabIndex={0} aria-label="Hour of the forecast" aria-valuemin={0} aria-valuemax={shown.length - 1} aria-valuenow={at} aria-valuetext={words}
      onKeyDown={step} onPointerMove={point} onPointerDown={point} onPointerLeave={event => { if (event.pointerType === 'mouse') setPicked(null) }}>
      <h3>Chance of rain</h3>
      <div className="bars">
        {[100, 50, 0].map(tick => <span key={tick} className="gridline" style={{ bottom: `${tick}%` }}><i>{tick}%</i></span>)}
        {shown.map((item, i) => <span key={item.time_local} className={`bar${i === at ? ' on' : ''}`}><i style={{ height: `${item.precipitation_probability ?? 0}%` }} /></span>)}
      </div>
      {heat.length > 1 && <>
        <h3>Feels like</h3>
        <div className="heatline">
          <span className="gridline" style={{ top: `${y(high)}%` }}><i>{Math.round(high)}{temperatureUnit(units)}</i></span>
          {high !== low && <span className="gridline" style={{ top: `${y(low)}%` }}><i>{Math.round(low)}{temperatureUnit(units)}</i></span>}
          <svg viewBox={`0 0 ${shown.length} 100`} preserveAspectRatio="none" aria-hidden><path d={line} /></svg>
          {hour.apparent_temperature != null && <b className="heatdot" style={{ left: `${(at + .5) / shown.length * 100}%`, top: `${y(hour.apparent_temperature)}%` }} />}
        </div>
      </>}
      <div className="hour-axis" aria-hidden>{shown.map((item, i) => <span key={item.time_local}>{i % 3 === 0 ? hourLabel(item.time_local) : ''}</span>)}</div>
    </div>
    {hottest && <p className="muted">Feels hottest around {dayAndHour(hottest.time_local, shown[0].time_local)}, {withUnit(hottest.apparent_temperature, units, 'temperature')}.</p>}
    <Button variant="text" aria-expanded={table} onClick={() => setTable(!table)}>{table ? 'Hide the table' : `Show ${hours.length} hours as a table`}</Button>
    {table && <div className="table-wrap" tabIndex={0} role="region" aria-label="Forecast by the hour"><table><thead><tr><th scope="col">Hour</th><th scope="col">Rain</th><th scope="col">Temperature</th><th scope="col">Feels like</th></tr></thead><tbody>
      {hours.map(item => <tr key={item.time_local}><th scope="row">{new Date(`${item.time_local.slice(0, 10)}T00:00`).toLocaleDateString(undefined, { weekday: 'short' })} {hourLabel(item.time_local)}</th><td>{item.precipitation_probability == null ? NO_DATA : percent(item.precipitation_probability)}</td><td>{withUnit(item.temperature_2m, units, 'temperature')}</td><td>{withUnit(item.apparent_temperature, units, 'temperature')}</td></tr>)}
    </tbody></table></div>}
  </div>
}
