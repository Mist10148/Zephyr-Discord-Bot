import { describe, expect, it } from 'vitest'
import { classAdvisory, pagasaBand, rainOutlook, readPlaces, weatherIcon, PLACES_KEY } from '../src/lib/weather'
import { withUnit } from '../src/lib/units'
import { restingUntil } from '../src/lib/ai'
import { inCategory, sortGuilds } from '../src/lib/server-list'
import type { AIUsage, MeGuild, WeatherHour, WeatherReport } from '../src/types/api'

const hours = (chances: (number | null)[]) => chances.map((chance, i) => ({ time_local: `2026-07-0${1 + Math.floor((i + 20) / 24)}T${String((i + 20) % 24).padStart(2, '0')}:00`, precipitation_probability: chance }) as WeatherHour)
const report = (level: string, reason: string | null, now: number | null, max: number | null) => ({ current: { feels_like: now }, daily: [{ feels_like_max: max }], class_suspension: { level, reason } }) as unknown as WeatherReport

describe('rainOutlook', () => {
  it('says when rain starts and stops, across midnight', () => {
    expect(rainOutlook(hours([10, 60, 70, 20, 0]))).toMatch(/^Rain is likely from 9\sPM to 11\sPM\.$/)
    expect(rainOutlook(hours([10, 10, 10, 60, 60, 20]))).toMatch(/^Rain is likely from 11\sPM to 1\sAM tomorrow\.$/)
  })
  it('handles rain now, all day, never, and no data', () => {
    expect(rainOutlook(hours([80, 80, 10]))).toMatch(/^Rain is likely until 10\sPM\.$/)
    expect(rainOutlook(hours([80, 80]))).toBe('Rain is likely for the next 2 hours.')
    expect(rainOutlook(hours([0, 49]))).toBe('Rain is unlikely in the next 2 hours.')
    expect(rainOutlook(hours([null, null]))).toBe('No rain forecast is available right now.')
  })
})

describe('classAdvisory', () => {
  it("uses the day's highest heat index and PAGASA's word for it", () => {
    expect(classAdvisory(report('possible', 'Dangerous Heat', 34, 39.2), 'metric')).toEqual({ title: 'Class suspension possible: heat index 39°C', scale: 'On PAGASA’s scale, 39°C is Extreme caution.' })
  })
  it('bands an imperial reading in Celsius', () => {
    expect(classAdvisory(report('likely', 'Extreme Heat', null, 108), 'imperial')?.scale).toBe('On PAGASA’s scale, 108°F is Danger.')
  })
  it('never calls cold weather heat', () => {
    expect(classAdvisory(report('possible', 'Cold Weather', 12, 14), 'metric')).toEqual({ title: 'Class suspension possible: cold, feels like 14°C at most', scale: null })
  })
  it('stays quiet when there is nothing to advise', () => {
    expect(classAdvisory(report('none', null, 30, 33), 'metric')).toBeNull()
    expect(classAdvisory(report('unknown', null, null, null), 'metric')).toBeNull()
  })
  it('follows the edges of the PAGASA chart', () => {
    expect([26, 27, 32, 33, 41, 42, 51, 52].map(pagasaBand)).toEqual([null, 'Caution', 'Caution', 'Extreme caution', 'Extreme caution', 'Danger', 'Danger', 'Extreme danger'])
  })
})

it('picks a drawing for every kind of weather, and the moon at night', () => {
  expect([0, 2, 3, 45, 61, 75, 95, null].map(code => weatherIcon(code))).toEqual(['sun', 'sun-cloud', 'cloud', 'fog', 'rain', 'snow', 'storm', 'cloud'])
  expect(weatherIcon(0, '2026-07-01T21:15')).toBe('moon')
})

it('labels units and missing readings', () => {
  expect([withUnit(31.4, 'metric', 'temperature'), withUnit(12.2, 'imperial', 'speed'), withUnit(0, 'metric', 'length'), withUnit(null, 'metric', 'speed')]).toEqual(['31°C', '12 mph', '0 mm', 'No data'])
})

it('drops damaged saved places instead of crashing on them', () => {
  localStorage.setItem(PLACES_KEY, JSON.stringify([{ name: 'Molo', latitude: 10.7, longitude: 122.5 }, { name: 'Bad' }, null]))
  expect(readPlaces()).toHaveLength(1)
  localStorage.setItem(PLACES_KEY, '{')
  expect(readPlaces()).toEqual([])
})

it('keeps "not known" apart from "no Zephyr"', () => {
  const guild = (id: string, bot_present: boolean | null) => ({ id, name: id, bot_present }) as MeGuild
  const all = [guild('b', null), guild('a', false), guild('c', true)]
  expect(all.filter(g => inCategory(g, 'needs-bot', [])).map(g => g.id)).toEqual(['a'])
  expect(all.filter(g => inCategory(g, 'unknown', [])).map(g => g.id)).toEqual(['b'])
  expect(sortGuilds(all, 'status', [], []).map(g => g.id)).toEqual(['c', 'a', 'b'])
  expect(sortGuilds(all, 'pinned', ['b'], []).map(g => g.id)).toEqual(['b', 'a', 'c'])
})

it('says the AI is resting only while the cooldown lasts', () => {
  const now = new Date('2026-07-01T10:00:00Z').getTime()
  const usage = (cooldown_until: string | null) => ({ cooldown_until }) as AIUsage
  expect(restingUntil(usage('2026-07-01T10:05:00Z'), now)).toMatch(/:05/)
  expect(restingUntil(usage('2026-07-01T09:55:00Z'), now)).toBeNull()
  expect(restingUntil(usage(null), now)).toBeNull()
})
