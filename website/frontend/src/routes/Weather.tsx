import { useState } from 'react'
import { HourChart } from '../components/HourChart'
import { ErrorNote } from '../components/ErrorNote'
import { Icon } from '../components/icons'
import { PlaceSearch } from '../components/PlaceSearch'
import { Sky } from '../components/Sky'
import { Button, Notice, Skeleton, Slab } from '../components/ui'
import type { Units } from '../lib/preferences'
import { useTheme } from '../lib/theme-context'
import { usePageTitle } from '../lib/title'
import { toast } from '../lib/toast'
import { NO_DATA, percent, temperatureUnit, withUnit } from '../lib/units'
import { airQualityLabel, classAdvisory, clockLabel, dayLabel, DEFAULT_PLACE, MAX_PLACES, rainOutlook, readPlaces, samePlace, useWeather, weatherIcon, writePlaces } from '../lib/weather'
import type { Place, WeatherDay, WeatherReport } from '../types/api'

export function Weather() {
  const { preferences: { units } } = useTheme()
  const [saved, setSaved] = useState(readPlaces)
  const [place, setPlace] = useState<Place>(() => saved[0] ?? DEFAULT_PLACE)
  const [locating, setLocating] = useState(false)
  const weather = useWeather(place, units)
  usePageTitle('Weather', place.name)

  const keep = (places: Place[]) => { setSaved(places); writePlaces(places) }
  // The last place opened goes first, because the page opens on it next time.
  const choose = (next: Place) => { setPlace(next); keep([next, ...saved.filter(item => !samePlace(item, next))].slice(0, MAX_PLACES)) }
  const forget = (gone: Place) => {
    const before = saved
    keep(saved.filter(item => !samePlace(item, gone)))
    toast(`Removed ${gone.name}`, { action: { label: 'Undo', onClick: () => keep(before) } })
  }
  const locate = () => {
    if (!navigator.geolocation) { toast('This browser can’t share your location. Search for your city instead.', { tone: 'error' }); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      position => { setLocating(false); choose({ name: 'Your location', latitude: position.coords.latitude, longitude: position.coords.longitude }) },
      failure => { setLocating(false); toast(failure.code === failure.PERMISSION_DENIED ? 'Location is blocked for this site. Allow it in your browser, or search for your city.' : 'Your location could not be found. Search for your city instead.', { tone: 'error' }) },
      { timeout: 10_000 },
    )
  }

  return <main className="page weather">
    <div className="weather-tools">
      <PlaceSearch onPick={choose} />
      <Button variant="secondary" icon="pin" onClick={locate} disabled={locating}>{locating ? 'Finding you…' : 'Use my location'}</Button>
      {saved.length > 0 && <ul className="places" aria-label="Saved places">{saved.map(item => <li key={`${item.latitude}:${item.longitude}`} className="place">
        <button type="button" className="pill" aria-current={samePlace(place, item) ? 'true' : undefined} onClick={() => choose(item)}>{item.name}</button>
        <button type="button" className="place-forget" aria-label={`Remove ${item.name}`} onClick={() => forget(item)}><Icon name="close" size={16} /></button>
      </li>)}</ul>}
    </div>
    {weather.data
      ? <Forecast place={place} report={weather.data} units={units} />
      : <><h1>{place.name}</h1>{weather.isError ? <ErrorNote error={weather.error} title="The forecast didn’t load" onRetry={() => weather.refetch()} /> : <Skeleton shape="slab" label={`Loading the forecast for ${place.name}`} />}</>}
  </main>
}

function Forecast({ place, report, units }: { place: Place; report: WeatherReport; units: Units }) {
  const { current } = report
  const advisory = classAdvisory(report, units)
  return <>
    <Slab className="now">
      <h1>{place.name}</h1>
      {(place.admin1 || place.country) && <p>{[place.admin1, place.country].filter(Boolean).join(', ')}</p>}
      <p className="now-temp">{current.temperature == null ? <span className="now-missing">{NO_DATA}</span> : <>{Math.round(current.temperature)}<sup>{temperatureUnit(units)}</sup></>}</p>
      <p className="now-sky">{current.description}</p>
      <p>Feels like {withUnit(current.feels_like, units, 'temperature')}</p>
      {current.time_local && <p className="now-time">As of {clockLabel(current.time_local)}, local time</p>}
      <Sky code={current.weather_code} local={current.time_local} />
    </Slab>
    {advisory && <Notice tone="warn" title={advisory.title}>{advisory.scale} Zephyr’s estimate, not an official order. Check with your school or LGU.</Notice>}
    <div className="weather-body">
      <section aria-labelledby="hours">
        <h2 id="hours">Next 24 hours</h2>
        <p className="outlook">{rainOutlook(report.hourly.slice(0, 24))}</p>
        {report.hourly.length > 0 && <HourChart hours={report.hourly} units={units} />}
      </section>
      <div className="stack-lg">
        <Details report={report} units={units} />
        <Week days={report.daily} units={units} />
      </div>
    </div>
  </>
}

function Details({ report: { current, air_quality: air }, units }: { report: WeatherReport; units: Units }) {
  const label = airQualityLabel(air?.european_band)
  const gases = [['PM2.5', air?.pm2_5], ['PM10', air?.pm10], ['Ozone', air?.ozone], ['Nitrogen dioxide', air?.nitrogen_dioxide]] as const
  return <section className="surface" aria-labelledby="details">
    <h2 id="details">Right now</h2>
    <dl className="facts">
      <div><dt>Humidity</dt><dd>{percent(current.humidity)}</dd></div>
      <div><dt>Wind</dt><dd>{withUnit(current.wind_speed, units, 'speed')}</dd></div>
      <div><dt>Rain falling</dt><dd>{withUnit(current.precipitation, units, 'length')}</dd></div>
      <div><dt>Air quality</dt><dd>{label ?? NO_DATA}</dd></div>
    </dl>
    {air && <details className="more"><summary>Air quality details</summary><dl className="facts">
      <div><dt>European index</dt><dd>{air.european_aqi ?? NO_DATA}</dd></div>
      <div><dt>US index</dt><dd>{air.us_aqi ?? NO_DATA}</dd></div>
      {gases.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value == null ? NO_DATA : `${value} µg/m³`}</dd></div>)}
    </dl></details>}
  </section>
}

function Week({ days, units }: { days: WeatherDay[]; units: Units }) {
  const lows = days.flatMap(day => day.temp_min ?? []), highs = days.flatMap(day => day.temp_max ?? [])
  if (!days.length) return null
  const low = Math.min(...lows), span = Math.max(...highs) - low || 1
  return <section aria-labelledby="week">
    <h2 id="week">This week</h2>
    <ul className="week">{days.map((day, i) => <li key={day.time_local}>
      <b>{dayLabel(day.time_local, i)}</b>
      <Icon name={weatherIcon(day.weather_code)} /><span className="sr-only">{day.description}, low</span>
      <span className="tnum">{withUnit(day.temp_min, units, 'temperature')}</span>
      <span className="range" aria-hidden>{day.temp_min != null && day.temp_max != null && <i style={{ left: `${(day.temp_min - low) / span * 100}%`, right: `${100 - (day.temp_max - low) / span * 100}%` }} />}</span>
      <span className="sr-only">high</span><span className="tnum">{withUnit(day.temp_max, units, 'temperature')}</span>
      <span className="week-rain tnum"><Icon name="rain" size={16} /><span className="sr-only">rain</span>{day.precipitation_probability == null ? '–' : percent(day.precipitation_probability)}</span>
    </li>)}</ul>
    <details className="more"><summary>Feels like and wind for each day</summary><div className="table-wrap" tabIndex={0} role="region" aria-label="Feels like and wind for each day"><table><thead><tr><th scope="col">Day</th><th scope="col">Sky</th><th scope="col">Feels like</th><th scope="col">Wind up to</th></tr></thead><tbody>
      {days.map((day, i) => <tr key={day.time_local}><th scope="row">{dayLabel(day.time_local, i)}</th><td>{day.description}</td><td>{withUnit(day.feels_like_min, units, 'temperature')} to {withUnit(day.feels_like_max, units, 'temperature')}</td><td>{withUnit(day.wind_speed_max, units, 'speed')}</td></tr>)}
    </tbody></table></div></details>
  </section>
}
